import Link from "next/link";
import { requireStaff, hasFreshStepUp } from "@/core/staff/staff";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { LEGAL_MAX_ROWS, LEGAL_REASON_LABELS, LEGAL_REASONS, LEGAL_TABLE_LABELS, LEGAL_TABLES } from "@/core/staff/compliance";
import { PageTitle, Panel, Table, Td, Pill, sp, inputCls, labelCls } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { confirmIdentity } from "../../_actions/ops";

export const metadata = { title: "Exports légaux" };

const ERRORS: Record<string, string> = {
  motif: "Indiquez le motif et sa précision (10 caractères au moins).",
  tables: "Choisissez au moins un journal.",
  periode: "Période invalide : la date de fin doit suivre la date de début, sur 366 jours au plus.",
  entreprise: "Identifiant d'entreprise invalide.",
  identite: "Confirmez d'abord votre identité (code de double authentification) : elle est valable 5 minutes.",
  origine: "Requête refusée (origine inconnue). Rechargez la page.",
  lecture: "Lecture des journaux impossible. Réessayez.",
};

/** Export horodaté et journalisé des journaux (réquisition, demande d'un client…). */
export default async function LegalExportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("logs.export", "/admin/logs/export");
  const params = await searchParams;
  const err = ERRORS[sp(params.erreur)];
  const fresh = hasFreshStepUp(staff);
  const now = nowMs();
  const to = new Date(now).toISOString().slice(0, 10);
  const fromDefault = new Date(now - 30 * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await staffDb().from("legal_exports").select("id, requested_by, reason, scope, created_at, row_count, file_sha256").order("created_at", { ascending: false }).limit(30);
  const rows = (data ?? []) as { id: string; reason: string; scope: { tables?: string[]; from?: string; to?: string; organization_id?: string | null; truncated?: boolean }; created_at: string; row_count: number; file_sha256: string | null }[];

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/logs" className="text-[#1a56cf] hover:underline">← Journaux</Link></p>
      <PageTitle
        title="Exports légaux"
        description="Extraction des journaux pour une réquisition judiciaire, la demande d'un client ou un audit. Chaque export est inscrit au registre ci-dessous avec son empreinte SHA-256 et au journal de l'équipe."
        help={<>N&apos;exportez que le strict nécessaire (période, entreprise). Transmettez le fichier par un canal sûr et notez l&apos;empreinte dans votre réponse : elle prouve que le fichier n&apos;a pas été modifié. {LEGAL_MAX_ROWS.toLocaleString("fr-FR")} lignes au plus par export.</>}
      />

      {err && <p role="alert" className="mb-6 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-900">{err}</p>}

      <Panel title="Nouvel export" id="export" description="Format CSV (UTF-8, séparateur virgule), dates en UTC.">
        {!fresh && (
          <div className="mb-5 border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm text-amber-950">Un export légal demande un code de double authentification récent (moins de 5 minutes).</p>
            <StaffForm action={confirmIdentity} submit="Confirmer mon identité" tone="secondary" />
          </div>
        )}
        <form method="post" action="/admin/logs/export/fichier" className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div>
              <label htmlFor="reason_kind" className={labelCls}>Motif</label>
              <select id="reason_kind" name="reason_kind" required className={inputCls}>
                {LEGAL_REASONS.map((r) => <option key={r} value={r}>{LEGAL_REASON_LABELS[r]}</option>)}
              </select>
            </div>
            <div className="min-w-72 flex-1">
              <label htmlFor="reason" className={labelCls}>Référence et précision (obligatoire)</label>
              <input id="reason" name="reason" required minLength={10} maxLength={900} placeholder="Ex. : réquisition n° …, tribunal de …, reçue le …" className={`${inputCls} w-full`} />
            </div>
          </div>
          <fieldset>
            <legend className={labelCls}>Journaux à exporter</legend>
            <div className="flex flex-wrap gap-4">
              {LEGAL_TABLES.map((t) => (
                <label key={t} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="tables" value={t} defaultChecked={t === "audit_logs"} /> {LEGAL_TABLE_LABELS[t]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <div>
              <label htmlFor="from" className={labelCls}>Du (inclus)</label>
              <input id="from" name="from" type="date" required defaultValue={fromDefault} max={to} className={inputCls} />
            </div>
            <div>
              <label htmlFor="to" className={labelCls}>Au (inclus)</label>
              <input id="to" name="to" type="date" required defaultValue={to} max={to} className={inputCls} />
            </div>
            <div>
              <label htmlFor="organization_id" className={labelCls}>Entreprise (identifiant, facultatif)</label>
              <input id="organization_id" name="organization_id" autoComplete="off" aria-describedby="org-hint" className={`${inputCls} w-80 font-mono`} />
              <p id="org-hint" className="mt-1 text-xs text-slate-500">Les événements de sécurité ne sont rattachés à aucune entreprise : ils sont exclus si une entreprise est choisie.</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={!fresh}
            className="inline-flex min-h-10 items-center rounded-full bg-[#1a56cf] px-5 text-sm font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-50"
          >
            Générer et télécharger le CSV
          </button>
        </form>
      </Panel>

      <Panel title="Registre des exports" id="registry" description="Ajout seul : un export ne peut être ni modifié ni effacé.">
        {error && <p role="alert" className="mb-3 text-sm text-red-700">Lecture impossible : {error.message}</p>}
        <Table caption="Trente derniers exports légaux" head={["Date", "Motif", "Périmètre", "Lignes", "Empreinte SHA-256"]} empty={!rows.length}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td className="whitespace-nowrap">{fmtDate(r.created_at)}</Td>
              <Td className="max-w-sm">{r.reason}</Td>
              <Td className="text-xs">
                {(r.scope.tables ?? []).join(", ")}
                <span className="block text-slate-500">{r.scope.from?.slice(0, 10)} → {r.scope.to?.slice(0, 10)}</span>
                {r.scope.organization_id && <Link className="block text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.scope.organization_id}`}>Entreprise</Link>}
              </Td>
              <Td>{r.row_count}{r.scope.truncated && <> <Pill tone="amber">tronqué</Pill></>}</Td>
              <Td mono className="break-all">{r.file_sha256 ?? "—"}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

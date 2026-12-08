import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff, logStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, ibanTail, isUuid, maskEmail, phoneTail } from "@/core/staff/db";
import { can, sanctionPermission, SANCTION_KINDS, SANCTION_LABELS, liftPermission, type SanctionKind } from "@/core/staff/permissions";
import { ruleLabel } from "@/core/moderation/bots";
import { listTemplates } from "@/core/moderation/templates";
import { CommunityReportsPanel } from "../../_ui/moderation-community";
import { TemplatePicker } from "../../_ui/moderation-template-picker";
import { scrub } from "@/core/support/scrub";
import { LEVELS } from "@/core/network/levels";
import { PageTitle, Panel, Table, Td, Pill, Severity, KIND_LABELS, SANCTION_TONE, inputCls, labelCls } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { addSanction, removeSanction } from "../../_actions/moderation";
import { OpsLevelHistoryPanel, OpsOrgActions } from "../../_ui/ops-org";

export const metadata = { title: "Dossier entreprise" };

const ROLE_LABELS: Record<string, string> = { owner: "Dirigeant", admin: "Administrateur", manager: "Responsable", accountant: "Comptable", employee: "Salarié", viewer: "Lecture seule" };
const CHANNEL_LABELS: Record<string, string> = { domain: "Domaine", iban: "IBAN", contact: "Contact de confiance" };

function channelValue(kind: string, value: string) {
  if (kind === "iban") return ibanTail(value);
  if (kind === "contact") return value.includes("@") ? maskEmail(value) : phoneTail(value);
  return value; // domaine : donnée publique
}

export default async function OrgFile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await requireStaff("orgs.read", `/admin/entreprises/${id}`);
  if (!isUuid(id)) notFound();
  const db = staffDb();
  const { data: org } = await db.from("organizations").select("*").eq("id", id).maybeSingle();
  if (!org) notFound();
  await logStaff("org.viewed", { type: "organization", id }, {}, staff.userId);

  const [channels, sponsors, clients, members, integrations, sanctions, flags, auditLogs, events, lastInv, keys] = await Promise.all([
    db.from("org_channels").select("id, kind, value, label, status, verified_at").eq("organization_id", id).order("kind"),
    db.from("partner_portfolios").select("partner_org_id, status, attest_identity, attest_iban, attest_iban_bank, via, created_at, responded_at, organizations!partner_portfolios_partner_org_id_fkey(name, kind)").eq("client_org_id", id),
    db.from("partner_portfolios").select("id", { count: "exact", head: true }).eq("partner_org_id", id).eq("status", "active"),
    db.from("organization_members").select("id, user_id, full_name, email, role, is_active, identity_verified_at, phone_verified_at, created_at").eq("organization_id", id).order("created_at").limit(50),
    db.from("integrations").select("id, provider, status, last_sync_at, last_error, created_at").eq("organization_id", id),
    db.from("org_sanctions").select("*").eq("organization_id", id).order("created_at", { ascending: false }).limit(30),
    db.from("moderation_flags").select("id, rule, severity, title, created_at").eq("organization_id", id).eq("status", "open").order("created_at", { ascending: false }),
    db.from("audit_logs").select("id, action, actor_kind, entity_type, created_at").eq("organization_id", id).order("created_at", { ascending: false }).limit(20),
    db.from("events").select("id, type, source_module, status, created_at").eq("organization_id", id).order("created_at", { ascending: false }).limit(20),
    db.from("investigations").select("started_at").eq("organization_id", id).order("started_at", { ascending: false }).limit(1),
    db.from("api_keys").select("prefix, name, revoked_at, last_used_at").eq("organization_id", id),
  ]);

  const prefixes = ((keys.data ?? []) as unknown as { prefix: string }[]).map((k) => k.prefix);
  const secEvents = prefixes.length
    ? await db.from("security_events").select("id, at, kind, path, detail").in("detail->>prefix", prefixes).order("at", { ascending: false }).limit(20)
    : { data: [] };

  // Dernières connexions des membres (API d'administration d'Auth, 30 membres au plus)
  const memberRows = (members.data ?? []) as { id: string; user_id: string | null; full_name: string; email: string; role: string; is_active: boolean; identity_verified_at: string | null; phone_verified_at: string | null }[];
  const signIns = new Map<string, string | null>();
  await Promise.all(
    memberRows.slice(0, 30).filter((m) => m.user_id).map(async (m) => {
      const { data } = await db.auth.admin.getUserById(m.user_id!);
      signIns.set(m.user_id!, data?.user?.last_sign_in_at ?? null);
    }),
  );
  const lastSignIn = [...signIns.values()].filter(Boolean).sort().at(-1) ?? null;
  const lastActivity = [events.data?.[0]?.created_at, lastInv.data?.[0]?.started_at, auditLogs.data?.[0]?.created_at, lastSignIn].filter(Boolean).sort().at(-1) ?? null;

  const ch = (channels.data ?? []) as { id: string; kind: string; value: string; label: string | null; status: string; verified_at: string | null }[];
  const verified = (k: string) => ch.some((c) => c.kind === k && c.status === "verified");
  const steps = [
    { label: "SIREN vérifié au registre", ok: !!org.registry_verified },
    { label: "Domaine prouvé", ok: verified("domain") },
    { label: "IBAN prouvé par la banque", ok: verified("iban") },
    { label: "Contacts confirmés", ok: verified("contact") },
    { label: "Dirigeant vérifié", ok: !!org.representative_verified },
  ];
  const motifs = can(staff.role, "sanctions.minor") ? await listTemplates("motif") : [];
  const allowedKinds = SANCTION_KINDS.filter((k) => can(staff.role, sanctionPermission(k, false)));
  const sanctionList = (sanctions.data ?? []) as { id: string; kind: SanctionKind; reason: string; created_at: string; expires_at: string | null; lifted_at: string | null }[];

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/reseau" className="text-[#1a56cf] hover:underline">← Réseau</Link></p>
      <PageTitle
        title={org.name}
        description="Dossier complet. Cette consultation est inscrite au journal de l'équipe."
        actions={<><Pill tone={org.certification_level >= 3 ? "green" : "blue"}>{LEVELS[org.certification_level]?.name ?? `Niveau ${org.certification_level}`}</Pill><OpsOrgActions orgId={id} role={staff.role} /></>}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Identité" id="identite">
          <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">SIREN</dt><dd className="font-mono">{org.siren ?? "—"}</dd>
            <dt className="text-slate-500">TVA</dt><dd className="font-mono">{org.vat_number ?? "—"}</dd>
            <dt className="text-slate-500">Domaines</dt><dd>{(org.email_domains ?? []).join(", ") || "—"}</dd>
            <dt className="text-slate-500">Type</dt><dd>{KIND_LABELS[org.kind] ?? org.kind}</dd>
            <dt className="text-slate-500">Agrément partenaire</dt><dd>{org.kind === "company" ? "—" : `${org.partner_status}${org.partner_registration ? ` (${org.partner_registration})` : ""}`}</dd>
            <dt className="text-slate-500">Inscription</dt><dd>{fmtDate(org.created_at)}</dd>
            <dt className="text-slate-500">Dernière activité</dt><dd>{fmtDate(lastActivity)}</dd>
            <dt className="text-slate-500">Identifiant</dt><dd className="font-mono text-xs">{org.id}</dd>
          </dl>
        </Panel>

        <Panel title="Niveau de contrôle" id="controle">
          <ol className="space-y-1 text-sm">
            {steps.map((s, i) => (
              <li key={s.label} className="flex items-center gap-2">
                <span aria-hidden="true" className={s.ok ? "text-emerald-600" : "text-slate-400"}>{s.ok ? "✔" : "○"}</span>
                <span>{i + 1}. {s.label}</span>
                <span className="sr-only">{s.ok ? " : fait" : " : à faire"}</span>
              </li>
            ))}
          </ol>
          <h3 className="mt-4 text-sm font-semibold text-[#0d2556]">Canaux vérifiés (métadonnées)</h3>
          <Table caption="Canaux de l'entreprise" head={["Type", "Valeur", "Libellé", "Statut", "Vérifié le"]} empty={!ch.length}>
            {ch.map((c) => (
              <tr key={c.id}>
                <Td>{CHANNEL_LABELS[c.kind] ?? c.kind}</Td>
                <Td mono>{channelValue(c.kind, c.value)}</Td>
                <Td>{c.label ?? "—"}</Td>
                <Td><Pill tone={c.status === "verified" ? "green" : "slate"}>{c.status}</Pill></Td>
                <Td>{fmtDate(c.verified_at)}</Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="Parrain et attestations" id="parrain">
          {org.kind !== "company" && <p className="mb-2 text-sm">Partenaire : <strong>{clients.count ?? 0}</strong> client(s) actif(s).</p>}
          <Table caption="Partenaires qui équipent ou attestent cette entreprise" head={["Partenaire", "Statut", "Attestations", "Depuis"]} empty={!sponsors.data?.length}>
            {((sponsors.data ?? []) as unknown as { partner_org_id: string; status: string; attest_identity: boolean; attest_iban: string | null; attest_iban_bank: string | null; via: string; created_at: string; organizations: { name: string; kind: string } | null }[]).map((s) => (
              <tr key={s.partner_org_id}>
                <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${s.partner_org_id}`}>{s.organizations?.name ?? "—"}</Link> <span className="text-xs text-slate-500">{KIND_LABELS[s.organizations?.kind ?? ""] ?? ""}</span></Td>
                <Td><Pill tone={s.status === "active" ? "green" : "slate"}>{s.status}</Pill></Td>
                <Td>{[s.attest_identity ? "identité + dirigeant" : null, s.attest_iban ? `IBAN ${ibanTail(s.attest_iban)}${s.attest_iban_bank ? ` (${s.attest_iban_bank})` : ""}` : null].filter(Boolean).join(", ") || "—"}</Td>
                <Td>{fmtDate(s.created_at)}</Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="Outils connectés" id="outils">
          <Table caption="Connecteurs de l'entreprise" head={["Outil", "Statut", "Dernière synchro", "Dernière erreur"]} empty={!integrations.data?.length}>
            {((integrations.data ?? []) as unknown as { id: string; provider: string; status: string; last_sync_at: string | null; last_error: string | null }[]).map((i) => (
              <tr key={i.id}>
                <Td>{i.provider}</Td>
                <Td><Pill tone={i.status === "active" ? "green" : i.status === "error" ? "red" : "slate"}>{i.status}</Pill></Td>
                <Td>{fmtDate(i.last_sync_at)}</Td>
                <Td className="max-w-xs text-xs text-slate-600">{i.last_error ? scrub(i.last_error, 140) : "—"}</Td>
              </tr>
            ))}
          </Table>
          <h3 className="mt-4 text-sm font-semibold text-[#0d2556]">Clés d&apos;API</h3>
          <ul className="mt-1 text-sm">
            {((keys.data ?? []) as unknown as { prefix: string; name: string; revoked_at: string | null; last_used_at: string | null }[]).map((k) => (
              <li key={k.prefix}><span className="font-mono text-xs">{k.prefix}…</span> {k.name} — {k.revoked_at ? "révoquée" : `utilisée le ${fmtDate(k.last_used_at)}`}</li>
            ))}
            {!keys.data?.length && <li className="text-slate-500">Aucune clé.</li>}
          </ul>
        </Panel>
      </div>

      <Panel title={`Membres (${memberRows.length})`} id="membres">
        <Table caption="Membres de l'entreprise par rôle" head={["Nom", "Adresse", "Rôle", "Identité", "Téléphone", "Dernière connexion", "État"]} empty={!memberRows.length}>
          {[...memberRows].sort((a, b) => Object.keys(ROLE_LABELS).indexOf(a.role) - Object.keys(ROLE_LABELS).indexOf(b.role)).map((m) => (
            <tr key={m.id}>
              <Td>{m.full_name}</Td>
              <Td mono>{maskEmail(m.email)}</Td>
              <Td>{ROLE_LABELS[m.role] ?? m.role}</Td>
              <Td>{m.identity_verified_at ? "vérifiée" : "—"}</Td>
              <Td>{m.phone_verified_at ? "vérifié" : "—"}</Td>
              <Td>{m.user_id ? fmtDate(signIns.get(m.user_id)) : "sans compte"}</Td>
              <Td>{m.is_active ? <Pill tone="green">actif</Pill> : <Pill>désactivé</Pill>}</Td>
            </tr>
          ))}
        </Table>
      </Panel>

      <OpsLevelHistoryPanel orgId={id} role={staff.role} />

      <Panel title="Sanctions" id="sanctions">
        <Table caption="Historique des sanctions" head={["Type", "Motif", "Posée le", "Fin", "État", ""]} empty={!sanctionList.length}>
          {sanctionList.map((s) => {
            const active = !s.lifted_at && (!s.expires_at || new Date(s.expires_at) > new Date());
            return (
              <tr key={s.id}>
                <Td><Pill tone={SANCTION_TONE[s.kind]}>{SANCTION_LABELS[s.kind]}</Pill></Td>
                <Td className="max-w-md">{s.reason}</Td>
                <Td>{fmtDate(s.created_at)}</Td>
                <Td>{s.expires_at ? fmtDate(s.expires_at) : "sans fin"}</Td>
                <Td>{s.lifted_at ? `levée le ${fmtDate(s.lifted_at)}` : active ? <Pill tone="red">active</Pill> : "expirée"}</Td>
                <Td>
                  {active && can(staff.role, liftPermission(s.kind)) && (
                    <StaffForm action={removeSanction} submit="Lever" tone="secondary" confirm="Lever cette sanction ?">
                      <input type="hidden" name="id" value={s.id} />
                      <label className="sr-only" htmlFor={`note-${s.id}`}>Note de levée</label>
                      <input id={`note-${s.id}`} name="note" placeholder="Note (facultatif)" className={`${inputCls} w-48`} />
                    </StaffForm>
                  )}
                </Td>
              </tr>
            );
          })}
        </Table>

        {allowedKinds.length > 0 && (
          <div className="mt-6 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-[#0d2556]">Ajouter une sanction</h3>
            <p className="mt-1 text-xs text-slate-600">
              Le motif est communiqué à l&apos;entreprise. Suspension et bannissement demandent un nouveau code TOTP ; un bannissement sans date de fin demande en plus la validation d&apos;une autre personne de l&apos;équipe.
            </p>
            <StaffForm action={addSanction} submit="Appliquer la sanction" tone="danger" className="mt-3" confirm="Appliquer cette sanction à l'entreprise ?">
              <input type="hidden" name="organization_id" value={id} />
              <div className="flex flex-wrap gap-3">
                <div>
                  <label htmlFor="kind" className={labelCls}>Type</label>
                  <select id="kind" name="kind" required className={inputCls}>
                    {allowedKinds.map((k) => <option key={k} value={k}>{SANCTION_LABELS[k]}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="expires_at" className={labelCls}>Fin (facultatif)</label>
                  <input id="expires_at" name="expires_at" type="datetime-local" className={inputCls} />
                </div>
              </div>
              <div className="mt-3"><TemplatePicker templates={motifs} targetId="reason" kindTargetId="kind" label="Partir d'un motif type" /></div>
              <label htmlFor="reason" className={`${labelCls} mt-3`}>Motif</label>
              <textarea id="reason" name="reason" required minLength={10} maxLength={2000} rows={3} className={`${inputCls} h-auto w-full py-2`} />
            </StaffForm>
          </div>
        )}
      </Panel>

      <Panel title="Signalements ouverts" id="flags" actions={can(staff.role, "moderation.read") ? <Link className="text-sm font-semibold text-[#1a56cf] hover:underline" href="/admin/moderation">File de modération</Link> : null}>
        <Table caption="Signalements de modération ouverts pour cette entreprise" head={["Gravité", "Signalement", "Règle", "Date"]} empty={!flags.data?.length}>
          {((flags.data ?? []) as unknown as { id: string; rule: string; severity: string; title: string; created_at: string }[]).map((f) => (
            <tr key={f.id}><Td><Severity value={f.severity} /></Td><Td>{f.title}</Td><Td>{ruleLabel(f.rule)}</Td><Td>{fmtDate(f.created_at)}</Td></tr>
          ))}
        </Table>
      </Panel>

      {can(staff.role, "moderation.read") && <CommunityReportsPanel orgId={id} />}

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Journal d'audit récent" id="audit">
          <Table caption="20 dernières entrées du journal d'audit (types et dates seulement)" head={["Date", "Action", "Auteur", "Objet"]} empty={!auditLogs.data?.length}>
            {((auditLogs.data ?? []) as unknown as { id: number; action: string; actor_kind: string; entity_type: string | null; created_at: string }[]).map((a) => (
              <tr key={a.id}><Td className="whitespace-nowrap">{fmtDate(a.created_at)}</Td><Td mono>{a.action}</Td><Td>{a.actor_kind}</Td><Td>{a.entity_type ?? "—"}</Td></tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Événements récents" id="events">
          <Table caption="20 derniers événements (types et dates seulement)" head={["Date", "Type", "Module", "Statut"]} empty={!events.data?.length}>
            {((events.data ?? []) as unknown as { id: string; type: string; source_module: string; status: string; created_at: string }[]).map((e) => (
              <tr key={e.id}><Td className="whitespace-nowrap">{fmtDate(e.created_at)}</Td><Td mono>{e.type}</Td><Td>{e.source_module}</Td><Td><Pill tone={e.status === "failed" ? "red" : e.status === "processed" ? "green" : "slate"}>{e.status}</Pill></Td></tr>
            ))}
          </Table>
        </Panel>
      </div>

      <Panel title="Événements de sécurité liés à ses clés d'API" id="securite">
        <Table caption="Événements de sécurité liés aux clés d'API de l'entreprise" head={["Date", "Type", "Chemin", "Préfixe de clé"]} empty={!secEvents.data?.length}>
          {((secEvents.data ?? []) as unknown as { id: number; at: string; kind: string; path: string | null; detail: { prefix?: string } }[]).map((e) => (
            <tr key={e.id}><Td className="whitespace-nowrap">{fmtDate(e.at)}</Td><Td>{e.kind}</Td><Td mono>{e.path ?? "—"}</Td><Td mono>{e.detail?.prefix ?? "—"}</Td></tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

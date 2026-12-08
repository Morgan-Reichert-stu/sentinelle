import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, pageOf, PAGE_SIZE, nowMs } from "@/core/staff/db";
import { SANCTION_LABELS, type SanctionKind } from "@/core/staff/permissions";
import { APPEAL_STATUS_LABELS } from "@/core/moderation/appeals";
import { PageTitle, Pill, Tabs, Table, Td, Pager, SANCTION_TONE, qs, sp } from "../_ui/ui";

export const metadata = { title: "Appels des sanctions" };

const STATUSES = ["pending", "upheld", "overturned", "partially"] as const;

type Row = {
  id: string;
  organization_id: string;
  status: string;
  message: string;
  created_at: string;
  decided_at: string | null;
  organizations: { name: string } | null;
  org_sanctions: { kind: SanctionKind; created_at: string } | null;
};

export default async function AppealsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("moderation.read", "/admin/appels");
  const params = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp(params.status)) ? sp(params.status) : "pending";
  const page = pageOf(params.p);
  const db = staffDb();
  const head = { count: "exact" as const, head: true };
  const [list, ...counts] = await Promise.all([
    db
      .from("sanction_appeals")
      .select("id, organization_id, status, message, created_at, decided_at, organizations(name), org_sanctions(kind, created_at)")
      .eq("status", status)
      .order("created_at", { ascending: status === "pending" })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    ...STATUSES.map((s) => db.from("sanction_appeals").select("id", head).eq("status", s)),
  ]);
  const rows = ((list.data ?? []) as unknown as Row[]).slice(0, PAGE_SIZE);
  const hasNext = (list.data?.length ?? 0) > PAGE_SIZE;

  return (
    <>
      <PageTitle
        title="Appels des sanctions"
        description="Contestations déposées par les entreprises sanctionnées. Un appel est tranché par un administrateur qui n'a pas posé la sanction."
        help="Maintenir garde la sanction ; annuler la lève ; alléger la remplace par une sanction moins lourde ou plus courte. La réponse est envoyée à l'entreprise sans citer la personne de l'équipe."
      />
      <Tabs
        current={status}
        items={STATUSES.map((s, i) => ({ key: s, label: APPEAL_STATUS_LABELS[s], href: qs("/admin/appels", { status: s }), count: counts[i].count ?? 0 }))}
      />
      <Table caption={`Appels : ${APPEAL_STATUS_LABELS[status]}`} head={["Entreprise", "Sanction contestée", "Demande", "Déposé le", status === "pending" ? "Attente" : "Tranché le"]} empty={!rows.length}>
        {rows.map((a) => {
          const days = Math.floor((nowMs() - new Date(a.created_at).getTime()) / 86_400_000);
          return (
            <tr key={a.id}>
              <Td>
                <Link href={`/admin/appels/${a.id}`} className="font-medium text-[#1a56cf] hover:underline">{a.organizations?.name ?? "Entreprise"}</Link>
              </Td>
              <Td>{a.org_sanctions ? <Pill tone={SANCTION_TONE[a.org_sanctions.kind]}>{SANCTION_LABELS[a.org_sanctions.kind]}</Pill> : "—"}</Td>
              <Td className="max-w-md text-slate-700">{a.message.length > 160 ? `${a.message.slice(0, 160)}…` : a.message}</Td>
              <Td className="whitespace-nowrap">{fmtDate(a.created_at)}</Td>
              <Td className="whitespace-nowrap">
                {status === "pending" ? <Pill tone={days >= 7 ? "red" : days >= 3 ? "amber" : "slate"}>{days} j</Pill> : fmtDate(a.decided_at)}
              </Td>
            </tr>
          );
        })}
      </Table>
      <Pager page={page} hasNext={hasNext} href={(p) => qs("/admin/appels", { status, p })} />
    </>
  );
}

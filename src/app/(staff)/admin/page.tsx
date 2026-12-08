import Link from "next/link";
import { requireStaff, type Staff } from "@/core/staff/staff";
import { can, type StaffPermission } from "@/core/staff/permissions";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { LEVELS } from "@/core/network/levels";
import { daySeries, loadSeries } from "@/core/activity/stats";
import { ButtonLink, PageTitle, Panel, Pill, StatStrip, Table, Td, ListHeader } from "./_ui/ui";

export const metadata = { title: "Tableau de bord" };

type Task = { label: string; detail: string; count: number; href: string; space: string; tone: "red" | "amber" | "blue" | "slate"; permission: StaffPermission };

/** Compte des lignes ; 0 si la table n'existe pas encore (migration pas encore appliquée). */
async function count(q: PromiseLike<{ count: number | null; error: unknown }>): Promise<number> {
  const r = await q;
  return r.error ? 0 : (r.count ?? 0);
}

async function tasks(staff: Staff): Promise<Task[]> {
  const db = staffDb();
  const now = new Date().toISOString();
  const head = { count: "exact" as const, head: true };
  const [partners, flagsHigh, flagsOther, bugs, pending, ticketsNew, ticketsLate, appeals, privacy] = await Promise.all([
    count(db.from("organizations").select("id", head).neq("kind", "company").in("partner_status", ["pending", "info_requested"])),
    count(db.from("moderation_flags").select("id", head).eq("status", "open").eq("severity", "high")),
    count(db.from("moderation_flags").select("id", head).eq("status", "open").neq("severity", "high")),
    count(db.from("bug_reports").select("id", head).eq("status", "new")),
    count(db.from("staff_pending_actions").select("id", head).eq("status", "pending").gt("expires_at", now)),
    count(db.from("support_tickets").select("id", head).eq("status", "new").is("deleted_at", null)),
    count(db.from("support_tickets").select("id", head).in("status", ["new", "open"]).lt("due_at", now).is("deleted_at", null)),
    count(db.from("sanction_appeals").select("id", head).eq("status", "pending")),
    count(db.from("privacy_requests").select("id", head).in("status", ["received", "in_progress"])),
  ]);
  const all: Task[] = [
    { label: "Tickets en retard sur l'échéance", detail: "Demandes de clients dont l'échéance est dépassée", count: ticketsLate, href: "/admin/tickets?vue=retard", space: "Assistance", tone: "red", permission: "tickets.read" },
    { label: "Signalements graves", detail: "Fraude possible ou usurpation : à examiner en priorité", count: flagsHigh, href: "/admin/moderation?severity=high", space: "Modération", tone: "red", permission: "moderation.read" },
    { label: "Doubles validations", detail: "Actions lourdes qui attendent un second membre", count: pending, href: "/admin/validations", space: "Administration", tone: "amber", permission: "pending.approve" },
    { label: "Partenaires à agréer", detail: "Banques, cabinets, assureurs à vérifier dans les registres", count: partners, href: "/admin/partenaires", space: "Réseau", tone: "amber", permission: "partners.review" },
    { label: "Appels de sanctions", detail: "Contestations à trancher par un autre membre que l'auteur", count: appeals, href: "/admin/appels", space: "Modération", tone: "amber", permission: "moderation.read" },
    { label: "Demandes RGPD en cours", detail: "Délai légal d'un mois à tenir", count: privacy, href: "/admin/rgpd", space: "Conformité", tone: "amber", permission: "privacy.requests" },
    { label: "Nouveaux tickets", detail: "Demandes pas encore prises en charge", count: ticketsNew, href: "/admin/tickets?statut=new", space: "Assistance", tone: "blue", permission: "tickets.read" },
    { label: "Autres signalements ouverts", detail: "Gravité moyenne ou faible", count: flagsOther, href: "/admin/moderation", space: "Modération", tone: "slate", permission: "moderation.read" },
    { label: "Nouveaux bugs", detail: "Signalés par les utilisateurs, à trier", count: bugs, href: "/admin/bugs", space: "Exploitation", tone: "blue", permission: "bugs.read" },
  ];
  return all.filter((t) => can(staff.role, t.permission));
}

export default async function AdminHome() {
  const staff = await requireStaff("overview.read", "/admin");
  const db = staffDb();
  const since7 = new Date(nowMs() - 7 * 86_400_000).toISOString();

  const [list, series, levels, recent, sec7] = await Promise.all([
    tasks(staff),
    can(staff.role, "activity.read") ? loadSeries(30) : Promise.resolve([]),
    db.rpc("staff_levels"),
    can(staff.role, "staff_audit.read")
      ? db.from("staff_audit").select("id, at, action, target_type").order("at", { ascending: false }).limit(10)
      : db.from("audit_logs").select("id, created_at, action, entity_type, organizations(name)").order("created_at", { ascending: false }).limit(10),
    db.from("security_events").select("id", { count: "exact", head: true }).gt("at", since7),
  ]);

  const views = daySeries(series, 30, (m) => m.startsWith("view:") && m !== "view:robots");
  const logins = daySeries(series, 30, (m) => m === "login");
  const orgs = daySeries(series, 30, (m) => m.startsWith("org:"));
  const sec = daySeries(series, 30, (m) => m === "security");
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const last7 = (a: number[]) => sum(a.slice(-7));
  const fmt = (n: number) => n.toLocaleString("fr-FR");
  const byLevel = new Map<number, number>(((levels.data ?? []) as unknown as { certification_level: number; n: number }[]).map((r) => [r.certification_level, Number(r.n)]));
  const totalOrgs = [...byLevel.values()].reduce((a, b) => a + b, 0);
  const open = list.filter((t) => t.count > 0);
  const today = new Date().toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

  return (
    <>
      <PageTitle
        title="Tableau de bord"
        description="Ce qui attend une décision de l'équipe, la fréquentation de la plateforme et les dernières actions. Chiffres en direct, sans donnée personnelle."
        actions={can(staff.role, "activity.read") ? <ButtonLink href="/admin/activite">Statistiques détaillées</ButtonLink> : null}
      />

      {can(staff.role, "activity.read") && (
        <StatStrip
          title="Activité de la plateforme"
          subtitle={`30 derniers jours · mis à jour le ${today}`}
          items={[
            { label: "Pages vues", value: fmt(sum(views)), series: views, trend: `+ ${fmt(last7(views))} sur 7 jours`, hint: "Hors robots et moteurs de recherche" },
            { label: "Connexions", value: fmt(sum(logins)), series: logins, trend: `+ ${fmt(last7(logins))} sur 7 jours`, hint: "Entreprises, partenaires et équipe" },
            { label: "Nouveaux espaces", value: fmt(sum(orgs)), series: orgs, bars: true, trend: `+ ${fmt(last7(orgs))} sur 7 jours`, hint: "Entreprises inscrites et partenaires candidats" },
            { label: "Événements de sécurité", value: fmt(sum(sec)), series: sec, bars: true, hint: `${fmt(sec7.count ?? 0)} sur 7 jours (pièges, robots, bannissements)` },
          ]}
        />
      )}

      <ListHeader title={`À traiter · ${open.reduce((a, t) => a + t.count, 0)} élément(s)`} />
      <div className="mb-8">
        <Table caption="Tâches en attente d'une décision, par ordre de priorité" head={["Tâche", "Nombre", "Espace", ""]} empty={open.length === 0}>
          {open.map((t) => (
            <tr key={t.label}>
              <Td>
                <Link href={t.href} className="font-medium text-[#1a56cf] underline underline-offset-4">{t.label}</Link>
                <span className="mt-0.5 block text-xs text-slate-500">{t.detail}</span>
              </Td>
              <Td><Pill tone={t.tone}>{t.count}</Pill></Td>
              <Td className="text-slate-600">{t.space}</Td>
              <Td className="w-28 text-right"><Link href={t.href} className="text-sm font-medium text-[#1a56cf] hover:underline">Ouvrir ›</Link></Td>
            </tr>
          ))}
        </Table>
        {open.length === 0 && <p className="mt-2 text-sm text-slate-600">Rien n&apos;attend de décision de votre part. Les nouvelles tâches apparaîtront ici.</p>}
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_1.4fr]">
        <Panel title={`Entreprises par niveau · ${totalOrgs}`} description="Niveau de certification des espaces du réseau." id="levels">
          <Table caption="Nombre d'entreprises par niveau de certification" head={["Niveau", "Signification", "Entreprises"]}>
            {LEVELS.map((l) => (
              <tr key={l.level}>
                <Td className="whitespace-nowrap font-medium">{l.short}</Td>
                <Td className="text-slate-600">{l.name}</Td>
                <Td>{byLevel.get(l.level) ?? 0}</Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel
          title={can(staff.role, "staff_audit.read") ? "Dernières actions de l'équipe" : "Dernières actions dans les espaces clients"}
          description={can(staff.role, "staff_audit.read") ? "Extrait du journal de l'équipe (ajout seul)." : "Extrait de l'audit des entreprises."}
          id="recent"
          actions={<ButtonLink href={can(staff.role, "staff_audit.read") ? "/admin/logs?tab=equipe" : "/admin/logs?tab=audit"}>Tout le journal</ButtonLink>}
        >
          <Table caption="Dernières actions" head={["Date", "Action", "Objet"]} empty={!recent.data?.length}>
            {((recent.data ?? []) as unknown as { id: number; at?: string; created_at?: string; action: string; target_type?: string | null; entity_type?: string | null; organizations?: { name: string } | null }[]).map((r) => (
              <tr key={r.id}>
                <Td className="whitespace-nowrap text-slate-600">{fmtDate(r.at ?? r.created_at)}</Td>
                <Td mono>{r.action}</Td>
                <Td className="text-slate-600">{r.organizations?.name ?? r.target_type ?? r.entity_type ?? "—"}</Td>
              </tr>
            ))}
          </Table>
        </Panel>
      </div>
    </>
  );
}

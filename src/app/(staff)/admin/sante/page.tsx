import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { PageTitle, Panel, Stat, Table, Td, Pill } from "../_ui/ui";

export const metadata = { title: "Santé du système" };

/** Santé : base joignable, tâches planifiées, analyses bloquées, événements de sécurité par heure, bannissements. */
export default async function HealthPage() {
  await requireStaff("health.read", "/admin/sante");
  const db = staffDb();
  const t0 = nowMs();
  const ping = await db.from("feature_flags").select("key", { count: "exact", head: true });
  const latency = nowMs() - t0;
  const stuckSince = new Date(nowMs() - 2 * 60_000).toISOString();
  const now = new Date().toISOString();
  const head = { count: "exact" as const, head: true };

  const [pending, processing, failed, cron, hourly, bans] = await Promise.all([
    db.from("events").select("id", head).eq("status", "pending").lt("created_at", stuckSince),
    db.from("events").select("id", head).eq("status", "processing").lt("created_at", new Date(nowMs() - 10 * 60_000).toISOString()),
    db.from("events").select("id", head).eq("status", "failed").gt("created_at", new Date(nowMs() - 86_400_000).toISOString()),
    db.rpc("staff_cron_runs"),
    db.rpc("staff_security_hourly"),
    db.from("security_bans").select("ip_hash", head).gt("until", now),
  ]);

  // Événements de sécurité par heure (24 h), toutes catégories
  const perHour = new Map<string, number>();
  for (const r of (hourly.data ?? []) as { hour: string; kind: string; n: number }[]) perHour.set(r.hour, (perHour.get(r.hour) ?? 0) + Number(r.n));
  const hours = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(nowMs() - (23 - i) * 3_600_000);
    d.setMinutes(0, 0, 0);
    const key = [...perHour.keys()].find((k) => new Date(k).getTime() === d.getTime());
    return { label: d.toLocaleTimeString("fr-FR", { hour: "2-digit", timeZone: "Europe/Paris" }), n: key ? perHour.get(key)! : 0 };
  });
  const max = Math.max(1, ...hours.map((h) => h.n));

  return (
    <>
      <PageTitle title="Santé du système" description="État au moment du chargement de la page." />
      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Base de données" value={ping.error ? "Injoignable" : "Joignable"} hint={ping.error ? ping.error.message : `${latency} ms`} tone={ping.error ? "red" : "green"} />
        <Stat label="Analyses en attente" value={pending.count ?? 0} hint="depuis plus de 2 min" tone={(pending.count ?? 0) > 0 ? "amber" : "slate"} />
        <Stat label="Analyses bloquées" value={processing.count ?? 0} hint="en cours depuis plus de 10 min" tone={(processing.count ?? 0) > 0 ? "amber" : "slate"} />
        <Stat label="Analyses en échec" value={failed.count ?? 0} hint="24 dernières heures" tone={(failed.count ?? 0) > 0 ? "red" : "slate"} />
        <Stat label="Réseaux bannis" value={bans.count ?? 0} hint="en ce moment" />
        <Stat label="Événements de sécurité" value={hours.reduce((a, h) => a + h.n, 0)} hint="24 dernières heures" />
      </dl>

      <Panel title="Événements de sécurité par heure (24 h)" id="hourly">
        <figure>
          <div className="flex h-40 items-end gap-1" aria-hidden="true">
            {hours.map((h, i) => (
              <div key={i} className="flex flex-1 flex-col items-center justify-end">
                <div className="w-full rounded-t bg-[#1a56cf]" style={{ height: `${(h.n / max) * 100}%`, minHeight: h.n ? 2 : 0 }} title={`${h.label} : ${h.n}`} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-1 text-[10px] text-slate-500" aria-hidden="true">
            {hours.map((h, i) => <span key={i} className="flex-1 text-center">{i % 3 === 0 ? h.label : ""}</span>)}
          </div>
          <figcaption className="sr-only">
            Événements de sécurité par heure : {hours.map((h) => `${h.label} ${h.n}`).join(", ")}.
          </figcaption>
        </figure>
      </Panel>

      <Panel title="Dernières exécutions des tâches planifiées (base)" id="cron">
        <Table caption="Dernières exécutions pg_cron" head={["Tâche", "Statut", "Début", "Fin", "Message"]} empty={!cron.data?.length}>
          {((cron.data ?? []) as { jobname: string; status: string; start_time: string; end_time: string | null; message: string | null }[]).map((c, i) => (
            <tr key={i}>
              <Td mono>{c.jobname}</Td>
              <Td><Pill tone={c.status === "succeeded" ? "green" : c.status === "failed" ? "red" : "slate"}>{c.status}</Pill></Td>
              <Td>{fmtDate(c.start_time)}</Td>
              <Td>{fmtDate(c.end_time)}</Td>
              <Td className="max-w-md text-xs">{c.message ?? "—"}</Td>
            </tr>
          ))}
        </Table>
        <p className="mt-2 text-xs text-slate-500">Les tâches Vercel Cron (reprise des analyses, liste noire, robots de modération) ne sont pas enregistrées ici : voir le tableau de bord Vercel.</p>
      </Panel>
    </>
  );
}

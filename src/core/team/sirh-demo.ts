import "server-only";
import { demoSirh, type DemoSirhEvent } from "@/core/integrations/connectors/demo-sirh";
import { ingest, type IngestResult } from "@/core/integrations/ingest";
import { pivotRecord } from "@/core/integrations/pivot";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * SYNCHRONISATION RH DE DÉMONSTRATION — rejoue ce qu'enverrait un logiciel RH :
 * une arrivée, une mise à jour de poste, un congé et un déplacement.
 * Chaque événement passe par le VRAI chemin : connecteur `demo-sirh` -> pivot -> ingestion.
 * Identifiants externes stables : relancer la synchro ne crée pas de doublon.
 */
export async function runDemoSirhSync(organizationId: string, emailDomain: string) {
  const db = createAdminClient();
  const { data: members } = await db
    .from("organization_members")
    .select("full_name, email, role, job_title")
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .order("created_at");
  const M = members ?? [];
  // Par ordre de préférence : le premier rôle trouvé l'emporte
  const byRole = (...roles: string[]) => roles.map((r) => M.find((m) => m.role === r)).find(Boolean);
  const manager = byRole("accountant", "admin", "owner");
  const absentee = byRole("manager") ?? byRole("accountant");
  const traveler = byRole("admin", "manager");
  const updated = byRole("employee");

  const day = (offset: number, h: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    d.setHours(h, 0, 0, 0);
    return d.toISOString();
  };
  const split = (full: string) => {
    const [first, ...rest] = full.split(" ");
    return { first_name: first, last_name: rest.join(" ") };
  };
  const nextMonday = ((8 - new Date().getDay()) % 7) || 7;

  const events: DemoSirhEvent[] = [
    {
      event: "employee.hired",
      employee: { id: "rh-1042", first_name: "Nora", last_name: "Benoit", work_email: `nora.benoit@${emailDomain}`, job_title: "Assistante comptable", manager_email: manager?.email },
    },
  ];
  if (updated)
    events.push({
      event: "employee.updated",
      employee: { id: `rh-${updated.email}`, ...split(updated.full_name), work_email: updated.email, job_title: `${updated.job_title ?? "Collaborateur"} (référent fournisseurs)` },
    });
  if (absentee)
    events.push({
      event: "leave.approved",
      leave: { id: "rh-conge-2207", employee_email: absentee.email, kind: "conges", label: "Congés payés", from: day(nextMonday, 0), to: day(nextMonday + 4, 23) },
    });
  if (traveler)
    events.push({
      event: "leave.approved",
      leave: { id: "rh-depl-3310", employee_email: traveler.email, kind: "deplacement", label: "Déplacement : salon professionnel", from: day(2, 7), to: day(3, 21), place: "Milan", country_code: "IT" },
    });

  const connector = demoSirh;
  const results: IngestResult[] = [];
  for (const raw of events) {
    const parsed = pivotRecord.safeParse(connector.toPivot(raw));
    if (parsed.success) results.push(await ingest(organizationId, connector.id, parsed.data));
  }
  return {
    received: events.length,
    created: results.filter((r) => r.status === "created").length,
    unchanged: results.filter((r) => r.status === "duplicate").length,
  };
}

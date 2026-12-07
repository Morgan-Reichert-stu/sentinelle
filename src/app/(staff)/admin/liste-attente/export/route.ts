import { logStaff, staffOrError } from "@/core/staff/staff";
import { waitlist, waitlistCsv } from "@/core/staff/partners";

export const dynamic = "force-dynamic";

/** Export CSV de la liste d'attente, regroupé par partenaire déclaré (prospection des partenaires). Journalisé. */
export async function GET() {
  const g = await staffOrError("waitlist.read");
  if ("error" in g) return new Response("Introuvable", { status: 404 });
  const { rows, error } = await waitlist(10_000);
  if (error) return new Response("Lecture impossible", { status: 500 });
  await logStaff("waitlist.exported", { type: "waitlist", id: null }, { rows: rows.length }, g.staff.userId);
  return new Response(waitlistCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="sentinelle-liste-attente-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}

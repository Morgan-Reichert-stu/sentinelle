"use server";

import { revalidatePath } from "next/cache";
import { runStaffAction, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { isUuid } from "@/core/staff/db";
import { decidePartnerApplication, type PartnerDecision } from "@/core/staff/partners";

/** Agrément des partenaires : approuver (code TOTP frais), refuser (motif), demander une information. */
export async function decidePartner(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  const raw = String(form.get("decision") ?? "");
  const decision: PartnerDecision | null = raw === "approve" || raw === "reject" || raw === "info" ? raw : null;
  if (!decision) return { ok: false, message: "Décision inconnue." };
  return runStaffAction(form, { permission: "partners.review", stepUp: decision === "approve" }, async (staff) => {
    const id = String(form.get("id") ?? "");
    if (!isUuid(id)) throw new StaffError("Candidature inconnue.");
    const message = await decidePartnerApplication(staff, id, decision, String(form.get("note") ?? ""));
    revalidatePath("/admin/partenaires");
    return message;
  });
}

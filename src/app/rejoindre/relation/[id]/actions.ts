"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { decidePendingRelationship } from "@/core/network/invitations";

/** L'invitant confirme ou refuse l'entreprise qui a accepté une invitation sans SIREN. */
export async function decideRelationship(form: FormData) {
  const session = await requirePermission("network.invite");
  const id = z.uuid().safeParse(form.get("id"));
  const decision = z.enum(["confirm", "refuse"]).safeParse(form.get("decision"));
  if (!id.success || !decision.success) redirect("/a-traiter");
  const r = await decidePendingRelationship(id.data, session.organization.id, session.userId, decision.data);
  revalidatePath("/", "layout");
  redirect(`/rejoindre/relation/${id.data}?r=${"error" in r ? "deja" : decision.data}`);
}

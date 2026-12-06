import { Clock, Phone, Send } from "lucide-react";
import { requestPartnerVerification } from "@/app/(app)/alerts/actions";
import { verificationTargetForAlert } from "@/core/network/verification";
import { createClient } from "@/lib/supabase/server";
import { simSwapCheck } from "@/core/lookups/sim-swap";

/**
 * BARRE D'ACTION MOBILE d'une alerte : l'action principale collée en bas de l'écran,
 * à portée de pouce, au-dessus de la barre d'onglets. Sur ordinateur, elle est masquée
 * (les mêmes actions sont dans le panneau d'analyse).
 */
export async function AlertActionBar({ alertId, returnTo }: { alertId: string; returnTo: string }) {
  const supabase = await createClient();
  const { data: alert } = await supabase.from("alerts").select("status, callback_contact_id, contacts(full_name, phone)").eq("id", alertId).maybeSingle();
  if (!alert || alert.status !== "open") return null;
  const contact = alert.contacts as unknown as { full_name: string; phone: string | null } | null;
  const target = await verificationTargetForAlert(alertId);
  const { data: pending } = await supabase.from("verification_requests").select("id").eq("alert_id", alertId).eq("status", "pending").limit(1).maybeSingle();
  // Tiers hors réseau avec un contact de confiance : confirmation sans compte (lien à usage unique).
  const guest = target.kind === "not_member" ? target.guest : null;
  const canAsk = (target.kind === "member" || !!guest) && !pending;
  if (!canAsk && !contact?.phone && !pending) return null;
  // Numéro de rappel détourné ? (carte SIM changée récemment)
  const sim = await simSwapCheck(contact?.phone);
  const swapped = sim?.kind === "recent_swap";

  return (
    <div
      className="fixed inset-x-0 z-30 border-t border-slate-200 bg-white/95 px-3 pt-3 backdrop-blur md:hidden"
      style={{ bottom: "calc(4.6rem + env(safe-area-inset-bottom))", paddingBottom: "0.75rem" }}
    >
      {swapped && (
        <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          ⚠ La carte SIM du numéro de {contact?.full_name} a changé il y a {sim.days} jour{sim.days > 1 ? "s" : ""} : ne vous fiez pas à ce rappel.
        </p>
      )}
      <div className="flex gap-2">
        {canAsk && (
          <form action={requestPartnerVerification} className="min-w-0 flex-1">
            <input type="hidden" name="alertId" value={alertId} />
            <input type="hidden" name="returnTo" value={returnTo} />
            {guest && <input type="hidden" name="channel" value={guest.channels[0].channel} />}
            <button className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-3 text-sm font-semibold text-white active:scale-[0.98]">
              <Send className="h-4 w-4 shrink-0" />{" "}
              <span className="truncate">
                Demander à {target.kind === "member" ? target.orgName : `${guest?.contactName} ${guest?.channels[0].channel === "sms" ? "par SMS" : "par mail"}`}
              </span>
            </button>
          </form>
        )}
        {pending && (
          <span className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-50 px-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200">
            <Clock className="h-4 w-4 animate-pulse" /> Réponse en attente
          </span>
        )}
        {contact?.phone && (
          <a
            href={`tel:${contact.phone.replace(/\s/g, "")}`}
            className={`flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold active:scale-[0.98] ${swapped ? "bg-white text-red-700 ring-1 ring-red-300" : canAsk || pending ? "bg-white text-slate-800 ring-1 ring-slate-300" : "flex-1 bg-brand-600 text-white"}`}
            aria-label={`Appeler ${contact.full_name} au ${contact.phone}`}
          >
            <Phone className="h-4 w-4" /> {canAsk || pending ? "Appeler" : `Appeler ${contact.full_name}`}
          </a>
        )}
      </div>
    </div>
  );
}

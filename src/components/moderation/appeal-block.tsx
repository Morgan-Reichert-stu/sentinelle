import { Scale } from "lucide-react";
import { appealState, APPEAL_STATUS_LABELS } from "@/core/moderation/appeals";
import { AppealForm } from "./appeal-form";

/**
 * Bloc « Faire appel » (serveur) : affiché sur /compte-suspendu, /lecture-seule et dans Mon entreprise quand une
 * sanction est active. Montre l'appel en cours ou la dernière réponse, sinon le formulaire (dirigeant ou administrateur).
 */
export async function AppealBlock() {
  const st = await appealState();
  if (!st?.sanction) return null;
  const fmt = (d: string) => new Date(d).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });

  let content: React.ReactNode;
  if (st.pending) {
    content = (
      <p className="text-sm text-slate-700">
        Votre appel du {fmt(st.pending.created_at)} est en cours d&apos;examen par l&apos;équipe Sentinelle. Vous recevrez la réponse par mail.
      </p>
    );
  } else if (st.decided) {
    content = (
      <div className="text-sm text-slate-700">
        <p><span className="font-semibold">{APPEAL_STATUS_LABELS[st.decided.status]}</span>{st.decided.decided_at && <> le {fmt(st.decided.decided_at)}</>}.</p>
        {st.decided.decision_note && <p className="mt-1 whitespace-pre-line">Réponse de l&apos;équipe : {st.decided.decision_note}</p>}
        <p className="mt-2 text-xs text-slate-500">Cette décision a déjà fait l&apos;objet d&apos;un appel. Pour un élément nouveau, contactez l&apos;équipe Sentinelle.</p>
      </div>
    );
  } else if (!st.allowed) {
    content = <p className="text-sm text-slate-700">Seul le dirigeant ou un administrateur de votre entreprise peut faire appel de cette décision.</p>;
  } else {
    content = <AppealForm />;
  }

  return (
    <section aria-labelledby="appel-titre" className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-left">
      <h2 id="appel-titre" className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <Scale aria-hidden className="h-4 w-4 text-slate-500" /> Faire appel de cette décision
      </h2>
      <p className="mb-3 mt-1 text-xs text-slate-500">Motif communiqué : {st.sanction.reason}</p>
      {content}
    </section>
  );
}

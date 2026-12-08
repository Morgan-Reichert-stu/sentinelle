import Link from "next/link";
import { MessageSquareHeart } from "lucide-react";
import type { Session } from "@/core/auth/session";
import { pendingSurveysFor } from "@/core/community/surveys";

/**
 * Encart « Votre avis compte » (composant serveur), posé dans le layout de la console à côté des annonces.
 * N'apparaît que si une consultation ouverte vise le public de la personne (entreprises ou partenaires)
 * et qu'elle n'y a pas encore répondu. Une ligne, un lien : rien ne bloque la console.
 */
export async function SurveyPrompt({ session }: { session: Session }) {
  const list = await pendingSurveysFor(session).catch(() => []);
  const first = list[0];
  if (!first) return null;
  const n = first.questions.length;
  return (
    <section aria-label="Consultation de l'équipe Sentinelle" className="px-2 pt-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-[#1a56cf]/25 bg-white px-4 py-2.5 text-sm text-[#0d2556]">
        <MessageSquareHeart aria-hidden className="h-5 w-5 shrink-0 text-[#1a56cf]" />
        <p className="min-w-0 flex-1">
          <span className="font-semibold">Votre avis compte : </span>
          {first.title}
          <span className="text-slate-600"> · {n} question{n > 1 ? "s" : ""}{first.anonymous ? ", réponses anonymes" : ""}{list.length > 1 ? ` · et ${list.length - 1} autre${list.length > 2 ? "s" : ""} consultation${list.length > 2 ? "s" : ""}` : ""}</span>
        </p>
        <Link
          href={`/consultations/${first.id}`}
          className="inline-flex min-h-9 items-center rounded-md bg-[#1a56cf] px-3 font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
        >
          Répondre<span className="sr-only"> à la consultation « {first.title} »</span>
        </Link>
      </div>
    </section>
  );
}

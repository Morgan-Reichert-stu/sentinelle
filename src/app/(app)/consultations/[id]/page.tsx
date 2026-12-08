import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { isLive, surveyForRespondent } from "@/core/community/surveys";
import { SurveyForm } from "./survey-form";

export const metadata: Metadata = { title: "Consultation" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Réponse à une consultation de l'équipe Sentinelle (encart « Votre avis compte »). */
export default async function SurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const session = await getSession();
  const found = await surveyForRespondent(session, id);
  if (!found) notFound();
  const { survey, answered } = found;
  const live = isLive(survey);
  const closes = survey.closes_at ? new Date(survey.closes_at).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" }) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-6 xl:px-8">
      <Link href="/" className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Accueil
      </Link>
      <header>
        <p className="text-sm font-medium text-[#1a56cf]">Consultation de l&apos;équipe Sentinelle</p>
        <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight text-slate-900">{survey.title}</h1>
        {survey.description && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-slate-600">{survey.description}</p>}
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
          <li>{survey.questions.length} question{survey.questions.length > 1 ? "s" : ""}</li>
          <li className="inline-flex items-center gap-1">
            <Lock aria-hidden className="h-3.5 w-3.5" />
            {survey.anonymous ? "Réponses anonymes : ni votre nom ni votre entreprise ne sont enregistrés" : "Réponses nominatives : rattachées à votre compte et à votre entreprise"}
          </li>
          {closes && live && <li>Ouverte jusqu&apos;au {closes}</li>}
        </ul>
      </header>

      {answered ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950">
          <p className="flex items-center gap-2 font-semibold"><CheckCircle2 aria-hidden className="h-5 w-5 text-emerald-700" /> Vous avez déjà répondu à cette consultation. Merci !</p>
          <p className="mt-1 text-sm">Une seule réponse est possible par personne.</p>
        </div>
      ) : !live ? (
        <div role="status" className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-slate-700">
          <p className="font-semibold">Cette consultation est close.</p>
          <p className="mt-1 text-sm">Les réponses ne sont plus acceptées. Merci de votre intérêt.</p>
        </div>
      ) : (
        <SurveyForm surveyId={survey.id} questions={survey.questions} />
      )}
    </div>
  );
}

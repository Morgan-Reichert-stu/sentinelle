"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

/**
 * QUESTIONNAIRE ANONYME « Sentinelle vous correspond-il ? ».
 * Tout est calculé dans le navigateur : aucune réponse n'est envoyée, enregistrée ou mesurée.
 * Le résultat ne promet que ce qui existe (pas de connexion directe à la messagerie à ce jour).
 */
type Opt = { v: string; label: string };
type Q = { id: string; title: string; help?: string; options: Opt[] };

const QUESTIONS: Q[] = [
  {
    id: "profil",
    title: "Vous êtes…",
    options: [
      { v: "dirigeant", label: "Je dirige une TPE ou une PME" },
      { v: "paiements", label: "Je m'occupe des paiements ou de la comptabilité d'une entreprise" },
      { v: "cabinet", label: "Expert-comptable" },
      { v: "assureur", label: "Assureur ou courtier" },
      { v: "banque", label: "Banque" },
      { v: "particulier", label: "Un particulier" },
    ],
  },
  {
    id: "virements",
    title: "À quelle fréquence payez-vous des fournisseurs par virement ?",
    options: [
      { v: "semaine", label: "Chaque semaine" },
      { v: "mois", label: "Chaque mois" },
      { v: "rarement", label: "Rarement" },
      { v: "jamais", label: "Jamais" },
    ],
  },
  {
    id: "equipe",
    title: "Qui reçoit les factures et lance les paiements ?",
    options: [
      { v: "seul", label: "Une seule personne" },
      { v: "plusieurs", label: "Plusieurs personnes" },
      { v: "cabinet", label: "Notre cabinet comptable" },
    ],
  },
  {
    id: "vecu",
    title: "Avez-vous déjà reçu un faux RIB, une fausse demande urgente du dirigeant ou un mail suspect ?",
    help: "Faux changement de coordonnées bancaires, fraude au président, faux fournisseur…",
    options: [
      { v: "tentative", label: "Oui, une tentative" },
      { v: "paye", label: "Oui, et nous avons payé" },
      { v: "non", label: "Pas à ma connaissance" },
    ],
  },
  {
    id: "outils",
    title: "Quels outils utilisez-vous pour vos factures ?",
    options: [
      { v: "logiciel", label: "Un logiciel de comptabilité, de facturation ou un CRM" },
      { v: "mail", label: "Surtout la messagerie et la banque en ligne" },
      { v: "nsp", label: "Je ne sais pas" },
    ],
  },
];

type Reco = { title: string; text: string; href: string; cta: string };
type Result = { level: "fort" | "moyen" | "partenaire" | "autre"; title: string; lead: string; recos: Reco[] };

function compute(a: Record<string, string>): Result {
  const p = a.profil;
  if (p === "cabinet" || p === "assureur" || p === "banque") {
    const who = p === "cabinet" ? "vos clients" : p === "assureur" ? "vos assurés professionnels" : "vos clients professionnels";
    return {
      level: "partenaire",
      title: "Sentinelle est fait pour équiper vos clients",
      lead: `Vous équipez ${who} : eux ne paient jamais, et chaque fraude évitée vous évite un litige ou un sinistre.`,
      recos: [
        { title: "L'offre pour les partenaires", text: "Ce que vous voyez (des indicateurs) et ce que vous ne voyez jamais (mails, IBAN, montants).", href: "/partenaires-reseau", cta: "Découvrir l'offre" },
        { title: "Créer votre espace partenaire", text: "L'équipe Sentinelle vérifie votre habilitation à la main, puis vous inscrivez vos clients par leur SIREN.", href: "/signup/partenaire", cta: "Équiper mes clients" },
      ],
    };
  }
  if (p === "particulier") {
    return {
      level: "autre",
      title: "Sentinelle s'adresse aux entreprises",
      lead: "Pour une arnaque qui vous vise personnellement, le dispositif national d'assistance aux victimes vous oriente gratuitement.",
      recos: [
        { title: "Cybermalveillance.gouv.fr", text: "Diagnostic en ligne et mise en relation avec un professionnel près de chez vous.", href: "https://www.cybermalveillance.gouv.fr", cta: "Ouvrir le site" },
        { title: "Les arnaques les plus courantes", text: "Reconnaître un faux conseiller bancaire, un SMS piégé ou un site copié.", href: "/guide", cta: "Lire les guides" },
      ],
    };
  }

  const recos: Reco[] = [];
  if (a.vecu === "paye") recos.push({ title: "Vous avez déjà payé : agissez vite", text: "Les gestes à faire tout de suite auprès de votre banque, et qui prévenir.", href: "/guide/deja-paye", cta: "Que faire maintenant" });
  recos.push({ title: "Vérifiez un IBAN ou une adresse maintenant", text: "Sans compte, en quelques secondes : collez-le sur la page d'accueil.", href: "/site#essai", cta: "Vérifier maintenant" });
  if (a.outils === "logiciel") recos.push({ title: "Branchez votre logiciel", text: "Vos factures et nouveaux IBAN sont vérifiés à leur arrivée, et le doute arrive dans « À traiter ».", href: "/connecteurs", cta: "Voir les connecteurs" });
  else recos.push({ title: "Sans rien brancher", text: "Pas encore de connexion directe à la messagerie : vous vérifiez un IBAN ou un mail en le collant, et vous demandez confirmation au vrai fournisseur depuis Sentinelle.", href: "/comment-ca-marche", cta: "Comment ça marche" });
  if (a.equipe === "plusieurs") recos.push({ title: "Une équipe, des alertes bien adressées", text: "L'alerte va à la personne qui doit agir, et un RIB ne se publie qu'après validation sur le téléphone.", href: "/securite", cta: "Sécurité et données" });
  if (a.equipe === "cabinet") recos.push({ title: "Votre cabinet peut vous inscrire", text: "Parlez-lui de Sentinelle : il vous inscrit, vous ne payez rien.", href: "/partenaires-reseau", cta: "L'offre partenaires" });
  if (a.vecu === "tentative") recos.push({ title: "Reconnaître la prochaine tentative", text: "Les indices d'un faux RIB, exemple annoté à l'appui.", href: "/guide/faux-rib", cta: "Lire le guide" });

  const signals = [a.virements === "semaine" || a.virements === "mois", a.equipe === "plusieurs", a.vecu === "tentative" || a.vecu === "paye"].filter(Boolean).length;
  if (a.virements === "jamais") {
    return {
      level: "moyen",
      title: "Sentinelle vous servira surtout à être reconnu",
      lead: "Sans virements à vos fournisseurs, le risque de faux RIB est faible. Votre page certifiée aide en revanche vos clients à vous reconnaître et à repérer qui se ferait passer pour vous.",
      recos: [{ title: "Être inscrit par votre banque ou votre cabinet", text: "Gratuit pour votre entreprise. Votre banque, votre expert-comptable ou votre assureur vous inscrit ; s'il n'est pas encore partenaire, dites-nous lequel.", href: "/signup", cta: "Mon entreprise veut être protégée" }, ...recos.slice(0, 2)],
    };
  }
  return {
    level: signals >= 1 ? "fort" : "moyen",
    title: signals >= 1 ? "Sentinelle vous correspond" : "Sentinelle peut vous être utile",
    lead: signals >= 1
      ? "Vous payez des fournisseurs par virement : c'est exactement là que frappent les faux RIB et les fausses urgences. Sentinelle les repère avant le paiement, gratuitement pour votre entreprise."
      : "Vos virements sont rares, mais une seule erreur peut coûter cher. Sentinelle reste gratuit pour votre entreprise.",
    recos: [{ title: "Être inscrit par votre banque ou votre cabinet", text: "Toujours gratuit pour les TPE et PME. Votre banque, votre expert-comptable ou votre assureur vous inscrit, et votre espace démarre certifié. S'il n'est pas encore partenaire, nous le contactons.", href: "/signup", cta: "Mon entreprise veut être protégée" }, ...recos],
  };
}

export function Quiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);

  const isPartnerOrOther = ["cabinet", "assureur", "banque", "particulier"].includes(answers.profil ?? "");
  const total = QUESTIONS.length;
  const done = step >= total || (step >= 1 && isPartnerOrOther);
  const focusTop = () => requestAnimationFrame(() => headingRef.current?.focus());

  if (done) {
    const r = compute(answers);
    return (
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Votre résultat</p>
        <h2 ref={headingRef} tabIndex={-1} className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 outline-none">{r.title}</h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-700">{r.lead}</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {r.recos.map((x) => (
            <li key={x.title} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-semibold text-slate-900">{x.title}</p>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-700">{x.text}</p>
              {x.href.startsWith("http") ? (
                <a href={x.href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 font-semibold text-brand-800 underline underline-offset-4">
                  {x.cta}<span className="sr-only"> (nouvel onglet)</span> <ArrowRight aria-hidden className="h-4 w-4" />
                </a>
              ) : (
                <Link href={x.href} className="mt-4 inline-flex items-center gap-1.5 font-semibold text-brand-800 underline underline-offset-4">
                  {x.cta} <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
              )}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => { setAnswers({}); setStep(0); focusTop(); }} className="mt-8 inline-flex h-11 items-center gap-2 rounded-full px-4 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
          <ArrowLeft aria-hidden className="h-4 w-4" /> Recommencer
        </button>
      </div>
    );
  }

  const q = QUESTIONS[step];
  const value = answers[q.id];
  const shown = total;
  const last = step + 1 === total || (step === 0 && isPartnerOrOther);
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (value) { setStep(step + 1); focusTop(); } }}
      aria-describedby="quiz-progression"
    >
      <p id="quiz-progression" className="text-sm font-medium text-slate-600">Question {step + 1} sur {shown}</p>
      <div className="mt-2 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <div className="h-full rounded-full bg-brand-700 transition-[width]" style={{ width: `${((step + 1) / shown) * 100}%` }} />
      </div>
      <fieldset className="mt-6">
        <legend>
          <h2 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-semibold tracking-tight text-slate-900 outline-none">{q.title}</h2>
        </legend>
        {q.help && <p className="mt-1 text-slate-600">{q.help}</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {q.options.map((o) => (
            <label key={o.v} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-slate-800 transition-colors has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-700 hover:border-brand-300">
              <input
                type="radio"
                name={q.id}
                value={o.v}
                checked={value === o.v}
                onChange={() => setAnswers({ ...answers, [q.id]: o.v })}
                className="h-5 w-5 shrink-0 accent-brand-700"
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {step > 0 && (
          <button type="button" onClick={() => { setStep(step - 1); focusTop(); }} className="inline-flex h-11 items-center gap-2 rounded-full px-4 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
            <ArrowLeft aria-hidden className="h-4 w-4" /> Précédent
          </button>
        )}
        <button type="submit" disabled={!value} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-700 px-6 font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
          {last ? "Voir mon résultat" : "Suivant"} <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

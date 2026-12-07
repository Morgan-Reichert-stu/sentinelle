import { ArrowDown, ArrowRight } from "lucide-react";
import { Alveole } from "@/components/site/kit";

/**
 * La double vérification en trois temps (statique : une seule animation par page, ici la boîte de réception).
 * 1. vous demandez au fournisseur ; 2. il répond « Ce n'est pas nous » ; 3. ses autres clients sont prévenus
 * (alerte de quartier : src/core/network/collective-alert.ts, sans jamais dire qui a signalé).
 * Aucun nom fictif (règle de l'équipe). Le statut est toujours écrit en toutes lettres, jamais porté par la couleur seule.
 */
const NETWORK = [
  "Ses autres clients sont prévenus dans « À traiter »",
  "L'IBAN rejoint la base de menaces",
  "Personne ne sait qui a signalé",
];

function Between() {
  return (
    <li aria-hidden role="presentation" className="flex shrink-0 list-none items-center justify-center text-brand-600">
      <ArrowDown className="h-5 w-5 lg:hidden" />
      <ArrowRight className="hidden h-5 w-5 lg:block" />
    </li>
  );
}

export function NetworkFlow() {
  return (
    <ol className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
      <li className="flex-1 rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold text-brand-700">Chez vous</p>
        <h3 className="mt-1 font-semibold text-slate-900">Un doute sur un nouvel IBAN</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Un clic envoie la question au vrai fournisseur, sur sa page certifiée.</p>
      </li>
      <Between />
      <li className="flex-1 rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold text-brand-700">Chez votre fournisseur</p>
        <h3 className="mt-1 font-semibold text-slate-900">« Avez-vous changé d&apos;IBAN&nbsp;? »</h3>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-alert-bg px-3 py-1.5 text-sm font-semibold text-alert">
          <Alveole tone="beacon" className="h-3.5 w-3" />
          Réponse&nbsp;: « Ce n&apos;est pas nous »
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">Il apprend qu&apos;on se fait passer pour lui.</p>
      </li>
      <Between />
      <li className="flex-1 rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-semibold text-brand-700">Dans tout le réseau</p>
        <h3 className="mt-1 font-semibold text-slate-900">Fraude confirmée</h3>
        <ul className="mt-3 space-y-2">
          {NETWORK.map((c) => (
            <li key={c} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
              <Alveole tone="verified" className="mt-[0.3em] h-3.5 w-3" />
              {c}
            </li>
          ))}
        </ul>
      </li>
    </ol>
  );
}

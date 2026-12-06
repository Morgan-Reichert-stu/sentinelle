"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Circle, Copy, ExternalLink, Printer } from "lucide-react";
import { cn } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { ibanHint } from "@/lib/smart-fields";
import { reportThreat } from "../protection/actions";

export type EmergencyPrefill = {
  alertId: string;
  alertTitle: string;
  category: string | null;
  amount: string;
  iban: string;
  /** ISO : date du paiement (ou, à défaut, de l'alerte) */
  paidAt: string | null;
  source: string;
  summary: string | null;
};

type FormState = { amount: string; iban: string; paidAt: string; source: string };
type Saved = { form?: Partial<FormState>; steps?: Record<string, boolean> };

// ---------------------------------------------------------------------------
// Petit magasin localStorage (lisible côté serveur = vide, sans écart d'hydratation)
// ---------------------------------------------------------------------------
const EVT = "sentinelle-urgence";
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVT, cb);
  };
}
function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeSaved(key: string, next: Saved) {
  try {
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    /* navigation privée : on garde l'état seulement en mémoire */
  }
  window.dispatchEvent(new Event(EVT));
}
const noopSubscribe = () => () => {};

/** Convertit un ISO en valeur d'<input type="datetime-local"> (heure locale). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const REPORT_CATEGORIES: Record<string, string> = {
  fake_rib: "Faux changement de RIB",
  ceo_fraud: "Fraude au président",
  phishing: "Hameçonnage",
  fake_advisor: "Faux conseiller bancaire",
  investment_scam: "Arnaque à l'investissement",
  other: "Autre fraude",
};

const field = "h-11 w-full rounded-xl border border-input bg-white px-3.5 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";

export function EmergencyFlow({ companyName, prefill, storageKey }: { companyName: string; prefill: EmergencyPrefill | null; storageKey: string }) {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const raw = useSyncExternalStore(subscribe, () => readRaw(storageKey), () => null);
  const saved = useMemo<Saved>(() => {
    try {
      return raw ? (JSON.parse(raw) as Saved) : {};
    } catch {
      return {};
    }
  }, [raw]);

  const defaults: FormState = {
    amount: prefill?.amount ?? "",
    iban: prefill?.iban ?? "",
    paidAt: hydrated ? toLocalInput(prefill?.paidAt ?? null) : "",
    source: prefill?.source ?? "",
  };
  const form: FormState = { ...defaults, ...saved.form };
  const steps = saved.steps ?? {};

  const setField = (k: keyof FormState, v: string) => writeSaved(storageKey, { ...saved, form: { ...saved.form, [k]: v } });
  const toggleStep = (id: string) => writeSaved(storageKey, { ...saved, steps: { ...steps, [id]: !steps[id] } });

  // Horloge (mise à jour chaque minute ; première valeur juste après l'affichage)
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const paidTs = form.paidAt ? new Date(form.paidAt).getTime() : NaN;
  const elapsedMin = now != null && !Number.isNaN(paidTs) ? Math.max(0, Math.floor((now - paidTs) / 60_000)) : null;
  const hint = form.iban ? ibanHint(form.iban) : null;
  const doneCount = STEPS.filter((s) => steps[s.id]).length;
  const reportCategory = prefill?.category && prefill.category in REPORT_CATEGORIES ? prefill.category : "fake_rib";

  const dossier = buildDossier({ companyName, form, hint: hint?.formatted ?? form.iban, summary: prefill?.summary ?? null, alertTitle: prefill?.alertTitle ?? null, steps });

  async function copy() {
    try {
      await navigator.clipboard.writeText(dossier);
      toast.success("Dossier copié. Collez-le dans votre mail à la banque ou dans la plainte.");
    } catch {
      toast.error("Copie impossible : sélectionnez le texte et copiez-le à la main.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-5 pb-16 pt-8 sm:px-6 sm:pt-10">
      <style>{PRINT_CSS}</style>

      {/* En-tête : rassurer, puis le chrono */}
      <header className="no-print border-b border-slate-200 pb-6">
        <p className="text-sm font-medium text-red-700">Procédure d&apos;urgence</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">J&apos;ai payé un fraudeur</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          Ce n&apos;est pas votre faute : ces escroqueries sont conçues par des professionnels pour tromper des gens attentifs. Suivez les étapes dans l&apos;ordre.
        </p>
      </header>

      <aside className="no-print mt-6 border-l-4 border-red-600 bg-red-50/60 py-4 pl-5 pr-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-red-700">Temps écoulé</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900" aria-live="polite">
          {elapsedMin == null ? "Indiquez l'heure du paiement ci-dessous" : `Payé il y a ${formatElapsed(elapsedMin)}`}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">{urgencyText(elapsedMin)}</p>
        <a href="#etape-1" className="mt-2 inline-block text-sm font-semibold text-red-700 underline underline-offset-2">Commencer par appeler ma banque</a>
      </aside>

      {prefill && (
        <p className="no-print mt-4 text-sm text-slate-500">
          Pré-rempli depuis l&apos;alerte <span className="font-medium text-foreground">« {prefill.alertTitle} »</span>. Corrigez si besoin.
        </p>
      )}

      {/* Formulaire */}
      <section className="no-print mt-10">
        <h2 className="text-xl font-semibold text-slate-900">1. Ce qui s&apos;est passé</h2>
        <p className="mt-1 text-sm text-slate-500">Ces informations servent au dossier pour la banque et la plainte. Elles restent sur cet appareil.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Labeled label="Montant payé (€)" htmlFor="u-amount">
            <input id="u-amount" inputMode="decimal" className={field} placeholder="ex. 12 480,00" value={form.amount} onChange={(e) => setField("amount", e.target.value)} />
          </Labeled>
          <Labeled label="Date et heure du paiement" htmlFor="u-date">
            <input id="u-date" type="datetime-local" className={field} value={form.paidAt} onChange={(e) => setField("paidAt", e.target.value)} />
          </Labeled>
          <Labeled label="IBAN du bénéficiaire (le fraudeur)" htmlFor="u-iban" className="sm:col-span-2">
            <input
              id="u-iban"
              className={cn(field, "font-mono uppercase tracking-wide")}
              placeholder="FR76 …"
              autoComplete="off"
              spellCheck={false}
              value={form.iban}
              onChange={(e) => setField("iban", e.target.value)}
              onBlur={() => hint && setField("iban", hint.formatted)}
            />
            {hint && (
              <p className={cn("mt-1.5 text-xs", hint.tone === "ok" ? "text-emerald-700" : hint.tone === "warn" ? "text-amber-700" : hint.tone === "bad" ? "text-red-700" : "text-muted-foreground")}>
                <span className="font-mono">{hint.formatted}</span> · {hint.message}
              </p>
            )}
          </Labeled>
          <Labeled label="D'où venait la demande ? (adresse mail ou téléphone)" htmlFor="u-source" className="sm:col-span-2">
            <input id="u-source" className={field} placeholder="ex. compta@fournisseur-faux.fr ou 06 …" value={form.source} onChange={(e) => setField("source", e.target.value)} />
          </Labeled>
        </div>
      </section>

      {/* Étapes */}
      <section className="no-print mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-slate-900">2. Les étapes, dans l&apos;ordre</h2>
          <span className="text-sm tabular-nums text-slate-500">{doneCount} sur {STEPS.length} faites</span>
        </div>
        <ol className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
          {STEPS.map((s, i) => {
            const done = !!steps[s.id];
            return (
              <li key={s.id} id={`etape-${i + 1}`} className="scroll-mt-24 py-5">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStep(s.id)}
                    aria-pressed={done}
                    aria-label={done ? `Marquer l'étape ${i + 1} comme à faire` : `Marquer l'étape ${i + 1} comme faite`}
                    className="mt-0.5 shrink-0 rounded-full text-slate-400 transition hover:text-emerald-600"
                  >
                    {done ? <CheckCircle2 className="pop h-6 w-6 text-emerald-600" /> : <Circle className="h-6 w-6" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-base font-semibold", done ? "text-slate-400 line-through decoration-slate-300" : "text-slate-900")}>
                      <span className="mr-1.5 tabular-nums text-slate-400">{i + 1}.</span>
                      {s.title}
                      {s.urgent && !done && <span className="ml-2 align-middle text-xs font-semibold uppercase tracking-wider text-red-700">Maintenant</span>}
                    </p>
                    <div className={cn("mt-1.5 space-y-2 text-[15px] leading-relaxed", done ? "text-slate-400" : "text-slate-600")}>{s.body}</div>
                    {s.id === "report" && (
                      <div className="mt-3 rounded-md border border-slate-200 p-3">
                        {hint?.valid ? (
                          <ActionForm action={reportThreat} submit="Signaler cet IBAN au réseau" submitClassName="bg-red-600 hover:bg-red-700" hidden={{ value: hint.formatted.replace(/\s/g, "") }}>
                            <label className="block text-xs font-medium text-slate-700" htmlFor="u-cat">Type de fraude</label>
                            <select id="u-cat" name="category" defaultValue={reportCategory} className={cn(field, "h-10")}>
                              {Object.entries(REPORT_CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                            </select>
                          </ActionForm>
                        ) : (
                          <p className="text-xs text-muted-foreground">Saisissez un IBAN valide plus haut pour le signaler en un clic.</p>
                        )}
                        {form.iban && (
                          <Link href={`/protection?q=${encodeURIComponent(form.iban.replace(/\s/g, ""))}`} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                            Voir cet IBAN dans la base de menaces
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Dossier pré-rempli */}
      <section id="dossier-urgence" className="mt-12">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">3. Le dossier pré-rempli</h2>
            {prefill?.alertId && (
              <p className="no-print mt-1 text-sm text-slate-600">
                Preuves complètes de l&apos;alerte (mail, en-têtes, analyse, horodatages) :{" "}
                <a href={`/alerts/${prefill.alertId}/preuves`} className="font-medium text-brand-700 underline underline-offset-2">PDF</a>
                {" · "}
                <a href={`/api/evidence/${prefill.alertId}?format=csv`} className="font-medium text-brand-700 underline underline-offset-2">CSV</a>
              </p>
            )}
            <p className="no-print mt-0.5 text-sm text-muted-foreground">À envoyer à votre banque, à joindre à la plainte, à transmettre à l&apos;assureur.</p>
          </div>
          <div className="no-print flex gap-2">
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700">
              <Copy className="h-4 w-4" /> Copier
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium transition hover:bg-slate-50">
              <Printer className="h-4 w-4" /> Imprimer
            </button>
          </div>
        </div>
        <pre className="whitespace-pre-wrap break-words rounded-md border border-slate-300 bg-slate-50 p-4 font-sans text-[13px] leading-relaxed text-slate-800">{dossier}</pre>
      </section>

      <p className="no-print mt-10 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
        Sentinelle ne contacte pas votre banque à votre place : vous seul pouvez demander le rappel des fonds. Nous ne donnons aucun numéro de téléphone :
        utilisez uniquement ceux de votre application bancaire ou de votre carte, jamais un numéro reçu par mail ou SMS.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Étapes (aucun numéro de téléphone inventé ; seulement des sites officiels)
// ---------------------------------------------------------------------------
type Step = { id: string; title: string; urgent?: boolean; body: ReactNode };

const STEPS: Step[] = [
  {
    id: "bank",
    title: "Appelez votre banque maintenant et demandez un « rappel des fonds »",
    urgent: true,
    body: (
      <>
        <p>
          Dites : « J&apos;ai été victime d&apos;une fraude, je demande le <strong>rappel des fonds</strong> (recall SEPA) du virement du [date] de [montant]. » Chaque heure compte :
          les fraudeurs vident vite le compte qui a reçu l&apos;argent.
        </p>
        <p className="text-xs text-muted-foreground">
          Le numéro d&apos;urgence est dans votre application bancaire ou au dos de votre carte. Demandez une confirmation écrite (mail) de la demande de rappel.
        </p>
      </>
    ),
  },
  {
    id: "passwords",
    title: "Si vous avez tapé un mot de passe ou un code : changez-le",
    body: (
      <p>
        Changez le mot de passe de la messagerie et de la banque en ligne, puis activez la <strong>double authentification</strong> (code sur le téléphone). Sinon, passez à l&apos;étape suivante.
      </p>
    ),
  },
  {
    id: "complaint",
    title: "Portez plainte",
    body: (
      <>
        <p>
          En ligne, sur la plateforme <strong>THESEE</strong> (escroqueries sur internet) : cherchez « plainte en ligne escroquerie » sur Service-Public.fr. Ou au commissariat / à la gendarmerie.
          La banque et l&apos;assureur vous demanderont le récépissé.
        </p>
        <ExtLink href="https://www.service-public.fr">Service-Public.fr</ExtLink>
      </>
    ),
  },
  {
    id: "cybermalveillance",
    title: "Signalez sur Cybermalveillance.gouv.fr",
    body: (
      <>
        <p>Le dispositif national d&apos;assistance : diagnostic, conseils et mise en relation avec des prestataires de proximité.</p>
        <ExtLink href="https://www.cybermalveillance.gouv.fr">cybermalveillance.gouv.fr</ExtLink>
      </>
    ),
  },
  {
    id: "insurer",
    title: "Prévenez votre assureur et votre expert-comptable",
    body: <p>Un contrat cyber ou « fraude » peut couvrir la perte : déclarez le sinistre rapidement, avec le dossier ci-dessous. L&apos;expert-comptable saura comment l&apos;enregistrer.</p>,
  },
  {
    id: "report",
    title: "Signalez l'IBAN au réseau Sentinelle",
    body: <p>Les autres entreprises du réseau seront alertées si ce compte leur est présenté. Votre nom n&apos;est jamais affiché.</p>,
  },
];

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
      {children} <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}

function Labeled({ label, htmlFor, className, children }: { label: string; htmlFor: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

function formatElapsed(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h ${String(min % 60).padStart(2, "0")} min`;
  return `${Math.floor(h / 24)} j ${h % 24} h`;
}

function urgencyText(min: number | null) {
  if (min == null) return "Le temps écoulé guide l'urgence : plus la banque est prévenue tôt, plus il y a de chances de récupérer l'argent.";
  if (min < 24 * 60) return "Les premières heures sont décisives : appelez votre banque avant toute autre démarche.";
  if (min < 72 * 60) return "Il est encore temps : la banque peut demander le retour des fonds. Appelez-la maintenant.";
  return "Même tard, appelez quand même : une demande de rappel reste possible et la plainte compte.";
}

function buildDossier({
  companyName,
  form,
  hint,
  summary,
  alertTitle,
  steps,
}: {
  companyName: string;
  form: FormState;
  hint: string;
  summary: string | null;
  alertTitle: string | null;
  steps: Record<string, boolean>;
}) {
  const date = form.paidAt ? new Date(form.paidAt) : null;
  const dateText = date && !Number.isNaN(date.getTime()) ? date.toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short" }) : "à préciser";
  const amountNum = Number(form.amount.replace(/\s/g, "").replace(",", "."));
  const amountText = form.amount && !Number.isNaN(amountNum) ? amountNum.toLocaleString("fr-FR", { style: "currency", currency: "EUR" }) : form.amount || "à préciser";
  const lines = [
    "SIGNALEMENT DE FRAUDE AU VIREMENT",
    "",
    `Entreprise victime : ${companyName}`,
    `Date et heure du paiement : ${dateText}`,
    `Montant : ${amountText}`,
    `IBAN du bénéficiaire : ${hint || "à préciser"}`,
    `Origine de la demande frauduleuse : ${form.source || "à préciser"}`,
    "",
    "Analyse Sentinelle :",
    alertTitle ? `- Alerte : ${alertTitle}` : "- Aucune alerte associée",
    summary ? `- ${summary}` : "",
    "",
    "Démarches effectuées :",
    ...STEPS.map((s) => `[${steps[s.id] ? "x" : " "}] ${s.title}`),
    "",
    "Demande : rappel des fonds (recall SEPA) et blocage du compte bénéficiaire.",
  ];
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

// Impression : seul le dossier sort sur papier
const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #dossier-urgence, #dossier-urgence * { visibility: visible !important; }
  #dossier-urgence { position: absolute; inset: 0 auto auto 0; width: 100%; border: none; padding: 0; }
  #dossier-urgence .no-print { display: none !important; }
}
`;

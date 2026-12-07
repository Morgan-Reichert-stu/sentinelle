"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, Briefcase, Building2, Calculator, Check, Landmark, Loader2, Lock, Search, ShieldCheck, Umbrella, UserRound } from "lucide-react";
import { lookupCompany, requestToJoin, sendSignupCode, signup, type CompanyLookup } from "../actions";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";
import { Button, Field, FormError, Input, cn } from "@/components/ui";
import { Autocomplete } from "@/components/forms/autocomplete";
import { EmailTypoHint } from "@/components/forms/smart-inputs";

type CompanySuggestion = { siren: string; name: string; address: string; city: string; source: "demo" | "annuaire" | "registre" };
type AddressSuggestion = { label: string };
const FIELD = "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none transition-colors placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

/** N° de TVA calculé depuis le SIREN, et son état au registre européen VIES. */
function VatStatus({ siren }: { siren: string }) {
  const [r, setR] = useState<{ vat: string; status: string } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/lookup/vat?q=${siren}`).then((x) => (x.ok ? x.json() : null)).then((d) => alive && setR(d)).catch(() => {});
    return () => { alive = false; };
  }, [siren]);
  if (!r) return <div><dt className="inline text-slate-400">N° de TVA : </dt><dd className="inline text-slate-400">vérification…</dd></div>;
  const label = { valid: "actif au registre européen VIES", invalid: "inconnu du registre européen VIES", unavailable: "registre VIES indisponible, vérifié plus tard", simulated: "calculé (vérification VIES simulée en démo)" }[r.status] ?? "";
  return (
    <div>
      <dt className="inline text-slate-400">N° de TVA : </dt>
      <dd className="inline font-mono">{r.vat.replace(/^(FR\d{2})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4")}</dd>
      <dd className={cn("text-xs", r.status === "valid" ? "text-emerald-700" : r.status === "invalid" ? "text-amber-700" : "text-slate-500")}>{label}</dd>
    </div>
  );
}

/** Qui s'inscrit : une entreprise, ou un partenaire qui équipera ses clients (après vérification de son habilitation). */
const KINDS = [
  { id: "company", icon: Building2, title: "Une entreprise", text: "TPE, PME, association : je protège mon entreprise." },
  { id: "accountant", icon: Calculator, title: "Un cabinet d'expertise comptable", text: "J'équipe mes clients et je suis leur protection." },
  { id: "insurer", icon: Umbrella, title: "Un assureur ou un courtier", text: "Je réduis les sinistres de fraude de mes assurés." },
  { id: "bank", icon: Landmark, title: "Une banque", text: "Je certifie mes clients à l'ouverture du compte pro." },
] as const;

const STEPS = [
  { title: "Votre entreprise", icon: Building2 },
  { title: "Vous", icon: UserRound },
  { title: "Votre adresse", icon: Lock },
] as const;

const FUNCTIONS = ["Dirigeant(e)", "Directeur / directrice administratif et financier", "Comptable", "Office manager", "Responsable des achats", "Autre"];

/**
 * INSCRIPTION EN 3 ÉTAPES
 *  1. l'entreprise, retrouvée au registre par son SIREN (une entreprise = un espace) ;
 *  2. la personne, avec son adresse PROFESSIONNELLE ;
 *  3. un mot de passe solide et l'accord sur les conditions.
 */
export function SignupForm({ invite, defaults, partner }: { invite?: string; defaults?: { companyName: string; email: string; siren: string }; partner?: { token: string; name: string } }) {
  const [step, setStep] = useState(0);
  // Invitation (réseau ou partenaire) : forcément une entreprise
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"] | null>("company");
  const [state, action, pending] = useActionState(signup, undefined);

  // Étape 1
  const [siren, setSiren] = useState(defaults?.siren ?? "");
  const [company, setCompany] = useState<CompanyLookup | null>(null);
  const [noSiren, setNoSiren] = useState(false);
  const [companyName, setCompanyName] = useState(defaults?.companyName ?? "");
  const [address, setAddress] = useState("");
  const [searching, startSearch] = useTransition();
  // Étape 2
  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [email, setEmail] = useState(defaults?.email ?? "");
  // Étape 3 : code reçu par mail
  const [code, setCode] = useState("");
  const [codeState, sendCode, sending] = useActionState(sendSignupCode, undefined);

  const search = (value = siren) =>
    startSearch(async () => {
      const r = await lookupCompany(value);
      setCompany(r);
      if (r.status === "found") setCompanyName(r.name);
    });
  // Invitation : SIREN déjà connu, on recherche tout de suite
  useEffect(() => {
    if (defaults?.siren) search(defaults.siren);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  const personal = !!domain && FREE_EMAIL_PROVIDERS.has(domain);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !personal;

  const step1Ok = noSiren ? companyName.trim().length >= 2 : (company?.status === "found" && !company.legal?.struckOff) || (company?.status === "unknown" && companyName.trim().length >= 2);
  const step2Ok = fullName.trim().length >= 2 && jobTitle.trim().length >= 2 && emailOk;
  const step3Ok = /^\d{6}$/.test(code);

  // Partenaires (cabinet, assureur, banque) : écran à part, atteint par un lien discret
  if (!kind) {
    return (
      <div className="space-y-3">
        <p className="text-sm font-medium text-slate-700">Vous équipez des entreprises&nbsp;?</p>
        {KINDS.filter((k) => k.id !== "company").map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => setKind(k.id)}
            className="flex w-full items-center gap-4 rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-brand-300 focus-visible:outline-3 focus-visible:outline-brand-500"
          >
            <span className="rounded-md bg-brand-50 p-2 text-brand-700"><k.icon className="h-5 w-5" /></span>
            <span className="flex-1">
              <span className="block font-semibold text-slate-900">{k.title}</span>
              <span className="block text-sm text-slate-500">{k.text}</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-300" />
          </button>
        ))}
        <p className="pt-2 text-xs text-slate-500">
          <Briefcase className="mr-1 inline h-3.5 w-3.5" /> Votre habilitation (Ordre, ORIAS, ACPR) est vérifiée avant de pouvoir équiper des clients.
        </p>
        <button type="button" onClick={() => setKind("company")} className="text-sm font-medium text-brand-700 hover:underline">
          Non, je déclare mon entreprise
        </button>
      </div>
    );
  }

  return (
    <div>
      {kind !== "company" && !invite && !partner && (
        <button type="button" onClick={() => { setKind("company"); setStep(0); }} className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100">
          {KINDS.find((k) => k.id === kind)?.title} · changer
        </button>
      )}
      {/* Étapes */}
      <ol className="mb-8 flex items-center gap-2" aria-label="Étapes de l'inscription">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition",
                i < step ? "bg-emerald-600 text-white" : i === step ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400",
              )}
              aria-current={i === step ? "step" : undefined}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={cn("hidden text-xs font-medium sm:block", i === step ? "text-slate-900" : "text-slate-400")}>{s.title}</span>
            {i < STEPS.length - 1 && <span className={cn("h-px flex-1", i < step ? "bg-emerald-300" : "bg-slate-200")} />}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-4">
          {!noSiren ? (
            <>
              <Field label="Votre entreprise" name="siren" hint="Tapez son nom ou son SIREN (9 chiffres) : les suggestions viennent du registre national des entreprises.">
                <div className="flex gap-2">
                  <Autocomplete<CompanySuggestion>
                    source="company"
                    className="min-w-0 flex-1"
                    value={siren}
                    onChange={(v) => { setSiren(v); setCompany(null); }}
                    onPick={(c) => { setSiren(c.siren); search(c.siren); }}
                    itemKey={(c) => c.siren}
                    render={(c) => (
                      <span className="block">
                        <span className="flex items-center gap-2 font-medium text-slate-900">{c.name}{c.source === "demo" && <span className="rounded-md bg-brand-50 px-1.5 text-[10px] font-medium text-brand-700">démo</span>}</span>
                        <span className="block truncate text-xs text-slate-500">SIREN {c.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}{c.city ? ` · ${c.city}` : ""}</span>
                      </span>
                    )}
                    footer="Registre national des entreprises (recherche-entreprises.api.gouv.fr)"
                    inputProps={{
                      id: "siren",
                      placeholder: "Nom de l'entreprise ou SIREN",
                      autoFocus: !defaults?.siren,
                      onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); if (/^\d{9}$/.test(siren.replace(/\s/g, ""))) search(); } },
                      className: FIELD,
                    }}
                  />
                  <Button type="button" variant="secondary" onClick={() => search()} disabled={searching || !/^\d{9}$/.test(siren.replace(/\s/g, ""))} className="shrink-0 px-4">
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Rechercher
                  </Button>
                </div>
              </Field>

              {company?.status === "invalid" && <FormError message={company.error} />}
              {company?.status === "taken" && <JoinExisting siren={company.siren} />}
              {company?.status === "found" && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-medium text-emerald-800"><BadgeCheck className="h-4 w-4" /> Trouvée au registre des entreprises</p>
                  {company.legal && (
                    <p className={cn("mt-2 rounded-md px-3 py-2 text-sm", company.legal.struckOff ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900")}>
                      {company.legal.struckOff ? "Cette entreprise est radiée : elle ne peut pas ouvrir d'espace." : `Annonce légale : ${company.legal.summary ?? "procédure en cours"}.`}
                    </p>
                  )}
                  <p className="mt-2 font-semibold">{company.name} <span className="font-normal text-slate-500">· {company.legalForm}</span></p>
                  <dl className="mt-2 space-y-1 text-sm text-slate-600">
                    <div><dt className="inline text-slate-400">Adresse : </dt><dd className="inline">{company.address}</dd></div>
                    <div><dt className="inline text-slate-400">Activité : </dt><dd className="inline">{company.activity}</dd></div>
                    <VatStatus siren={company.siren} />
                  </dl>
                </div>
              )}
              {company?.status === "unknown" && (
                <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-600">SIREN valide, mais absent du registre de démonstration. Indiquez la raison sociale : elle sera vérifiée lors de la certification.</p>
                  <Field label="Raison sociale" name="companyName">
                    <Input id="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Martin Industries" />
                  </Field>
                  <Field label="Adresse du siège" name="address">
                    <Autocomplete<AddressSuggestion>
                      source="address"
                      value={address}
                      onChange={setAddress}
                      onPick={(a) => setAddress(a.label)}
                      itemKey={(a) => a.label}
                      minLength={4}
                      render={(a) => a.label}
                      footer="Base Adresse Nationale · IGN"
                      inputProps={{ id: "address", placeholder: "12 rue de la Paix, Lyon", className: FIELD }}
                    />
                  </Field>
                </div>
              )}
              <button type="button" onClick={() => { setNoSiren(true); setCompany(null); }} className="text-sm text-slate-500 hover:text-slate-800 hover:underline">
                Mon entreprise est en cours d&apos;immatriculation
              </button>
            </>
          ) : (
            <>
              <Field label="Nom de l'entreprise" name="companyName" hint="Vous ajouterez le SIREN dès qu'il sera attribué : il est nécessaire pour être certifié.">
                <Input id="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Martin Industries" />
              </Field>
              <button type="button" onClick={() => setNoSiren(false)} className="text-sm text-slate-500 hover:text-slate-800 hover:underline">J&apos;ai un numéro SIREN</button>
            </>
          )}
          <Button type="button" className="w-full" disabled={!step1Ok} onClick={() => setStep(1)}>
            {company?.status === "found" ? "C'est bien mon entreprise" : "Continuer"} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <Field label="Nom et prénom" name="fullName">
            <Input id="fullName" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Camille Martin" autoFocus />
          </Field>
          <Field label="Votre fonction" name="jobTitle">
            <Input id="jobTitle" list="functions" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Dirigeant(e), comptable…" />
            <datalist id="functions">{FUNCTIONS.map((f) => <option key={f} value={f} />)}</datalist>
          </Field>
          <Field label="Adresse mail professionnelle" name="email">
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} placeholder="camille@martin-industries.fr" aria-invalid={personal} />
            <EmailTypoHint value={email} onFix={setEmail} />
            {personal ? (
              <p role="alert" className="mt-1.5 text-xs text-red-700">{domain} est une messagerie personnelle. Utilisez l&apos;adresse de votre entreprise.</p>
            ) : emailOk ? (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Le domaine <span className="font-medium">{domain}</span> sera proposé pour certifier les mails de l&apos;entreprise.
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">Celle de votre entreprise : les messageries personnelles ne sont pas acceptées.</p>
            )}
          </Field>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" /> Retour</Button>
            <Button type="button" className="flex-1" disabled={!step2Ok} onClick={() => setStep(2)}>Continuer <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <form action={action} className="space-y-4">
          {invite && <input type="hidden" name="invite" value={invite} />}
          {partner && <input type="hidden" name="partner" value={partner.token} />}
          <input type="hidden" name="kind" value={kind} />
          {!noSiren && company && company.status !== "invalid" && <input type="hidden" name="siren" value={company.siren} />}
          <input type="hidden" name="companyName" value={companyName} />
          {address && <input type="hidden" name="address" value={address} />}
          <input type="hidden" name="fullName" value={fullName} />
          <input type="hidden" name="jobTitle" value={jobTitle} />
          <input type="hidden" name="email" value={email} />

          <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <p className="font-medium">{companyName}</p>
            <p className="text-slate-500">{fullName} · {jobTitle} · {email}</p>
          </div>
          {!codeState?.sent ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Pour prouver que cette adresse est bien la vôtre, nous y envoyons un code à 6 chiffres. Pas de mot de passe à retenir.
              </p>
              <Button type="submit" formAction={sendCode} variant="secondary" className="w-full" disabled={sending}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} M&apos;envoyer le code
              </Button>
              <FormError message={codeState?.error} />
            </div>
          ) : (
            <Field label={`Code reçu à ${email}`} name="code">
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="text-center text-lg tracking-[0.4em]"
                autoFocus
              />
              <button type="submit" formAction={sendCode} className="mt-1.5 text-xs text-brand-700 hover:underline" disabled={sending}>Renvoyer le code</button>
            </Field>
          )}
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-600">
            <input type="checkbox" name="consent" className="mt-0.5 accent-brand-600" />
            <span>
              J&apos;accepte les conditions d&apos;utilisation et je confirme agir pour le compte de <span className="font-medium text-slate-800">{companyName}</span>.
              Les données de l&apos;entreprise servent uniquement à la protéger contre la fraude, et restent cloisonnées.
              {partner && <> J&apos;accepte que <span className="font-medium text-slate-800">{partner.name}</span> suive notre niveau de protection (jamais nos mails ni nos coordonnées bancaires).</>}
            </span>
          </label>
          <FormError message={state?.error} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep(1)} disabled={pending}><ArrowLeft className="h-4 w-4" /> Retour</Button>
            <Button type="submit" className="flex-1" disabled={pending || !step3Ok}>
              {pending ? "Création de l'espace…" : invite ? "Créer ma page et rejoindre le réseau" : "Créer l'espace de l'entreprise"}
            </Button>
          </div>
        </form>
      )}

      <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
        <p>
          Déjà un compte ?{" "}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">Se connecter</Link>
        </p>
        {kind === "company" && step === 0 && !invite && !partner && (
          <p>
            <button type="button" onClick={() => setKind(null)} className="text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline">
              Vous êtes un cabinet, un assureur ou une banque&nbsp;?
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/** L'entreprise a déjà un espace : on peut demander à le rejoindre (les administrateurs décident). */
function JoinExisting({ siren }: { siren: string }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm text-amber-900">Cette entreprise a déjà un espace Sentinelle. Demandez à le rejoindre : ses administrateurs valideront.</p>
      {result?.ok ? (
        <p className="text-sm font-medium text-emerald-800">{result.ok}</p>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Votre nom" />
            <Input value={email} onChange={(e) => setEmail(e.target.value.trim())} type="email" placeholder="Adresse professionnelle" />
          </div>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => start(async () => setResult(await requestToJoin(siren, fullName, email)))}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Demander à rejoindre l&apos;espace
          </Button>
          {result?.error && <FormError message={result.error} />}
        </>
      )}
    </div>
  );
}

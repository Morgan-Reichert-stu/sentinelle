"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, BadgeCheck, Briefcase, Building2, Calculator, CircleHelp, Landmark, Loader2, Lock, Pencil, Search, ShieldCheck, Umbrella, UserCheck, UserRound, Users } from "lucide-react";
import { checkSignupPerson, lookupCompany, requestToJoin, sendSignupCode, signup, type CompanyLookup, type PersonCheck } from "../actions";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";
import { Button, FormError, Input, Label, Select, cn } from "@/components/ui";
import { Autocomplete } from "@/components/forms/autocomplete";
import { EmailTypoHint } from "@/components/forms/smart-inputs";
import { Captcha } from "@/components/forms/captcha";
import { Journey, type JourneyState } from "@/components/onboarding/journey";

type CompanySuggestion = { siren: string; name: string; address: string; city: string; source: "demo" | "annuaire" | "registre" };
type AddressSuggestion = { label: string };
const FIELD = "h-10 w-full min-w-0 rounded-md border border-input bg-white px-3 py-1 text-base outline-none transition-colors placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-red-400 md:text-sm";
const DRAFT_KEY = "sentinelle-signup-draft";
const RESEND_DELAY = 60;
/** Défilement doux, sauf si la personne a demandé de réduire les animations. */
const scrollMode = (): ScrollBehavior => (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
type Issue = { field: string; error: string };

/** Clé de Luhn du SIREN, vérifiée dès la saisie (même règle que le serveur). */
function sirenLooksValid(raw: string) {
  const s = raw.replace(/\s/g, "");
  if (!/^\d{9}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(s[8 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

/** N° de TVA calculé depuis le SIREN, et son état au registre européen VIES. */
function VatStatus({ siren }: { siren: string }) {
  const [r, setR] = useState<{ vat: string; status: string } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/lookup/vat?q=${siren}`).then((x) => (x.ok ? x.json() : null)).then((d) => alive && setR(d)).catch(() => {});
    return () => { alive = false; };
  }, [siren]);
  if (!r) return <div><dt className="inline text-slate-500">N° de TVA : </dt><dd className="inline text-slate-500">vérification…</dd></div>;
  const label = { valid: "actif au registre européen VIES", invalid: "inconnu du registre européen VIES", unavailable: "registre VIES indisponible, vérifié plus tard", simulated: "calculé (vérification VIES simulée en démo)" }[r.status] ?? "";
  return (
    <div>
      <dt className="inline text-slate-500">N° de TVA : </dt>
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
  { title: "Votre entreprise", icon: Building2, why: "Nous la retrouvons au registre officiel : personne ne peut créer un espace au nom d'une entreprise qui n'existe pas." },
  { title: "Vous", icon: UserRound, why: "Nous vérifions que vous avez le droit d'inscrire l'entreprise : c'est ce qui empêche un fraudeur de se faire passer pour elle." },
  { title: "Votre adresse", icon: Lock, why: "Un code envoyé sur votre adresse professionnelle prouve qu'elle est bien la vôtre. Pas de mot de passe à retenir." },
] as const;

const FUNCTIONS = ["Gérant(e)", "Président(e)", "Directeur / directrice général(e)", "Directeur / directrice administratif et financier", "Comptable", "Assistant(e) de direction", "Office manager", "Responsable des achats"];

/** Aide repliable, propre à chaque étape. */
function Help({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <p className="flex items-center gap-2 border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600"><CircleHelp aria-hidden className="h-3.5 w-3.5" /> Besoin d&apos;aide ?</p>
      {items.map((it) => (
        <details key={it.q} className="group border-b border-slate-100 last:border-0">
          <summary className="cursor-pointer list-none rounded-md px-3 py-2.5 text-sm text-slate-700 marker:hidden hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="mr-1.5 inline-block text-slate-500 transition-transform motion-reduce:transition-none group-open:rotate-90">›</span>{it.q}
          </summary>
          <div className="px-3 pb-3 pl-7 text-sm text-slate-600">{it.a}</div>
        </details>
      ))}
    </div>
  );
}

/** Message d'erreur sous un champ, relié par aria-describedby. */
function FieldMsg({ id, error, hint }: { id: string; error?: string | null; hint?: ReactNode }) {
  if (error) return <p id={`${id}-msg`} role="alert" className="mt-1.5 flex items-start gap-1 text-xs text-red-700"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />{error}</p>;
  if (hint) return <p id={`${id}-msg`} className="mt-1.5 text-xs text-slate-500">{hint}</p>;
  return null;
}

/**
 * INSCRIPTION EN 3 ÉTAPES (puis 3 preuves sur /inscription/verification)
 *  1. l'entreprise, retrouvée au registre (une entreprise = un espace, radiée = refusée) ;
 *  2. la personne : identité, fonction, DROIT D'INSCRIRE l'entreprise (représentant légal vérifié au RNE,
 *     ou mandat d'un dirigeant), adresse professionnelle (âge du domaine contrôlé) ;
 *  3. le code reçu par mail, l'attestation sur l'honneur et l'accord.
 * Le brouillon est gardé dans l'onglet (jamais le code) : une erreur ou un rechargement ne fait rien perdre.
 */
export function SignupForm({ invite, defaults, partner, startAsPartner = false }: { invite?: string; defaults?: { companyName: string; email: string; siren: string }; partner?: { token: string; name: string }; startAsPartner?: boolean }) {
  const [step, setStep] = useState(0);
  // « Équiper mes clients » (tarifs du site) ouvre directement le choix cabinet / assureur / banque
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"] | null>(startAsPartner ? null : "company");
  const [state, action, pending] = useActionState(signup, undefined);
  const [err, setErr] = useState<{ error?: string; field?: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Étape 1
  const [siren, setSiren] = useState(defaults?.siren ?? "");
  const [company, setCompany] = useState<CompanyLookup | null>(null);
  const [noSiren, setNoSiren] = useState(false);
  const [companyName, setCompanyName] = useState(defaults?.companyName ?? "");
  const [address, setAddress] = useState("");
  const [searching, startSearch] = useTransition();
  // Étape 2
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [fn, setFn] = useState("");
  const [fnOther, setFnOther] = useState("");
  const [claim, setClaim] = useState<"representative" | "mandated" | null>(null);
  const [mandateName, setMandateName] = useState("");
  const [mandateEmail, setMandateEmail] = useState("");
  const [email, setEmail] = useState(defaults?.email ?? "");
  const [check, setCheck] = useState<PersonCheck | null>(null);
  const [checking, startCheck] = useTransition();
  // Étape 3
  const [code, setCode] = useState("");
  const [codeState, sendCode, sending] = useActionState(sendSignupCode, undefined);
  const [cooldown, setCooldown] = useState(0);
  const [honor, setHonor] = useState(false);
  const [consent, setConsent] = useState(false);
  // Accès d'un partenaire : accord DISTINCT des conditions, facultatif, jamais coché d'avance
  const [partnerConsent, setPartnerConsent] = useState(false);
  const [tries, setTries] = useState(0);
  const [, startSubmit] = useTransition();
  const [sends, setSends] = useState(0);

  const jobTitle = fn === "Autre" ? fnOther : fn;
  const fullName = `${firstName} ${lastName}`.trim();

  // Brouillon : restauré au chargement, sauvegardé à chaque changement (sans le code)
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- le brouillon n'est lisible qu'après l'hydratation
    setReady(true);
    if (defaults?.siren) { search(defaults.siren); return; }
    try {
      // Synchronisation avec un système externe (stockage de l'onglet), possible seulement après l'hydratation
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
      if (d) {
        setSiren(d.siren ?? ""); setCompanyName(d.companyName ?? ""); setAddress(d.address ?? ""); setNoSiren(!!d.noSiren);
        setFirstName(d.firstName ?? ""); setLastName(d.lastName ?? ""); setFn(d.fn ?? ""); setFnOther(d.fnOther ?? "");
        setClaim(d.claim ?? null); setMandateName(d.mandateName ?? ""); setMandateEmail(d.mandateEmail ?? ""); setEmail(d.email ?? "");
        if (d.siren && sirenLooksValid(d.siren)) search(d.siren);
      }
    } catch { /* brouillon illisible : on repart de zéro */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready) return;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ siren, companyName, address, noSiren, firstName, lastName, fn, fnOther, claim, mandateName, mandateEmail, email }));
  }, [ready, siren, companyName, address, noSiren, firstName, lastName, fn, fnOther, claim, mandateName, mandateEmail, email]);

  // Erreur du serveur : on revient à l'étape concernée et on met le champ en évidence (ajusté pendant le rendu)
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.error) {
      setErr({ error: state.error, field: state.field });
      if (state.field === "code") setTries((t) => t + 1);
      if (state.step != null) setStep(state.step);
    }
  }
  // Changement d'étape : le titre de l'étape reçoit le focus (annoncé par les lecteurs d'écran)
  useEffect(() => {
    if (!moved.current) return;
    top.current?.scrollIntoView({ behavior: scrollMode(), block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (!state?.error) return;
    top.current?.scrollIntoView({ behavior: scrollMode(), block: "start" });
    if (state.field) document.getElementById(state.field === "claim" ? "claim-representative" : state.field)?.focus();
  }, [state, step]);

  // Délai avant de pouvoir renvoyer un code
  const [seenCode, setSeenCode] = useState(codeState);
  if (codeState !== seenCode) {
    setSeenCode(codeState);
    if (codeState?.sent) setCooldown(RESEND_DELAY);
    else if (codeState?.retryIn) setCooldown(codeState.retryIn);
  }
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function search(value = siren) {
    startSearch(async () => {
      try {
        const r = await lookupCompany(value);
        setCompany(r);
        if (r.status === "found") setCompanyName(r.name);
      } catch {
        setCompany({ status: "invalid", error: "Le registre ne répond pas pour le moment. Réessayez dans un instant, ou saisissez l'entreprise à la main (« en cours d'immatriculation »)." });
      }
    });
  }
  const clear = (field: string) => { if (err?.field === field) setErr(null); };
  const fieldErr = (field: string) => (err?.field === field ? err.error : null);
  const go = (n: number) => { setErr(null); moved.current = true; setStep(n); };
  /** Montre ce qui bloque, sur le champ concerné, et y place le focus. */
  const showIssue = (e: Issue) => { setErr(e); document.getElementById(e.field === "claim" ? "claim-representative" : e.field)?.focus(); };

  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  const personal = !!domain && FREE_EMAIL_PROVIDERS.has(domain);
  const emailShapeOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const emailOk = emailShapeOk && !personal;
  const sirenDigits = siren.replace(/\s/g, "");
  const sirenBadKey = /^\d{9}$/.test(sirenDigits) && !sirenLooksValid(sirenDigits);

  const step1Ok = noSiren ? companyName.trim().length >= 2 : (company?.status === "found" && !company.legal?.struckOff) || (company?.status === "unknown" && companyName.trim().length >= 2);
  const mandateOk = claim !== "mandated" || (mandateName.trim().length >= 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mandateEmail));
  const step1Issue: Issue = noSiren || company?.status === "unknown"
    ? { field: "companyName", error: "Indiquez le nom de l'entreprise (2 caractères au moins)." }
    : company?.status === "taken" ? { field: "siren", error: "Cette entreprise a déjà un espace : demandez à le rejoindre ci-dessous." }
    : company?.status === "found" && company.legal?.struckOff ? { field: "siren", error: "Cette entreprise est radiée : elle ne peut pas ouvrir d'espace." }
    : { field: "siren", error: "Recherchez votre entreprise, puis choisissez-la dans la liste ou cliquez sur « Rechercher »." };
  const step2Issues = [
    !firstName.trim() && { field: "firstName", error: "Indiquez votre prénom." },
    !lastName.trim() && { field: "lastName", error: "Indiquez votre nom." },
    !fn && { field: "jobTitle", error: "Choisissez votre fonction." },
    fn === "Autre" && fnOther.trim().length < 2 && { field: "jobTitleOther", error: "Précisez votre fonction." },
    !claim && { field: "claim", error: "Indiquez si vous êtes représentant légal ou si vous agissez pour le compte du dirigeant." },
    claim === "mandated" && mandateName.trim().length < 3 && { field: "mandateName", error: "Indiquez le prénom et le nom du dirigeant." },
    claim === "mandated" && !mandateOk && mandateName.trim().length >= 3 && { field: "mandateEmail", error: "Indiquez une adresse mail valide pour le dirigeant." },
    !emailShapeOk && { field: "email", error: "Indiquez une adresse mail valide, par exemple camille@martin-industries.fr." },
    personal && { field: "email", error: `${domain} est une messagerie personnelle. Utilisez l'adresse de votre entreprise : c'est elle qui prouve votre lien avec elle.` },
  ].filter(Boolean) as Issue[];

  /** Étape 2 → 3 : vérification au registre et du domaine, puis passage automatique si tout est clair. */
  function verifyPerson(force = false) {
    if (force && check) return go(2);
    startCheck(async () => {
      try {
        const r = await checkSignupPerson({ siren: !noSiren && company && company.status !== "invalid" ? company.siren : "", firstName, lastName, claim: claim ?? "", mandateName, mandateEmail, email });
        if (r.error) { setErr({ error: r.error, field: r.field }); return; }
        setCheck(r.check ?? null);
        const clean = r.check && r.check.signals.length === 0 && r.check.registry.status !== "unavailable";
        if (clean) go(2);
      } catch {
        setErr({ error: "Vérification impossible pour le moment (connexion ?). Réessayez." });
      }
    });
  }
  const resetCheck = () => setCheck(null);

  // Partenaires (cabinet, assureur, banque) : écran à part, atteint par un lien discret
  if (!kind) {
    return (
      <section aria-labelledby="kind-title" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h2 id="kind-title" className="text-lg font-semibold text-slate-900">Vous équipez des entreprises&nbsp;?</h2>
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
            <ArrowRight aria-hidden className="h-4 w-4 text-slate-500" />
          </button>
        ))}
        <p className="pt-2 text-xs text-slate-500">
          <Briefcase className="mr-1 inline h-3.5 w-3.5" /> Votre habilitation (Ordre, ORIAS, ACPR) est vérifiée avant de pouvoir équiper des clients.
        </p>
        <button type="button" onClick={() => setKind("company")} className="text-sm font-medium text-brand-700 hover:underline">
          Non, je déclare mon entreprise
        </button>
      </section>
    );
  }

  return (
    <div ref={top} className="scroll-mt-6">
      {kind !== "company" && !invite && !partner && (
        <button type="button" onClick={() => { setKind("company"); setStep(0); }} className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 hover:bg-brand-100">
          {KINDS.find((k) => k.id === kind)?.title} · changer
        </button>
      )}
      <Journey
        states={[0, 1, 2, 3, 4, 5].map((i): JourneyState => (i < step ? "done" : i === step ? "current" : "todo"))}
        onGo={(i) => go(i)}
      />

      <section aria-labelledby="step-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <h2 id="step-title" ref={heading} tabIndex={-1} className="flex items-center gap-2.5 text-lg font-semibold text-slate-900 outline-none">
        {(() => { const Icon = STEPS[step].icon; return <Icon aria-hidden className="h-5 w-5 text-brand-700" />; })()}
        {STEPS[step].title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">{STEPS[step].why}</p>
      {step < 2 && <p className="mb-6 mt-3 text-xs text-slate-600">Tous les champs sont obligatoires.</p>}
      {step === 2 && <div className="mb-6" />}

      {err?.error && !err.field && <div className="mb-4"><FormError message={err.error} /></div>}

      {step === 0 && (
        <div className="space-y-4">
          {!noSiren ? (
            <>
              <div>
                <Label htmlFor="siren">Votre entreprise</Label>
                <div className="flex gap-2">
                  <Autocomplete<CompanySuggestion>
                    source="company"
                    className="min-w-0 flex-1"
                    value={siren}
                    onChange={(v) => { setSiren(v); setCompany(null); clear("siren"); }}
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
                      "aria-invalid": sirenBadKey || !!fieldErr("siren") || undefined,
                      "aria-describedby": "siren-msg",
                      onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); if (sirenLooksValid(sirenDigits)) search(); } },
                      className: FIELD,
                    }}
                  />
                  <Button type="button" variant="secondary" onClick={() => search()} disabled={searching || !sirenLooksValid(sirenDigits)} className="shrink-0 px-4">
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Rechercher
                  </Button>
                </div>
                <FieldMsg
                  id="siren"
                  error={fieldErr("siren") ?? (sirenBadKey ? "Ce numéro ne correspond à aucun SIREN possible : vérifiez les 9 chiffres (une inversion suffit à le rendre faux)." : null)}
                  hint="Tapez son nom ou son SIREN (9 chiffres) : les suggestions viennent du registre national des entreprises."
                />
              </div>

              {company?.status === "invalid" && <FormError message={company.error} />}
              {company?.status === "taken" && <JoinExisting siren={company.siren} />}
              {company?.status === "found" && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-medium text-emerald-800"><BadgeCheck className="h-4 w-4" /> Trouvée au registre des entreprises</p>
                  {company.legal && (
                    <p className={cn("mt-2 rounded-md px-3 py-2 text-sm", company.legal.struckOff ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900")}>
                      {company.legal.struckOff ? "Cette entreprise est radiée : elle ne peut pas ouvrir d'espace." : `Annonce légale : ${company.legal.summary ?? "procédure en cours"}. Vous pouvez continuer ; vos partenaires verront cette information.`}
                    </p>
                  )}
                  <p className="mt-2 font-semibold">{company.name} <span className="font-normal text-slate-500">· {company.legalForm}</span></p>
                  <dl className="mt-2 space-y-1 text-sm text-slate-600">
                    <div><dt className="inline text-slate-500">SIREN : </dt><dd className="inline font-mono">{company.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}</dd></div>
                    <div><dt className="inline text-slate-500">Adresse : </dt><dd className="inline">{company.address}</dd></div>
                    <div><dt className="inline text-slate-500">Activité : </dt><dd className="inline">{company.activity}</dd></div>
                    {company.createdOn && <div><dt className="inline text-slate-500">Créée le : </dt><dd className="inline">{new Date(company.createdOn).toLocaleDateString("fr-FR")}</dd></div>}
                    <VatStatus siren={company.siren} />
                  </dl>
                  <p className="mt-3 text-xs text-slate-500">Ce n&apos;est pas la bonne ? Vérifiez le SIREN sur un Kbis ou une facture de l&apos;entreprise.</p>
                </div>
              )}
              {company?.status === "unknown" && (
                <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-600">SIREN valide, mais introuvable au registre pour le moment (entreprise très récente ?). Indiquez la raison sociale : elle sera vérifiée lors de la certification.</p>
                  <div>
                    <Label htmlFor="companyName">Raison sociale</Label>
                    <Input id="companyName" autoComplete="organization" value={companyName} onChange={(e) => { setCompanyName(e.target.value); clear("companyName"); }} placeholder="Martin Industries" aria-invalid={!!fieldErr("companyName") || undefined} aria-describedby="companyName-msg" />
                    <FieldMsg id="companyName" error={fieldErr("companyName")} />
                  </div>
                  <div>
                    <Label htmlFor="address">Adresse du siège</Label>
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
                    <FieldMsg id="address" hint="Elle servira à vous envoyer un code par courrier si besoin." />
                  </div>
                </div>
              )}
              <button type="button" onClick={() => { setNoSiren(true); setCompany(null); }} className="text-sm text-slate-500 hover:text-slate-800 hover:underline">
                Mon entreprise est en cours d&apos;immatriculation
              </button>
            </>
          ) : (
            <>
              <div>
                <Label htmlFor="companyName">Nom de l&apos;entreprise</Label>
                <Input id="companyName" autoComplete="organization" value={companyName} onChange={(e) => { setCompanyName(e.target.value); clear("companyName"); }} placeholder="Martin Industries" aria-invalid={!!fieldErr("companyName") || undefined} aria-describedby="companyName-msg" />
                <FieldMsg id="companyName" error={fieldErr("companyName")} hint="Vous ajouterez le SIREN dès qu'il sera attribué : il est nécessaire pour être certifié." />
              </div>
              <button type="button" onClick={() => setNoSiren(false)} className="text-sm text-slate-500 hover:text-slate-800 hover:underline">J&apos;ai un numéro SIREN</button>
            </>
          )}
          <Button type="button" className="h-11 w-full" onClick={() => (step1Ok ? go(1) : showIssue(step1Issue))}>
            {company?.status === "found" ? "C'est bien mon entreprise" : "Continuer"} <ArrowRight className="h-4 w-4" />
          </Button>
          <Help
            items={[
              { q: "Où trouver mon numéro SIREN ?", a: <>Sur l&apos;extrait Kbis, l&apos;avis de situation Insee, vos factures ou vos devis (9 premiers chiffres du SIRET). Vous pouvez aussi taper simplement le nom de l&apos;entreprise.</> },
              { q: "Mon entreprise n'apparaît pas", a: <>Essayez son nom commercial ou sa ville, ou saisissez le SIREN complet. Une entreprise créée il y a quelques jours peut ne pas encore être publiée : choisissez « en cours d&apos;immatriculation ».</> },
              { q: "Elle a déjà un espace Sentinelle", a: <>Une entreprise n&apos;a qu&apos;un espace. Demandez à le rejoindre : ses administrateurs reçoivent la demande. Si personne chez vous ne l&apos;a créé, signalez-le : c&apos;est peut-être une usurpation.</> },
            ]}
          />
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="firstName">Prénom</Label>
              <Input id="firstName" autoComplete="given-name" value={firstName} onChange={(e) => { setFirstName(e.target.value); clear("firstName"); resetCheck(); }} placeholder="Camille" aria-invalid={!!fieldErr("firstName") || undefined} aria-describedby="firstName-msg" />
              <FieldMsg id="firstName" error={fieldErr("firstName")} />
            </div>
            <div>
              <Label htmlFor="lastName">Nom</Label>
              <Input id="lastName" autoComplete="family-name" value={lastName} onChange={(e) => { setLastName(e.target.value); clear("lastName"); resetCheck(); }} placeholder="Martin" aria-invalid={!!fieldErr("lastName") || undefined} aria-describedby="lastName-msg" />
              <FieldMsg id="lastName" error={fieldErr("lastName")} />
            </div>
          </div>
          <p className="-mt-2 text-xs text-slate-500">Tels qu&apos;ils figurent sur votre pièce d&apos;identité : ils seront comparés au registre puis à votre identité.</p>

          <div>
            <Label htmlFor="jobTitle">Votre fonction</Label>
            <Select id="jobTitle" value={fn} onChange={(e) => { setFn(e.target.value); clear("jobTitle"); if (!claim && /Gérant|Président|général/.test(e.target.value)) setClaim("representative"); }} autoComplete="organization-title" aria-invalid={!!fieldErr("jobTitle") || undefined} aria-describedby="jobTitle-msg">
              <option value="">Choisissez…</option>
              {FUNCTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
              <option value="Autre">Autre</option>
            </Select>
            {fn === "Autre" && <><Input id="jobTitleOther" className="mt-2" value={fnOther} onChange={(e) => { setFnOther(e.target.value); clear("jobTitleOther"); }} placeholder="Précisez votre fonction" aria-label="Précisez votre fonction" aria-invalid={!!fieldErr("jobTitleOther") || undefined} aria-describedby="jobTitleOther-msg" /><FieldMsg id="jobTitleOther" error={fieldErr("jobTitleOther")} /></>}
            <FieldMsg id="jobTitle" error={fieldErr("jobTitle")} hint="Elle sert à vous envoyer les bonnes alertes (virements, factures, accès)." />
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-900">Avez-vous le droit d&apos;inscrire l&apos;entreprise ?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {([
                { id: "representative", icon: UserCheck, title: "Je suis représentant légal", text: "Gérant, président, directeur général…" },
                { id: "mandated", icon: Users, title: "J'agis pour le compte du dirigeant", text: "Il validera votre accès." },
              ] as const).map((o) => (
                <label key={o.id} className={cn("flex cursor-pointer gap-2.5 rounded-lg border p-3 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-brand-500/40", claim === o.id ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600" : fieldErr("claim") ? "border-red-300" : "border-slate-300 hover:border-brand-400")}>
                  <input id={`claim-${o.id}`} type="radio" name="claim-choice" value={o.id} aria-describedby="claim-msg" checked={claim === o.id} onChange={() => { setClaim(o.id); clear("claim"); resetCheck(); }} className="sr-only" />
                  <o.icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                  <span><span className="block font-semibold text-slate-900">{o.title}</span><span className="block text-xs text-slate-500">{o.text}</span></span>
                </label>
              ))}
            </div>
            <FieldMsg id="claim" error={fieldErr("claim")} hint={claim === "representative" && !noSiren ? "Votre nom sera comparé en direct au Registre national des entreprises." : undefined} />
          </fieldset>

          {claim === "mandated" && (
            <div className="space-y-3 rounded-lg bg-slate-50 p-3">
              <div>
                <Label htmlFor="mandateName">Nom du dirigeant</Label>
                <Input id="mandateName" value={mandateName} onChange={(e) => { setMandateName(e.target.value); clear("mandateName"); resetCheck(); }} placeholder="Prénom et nom" aria-invalid={!!fieldErr("mandateName") || undefined} aria-describedby="mandateName-msg" />
                <FieldMsg id="mandateName" error={fieldErr("mandateName")} hint="Il doit figurer au registre comme dirigeant de l'entreprise." />
              </div>
              <div>
                <Label htmlFor="mandateEmail">Son adresse professionnelle</Label>
                <Input id="mandateEmail" type="email" value={mandateEmail} onChange={(e) => { setMandateEmail(e.target.value.trim()); clear("mandateEmail"); resetCheck(); }} placeholder="dirigeant@votre-entreprise.fr" autoComplete="off" aria-invalid={!!fieldErr("mandateEmail") || undefined} aria-describedby="mandateEmail-msg" />
                <FieldMsg id="mandateEmail" error={fieldErr("mandateEmail")} hint="Après l'inscription, il recevra une demande pour valider votre accès. Rien n'est envoyé avant." />
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="email">Adresse mail professionnelle</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value.trim()); clear("email"); resetCheck(); }} placeholder="camille@martin-industries.fr" aria-invalid={personal || !!fieldErr("email") || undefined} aria-describedby="email-msg" />
            <EmailTypoHint value={email} onFix={setEmail} />
            {personal ? (
              <FieldMsg id="email" error={`${domain} est une messagerie personnelle. Utilisez l'adresse de votre entreprise : c'est elle qui prouve votre lien avec elle.`} />
            ) : fieldErr("email") ? (
              <FieldMsg id="email" error={fieldErr("email")} />
            ) : emailOk ? (
              <p id="email-msg" className="mt-1.5 flex items-start gap-1 text-xs text-emerald-700">
                <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" /><span>Le domaine <span className="font-medium">{domain}</span> sera proposé pour certifier les mails de l&apos;entreprise.</span>
              </p>
            ) : (
              <FieldMsg id="email" hint="Celle de votre entreprise : les messageries personnelles (Gmail, Orange…) ne sont pas acceptées." />
            )}
          </div>

          {check && <PersonCheckResult check={check} claim={claim} onSwitchToMandate={() => { setClaim("mandated"); resetCheck(); }} />}

          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="h-11" onClick={() => go(0)}><ArrowLeft aria-hidden className="h-4 w-4" /> Retour</Button>
            <Button type="button" className="h-11 flex-1" disabled={checking} onClick={() => (step2Issues.length ? showIssue(step2Issues[0]) : verifyPerson(!!check))}>
              {checking ? <><Loader2 className="h-4 w-4 animate-spin" /> Vérification au registre…</> : check ? <>Continuer quand même <ArrowRight className="h-4 w-4" /></> : <>Vérifier et continuer <ArrowRight className="h-4 w-4" /></>}
            </Button>
          </div>
          <Help
            items={[
              { q: "Pourquoi une adresse professionnelle ?", a: <>Elle prouve que vous faites partie de l&apos;entreprise, et son domaine (ex. martin-industries.fr) servira à certifier vos mails auprès de vos partenaires.</> },
              { q: "Je ne suis pas le dirigeant", a: <>Choisissez « J&apos;agis pour le compte du dirigeant ». Vous créez l&apos;espace tout de suite ; le dirigeant valide ensuite votre accès d&apos;un clic. En attendant, les actions sensibles (RIB, IBAN) restent bloquées.</> },
              { q: "Mon nom n'est pas trouvé au registre", a: <>Vérifiez l&apos;orthographe et utilisez le nom de naissance si c&apos;est lui qui est inscrit. Sinon, vous pourrez prouver votre lien par délégation ou par un code envoyé par courrier au siège.</> },
              { q: "Que faites-vous de ces informations ?", a: <>Elles servent uniquement à vérifier qui agit pour l&apos;entreprise. La liste des dirigeants n&apos;est jamais affichée ni conservée : nous gardons seulement le résultat.</> },
            ]}
          />
        </div>
      )}

      {step === 2 && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            // Envoi géré à la main : React ne vide pas le formulaire (cases cochées et code restent en place après une erreur)
            e.preventDefault();
            const submitter = (e.nativeEvent as SubmitEvent).submitter;
            const fd = new FormData(e.currentTarget);
            if (submitter?.id === "send-code") { setSends((n) => n + 1); return startSubmit(() => sendCode(fd)); }
            const missing = !/^\d{6}$/.test(code) ? { field: "code", error: "Saisissez le code à 6 chiffres reçu par mail." } : !honor ? { field: "honor", error: "Confirmez sur l'honneur être habilité(e) à inscrire l'entreprise." } : !consent ? { field: "consent", error: "Acceptez les conditions d'utilisation pour continuer." } : null;
            if (missing) { setErr(missing); document.getElementById(missing.field)?.focus(); return; }
            startSubmit(() => action(fd));
          }}
        >
          {invite && <input type="hidden" name="invite" value={invite} />}
          {partner && <input type="hidden" name="partner" value={partner.token} />}
          <input type="hidden" name="kind" value={kind} />
          {!noSiren && company && company.status !== "invalid" && <input type="hidden" name="siren" value={company.siren} />}
          <input type="hidden" name="companyName" value={companyName} />
          {address && <input type="hidden" name="address" value={address} />}
          <input type="hidden" name="firstName" value={firstName} />
          <input type="hidden" name="lastName" value={lastName} />
          <input type="hidden" name="jobTitle" value={jobTitle} />
          <input type="hidden" name="claim" value={claim ?? ""} />
          {claim === "mandated" && <><input type="hidden" name="mandateName" value={mandateName} /><input type="hidden" name="mandateEmail" value={mandateEmail} /></>}
          <input type="hidden" name="email" value={email} />

          <dl className="divide-y divide-slate-200 rounded-xl bg-slate-50 px-4 text-sm">
            <Recap label="Entreprise" value={<>{companyName}{company?.status === "found" && <span className="text-slate-500"> · SIREN {company.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}</span>}</>} onEdit={() => go(0)} />
            <Recap label="Vous" value={<>{fullName} · {jobTitle}<span className="block text-slate-500">{claim === "representative" ? "Représentant légal" : `Pour le compte de ${mandateName}`}</span></>} onEdit={() => go(1)} />
            <Recap label="Adresse" value={email} onEdit={() => go(1)} />
          </dl>

          <Captcha resetKey={sends} />
          {!codeState?.sent ? (
            <div className="space-y-3">
              <Button id="send-code" type="submit" className="h-11 w-full" disabled={sending || cooldown > 0}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {cooldown > 0 ? `Nouvel envoi possible dans ${cooldown} s` : `Envoyer le code à ${email}`}
              </Button>
              <FormError message={codeState?.error} />
            </div>
          ) : (
            <div>
              <Label htmlFor="code">Code reçu à {email}</Label>
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); clear("code"); }}
                onPaste={(e) => { const d = e.clipboardData.getData("text").replace(/\D/g, ""); if (d.length >= 6) { e.preventDefault(); setCode(d.slice(0, 6)); } }}
                placeholder="123456"
                className="text-center text-lg tracking-[0.4em]"
                aria-invalid={!!fieldErr("code") || undefined}
                aria-describedby="code-msg"
                autoFocus
              />
              <FieldMsg id="code" error={fieldErr("code")} hint="Valable 10 minutes. Seul le dernier code reçu fonctionne." />
              {tries >= 3 && <p className="mt-1.5 text-xs text-amber-800">Plusieurs essais sans succès : demandez un nouveau code, et vérifiez qu&apos;il s&apos;agit du mail le plus récent.</p>}
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <button id="send-code" type="submit" className="text-brand-700 hover:underline disabled:text-slate-400 disabled:no-underline" disabled={sending || cooldown > 0}>
                  {cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : "Renvoyer le code"}
                </button>
                <button type="button" onClick={() => go(1)} className="text-slate-500 hover:underline">Changer d&apos;adresse</button>
              </div>
              {codeState?.error && <div className="mt-2"><FormError message={codeState.error} /></div>}
            </div>
          )}

          <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm text-slate-700", fieldErr("honor") ? "border-red-300 bg-red-50/40" : "border-slate-200")}>
            <input id="honor" type="checkbox" name="honor" checked={honor} onChange={(e) => { setHonor(e.target.checked); clear("honor"); }} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" aria-invalid={!!fieldErr("honor") || undefined} />
            <span>
              Je certifie sur l&apos;honneur être <span className="font-medium text-slate-800">{fullName || "la personne indiquée"}</span> et être habilité(e) à inscrire <span className="font-medium text-slate-800">{companyName}</span>
              {claim === "mandated" ? <> à la demande de {mandateName}</> : null}. Une fausse déclaration est passible de poursuites (article 441-7 du code pénal).
            </span>
          </label>
          <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm text-slate-700", fieldErr("consent") ? "border-red-300 bg-red-50/40" : "border-slate-200")}>
            <input id="consent" type="checkbox" name="consent" checked={consent} onChange={(e) => { setConsent(e.target.checked); clear("consent"); }} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" aria-invalid={!!fieldErr("consent") || undefined} aria-describedby="consent-info" />
            <span>
              J&apos;ai lu et j&apos;accepte les{" "}
              <a href="/conditions" target="_blank" rel="noopener" className="font-medium text-brand-700 underline underline-offset-2">conditions d&apos;utilisation<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span></a>.
              <span id="consent-info" className="mt-1 block text-xs text-slate-500">
                Vos données servent à protéger l&apos;entreprise contre la fraude. Détails dans la{" "}
                <a href="/confidentialite" target="_blank" rel="noopener" className="underline underline-offset-2">politique de confidentialité<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span></a>.
              </span>
            </span>
          </label>
          {partner && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
              <input id="partnerConsent" type="checkbox" name="partnerConsent" checked={partnerConsent} onChange={(e) => setPartnerConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" aria-describedby="partner-consent-info" />
              <span>
                J&apos;accepte que <span className="font-medium text-slate-800">{partner.name}</span> suive notre niveau de protection.
                <span id="partner-consent-info" className="mt-1 block text-xs text-slate-500">
                  Facultatif. Il verra des indicateurs (niveau, alertes et leur gravité), jamais vos mails, IBAN ni montants.
                  Sans cette case, la demande vous attendra dans « À traiter ». Retrait possible à tout moment dans Mon entreprise.
                </span>
              </span>
            </label>
          )}
          {(err?.field === "honor" || err?.field === "consent") && <FormError message={err.error} />}

          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="h-11" onClick={() => go(1)} disabled={pending}><ArrowLeft aria-hidden className="h-4 w-4" /> Retour</Button>
            <Button id="create-space" type="submit" className="h-11 flex-1" disabled={pending || !codeState?.sent}>
              {pending ? <><Loader2 className="h-4 w-4 animate-spin" /> Création de l&apos;espace…</> : invite ? "Créer ma page et rejoindre le réseau" : "Créer l'espace de l'entreprise"}
            </Button>
          </div>
          <p className="text-xs text-slate-500">Ensuite, trois preuves rapides (identité, lien avec l&apos;entreprise, téléphone) : environ 3 minutes.</p>
          <Help
            items={[
              { q: "Je ne reçois pas le code", a: <>Attendez une minute, puis regardez dans les courriers indésirables. L&apos;expéditeur est « Sentinelle ». Vérifiez aussi l&apos;adresse ci-dessus. Certaines messageries d&apos;entreprise retiennent les mails automatiques : demandez à votre prestataire informatique d&apos;autoriser l&apos;expéditeur.</> },
              { q: "Pourquoi pas de mot de passe ?", a: <>Un code à usage unique ne peut pas être réutilisé ni deviné, et il prouve à chaque fois que vous recevez bien les mails de cette adresse. Vous pourrez ajouter un mot de passe plus tard.</> },
              { q: "Que se passe-t-il si je ferme la page ?", a: <>Vos réponses restent dans cet onglet : en revenant, vous reprenez où vous en étiez. Le code, lui, n&apos;est jamais enregistré.</> },
            ]}
          />
        </form>
      )}

      </section>

      {kind === "company" && step === 0 && !invite && !partner && (
        <p className="mt-6 text-center text-sm">
          <button type="button" onClick={() => setKind(null)} className="rounded text-slate-600 underline underline-offset-2 hover:text-slate-900">
            Vous êtes un cabinet, un assureur ou une banque&nbsp;?
          </button>
        </p>
      )}
    </div>
  );
}

function Recap({ label, value, onEdit }: { label: string; value: ReactNode; onEdit: () => void }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <dt className="w-20 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-slate-800">{value}</dd>
      <button type="button" onClick={onEdit} className="shrink-0 text-xs text-brand-700 hover:underline" aria-label={`Modifier : ${label}`}><Pencil className="inline h-3 w-3" /> Modifier</button>
    </div>
  );
}

/** Résultat des vérifications de l'étape 2 : ce qui est confirmé, ce qui sera vérifié de plus près. */
function PersonCheckResult({ check, claim, onSwitchToMandate }: { check: PersonCheck; claim: string | null; onSwitchToMandate: () => void }) {
  const r = check.registry;
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3 text-sm" aria-live="polite">
      {r.status === "match" && <p className="flex items-start gap-2 text-emerald-800"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" /> {claim === "representative" ? "Vous figurez" : "Le dirigeant figure"} au Registre national des entreprises{r.role ? ` (${r.role})` : ""}.{claim === "representative" && " Votre lien avec l'entreprise est prouvé."}</p>}
      {r.status === "nomatch" && (
        <div className="text-amber-900">
          <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {claim === "representative" ? "Ce nom ne figure pas parmi les dirigeants inscrits au registre." : "Ce nom ne figure pas parmi les dirigeants inscrits au registre."}</p>
          <p className="mt-1 pl-6 text-xs text-slate-600">Vérifiez l&apos;orthographe (nom de naissance). Vous pouvez continuer : il faudra prouver votre lien par délégation ou par courrier.</p>
          {claim === "representative" && <button type="button" onClick={onSwitchToMandate} className="mt-1 pl-6 text-xs font-medium text-brand-700 hover:underline">Je ne suis pas dirigeant : j&apos;agis pour son compte</button>}
        </div>
      )}
      {r.status === "unavailable" && <p className="flex items-start gap-2 text-slate-600"><CircleHelp className="mt-0.5 h-4 w-4 shrink-0" /> Le registre ne répond pas pour le moment : la vérification sera faite à l&apos;étape suivante.</p>}
      {check.domain?.recent && (
        <p className="flex items-start gap-2 text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Le domaine de votre adresse a été créé {check.domain.label}{check.domain.simulated ? " (simulé en démo)" : ""}. C&apos;est fréquent chez les fraudeurs : votre compte sera vérifié de plus près.</p>
      )}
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
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Votre nom" aria-label="Votre nom" />
            <Input value={email} onChange={(e) => setEmail(e.target.value.trim())} type="email" placeholder="Adresse professionnelle" aria-label="Adresse professionnelle" />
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

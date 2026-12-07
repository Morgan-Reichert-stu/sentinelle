"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, Check, Fingerprint, IdCard, Landmark, Loader2, Mail, MailOpen, Phone, UserCheck, UserRound } from "lucide-react";
import { Button, DemoTag, FormError, Input, cn } from "@/components/ui";
import { checkRegistryLink, confirmOrgLink, confirmPhone, proveMyIdentity, startDelegation, startMailCode, startPhone, type VerifyState } from "./actions";

/**
 * VÉRIFICATION DU COMPTE : les 6 preuves, dans l'ordre. Les trois premières sont faites à l'inscription
 * (entreprise au registre, personne, adresse mail par code). Les trois suivantes se font ici.
 * Chaque étape dit POURQUOI on la demande. On peut continuer plus tard (accès limité).
 */
type Props = { companyName: string; fullName: string; email: string; identity: string | null; orgLink: string | null; phone: string | null; partnerAttest: boolean; mandate: { name: string; email: string } | null; signals: string[] };

const IDENTITY_LABEL: Record<string, string> = { digital_id: "Identité numérique", id_document: "Pièce d'identité et selfie", partner: "Attestation de votre cabinet ou banque" };
const LINK_LABEL: Record<string, string> = { registry: "Dirigeant au Registre national des entreprises", delegation: "Délégation validée par le dirigeant", mail: "Code reçu par courrier au siège" };

export function AccountVerification(p: Props) {
  const steps = [
    { done: true, title: "Entreprise identifiée", detail: p.companyName, icon: Building2 },
    { done: true, title: "Vous", detail: p.fullName, icon: UserRound },
    { done: true, title: "Adresse mail prouvée", detail: p.email, icon: Mail },
    { done: !!p.identity, title: "Votre identité", detail: p.identity ? IDENTITY_LABEL[p.identity] : "Prouvez que vous êtes bien une vraie personne, avec ce nom.", icon: Fingerprint },
    { done: !!p.orgLink, title: "Votre lien avec l'entreprise", detail: p.orgLink ? LINK_LABEL[p.orgLink] : "Prouvez que vous avez le droit d'agir pour l'entreprise.", icon: Building2 },
    { done: !!p.phone, title: "Téléphone de confiance", detail: p.phone ?? "Il servira à valider les actions sensibles, comme publier un nouveau RIB.", icon: Phone },
  ];
  const count = steps.filter((s) => s.done).length;
  // Inscription terminée : le brouillon du formulaire n'a plus lieu d'être
  useEffect(() => { sessionStorage.removeItem("sentinelle-signup-draft"); }, []);
  const current = steps.findIndex((s) => !s.done);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Vérifions votre compte</h1>
      <p className="mt-1 text-sm text-slate-500">
        Vos partenaires doivent pouvoir vous faire confiance. Chaque preuve rend {p.companyName} plus difficile à usurper.
      </p>

      {p.signals.length > 0 && count < 6 && (
        <div className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Votre compte sera vérifié de plus près</p>
            <ul className="mt-0.5 text-amber-800">{p.signals.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-1 text-xs text-amber-800">Rien d&apos;anormal si vous êtes de bonne foi : terminez simplement les preuves ci-dessous.</p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium text-slate-900">{count === 6 ? "Compte vérifié" : `${count} preuves sur 6`}</span>
          <span className="text-slate-500">{count === 6 ? "Merci" : `${6 - count} restante${6 - count > 1 ? "s" : ""}`}</span>
        </div>
        <div className="mt-2 flex gap-1">
          {steps.map((s, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", s.done ? "bg-emerald-500" : i === current ? "bg-brand-600" : "bg-slate-200")} />)}
        </div>
      </div>

      <ol className="mt-6 space-y-2">
        {steps.map((s, i) => (
          <li key={s.title} className={cn("rounded-lg border", i === current ? "border-brand-300 bg-white" : "border-slate-200 bg-white")}>
            <div className="flex items-start gap-3 p-4">
              <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold", s.done ? "bg-emerald-500 text-white" : i === current ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-500")}>
                {s.done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("font-semibold", s.done ? "text-slate-700" : "text-slate-900")}>{s.title}</p>
                <p className="mt-0.5 text-sm text-slate-500">{s.detail}</p>
                {i === current && i === 3 && <IdentityStep partnerAttest={p.partnerAttest} />}
                {i === current && i === 4 && <OrgLinkStep fullName={p.fullName} mandate={p.mandate} />}
                {i === current && i === 5 && <PhoneStep />}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/reseau/certification?welcome=1" className={cn("inline-flex h-11 items-center gap-2 rounded-md px-5 text-sm font-semibold transition-colors", count === 6 ? "bg-brand-700 text-white hover:bg-brand-800" : "text-slate-600 hover:bg-slate-100")}>
          {count === 6 ? "Accéder à mon espace" : "Continuer plus tard"} <ArrowRight className="h-4 w-4" />
        </Link>
        {count < 6 && <p className="text-xs text-slate-500">Tant que votre identité n&apos;est pas prouvée, la publication d&apos;un RIB reste bloquée.</p>}
      </div>
    </div>
  );
}

function Result({ state }: { state: VerifyState }) {
  if (!state) return null;
  return (
    <div className="mt-2 space-y-1.5">
      <FormError message={state.error} />
      {state.ok && !state.error && <p className="text-sm text-emerald-700">{state.ok}</p>}
      {state.demoCode && (
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <DemoTag title="Envoi simulé pour la démonstration" /> Code reçu : <span className="font-mono font-semibold tracking-widest text-slate-900">{state.demoCode}</span>
        </p>
      )}
    </div>
  );
}

/* ---------- 4. Identité ---------- */
function IdentityStep({ partnerAttest }: { partnerAttest: boolean }) {
  const [state, setState] = useState<VerifyState>();
  const [pending, start] = useTransition();
  const [running, setRunning] = useState<string | null>(null);
  const methods = [
    { id: "digital_id" as const, icon: Fingerprint, title: "Identité numérique", text: "FranceConnect+ ou Identité Numérique La Poste.", demo: true },
    { id: "id_document" as const, icon: IdCard, title: "Pièce d'identité et selfie", text: "Prestataire certifié par l'ANSSI. Rien n'est conservé.", demo: true },
    { id: "partner" as const, icon: Landmark, title: "Attestation de votre cabinet ou banque", text: partnerAttest ? "Votre partenaire a déjà vérifié votre identité." : "Aucune attestation disponible pour l'instant.", demo: false, disabled: !partnerAttest },
  ];
  return (
    <div className="mt-3 space-y-2">
      {methods.map((m) => (
        <button
          key={m.id}
          type="button"
          disabled={pending || m.disabled}
          onClick={() => { setRunning(m.id); start(async () => { await new Promise((r) => setTimeout(r, m.demo ? 1200 : 300)); setState(await proveMyIdentity(m.id)); setRunning(null); }); }}
          className="flex w-full items-center gap-3 rounded-md border border-slate-200 p-3 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/40 disabled:opacity-50"
        >
          <m.icon className="h-5 w-5 shrink-0 text-brand-700" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">{m.title} {m.demo && <DemoTag title="Parcours simulé pour la démonstration" />}</span>
            <span className="block text-xs text-slate-500">{m.text}</span>
          </span>
          {running === m.id ? <Loader2 className="h-4 w-4 animate-spin text-brand-700" /> : <ArrowRight className="h-4 w-4 text-slate-300" />}
        </button>
      ))}
      <Result state={state} />
    </div>
  );
}

/* ---------- 5. Lien avec l'entreprise ---------- */
function OrgLinkStep({ fullName, mandate }: { fullName: string; mandate: Props["mandate"] }) {
  const [registry, setRegistry] = useState<VerifyState>();
  const [checking, startCheck] = useTransition();
  const [mode, setMode] = useState<"delegation" | "mail" | null>(mandate ? "delegation" : null);
  const [delegation, askDelegation, asking] = useActionState(startDelegation, undefined);
  const [mail, setMail] = useState<VerifyState>();
  const [mailPending, startMail] = useTransition();
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState<VerifyState>();
  const [confirming, startConfirm] = useTransition();
  const sent = mode === "delegation" ? delegation?.ok && !delegation.error : mode === "mail" ? mail?.ok && !mail.error : false;

  return (
    <div className="mt-3 space-y-3">
      {mandate && (
        <p className="text-sm text-slate-700">Vous agissez pour le compte de <b className="font-semibold">{mandate.name}</b> : envoyez-lui la demande de validation.</p>
      )}
      {!mandate && <div className="rounded-md bg-slate-50 p-3">
        <p className="text-sm text-slate-700">Si <b className="font-semibold">{fullName}</b> est dirigeant, le Registre national des entreprises suffit.</p>
        <Button type="button" variant="secondary" className="mt-2" disabled={checking} onClick={() => startCheck(async () => setRegistry(await checkRegistryLink()))}>
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />} Vérifier au registre
        </Button>
        <Result state={registry} />
      </div>}

      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => setMode("delegation")} className={cn("rounded-md border p-3 text-left text-sm transition-colors", mode === "delegation" ? "border-brand-600 bg-brand-50/50" : "border-slate-200 hover:border-brand-300")}>
          <span className="flex items-center gap-2 font-semibold text-slate-900"><UserCheck className="h-4 w-4 text-brand-700" /> Délégation du dirigeant</span>
          <span className="mt-0.5 block text-xs text-slate-500">Il valide votre accès en un clic.</span>
        </button>
        <button type="button" onClick={() => setMode("mail")} className={cn("rounded-md border p-3 text-left text-sm transition-colors", mode === "mail" ? "border-brand-600 bg-brand-50/50" : "border-slate-200 hover:border-brand-300")}>
          <span className="flex items-center gap-2 font-semibold text-slate-900"><MailOpen className="h-4 w-4 text-brand-700" /> Code par courrier</span>
          <span className="mt-0.5 block text-xs text-slate-500">Envoyé à l&apos;adresse du siège.</span>
        </button>
      </div>

      {mode === "delegation" && !sent && (
        <form action={askDelegation} className="flex gap-2">
          <Input name="email" type="email" placeholder="Adresse mail du dirigeant" defaultValue={mandate?.email} aria-label="Adresse mail du dirigeant" required />
          <Button type="submit" disabled={asking}>{asking ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Envoyer</Button>
        </form>
      )}
      {mode === "delegation" && <Result state={delegation} />}
      {mode === "mail" && !sent && (
        <Button type="button" disabled={mailPending} onClick={() => startMail(async () => setMail(await startMailCode()))}>
          {mailPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Envoyer le courrier
        </Button>
      )}
      {mode === "mail" && <Result state={mail} />}

      {sent && mode && (
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder={mode === "delegation" ? "Code de validation du dirigeant" : "Code reçu par courrier"} />
          <Button type="button" disabled={confirming || code.length !== 6} onClick={() => startConfirm(async () => setConfirm(await confirmOrgLink(mode, code)))}>Valider</Button>
        </div>
      )}
      <Result state={confirm} />
    </div>
  );
}

/* ---------- 6. Téléphone de confiance ---------- */
function PhoneStep() {
  const [sent, send, sending] = useActionState(startPhone, undefined);
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState<VerifyState>();
  const [confirming, start] = useTransition();
  return (
    <div className="mt-3 space-y-2">
      {!(sent?.ok && !sent.error) ? (
        <form action={send} className="flex gap-2">
          <Input name="phone" type="tel" inputMode="tel" placeholder="06 12 34 56 78" required />
          <Button type="submit" disabled={sending}>{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Recevoir un code</Button>
        </form>
      ) : (
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="Code reçu par SMS" />
          <Button type="button" disabled={confirming || code.length !== 6} onClick={() => start(async () => setConfirm(await confirmPhone(code)))}>Valider</Button>
        </div>
      )}
      <Result state={sent} />
      <Result state={confirm} />
    </div>
  );
}

"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, Smartphone, Check, Fingerprint, IdCard, Landmark, Loader2, Mail, MailOpen, Phone, UserCheck, UserRound } from "lucide-react";
import { Button, DemoTag, FormError, Input, cn } from "@/components/ui";
import { checkRegistryLink, confirmOrgLink, confirmPhone, myDelegationStatus, phoneLinkDone, proveMyIdentity, startDelegation, startMailCode, startPhone, startPhoneLink, type VerifyState } from "./actions";
import { useRouter } from "next/navigation";
import { Journey, type JourneyState } from "@/components/onboarding/journey";

/**
 * VÉRIFICATION DU COMPTE : les 6 preuves, dans l'ordre. Les trois premières sont faites à l'inscription
 * (entreprise au registre, personne, adresse mail par code). Les trois suivantes se font ici.
 * Chaque étape dit POURQUOI on la demande. On peut continuer plus tard (accès limité).
 */
type Props = { companyName: string; fullName: string; email: string; identity: string | null; orgLink: string | null; phone: string | null; partnerAttest: boolean; mandate: { name: string; email: string } | null; signals: string[]; demo: boolean };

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
      <Journey states={steps.map((s, i): JourneyState => (s.done ? "done" : i === current ? "current" : "todo"))} />
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Vérifions votre compte</h1>
      <p className="mt-2 max-w-xl text-base text-slate-600">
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

      <p className="mt-6 text-sm font-medium text-slate-900" aria-live="polite">
        {count === 6 ? "Compte vérifié : merci." : `${count} preuves sur 6 · ${6 - count} restante${6 - count > 1 ? "s" : ""}`}
      </p>

      <ol className="mt-3 space-y-3" aria-label="Les 6 preuves">
        {steps.map((s, i) => (
          <li key={s.title} aria-current={i === current ? "step" : undefined} className={cn("rounded-2xl border bg-white shadow-sm", i === current ? "border-brand-400 ring-1 ring-brand-400" : "border-slate-200")}>
            <div className="flex items-start gap-3 p-4 sm:p-5">
              <span aria-hidden className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold", s.done ? "bg-emerald-500 text-white" : i === current ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-500")}>
                {s.done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className={cn("font-semibold", s.done ? "text-slate-700" : "text-slate-900")}>{s.title}<span className="sr-only">{s.done ? " (faite)" : i === current ? " (en cours)" : " (à faire)"}</span></h2>
                <p className="mt-0.5 text-sm text-slate-600">{s.detail}</p>
                {i === current && i === 3 && <IdentityStep partnerAttest={p.partnerAttest} />}
                {i === current && i === 4 && <OrgLinkStep fullName={p.fullName} mandate={p.mandate} />}
                {i === current && i === 5 && <PhoneStep demo={p.demo} />}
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
          {running === m.id ? <Loader2 className="h-4 w-4 animate-spin text-brand-700" /> : <ArrowRight aria-hidden className="h-4 w-4 text-slate-500" />}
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
  const sent = mode === "mail" ? mail?.ok && !mail.error : false;
  // Une demande déjà envoyée (page rechargée) : on reprend l'attente
  const [pendingTo, setPendingTo] = useState<string | null>(null);
  useEffect(() => {
    myDelegationStatus().then((d) => { if (d.status === "pending" && d.to) { setPendingTo(d.to); setMode("delegation"); } }).catch(() => {});
  }, []);
  const waiting = mode === "delegation" && (!!delegation?.ok || !!pendingTo);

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

      {mode === "delegation" && !waiting && (
        <form action={askDelegation} className="space-y-1.5">
          <label htmlFor="leader-email" className="block text-sm font-medium text-slate-900">Adresse professionnelle du dirigeant</label>
          <div className="flex gap-2">
            <Input id="leader-email" name="email" type="email" autoComplete="off" placeholder="dirigeant@votre-entreprise.fr" defaultValue={mandate?.email} aria-describedby="leader-email-hint" required />
            <Button type="submit" disabled={asking}>{asking ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Envoyer la demande</Button>
          </div>
          <p id="leader-email-hint" className="text-xs text-slate-600">Sur le même domaine que votre adresse. Il recevra un lien pour confirmer, sans créer de compte.</p>
          {delegation?.error && <FormError message={delegation.error} />}
          {delegation?.recentDomain && (
            <Button type="button" variant="secondary" onClick={() => setMode("mail")}>
              <MailOpen className="h-4 w-4" /> Recevoir un code par courrier au siège
            </Button>
          )}
        </form>
      )}
      {waiting && <DelegationWaiting message={delegation?.ok ?? `Demande envoyée à ${pendingTo}. Cette étape se cochera dès qu'il aura confirmé.`} demoUrl={delegation?.demoUrl} onRetry={() => setPendingTo(null)} />}
      {mode === "mail" && !sent && (
        <Button type="button" disabled={mailPending} onClick={() => startMail(async () => setMail(await startMailCode()))}>
          {mailPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Envoyer le courrier
        </Button>
      )}
      {mode === "mail" && <Result state={mail} />}

      {sent && mode === "mail" && (
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="Code reçu par courrier" aria-label="Code reçu par courrier" />
          <Button type="button" disabled={confirming || code.length !== 6} onClick={() => startConfirm(async () => setConfirm(await confirmOrgLink("mail", code)))}>Valider</Button>
        </div>
      )}
      <Result state={confirm} />
    </div>
  );
}

/** Demande envoyée au dirigeant : on attend sa réponse (vérifiée toutes les 5 secondes). */
function DelegationWaiting({ message, demoUrl, onRetry }: { message: string; demoUrl?: string; onRetry: () => void }) {
  const router = useRouter();
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const d = await myDelegationStatus();
        if (d.status === "accepted") { clearInterval(t); router.refresh(); }
        if (d.status === "refused" || d.status === "expired") { clearInterval(t); setRefused(true); }
      } catch { /* réseau : on réessaie au prochain tour */ }
    }, 5000);
    return () => clearInterval(t);
  }, [router]);
  if (refused) {
    return (
      <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        La demande n&apos;a pas été confirmée (refusée ou expirée).{" "}
        <button type="button" onClick={onRetry} className="font-medium underline">Refaire une demande</button> ou choisissez le code par courrier.
      </div>
    );
  }
  return (
    <div className="space-y-2 rounded-md bg-slate-50 p-3 text-sm" aria-live="polite">
      <p className="flex items-start gap-2 text-slate-700"><Loader2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-brand-700 motion-reduce:animate-none" /> {message}</p>
      {demoUrl && (
        <p className="flex flex-wrap items-center gap-2 text-slate-600">
          <DemoTag title="Adresses fictives : le mail est simulé pour la démonstration" />
          <a href={demoUrl} target="_blank" rel="noopener" className="font-medium text-brand-700 underline underline-offset-2">Ouvrir le lien reçu par le dirigeant</a>
        </p>
      )}
      <button type="button" onClick={onRetry} className="text-xs text-slate-600 underline underline-offset-2 hover:text-slate-900">Changer d&apos;adresse ou renvoyer</button>
    </div>
  );
}

/* ---------- 6. Téléphone de confiance ---------- */
/** QR code à scanner avec le téléphone (connecté au même compte) ; SMS en secours, en démo seulement. */
function PhoneStep({ demo }: { demo: boolean }) {
  const router = useRouter();
  const [link, setLink] = useState<{ error?: string; id?: string; url?: string; svg?: string } | null>(null);
  const [status, setStatus] = useState<"pending" | "linked" | "expired" | "unknown">("pending");
  const [creating, startCreate] = useTransition();
  const [sms, setSms] = useState(false);

  // Attend que le téléphone confirme (vérification toutes les 2 secondes, 10 minutes au plus)
  useEffect(() => {
    if (!link?.id) return;
    let alive = true;
    const t = setInterval(async () => {
      const st = await phoneLinkDone(link.id!);
      if (!alive) return;
      setStatus(st);
      if (st !== "pending") clearInterval(t);
      if (st === "linked") router.refresh();
    }, 2000);
    return () => { alive = false; clearInterval(t); };
  }, [link?.id, router]);

  const create = () => startCreate(async () => { setStatus("pending"); setLink(await startPhoneLink()); });

  return (
    <div className="mt-3 space-y-3">
      {!link?.svg ? (
        <>
          <Button type="button" disabled={creating} onClick={create}>
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />} Afficher le QR code
          </Button>
          <FormError message={link?.error} />
        </>
      ) : status === "expired" ? (
        <div className="space-y-2">
          <p className="text-sm text-amber-800">Le QR code a expiré (10 minutes).</p>
          <Button type="button" variant="secondary" onClick={create}>Afficher un nouveau QR code</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="h-44 w-44 shrink-0 rounded-lg border border-slate-200 bg-white p-2 [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: link.svg }} />
          <ol className="space-y-1.5 text-sm text-slate-700">
            <li>1. Scannez ce QR code avec l&apos;appareil photo de votre téléphone.</li>
            <li>2. Connectez-vous avec la même adresse ({"code reçu par mail"}).</li>
            <li>3. Touchez « Associer ce téléphone ».</li>
            <li className="flex items-center gap-2 pt-1 text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> En attente de votre téléphone…</li>
            {demo && <li className="pt-1 text-xs"><a href={link.url} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">Démo sur un seul écran : ouvrir le lien ici</a></li>}
          </ol>
        </div>
      )}
      {demo && !sms && <button type="button" onClick={() => setSms(true)} className="text-xs text-slate-500 hover:underline">Pas de smartphone ? Recevoir un code par SMS</button>}
      {demo && sms && <SmsPhone />}
    </div>
  );
}

function SmsPhone() {
  const [sent, send, sending] = useActionState(startPhone, undefined);
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState<VerifyState>();
  const [confirming, start] = useTransition();
  return (
    <div className="space-y-2 rounded-md bg-slate-50 p-3">
      {!(sent?.ok && !sent.error) ? (
        <form action={send} className="flex gap-2">
          <Input name="phone" type="tel" inputMode="tel" placeholder="06 12 34 56 78" aria-label="Numéro de mobile" required />
          <Button type="submit" disabled={sending}>{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Recevoir un code</Button>
        </form>
      ) : (
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="Code reçu par SMS" aria-label="Code reçu par SMS" />
          <Button type="button" disabled={confirming || code.length !== 6} onClick={() => start(async () => setConfirm(await confirmPhone(code)))}>Valider</Button>
        </div>
      )}
      <Result state={sent} />
      <Result state={confirm} />
    </div>
  );
}

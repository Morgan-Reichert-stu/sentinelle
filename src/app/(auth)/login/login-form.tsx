"use client";

import { HumanFields } from "@/components/forms/human-fields";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, MailCheck, Check } from "lucide-react";
import { login, requestLoginCode, verifyLoginCode } from "../actions";
import { Button, Input, cn } from "@/components/ui";
import { EmailTypoHint } from "@/components/forms/smart-inputs";
import { Captcha } from "@/components/forms/captcha";

/**
 * CONNEXION GUIDÉE EN 2 ÉTAPES : 1. l'adresse mail, 2. le code reçu par mail.
 * Chaque étape glisse en douceur ; les autres moyens (ProConnect, Google, Microsoft)
 * et le mot de passe restent accessibles sans encombrer l'écran.
 */
/**
 * Erreur reliée à son champ (RGAA 11.10) : un id que le champ cite dans aria-describedby,
 * et le focus ramené sur le champ après l'envoi pour que l'erreur soit lue tout de suite.
 */
function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 flex gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
      <span aria-hidden className="font-bold">!</span>
      <span><span className="sr-only">Erreur : </span>{message}</span>
    </p>
  );
}

/** Ramène le focus sur le champ en erreur à chaque nouvelle réponse du serveur. */
function useFocusOnError(state: unknown, error: string | null | undefined) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (error) ref.current?.focus();
  }, [state, error]);
  return ref;
}

/** Ids des textes qui décrivent un champ (seulement ceux qui existent). */
const describedBy = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

/** Lien d'inscription propre à chaque parcours (entreprise, partenaire) ; aucun pour l'équipe Sentinelle. */
export type SignupLink = { lead: string; href: string; label: string } | null;
const COMPANY_SIGNUP: SignupLink = { lead: "Nouveau ?", href: "/signup", label: "Mon entreprise veut être protégée" };

export function LoginForm({ next, alternatives, signup = COMPANY_SIGNUP, start = "code" }: { next?: string; alternatives?: ReactNode; signup?: SignupLink; start?: "code" | "password" }) {
  const [mode, setMode] = useState<"code" | "password">(start);
  return mode === "code" ? (
    <CodeLogin next={next} alternatives={alternatives} signup={signup} onPassword={() => setMode("password")} />
  ) : (
    <PasswordLogin next={next} signup={signup} onCode={() => setMode("code")} />
  );
}

function Steps({ current }: { current: 1 | 2 }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-xs font-medium" aria-label={`Étape ${current} sur 2`}>
      {["Votre adresse", "Le code reçu"].map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} aria-current={active ? "step" : undefined} className="flex flex-1 items-center gap-2">
            <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-500", done ? "bg-emerald-500 text-white" : active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")}>
              {done ? <><Check aria-hidden className="size-3.5" /><span className="sr-only">Terminé : </span></> : <span aria-hidden>{n}</span>}
            </span>
            <span className={cn("transition-colors duration-500", active ? "text-slate-900" : "text-slate-600")}>{label}</span>
            {n === 1 && (
              <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <span className={cn("absolute inset-y-0 left-0 bg-emerald-500 transition-all duration-700", current > 1 ? "w-full" : "w-0")} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function CodeLogin({ next, alternatives, signup, onPassword }: { next?: string; alternatives?: ReactNode; signup: SignupLink; onPassword: () => void }) {
  const [requested, request, requesting] = useActionState(requestLoginCode, undefined);
  const [verified, verify, verifying] = useActionState(verifyLoginCode, undefined);
  const [restart, setRestart] = useState(0);
  const [sends, setSends] = useState(0);
  const step = (verified ?? requested)?.step === "code" && restart === 0 ? "code" : "email";
  const email = verified?.email ?? requested?.email ?? "";
  const [typed, setTyped] = useState(email);
  const codeRef = useFocusOnError(verified, step === "code" ? verified?.error : null);
  const emailRef = useFocusOnError(requested, step === "email" ? requested?.error : null);

  if (step === "code") {
    return (
      <div>
        <Steps current={2} />
        <form key="code" action={verify} onSubmit={(e) => { if (verifying) e.preventDefault(); }} className="slide-in space-y-5">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next ?? "/"} />
          <div className="flex items-start gap-3">
            <span aria-hidden className="pop flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><MailCheck className="h-5 w-5" /></span>
            <p className="text-sm text-slate-600">
              Code envoyé à <span className="font-semibold text-slate-900">{email}</span>.
              <span id="code-help" className="block text-xs text-slate-600">Valable 10 minutes. Pensez à regarder les indésirables.</span>
              {requested?.info && <span className="mt-1 block text-xs text-brand-700">{requested.info}</span>}
            </p>
          </div>
          <label htmlFor="code" className="sr-only">Code à 6 chiffres reçu par mail</label>
          <div>
          <Input
            ref={codeRef}
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            placeholder="••••••"
            aria-invalid={!!verified?.error || undefined}
            aria-describedby={describedBy(verified?.error && "code-error", "code-help")}
            className="h-14 text-center font-mono text-2xl tracking-[0.6em]"
          />
          <FieldError id="code-error" message={verified?.error} />
          </div>
          <Button type="submit" className="h-11 w-full aria-disabled:cursor-wait aria-disabled:opacity-70" aria-disabled={verifying || undefined}>
            {verifying ? "Vérification…" : "Se connecter"}
          </Button>
          <button type="button" onClick={() => setRestart((n) => n + 1)} className="flex min-h-11 items-center gap-1.5 text-sm text-slate-600 underline-offset-4 transition hover:text-slate-900 hover:underline">
            <ArrowLeft aria-hidden className="h-4 w-4" /> Changer d&apos;adresse ou renvoyer un code
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <Steps current={1} />
      <form key="email" action={(fd) => { setRestart(0); setSends((n) => n + 1); return request(fd); }} onSubmit={(e) => { if (requesting) e.preventDefault(); }} className="slide-in space-y-4">
        <HumanFields formId="login-code" />
        <input type="hidden" name="next" value={next ?? "/"} />
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Adresse mail</label>
          {/* Pas d'autoFocus ici : le titre de la page et le lien d'évitement restent les premiers annoncés (RGAA 7.4) */}
          <Input ref={emailRef} id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="prenom@votre-entreprise.fr" aria-invalid={!!requested?.error || undefined} aria-describedby={describedBy(requested?.error && "email-error")} className="h-12" />
          <EmailTypoHint value={typed} onFix={setTyped} />
          <FieldError id="email-error" message={requested?.error} />
        </div>
        <Captcha resetKey={sends} />
        <Button type="submit" className="h-11 w-full aria-disabled:cursor-wait aria-disabled:opacity-70" aria-disabled={requesting || undefined}>
          {requesting ? "Envoi du code…" : "Continuer"}
        </Button>
      </form>
      {alternatives && <div className="enter mt-6">{alternatives}</div>}
      <Footer signup={signup}>
        <button type="button" onClick={onPassword} className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:text-slate-900 hover:underline">
          <KeyRound aria-hidden className="h-3.5 w-3.5" /> Se connecter avec un mot de passe
        </button>
      </Footer>
    </div>
  );
}

function PasswordLogin({ next, signup, onCode }: { next?: string; signup: SignupLink; onCode: () => void }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [tries, setTries] = useState(0);
  const [typed, setTyped] = useState("");
  const emailRef = useFocusOnError(state, state?.error);
  return (
    <div>
      <form key="password" action={(fd) => { setTries((n) => n + 1); return action(fd); }} onSubmit={(e) => { if (pending) e.preventDefault(); }} className="slide-in space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Adresse mail</label>
          <Input ref={emailRef} id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="prenom@votre-entreprise.fr" aria-invalid={!!state?.error || undefined} aria-describedby={describedBy(state?.error && "login-error")} className="h-12" />
          <EmailTypoHint value={typed} onFix={setTyped} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">Mot de passe</label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!state?.error || undefined} aria-describedby={describedBy(state?.error && "login-error")} className="h-12" />
          {/* L'erreur ne dit pas lequel des deux champs est faux (on ne révèle pas si le compte existe) : elle est reliée aux deux */}
          <FieldError id="login-error" message={state?.error} />
        </div>
        <Captcha resetKey={tries} />
        <Button type="submit" className="h-11 w-full aria-disabled:cursor-wait aria-disabled:opacity-70" aria-disabled={pending || undefined}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <Footer signup={signup}>
        <button type="button" onClick={onCode} className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:text-slate-900 hover:underline">
          <MailCheck aria-hidden className="h-3.5 w-3.5" /> Recevoir un code plutôt
        </button>
      </Footer>
    </div>
  );
}

function Footer({ children, signup }: { children: ReactNode; signup: SignupLink }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
      {children}
      {signup && (
        <span>
          {signup.lead} <Link href={signup.href} className="font-medium text-brand-700 underline underline-offset-4 hover:text-brand-900">{signup.label}</Link>
        </span>
      )}
    </div>
  );
}

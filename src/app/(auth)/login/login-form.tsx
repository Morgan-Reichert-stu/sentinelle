"use client";

import { useActionState, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, MailCheck, Check } from "lucide-react";
import { login, requestLoginCode, verifyLoginCode } from "../actions";
import { Button, FormError, Input, cn } from "@/components/ui";
import { EmailTypoHint } from "@/components/forms/smart-inputs";
import { Captcha } from "@/components/forms/captcha";

/**
 * CONNEXION GUIDÉE EN 2 ÉTAPES : 1. l'adresse professionnelle, 2. le code reçu par mail.
 * Chaque étape glisse en douceur ; les autres moyens (ProConnect, Google, Microsoft)
 * et le mot de passe restent accessibles sans encombrer l'écran.
 * Démo : taper « demo », « demo 2 », « trr », « cabinet » ou « banque » connecte directement.
 */
export function LoginForm({ next, alternatives }: { next?: string; alternatives?: ReactNode }) {
  const [mode, setMode] = useState<"code" | "password">("code");
  return mode === "code" ? (
    <CodeLogin next={next} alternatives={alternatives} onPassword={() => setMode("password")} />
  ) : (
    <PasswordLogin next={next} onCode={() => setMode("code")} />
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
          <li key={label} className="flex flex-1 items-center gap-2">
            <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-500", done ? "bg-emerald-500 text-white" : active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>
              {done ? <Check className="size-3.5" /> : n}
            </span>
            <span className={cn("transition-colors duration-500", active ? "text-slate-900" : "text-slate-500")}>{label}</span>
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

function CodeLogin({ next, alternatives, onPassword }: { next?: string; alternatives?: ReactNode; onPassword: () => void }) {
  const [requested, request, requesting] = useActionState(requestLoginCode, undefined);
  const [verified, verify, verifying] = useActionState(verifyLoginCode, undefined);
  const [restart, setRestart] = useState(0);
  const [sends, setSends] = useState(0);
  const step = (verified ?? requested)?.step === "code" && restart === 0 ? "code" : "email";
  const email = verified?.email ?? requested?.email ?? "";
  const [typed, setTyped] = useState(email);

  if (step === "code") {
    return (
      <div>
        <Steps current={2} />
        <form key="code" action={verify} className="slide-in space-y-5">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next ?? "/"} />
          <div className="flex items-start gap-3">
            <span className="pop flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><MailCheck className="h-5 w-5" /></span>
            <p className="text-sm text-slate-600">
              Code envoyé à <span className="font-semibold text-slate-900">{email}</span>.
              <span className="block text-xs text-slate-500">Valable 10 minutes. Pensez à regarder les indésirables.</span>
              {requested?.info && <span className="mt-1 block text-xs text-brand-700">{requested.info}</span>}
            </p>
          </div>
          <label htmlFor="code" className="sr-only">Code reçu par mail</label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            placeholder="••••••"
            className="h-14 text-center font-mono text-2xl tracking-[0.6em]"
          />
          <FormError message={verified?.error} />
          <Button type="submit" className="h-11 w-full" disabled={verifying}>
            {verifying ? "Vérification…" : "Se connecter"}
          </Button>
          <button type="button" onClick={() => setRestart((n) => n + 1)} className="flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-800">
            <ArrowLeft className="h-4 w-4" /> Changer d&apos;adresse ou renvoyer un code
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <Steps current={1} />
      <form key="email" action={(fd) => { setRestart(0); setSends((n) => n + 1); return request(fd); }} className="slide-in space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Adresse mail professionnelle</label>
          <Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="prenom@votre-entreprise.fr" className="h-12" />
          <EmailTypoHint value={typed} onFix={setTyped} />
        </div>
        <Captcha resetKey={sends} />
        <FormError message={requested?.error} />
        <Button type="submit" className="h-11 w-full" disabled={requesting}>
          {requesting ? "Envoi du code…" : "Continuer"}
        </Button>
      </form>
      {alternatives && <div className="enter mt-6">{alternatives}</div>}
      <Footer>
        <button type="button" onClick={onPassword} className="inline-flex items-center gap-1.5 hover:text-slate-800">
          <KeyRound className="h-3.5 w-3.5" /> Mot de passe
        </button>
      </Footer>
    </div>
  );
}

function PasswordLogin({ next, onCode }: { next?: string; onCode: () => void }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [tries, setTries] = useState(0);
  const [typed, setTyped] = useState("");
  return (
    <div>
      <form key="password" action={(fd) => { setTries((n) => n + 1); return action(fd); }} className="slide-in space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Adresse mail professionnelle</label>
          <Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="prenom@votre-entreprise.fr" className="h-12" />
          <EmailTypoHint value={typed} onFix={setTyped} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">Mot de passe</label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-12" />
        </div>
        <Captcha resetKey={tries} />
        <FormError message={state?.error} />
        <Button type="submit" className="h-11 w-full" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <Footer>
        <button type="button" onClick={onCode} className="inline-flex items-center gap-1.5 hover:text-slate-800">
          <MailCheck className="h-3.5 w-3.5" /> Recevoir un code plutôt
        </button>
      </Footer>
    </div>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
      {children}
      <span>
        Nouveau ? <Link href="/signup" className="font-medium text-brand-600 hover:underline">Déclarer mon entreprise</Link>
      </span>
    </div>
  );
}

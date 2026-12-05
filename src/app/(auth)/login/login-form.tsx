"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { login, requestLoginCode, verifyLoginCode } from "../actions";
import { Button, Field, FormError, Input } from "@/components/ui";
import { EmailTypoHint } from "@/components/forms/smart-inputs";

/**
 * Connexion : par défaut, un code à 6 chiffres envoyé sur l'adresse PROFESSIONNELLE
 * (pas de mot de passe à retenir ni à faire fuiter). Le mot de passe reste possible.
 */
export function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"code" | "password">("code");
  return mode === "code" ? <CodeLogin next={next} onPassword={() => setMode("password")} /> : <PasswordLogin next={next} onCode={() => setMode("code")} />;
}

function CodeLogin({ next, onPassword }: { next?: string; onPassword: () => void }) {
  const [requested, request, requesting] = useActionState(requestLoginCode, undefined);
  const [verified, verify, verifying] = useActionState(verifyLoginCode, undefined);
  const [restart, setRestart] = useState(0);
  const step = (verified ?? requested)?.step === "code" && restart === 0 ? "code" : "email";
  const email = verified?.email ?? requested?.email ?? "";
  const [typed, setTyped] = useState(email);

  if (step === "code") {
    return (
      <form action={verify} className="space-y-4">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next ?? "/"} />
        <div className="flex items-start gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p>
            Si un compte existe pour <span className="font-semibold">{email}</span>, un code à 6 chiffres vient d&apos;y être envoyé. Il est valable 10 minutes.
            {requested?.info && <span className="mt-1 block text-xs text-brand-700">{requested.info}</span>}
          </p>
        </div>
        <Field label="Code reçu par mail" name="code">
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            placeholder="123456"
            className="h-12 text-center font-mono text-xl tracking-[0.5em]"
          />
        </Field>
        <FormError message={verified?.error} />
        <Button type="submit" className="w-full" disabled={verifying}>
          {verifying ? "Vérification…" : "Se connecter"}
        </Button>
        <button type="button" onClick={() => setRestart((n) => n + 1)} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Changer d&apos;adresse ou renvoyer un code
        </button>
      </form>
    );
  }

  return (
    <form action={(fd) => { setRestart(0); return request(fd); }} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <Field label="Adresse mail professionnelle" name="email" hint="Celle de votre entreprise : les messageries personnelles (Gmail, Orange…) ne sont pas acceptées.">
        <Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="prenom@votre-entreprise.fr" />
        <EmailTypoHint value={typed} onFix={setTyped} />
      </Field>
      <FormError message={requested?.error} />
      <Button type="submit" className="w-full" disabled={requesting}>
        {requesting ? "Envoi…" : "Recevoir un code de connexion"}
      </Button>
      <button type="button" onClick={onPassword} className="flex w-full items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <KeyRound className="h-4 w-4" /> Utiliser un mot de passe
      </button>
      <SignupLink />
    </form>
  );
}

function PasswordLogin({ next, onCode }: { next?: string; onCode: () => void }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [typed, setTyped] = useState("");
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <Field label="Adresse mail professionnelle" name="email">
        <Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="prenom@votre-entreprise.fr" />
        <EmailTypoHint value={typed} onFix={setTyped} />
      </Field>
      <Field label="Mot de passe" name="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <FormError message={state?.error} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
      <button type="button" onClick={onCode} className="flex w-full items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <MailCheck className="h-4 w-4" /> Recevoir un code par mail plutôt
      </button>
      <SignupLink />
    </form>
  );
}

function SignupLink() {
  return (
    <p className="border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
      Pas encore de compte ?{" "}
      <Link href="/signup" className="font-medium text-brand-600 hover:underline">Déclarer mon entreprise</Link>
    </p>
  );
}

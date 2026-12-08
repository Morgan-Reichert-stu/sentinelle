"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Fingerprint, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type BeforeInstall = Event & { prompt: () => Promise<void> };

/**
 * Geste 3 : « Sécurisez avec votre téléphone ».
 *  - Clé d'accès (empreinte, visage, code du téléphone) : remplace mot de passe et codes, résiste à l'hameçonnage.
 *  - Si la clé d'accès n'est pas disponible (navigateur ou serveur), repli vers la double authentification par application.
 *  - Installation de l'application quand le navigateur le propose.
 */
export function PhoneStep() {
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "unsupported" | "error">("idle");
  const [install, setInstall] = useState<BeforeInstall | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as BeforeInstall);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function addPasskey() {
    if (!window.PublicKeyCredential) return setStatus("unsupported");
    setStatus("busy");
    const { error } = await createClient().auth.registerPasskey();
    if (!error) return setStatus("done");
    // Annulation par la personne : on revient simplement au bouton
    if (/abort|cancel|NotAllowed/i.test(`${error.name} ${error.message}`)) return setStatus("idle");
    setStatus(/not enabled|disabled|not found|404/i.test(error.message) ? "unsupported" : "error");
  }

  return (
    <section aria-labelledby="phone" className="mt-6 rounded-2xl border-2 border-brand-200 bg-brand-50/50 p-5">
      <h2 id="phone" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
        <Fingerprint aria-hidden className="h-5 w-5 text-brand-700" /> Dernier geste : sécurisez avec votre téléphone
      </h2>
      {status === "done" ? (
        <p role="status" className="mt-2 text-sm font-medium text-emerald-800">
          C&apos;est fait. La prochaine fois, votre empreinte ou votre visage suffira pour vous connecter : pas de mot de passe à retenir.
        </p>
      ) : status === "unsupported" ? (
        <p className="mt-2 text-sm text-slate-700">
          Ce navigateur ne permet pas encore la connexion par empreinte. Protégez plutôt votre compte avec un code sur votre téléphone :{" "}
          <Link href="/settings/securite" className="font-medium text-brand-700 underline underline-offset-2">activer la double authentification</Link>.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-700">
            Votre empreinte ou votre visage remplace le mot de passe. C&apos;est plus sûr qu&apos;un code reçu par mail, et rien n&apos;est envoyé à Sentinelle :
            l&apos;empreinte reste dans votre téléphone.
          </p>
          {status === "error" && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              Cela n&apos;a pas fonctionné. Réessayez, ou utilisez un code sur votre téléphone (
              <Link href="/settings/securite" className="underline">double authentification</Link>).
            </p>
          )}
          <button
            type="button"
            onClick={addPasskey}
            disabled={status === "busy"}
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Fingerprint aria-hidden className="h-5 w-5" /> {status === "busy" ? "Suivez les indications de votre appareil…" : "Utiliser mon empreinte ou mon visage"}
          </button>
        </>
      )}
      {install && (
        <button
          type="button"
          onClick={async () => {
            await install.prompt();
            setInstall(null);
          }}
          className="ml-0 mt-3 inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 hover:bg-slate-50 sm:ml-3"
        >
          <Smartphone aria-hidden className="h-4 w-4" /> Installer l&apos;application sur cet appareil
        </button>
      )}
    </section>
  );
}

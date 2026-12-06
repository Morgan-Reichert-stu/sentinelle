"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { Fingerprint, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { beginPasskeyCheck, beginPasskeyRegistration, completePasskeyCheck, completePasskeyRegistration, removePasskey } from "./actions";

type Key = { id: string; label: string; createdAt: string; lastUsedAt: string | null };
const day = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const button = "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50";

export function PasskeyScreen({ mode, required, verified, firstName, keys }: { mode: "verify" | "manage"; required: boolean; verified: boolean; firstName: string; keys: Key[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [label, setLabel] = useState("");

  const fail = (text: string) => setMessage({ tone: "error", text });
  // L'appareil a refusé ou la personne a annulé : message simple, jamais le détail technique
  const cancelled = "Demande annulée ou refusée par l'appareil. Réessayez.";

  const verify = () =>
    start(async () => {
      setMessage(null);
      const begin = await beginPasskeyCheck();
      if ("error" in begin) return fail(begin.error ?? cancelled);
      let response;
      try {
        response = await startAuthentication({ optionsJSON: begin.options });
      } catch {
        return fail(cancelled);
      }
      const done = await completePasskeyCheck(response);
      if (done.error) return fail(done.error);
      router.replace("/");
      router.refresh();
    });

  const create = () =>
    start(async () => {
      setMessage(null);
      const begin = await beginPasskeyRegistration();
      if ("error" in begin) return fail(begin.error ?? cancelled);
      let response;
      try {
        response = await startRegistration({ optionsJSON: begin.options });
      } catch {
        return fail(cancelled);
      }
      const done = await completePasskeyRegistration(response, label);
      if (done.error) return fail(done.error);
      setLabel("");
      setMessage({ tone: "ok", text: done.ok ?? "Clé d'accès enregistrée." });
      router.refresh();
    });

  const remove = (id: string) =>
    start(async () => {
      const done = await removePasskey(id);
      setMessage(done.error ? { tone: "error", text: done.error } : { tone: "ok", text: done.ok ?? "" });
      router.refresh();
    });

  if (mode === "verify") {
    return (
      <div data-passkey="verify" className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Fingerprint className="h-7 w-7" /></span>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">Bonjour {firstName}, confirmez que c&apos;est bien vous</h1>
        <p className="mt-2 text-sm text-slate-600">Le code reçu par mail ne suffit pas : si votre boîte mail était piratée, il serait lu par le fraudeur. Présentez la clé d&apos;accès de votre appareil (empreinte, visage ou code).</p>
        <button type="button" onClick={verify} disabled={pending} className={`${button} mt-6`}>
          <KeyRound className="h-4 w-4" /> {pending ? "En attente de l'appareil…" : "Utiliser ma clé d'accès"}
        </button>
        {message && <p role="alert" className="mt-4 text-sm text-red-700">{message.text}</p>}
        <p className="mt-4 text-xs text-slate-500">Appareil perdu ? Demandez à un dirigeant ou un administrateur de votre entreprise de réinitialiser votre accès.</p>
      </div>
    );
  }

  return (
    <div data-passkey="manage">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><ShieldCheck className="h-7 w-7" /></span>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">{required ? "Créez votre clé d'accès" : "Vos clés d'accès"}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {required
          ? "Vous pouvez valider des paiements : une clé d'accès est obligatoire. Elle reste dans votre appareil et sera demandée à chaque connexion, en plus du code reçu par mail."
          : "Une clé d'accès reste dans votre appareil (empreinte, visage ou code). Une fois créée, elle est demandée à chaque connexion, en plus du code reçu par mail."}
      </p>
      {keys.length > 0 && (
        <ul className="mt-5 divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <KeyRound className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-slate-900">{k.label}</span>
                <span className="block text-xs text-slate-500">Créée le {day(k.createdAt)}{k.lastUsedAt ? ` · utilisée le ${day(k.lastUsedAt)}` : ""}</span>
              </span>
              {verified && keys.length > 1 && (
                <button type="button" onClick={() => remove(k.id)} disabled={pending} aria-label={`Supprimer ${k.label}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
              )}
            </li>
          ))}
        </ul>
      )}
      <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="passkey-label">Nom de l&apos;appareil (facultatif)</label>
      <input id="passkey-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} placeholder="Ordinateur du bureau" className="mt-1 w-full rounded-2xl border-0 px-4 py-3 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-slate-900" />
      <button type="button" onClick={create} disabled={pending} className={`${button} mt-3`}>
        <Fingerprint className="h-4 w-4" /> {pending ? "En attente de l'appareil…" : keys.length ? "Ajouter une clé d'accès" : "Créer ma clé d'accès"}
      </button>
      {message && <p role="alert" className={`mt-4 text-sm ${message.tone === "ok" ? "text-emerald-700" : "text-red-700"}`}>{message.text}</p>}
      {!required && <Link href="/" className="mt-4 block text-center text-sm text-slate-600 underline-offset-4 hover:underline">Retour à la console</Link>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Camera, CheckCircle2, Fingerprint, IdCard, Landmark, Loader2, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { cn, DemoTag } from "@/components/ui";
import { proveIdentity } from "@/app/(app)/reseau/actions";

/**
 * PREUVE D'IDENTITÉ DU DIRIGEANT — trois méthodes au choix.
 * En démo, les parcours sont simulés (et l'écran le dit) ; en production :
 *  - identité numérique certifiée (niveau eIDAS « substantiel ») ;
 *  - prestataire de vérification d'identité à distance certifié par l'ANSSI (pièce + selfie vidéo) ;
 *  - attestation d'un partenaire agréé qui a déjà fait la vérification (cabinet, banque).
 * Aucune pièce ni image n'est conservée par Sentinelle : seulement le résultat.
 */
type Method = "digital_id" | "id_document" | "partner";

const METHODS: { id: Method; icon: typeof Fingerprint; title: string; text: string; time: string }[] = [
  { id: "digital_id", icon: Fingerprint, title: "Identité numérique certifiée", text: "L'Identité Numérique La Poste ou équivalent (niveau eIDAS substantiel). Déjà vérifiée une fois, réutilisable.", time: "1 min" },
  { id: "id_document", icon: IdCard, title: "Pièce d'identité et selfie", text: "Prestataire certifié par l'ANSSI : photo de la carte d'identité ou du passeport, puis courte vidéo.", time: "3 min" },
  { id: "partner", icon: Landmark, title: "Attestation de votre cabinet ou banque", text: "Votre expert-comptable ou votre banque a déjà vérifié votre identité : il peut l'attester.", time: "Immédiat" },
];

const FLOWS: Record<Method, string[]> = {
  digital_id: ["Redirection vers le fournisseur d'identité", "Authentification de la personne", "Retour des attributs : nom, prénoms, date de naissance", "Comparaison avec le dirigeant inscrit au registre"],
  id_document: ["Photo du recto de la pièce d'identité", "Lecture et contrôle des sécurités du document", "Vidéo selfie : détection du vivant", "Comparaison du visage et du nom avec le registre"],
  partner: ["Recherche de l'attestation du partenaire", "Contrôle de l'habilitation du partenaire", "Comparaison avec le dirigeant inscrit au registre"],
};

export function IdentityMethods({ partnerName }: { partnerName: string | null }) {
  const [running, setRunning] = useState<Method | null>(null);
  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm font-medium text-slate-700">Prouvez maintenant l&apos;identité de la personne :</p>
      <div className="stagger grid gap-2 sm:grid-cols-3">
        {METHODS.map((m) => {
          const disabled = m.id === "partner" && !partnerName;
          return (
            <button
              key={m.id}
              type="button"
              disabled={disabled}
              onClick={() => setRunning(m.id)}
              className="lift flex flex-col rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              <span className="flex items-center justify-between">
                <span className="rounded-xl bg-brand-50 p-2 text-brand-600"><m.icon className="h-4 w-4" /></span>
                <span className="text-xs text-slate-500">{m.time}</span>
              </span>
              <span className="mt-3 text-sm font-semibold text-slate-900">{m.title}</span>
              <span className="mt-1 text-xs leading-snug text-slate-500">
                {m.id === "partner" ? (partnerName ? `${partnerName} a déjà vérifié votre identité : il peut l'attester.` : "Aucun cabinet ni aucune banque relié pour l'instant.") : m.text}
              </span>
            </button>
          );
        })}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-slate-500"><ShieldCheck className="h-3.5 w-3.5" /> Sentinelle ne garde ni pièce d&apos;identité ni image : seulement le résultat de la vérification.</p>
      {running && <Flow method={running} partnerName={partnerName} onClose={() => setRunning(null)} />}
    </div>
  );
}

function Flow({ method, partnerName, onClose }: { method: Method; partnerName: string | null; onClose: () => void }) {
  const router = useRouter();
  const steps = FLOWS[method];
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const meta = METHODS.find((m) => m.id === method)!;

  useEffect(() => {
    if (done) return;
    if (i < steps.length) {
      const t = setTimeout(() => setI((x) => x + 1), method === "partner" ? 700 : 1100);
      return () => clearTimeout(t);
    }
    proveIdentity(method).then((r) => {
      if (r?.error) {
        toast.error(r.error);
        onClose();
        return;
      }
      setDone(true);
      router.refresh();
    });
  }, [i, done, steps.length, method, onClose, router]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal aria-label={meta.title}>
      <div className="pop w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <p className="flex items-center gap-2 font-semibold"><meta.icon className="h-5 w-5 text-brand-600" /> {meta.title}</p>
          {done && <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Fermer"><X className="h-4 w-4" /></button>}
        </div>
        <div className="space-y-4 px-6 py-5">
          {method === "id_document" && !done && (
            <div className="flex h-28 items-center justify-center rounded-xl bg-slate-900 text-slate-400">
              <Camera className={cn("h-8 w-8", i < steps.length && "animate-pulse")} />
            </div>
          )}
          <ul className="space-y-2">
            {steps.map((s, k) => (
              <li key={s} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition", k <= i ? "bg-surface-2/70" : "opacity-40")}>
                {k < i ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : k === i && !done ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-600" /> : <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-200" />}
                <span className="text-slate-700">{method === "partner" && k === 0 && partnerName ? `Attestation de ${partnerName}` : s}</span>
              </li>
            ))}
          </ul>
          {done ? (
            <div className="pop space-y-3">
              <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" /> Identité prouvée. Votre entreprise passe au niveau de certification le plus élevé que permettent vos preuves.
              </p>
              <button onClick={onClose} className="h-11 w-full rounded-xl bg-brand-600 font-semibold text-white hover:bg-brand-700">Terminer</button>
            </div>
          ) : (
            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">{method === "partner" ? "Attestation réelle si un partenaire l'a donnée." : <><DemoTag /> Parcours simulé, aucune donnée transmise.</>}</p>
          )}
        </div>
      </div>
    </div>
  );
}

import { AlertTriangle, Check, Eye, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui";
import { gmailConfigured } from "@/core/integrations/gmail-sync";
import { disconnectGmailAction, syncGmailNow } from "./actions";

const NOTICES: Record<string, { ok: boolean; text: string }> = {
  connecte: { ok: true, text: "Gmail est connecté. Les nouveaux mails de la boîte de réception sont analysés." },
  annule: { ok: false, text: "Autorisation annulée : rien n'a été connecté." },
  refuse: { ok: false, text: "Demande expirée ou non reconnue. Recommencez la connexion." },
  erreur: { ok: false, text: "Google n'a pas accordé l'accès. Recommencez la connexion." },
  indisponible: { ok: false, text: "Le connecteur Gmail n'est pas encore configuré sur ce serveur." },
};

/** Connecteur Gmail RÉEL (les autres cartes de la page sont des parcours simulés). */
export function GmailCard({ link, canManage, notice }: { link: { status: string; last_sync_at: string | null; last_error: string | null; account: string | null } | null; canManage: boolean; notice?: string }) {
  const n = notice ? NOTICES[notice] : null;
  const ready = gmailConfigured();
  return (
    <section data-gmail-card className="rounded-3xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white ring-1 ring-slate-200"><BrandLogo name="google-gmail" className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Gmail / Google Workspace</h2>
            <Badge tone={link ? (link.status === "error" ? "red" : "green") : "blue"}>{link ? (link.status === "error" ? "Erreur de synchronisation" : "Connecté") : "Connexion réelle"}</Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Sentinelle lit les mails reçus dans la boîte de réception et les analyse comme les autres. <Eye className="inline h-3.5 w-3.5" /> Lecture seule : aucun mail n&apos;est envoyé, modifié ni supprimé. Publicités, réseaux sociaux, brouillons et mails envoyés sont ignorés.
          </p>
          {link && (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {link.account && <span className="flex items-center gap-1 text-emerald-700"><Check className="h-3 w-3" /> {link.account}</span>}
              <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3" /> {link.last_sync_at ? `Relevée le ${new Date(link.last_sync_at).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : "Jamais relevée"}</span>
              {link.last_error && <span className="flex items-center gap-1 text-red-700"><AlertTriangle className="h-3 w-3" /> {link.last_error}</span>}
            </p>
          )}
          {n && <p role="status" className={`mt-2 text-sm ${n.ok ? "text-emerald-700" : "text-red-700"}`}>{n.text}</p>}
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            {link ? (
              <>
                <form action={syncGmailNow}><button className="rounded-2xl px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-surface-2">Relever maintenant</button></form>
                <form action={disconnectGmailAction}><button className="rounded-2xl px-4 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50">Déconnecter</button></form>
              </>
            ) : ready ? (
              <a href="/api/integrations/gmail/connect" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Connecter Gmail</a>
            ) : (
              <span className="max-w-[16rem] text-xs text-slate-500">À configurer sur le serveur : identifiants Google (GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET).</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { CalendarClock, Clock, Landmark, Mail, ShieldCheck, XCircle } from "lucide-react";
import { guestRequestByToken } from "@/core/network/guest-verification";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/network/level-badge";
import { dateTime } from "@/lib/format";
import { AnswerForm, SignupCta } from "./answer-form";

export const metadata: Metadata = {
  title: "Confirmer une demande",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * PAGE PUBLIQUE de confirmation sans compte (ouverte depuis un SMS ou un mail).
 * N'affiche que le strict nécessaire : qui demande, la question, l'IBAN masqué
 * ou le domaine de l'expéditeur, la date. Lien à usage unique, valable 48 h.
 */
export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const req = await guestRequestByToken(token);

  return (
    <div className="min-h-dvh bg-brand-50 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-md">
        <Logo className="mb-6" />

        {!req ? (
          <Notice title="Lien invalide" text="Ce lien n'existe pas ou a été mal copié. Si vous attendiez une demande, contactez directement votre client." />
        ) : req.status === "confirmed" || req.status === "denied" ? (
          <div className="space-y-5">
            {/* Lien déjà utilisé ou expiré : message générique, sans nom d'entreprise (le lien a pu être transféré) */}
            <Notice title="Ce lien a déjà été utilisé" text="Une réponse a déjà été transmise pour cette demande. Merci !" />
            <SignupCta />
          </div>
        ) : req.expired ? (
          <Notice icon="clock" title="Ce lien a expiré" text="Ce lien n'est plus valable. En cas de doute, appelez votre client à un numéro que vous connaissez." />
        ) : (
          <div className="overflow-hidden rounded-xl bg-white">
            <div className="bg-brand-600 p-5 text-white">
              <p className="text-sm text-brand-100">Demande de confirmation</p>
              <h1 className="mt-1 text-xl font-semibold leading-snug">{req.requesterName} vérifie une demande faite à votre nom</h1>
              {req.requesterLevel > 0 && <div className="mt-2"><LevelBadge level={req.requesterLevel} className="bg-white/15 text-white ring-white/30" /></div>}
            </div>

            <div className="space-y-5 p-5">
              <p className="text-lg font-semibold leading-snug text-slate-900">{req.question}</p>

              <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm ring-1 ring-slate-200">
                {req.ibanMasked && (
                  <Item icon={Landmark} label="Compte bancaire indiqué">
                    <span className="font-mono">{req.ibanMasked}</span>
                  </Item>
                )}
                {req.senderDomain && (
                  <Item icon={Mail} label="Mail envoyé depuis le domaine">
                    <span className="font-mono">{req.senderDomain}</span>
                  </Item>
                )}
                <Item icon={CalendarClock} label="Demande reçue le">{dateTime(req.createdAt)}</Item>
              </dl>

              <AnswerForm token={token} requesterName={req.requesterName} needsIbanProof={req.needsIbanProof} />

              <p className="flex items-start gap-2 text-xs text-slate-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Sans compte, lien à usage unique. Sentinelle ne vous demandera jamais d&apos;identifiant, de mot de passe ni de coordonnées bancaires complètes.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Item({ icon: Icon, label, children }: { icon: typeof Mail; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="break-all text-slate-900">{children}</dd>
      </div>
    </div>
  );
}

function Notice({ title, text, icon }: { title: string; text: string; icon?: "clock" }) {
  const Icon = icon === "clock" ? Clock : XCircle;
  return (
    <div className="rounded-xl bg-white p-6 text-center">
      <Icon className="mx-auto mb-3 h-10 w-10 text-slate-400" />
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
    </div>
  );
}

import type { Metadata } from "next";
import { headers } from "next/headers";
import { Smartphone } from "lucide-react";
import { Logo } from "@/components/logo";
import { getSession } from "@/core/auth/session";
import { readPhoneLink } from "@/core/security/phone-link";
import { deviceLabel } from "@/core/security/devices";
import { LinkPhoneButton } from "./confirm";

export const metadata: Metadata = { title: "Associer ce téléphone" };

/** Ouvert sur le téléphone (QR code) : la personne, connectée au même compte, confirme l'association. */
export default async function LinkPhonePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const session = await getSession();
  const r = await readPhoneLink(token, session.userId);
  const label = deviceLabel((await headers()).get("user-agent") ?? "");
  const mobile = /iPhone|Android|iPad/.test(label);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <Logo className="mb-8" />
      {"error" in r ? (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{r.error}</p>
      ) : (
        <div className="space-y-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Smartphone className="h-6 w-6" /></span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Associer ce téléphone</h1>
            <p className="mt-1 text-sm text-slate-600">
              <span className="font-medium text-slate-900">{label}</span> deviendra le téléphone de confiance de <span className="font-medium text-slate-900">{session.member.fullName}</span> ({session.organization.name}).
              Il servira à valider les actions sensibles, comme publier un RIB.
            </p>
          </div>
          {!mobile && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Cet appareil ne semble pas être un téléphone. Ouvrez de préférence ce lien en scannant le QR code avec votre téléphone.</p>}
          <LinkPhoneButton token={token} />
          <p className="text-xs text-slate-500">Vous n&apos;avez rien demandé ? Fermez cette page et prévenez votre administrateur.</p>
        </div>
      )}
    </main>
  );
}

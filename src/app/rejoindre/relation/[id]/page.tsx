import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Check, X } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { pendingRelationship } from "@/core/network/invitations";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/network/level-badge";
import { decideRelationship } from "./actions";

export const metadata: Metadata = { title: "Confirmer un fournisseur", robots: { index: false, follow: false } };

const RESULT: Record<string, string> = {
  confirm: "C'est confirmé : ce fournisseur est relié à votre fiche. Ses mails et coordonnées bancaires sont désormais vérifiés.",
  refuse: "C'est noté : cette entreprise n'est pas reliée à votre fiche. Si vous pensez à une usurpation, signalez-la dans Protection.",
  deja: "Cette demande a déjà été traitée.",
};

/**
 * Invitation acceptée alors que la fiche du tiers n'avait pas de SIREN : l'invitant vérifie
 * QUI a rejoint (nom, SIREN, niveau) avant que la relation compte.
 */
export default async function RelationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ r?: string }> }) {
  const { id } = await params;
  const { r } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const session = await getSession();
  const rel = await pendingRelationship(id, session.organization.id);
  if (!rel?.supplier) notFound();
  const canDecide = can(session.member.role, "network.invite");
  const result = r ? RESULT[r] ?? null : null;

  return (
    <div className="min-h-screen bg-brand-50 px-4 py-10 sm:px-6">
      <main className="mx-auto max-w-xl">
        <Logo className="mb-8" />
        <div className="rounded-xl bg-white p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-slate-900">Est-ce bien votre fournisseur ?</h1>
          <p className="mt-2 text-sm text-slate-600">
            Votre fiche{rel.counterparty ? ` « ${rel.counterparty.name} »` : ""} n&apos;avait pas de SIREN. Une entreprise a accepté votre invitation. Vérifiez que c&apos;est la bonne avant de lui faire confiance.
          </p>
          <dl className="mt-5 grid gap-3 rounded-xl bg-surface-2/60 p-4 text-sm">
            <div><dt className="text-xs text-slate-500">Entreprise</dt><dd className="font-semibold text-slate-900">{rel.supplier.name}</dd></div>
            <div><dt className="text-xs text-slate-500">SIREN</dt><dd className="font-mono">{rel.supplier.siren ?? "Non renseigné"}</dd></div>
            {rel.supplier.address && <div><dt className="text-xs text-slate-500">Siège</dt><dd>{rel.supplier.address}</dd></div>}
            <div><dt className="text-xs text-slate-500">Niveau de certification</dt><dd className="mt-1"><LevelBadge level={rel.supplier.certification_level} /></dd></div>
          </dl>
          <p className="mt-4 flex gap-2 text-sm text-slate-600">
            <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            Comparez le SIREN avec une facture ou un contrat de ce fournisseur. En cas de doute, appelez-le à un numéro que vous connaissez déjà.
          </p>

          {result ? (
            <p role="status" className="mt-6 rounded-md bg-brand-50 p-3 text-sm text-slate-800">{result}</p>
          ) : rel.status !== "pending" ? (
            <p role="status" className="mt-6 rounded-md bg-slate-50 p-3 text-sm text-slate-700">{RESULT.deja}</p>
          ) : canDecide ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <form action={decideRelationship}>
                <input type="hidden" name="id" value={rel.id} />
                <input type="hidden" name="decision" value="confirm" />
                <button className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700">
                  <Check aria-hidden className="h-4 w-4" /> Oui, c&apos;est bien lui
                </button>
              </form>
              <form action={decideRelationship}>
                <input type="hidden" name="id" value={rel.id} />
                <input type="hidden" name="decision" value="refuse" />
                <button className="flex w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50">
                  <X aria-hidden className="h-4 w-4" /> Non, ce n&apos;est pas lui
                </button>
              </form>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">Seuls les administrateurs et responsables peuvent confirmer un fournisseur.</p>
          )}
          <Link href="/a-traiter" className="mt-6 inline-block text-sm text-brand-700 hover:underline">Retour à « À traiter »</Link>
        </div>
      </main>
    </div>
  );
}

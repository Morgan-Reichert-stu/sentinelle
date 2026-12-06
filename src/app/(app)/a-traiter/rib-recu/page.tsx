import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PhoneIncoming } from "lucide-react";
import { ActionForm } from "@/components/network/action-form";
import { PageHeader } from "@/components/ui";
import { can } from "@/core/auth/permissions";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { declareBankChange } from "../actions";

export const metadata: Metadata = { title: "Changement de RIB reçu" };

/**
 * Un changement de RIB arrivé par téléphone, courrier ou messagerie ne passe par aucun
 * connecteur : on le saisit ici pour qu'il subisse les mêmes contrôles qu'un mail.
 */
export default async function BankChangeReceivedPage() {
  const session = await getSession();
  const supabase = await createClient();
  const { data: partners } = await supabase.from("counterparties").select("id, name").eq("organization_id", session.organization.id).order("name");
  const field = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm";
  return (
    <div className="mx-auto max-w-2xl px-6 py-6 xl:px-8">
      <Link href="/a-traiter" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> À traiter
      </Link>
      <PageHeader title="Changement de RIB reçu hors mail" />
      <p className="mb-5 flex items-start gap-2 text-sm text-slate-600">
        <PhoneIncoming className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        Un partenaire vous annonce un nouveau compte par téléphone, courrier ou messagerie ? Saisissez-le ici : il est analysé comme un mail, et l&apos;IBAN reste inactif tant qu&apos;il n&apos;est pas vérifié.
      </p>
      {can(session.member.role, "finance.write") ? (
        <ActionForm action={declareBankChange} submit="Analyser ce changement" className="space-y-4 rounded-2xl border border-slate-200 p-5">
          <label className="block text-sm text-slate-700">Partenaire concerné
            <select name="counterpartyId" required className={field} defaultValue="">
              <option value="" disabled>Choisir…</option>
              {(partners ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="block text-sm text-slate-700">Nouvel IBAN annoncé
            <input name="iban" required autoComplete="off" placeholder="FR76 …" className={`${field} font-mono uppercase`} />
          </label>
          <label className="block text-sm text-slate-700">Reçu par
            <select name="channel" required className={field} defaultValue="phone">
              <option value="phone">Téléphone</option>
              <option value="post">Courrier</option>
              <option value="whatsapp">Messagerie instantanée (WhatsApp, SMS…)</option>
              <option value="in_person">En personne</option>
              <option value="other">Autre</option>
            </select>
          </label>
          <label className="block text-sm text-slate-700">Ce qui a été dit ou écrit (optionnel)
            <input name="note" maxLength={500} className={field} />
          </label>
        </ActionForm>
      ) : (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Votre rôle ne permet pas d&apos;enregistrer un changement de RIB. Transmettez-le à la comptabilité.</p>
      )}
    </div>
  );
}

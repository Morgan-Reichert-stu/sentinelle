import { requireStaff } from "@/core/staff/staff";
import { fmtDate } from "@/core/staff/db";
import { listTemplates, type Template } from "@/core/support/tickets";
import { KIND_LABEL, TICKET_KINDS } from "@/core/support/ticket-labels";
import { PageTitle, Panel, Pill, ButtonLink, inputCls, labelCls } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { deleteTemplateAction, saveTemplateAction } from "../../_actions/tickets";

export const metadata = { title: "Réponses types" };

function TemplateFields({ t, prefix }: { t?: Template; prefix: string }) {
  return (
    <>
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
        <div>
          <label htmlFor={`${prefix}-title`} className={labelCls}>Titre (visible de l&apos;équipe seulement)</label>
          <input id={`${prefix}-title`} name="title" required minLength={3} maxLength={120} defaultValue={t?.title} className={`${inputCls} w-full`} placeholder="Ex. Comment ajouter l'enregistrement DNS" />
        </div>
        <div>
          <label htmlFor={`${prefix}-kind`} className={labelCls}>Proposée pour</label>
          <select id={`${prefix}-kind`} name="kind" defaultValue={t?.kind ?? ""} className={`${inputCls} w-full`}>
            <option value="">Toutes les sortes</option>
            {TICKET_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
        </div>
      </div>
      <label htmlFor={`${prefix}-body`} className={`${labelCls} mt-3`}>Texte de la réponse</label>
      <textarea id={`${prefix}-body`} name="body" required rows={6} maxLength={10000} defaultValue={t?.body} className={`${inputCls} h-auto w-full py-2 leading-relaxed`} placeholder="Bonjour, … (vouvoiement ; remplacez les éléments propres au client avant d'envoyer)" />
      <label htmlFor={`${prefix}-help`} className={`${labelCls} mt-3`}>Lien vers l&apos;aide <span className="font-normal text-slate-500">(facultatif, ajouté à la fin de la réponse)</span></label>
      <input id={`${prefix}-help`} name="help_url" maxLength={500} defaultValue={t?.help_url ?? ""} className={`${inputCls} w-full`} placeholder="/guide/… ou https://…" />
    </>
  );
}

export default async function TemplatesPage() {
  await requireStaff("tickets.templates", "/admin/tickets/modeles");
  const templates = await listTemplates();

  return (
    <>
      <PageTitle
        title="Réponses types"
        description="Réponses toutes faites proposées dans le formulaire de réponse des tickets. Elles sont insérées dans la zone de texte : la personne qui répond les relit et les adapte avant d'envoyer."
        help="Écrivez au vouvoiement, en phrases courtes, avec l'action à faire. Ne mettez jamais de donnée propre à un client (nom, IBAN, adresse) dans une réponse type. Un lien commençant par / renvoie vers une page de Sentinelle."
        actions={<ButtonLink href="/admin/tickets">← Retour aux tickets</ButtonLink>}
      />

      <Panel title="Nouvelle réponse type" id="new">
        <StaffForm action={saveTemplateAction} submit="Créer la réponse type">
          <TemplateFields prefix="new" />
        </StaffForm>
      </Panel>

      <Panel title={`Réponses types (${templates.length})`} id="list" description="Cliquez sur une réponse pour la modifier ou la supprimer.">
        {templates.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Aucune réponse type pour le moment.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {templates.map((t) => (
              <li key={t.id} className="py-3">
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-[#1a56cf]/40 [&::-webkit-details-marker]:hidden">
                    <span className="font-medium text-slate-900">{t.title}</span>
                    <Pill tone={t.kind ? "blue" : "slate"}>{t.kind ? KIND_LABEL[t.kind] : "Toutes les sortes"}</Pill>
                    <span className="ml-auto text-xs text-slate-500">Modifiée le {fmtDate(t.updated_at)}</span>
                  </summary>
                  <div className="mt-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                    <StaffForm action={saveTemplateAction} submit="Enregistrer les modifications" tone="secondary">
                      <TemplateFields t={t} prefix={`t-${t.id}`} />
                    </StaffForm>
                    <StaffForm action={deleteTemplateAction} submit="Supprimer cette réponse type" tone="danger" className="mt-3 border-t border-slate-200 pt-3" confirm={`Supprimer la réponse type « ${t.title} » ?`}>
                      <input type="hidden" name="id" value={t.id} />
                    </StaffForm>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

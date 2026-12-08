import Link from "next/link";
import { randomUUID } from "node:crypto";
import { requireStaff } from "@/core/staff/staff";
import { PageTitle, Panel } from "../../_ui/ui";
import { SurveyEditor } from "../../_ui/community-survey-editor";

export const metadata = { title: "Nouvelle consultation" };

export default async function NewSurveyPage() {
  await requireStaff("surveys.manage", "/admin/consultations/nouvelle");
  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/consultations" className="text-[#1a56cf] hover:underline">← Toutes les consultations</Link></p>
      <PageTitle
        title="Nouvelle consultation"
        description="Enregistrée en brouillon : personne ne la voit avant que vous l'ouvriez depuis la liste."
        help="Visez court : 3 à 6 questions, une minute ou deux. Une question = une idée. Préférez les choix et les notes aux réponses libres, plus faciles à analyser. Ne demandez jamais d'IBAN, de mot de passe ni de donnée personnelle."
      />
      <Panel title="Questionnaire" id="editor">
        <SurveyEditor initial={{ id: randomUUID(), isNew: true, title: "", description: "", audience: "all", anonymous: true, closesAt: "", questions: [], locked: false }} />
      </Panel>
    </>
  );
}

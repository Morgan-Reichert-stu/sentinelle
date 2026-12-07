import type { Metadata } from "next";
import Link from "next/link";
import { SceneConfidentialite } from "@/components/illustrations/scenes";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { NextSteps } from "@/components/site/kit";
import { ExternalLink, LegalSection, legalLink } from "@/app/conditions/legal-ui";
import { DisputeForm } from "./dispute-form";

export const metadata: Metadata = {
  title: "Contester un signalement",
  description: "Vous pensez être inscrit à tort dans la base de menaces de Sentinelle ? Demandez l'examen ou le retrait, sans créer de compte.",
  robots: { index: true, follow: true },
};

/** PAGE PUBLIQUE DE CONTESTATION (sans compte). Logique : ./actions.ts ; migration 0026. */
export default function ContestationPage() {
  return (
    <SiteShell>
      <PageHero
        title="Contester un signalement"
        lead="Votre adresse, votre domaine, votre IBAN ou votre numéro a été signalé à tort ? Demandez son examen ou son retrait. Pas besoin de compte."
        art={<SceneConfidentialite className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 sm:py-16 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="demande" className="min-w-0">
          <h2 id="demande" className="text-2xl font-semibold tracking-tight text-slate-900">Votre demande</h2>
          <p className="mb-6 mt-2 text-slate-700">
            Pour des raisons de sécurité, nous ne disons pas ici si une valeur figure dans la base. Nous vous répondons par mail.
          </p>
          <DisputeForm />
        </section>

        <aside className="text-base leading-relaxed text-slate-700">
          <LegalSection id="etapes" title="Comment ça se passe">
            <ol className="list-decimal space-y-2 pl-5">
              <li>Vous confirmez votre demande par le lien reçu par mail. Un accusé de réception vous donne la date limite de réponse.</li>
              <li>
                Notre équipe la met <span className="font-medium text-slate-900">en examen</span> et vous prévient. Pendant l&apos;examen,
                l&apos;inscription est suspendue : elle ne déclenche plus d&apos;alerte.
              </li>
              <li>
                Nous décidons : retrait de l&apos;inscription, ou maintien avec ses raisons. Nous vous répondons par mail.
              </li>
            </ol>
            <p>
              La loi nous impose de répondre sous un mois au plus. Nous pouvons vous demander une preuve, par exemple que
              le compte, le domaine ou la ligne vous appartient.
            </p>
          </LegalSection>
          <LegalSection id="donnees-demande" title="Vos données">
            <p>
              Nous gardons votre nom, votre adresse mail et votre demande, uniquement pour la traiter. La valeur contestée
              n&apos;est pas enregistrée en clair. Détails dans la <Link href="/confidentialite#menaces" className={legalLink}>politique de confidentialité</Link>.
            </p>
            <p>
              Sans réponse satisfaisante, vous pouvez saisir la CNIL (<ExternalLink href="https://www.cnil.fr/fr/plaintes">cnil.fr</ExternalLink>).
            </p>
          </LegalSection>
        </aside>
      </div>

      <NextSteps
        items={[
          { href: "/confidentialite", title: "Confidentialité", text: "Les données traitées, combien de temps, et vos droits." },
          { href: "/conditions#signalements", title: "Règles de signalement", text: "Ce que les membres s'engagent à respecter quand ils signalent." },
          { href: "/mentions-legales", title: "Mentions légales", text: "Éditeur, hébergement et prestataires techniques." },
        ]}
      />
    </SiteShell>
  );
}

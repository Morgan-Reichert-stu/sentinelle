import type { Metadata } from "next";
import Link from "next/link";
import { SceneMentionsLegales } from "@/components/illustrations/scenes";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { InPageToc, InShort, NextSteps, Section } from "@/components/site/kit";
import { LegalSection, ToComplete, legalLink } from "./legal-ui";
import { TERMS_DATE_LABEL, TERMS_VERSION } from "./version";

export const metadata: Metadata = {
  title: "Conditions d'utilisation",
  description: "Les règles d'utilisation de Sentinelle : ce que fait le service, ce qu'il ne fait pas, les signalements, les partenaires, l'API et le badge.",
  robots: { index: true, follow: true },
};

/**
 * CONDITIONS D'UTILISATION (publiques).
 * Décrit le service tel qu'il existe. L'identité de l'éditeur n'est PAS écrite ici :
 * elle est dans les mentions légales (champs encore à compléter par l'équipe).
 * Toute modification du texte : changer TERMS_VERSION (./version.ts), l'acceptation est enregistrée avec la version.
 * Texte préparé par l'équipe produit : il n'a pas été relu par un avocat.
 */

const TOC = [
  { href: "#objet", label: "Objet du service" },
  { href: "#editeur", label: "Éditeur" },
  { href: "#acces", label: "Accès et compte" },
  { href: "#prix", label: "Prix" },
  { href: "#limites", label: "Ce que Sentinelle ne fait pas" },
  { href: "#niveaux", label: "Niveaux de vérification" },
  { href: "#signalements", label: "Signalements et contestation" },
  { href: "#partenaires", label: "Partenaires" },
  { href: "#api", label: "API et badge" },
  { href: "#donnees", label: "Données" },
  { href: "#disponibilite", label: "Disponibilité" },
  { href: "#responsabilite", label: "Responsabilité" },
  { href: "#duree", label: "Durée et fin" },
  { href: "#modifications", label: "Modifications" },
  { href: "#droit", label: "Droit applicable" },
  { href: "#demo", label: "Instance de démonstration" },
];

export default function ConditionsPage() {
  return (
    <SiteShell>
      <PageHero
        title="Conditions d'utilisation"
        lead="Les règles du jeu, en clair : ce que Sentinelle fait pour votre entreprise, ce qu'il ne fait pas, et ce que nous attendons de chaque membre."
        updated={TERMS_DATE_LABEL}
        art={<SceneMentionsLegales className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section tone="white" className="[&>div]:pb-0">
        <InShort
          items={[
            <>Sentinelle alerte, il ne bloque rien et ne paie rien : la décision reste toujours la vôtre.</>,
            <>L&apos;entreprise ne paie jamais. Les partenaires (banques, cabinets, assureurs) ont leurs propres conditions.</>,
            <>On ne signale que des faits constatés. Toute personne signalée peut contester, même sans compte.</>,
          ]}
        />
      </Section>

      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-16 lg:grid-cols-[14rem_1fr] lg:gap-14">
        <div>
          <InPageToc items={TOC} />
        </div>

        <article className="min-w-0 max-w-prose text-base leading-relaxed text-slate-700">
          <p className="mb-12 text-lg">
            Ces conditions s&apos;appliquent à toute personne qui crée un espace Sentinelle ou l&apos;utilise pour son
            entreprise. Elles sont acceptées à l&apos;inscription, par une case à cocher. La version acceptée et sa date
            sont enregistrées. Version en vigueur : <span className="font-medium text-slate-900">{TERMS_VERSION}</span>.
          </p>

          <LegalSection id="objet" title="Objet du service">
            <p>
              Sentinelle est un registre de confiance des entreprises, avec une protection contre la fraude. Il sert à :
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>donner à chaque entreprise une identité vérifiée, que ses partenaires peuvent consulter ;</li>
              <li>repérer les situations à risque : faux changement de RIB, fraude au président, usurpation, hameçonnage ;</li>
              <li>faire confirmer un changement par le vrai partenaire, avant un paiement ;</li>
              <li>partager entre membres des signalements de fraude, sans liste publique ;</li>
              <li>former les équipes à partir de cas concrets.</li>
            </ul>
          </LegalSection>

          <LegalSection id="editeur" title="Éditeur">
            <p>
              L&apos;identité de l&apos;éditeur, ses coordonnées et l&apos;hébergement sont indiqués dans
              les <Link href="/mentions-legales" className={legalLink}>mentions légales</Link>.
            </p>
          </LegalSection>

          <LegalSection id="acces" title="Accès et compte">
            <ul className="list-disc space-y-2 pl-5">
              <li>Une entreprise a un seul espace. On s&apos;inscrit avec son adresse mail professionnelle.</li>
              <li>
                La personne qui inscrit l&apos;entreprise atteste sur l&apos;honneur en avoir le droit : représentant légal,
                ou mandat d&apos;un dirigeant. Une fausse déclaration peut être poursuivie (article 441-7 du code pénal).
              </li>
              <li>
                Vous gardez vos accès pour vous : codes reçus par mail, téléphone de confiance, double authentification.
                Prévenez-nous sans attendre si vous pensez qu&apos;un accès a été détourné.
              </li>
              <li>Les membres de l&apos;espace sont invités et gérés par ses administrateurs.</li>
            </ul>
          </LegalSection>

          <LegalSection id="prix" title="Prix">
            <p>
              L&apos;entreprise (TPE, PME) ne paie jamais, protection comprise. Le service est financé par des partenaires
              (banques, cabinets d&apos;expertise comptable, assureurs) qui équipent leurs clients. Leurs conditions sont
              fixées dans un contrat séparé, sur devis.
            </p>
          </LegalSection>

          <LegalSection id="limites" title="Ce que Sentinelle ne fait pas">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Sentinelle alerte, il ne bloque pas. Une alerte est une aide à la décision : c&apos;est vous qui décidez de
                payer ou non. L&apos;absence d&apos;alerte ne prouve pas qu&apos;une demande est légitime.
              </li>
              <li>Sentinelle n&apos;exécute aucun paiement et ne détient aucun fonds. Ce n&apos;est pas un service de paiement.</li>
              <li>
                Sentinelle n&apos;est pas une plateforme agréée de facturation électronique. Il ne transporte pas vos
                factures : il en reçoit une copie des données pour vérifier le bénéficiaire.
              </li>
              <li>Sentinelle ne remplace pas vos contrôles internes : double validation des virements, rappel du fournisseur.</li>
            </ul>
          </LegalSection>

          <LegalSection id="niveaux" title="Niveaux de vérification">
            <p>
              Les niveaux 1 à 4 d&apos;une page entreprise décrivent les preuves apportées : entreprise trouvée au registre,
              domaine prouvé, IBAN attesté, dirigeant vérifié. Ils ne sont pas une certification délivrée par un organisme
              accrédité, et ne garantissent ni la solvabilité ni l&apos;honnêteté de l&apos;entreprise.
            </p>
          </LegalSection>

          <LegalSection id="signalements" title="Signalements et contestation">
            <p>Chaque membre peut signaler un mail, un domaine, un IBAN, un numéro ou un lien. Il s&apos;engage à :</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>ne signaler que des faits qu&apos;il a constatés, de bonne foi ;</li>
              <li>ne jamais signaler pour nuire à un concurrent, un ancien salarié ou un partenaire ;</li>
              <li>garder les éléments qui fondent son signalement.</li>
            </ul>
            <p>
              Un statut « signalé » ou « confirmé » reflète les déclarations des membres du réseau. Ce n&apos;est pas une
              décision de justice ni d&apos;une autorité. Un signalement abusif peut entraîner la suspension de
              l&apos;espace.
            </p>
            <p>
              Toute personne ou entreprise qui pense être signalée à tort peut le contester, même sans
              compte : <Link href="/confidentialite/contestation" className={legalLink}>contester un signalement</Link>.
              Pendant l&apos;examen, l&apos;inscription est suspendue : elle ne déclenche plus d&apos;alerte.
            </p>
          </LegalSection>

          <LegalSection id="partenaires" title="Partenaires (cabinets, assureurs, banques)">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Un partenaire ne suit votre espace que si vous l&apos;acceptez, par un accord distinct des présentes
                conditions. Vous pouvez retirer cet accès à tout moment, dans Mon entreprise.
              </li>
              <li>
                Il ne voit que des indicateurs : niveau de vérification, score de résilience, nombre et gravité des alertes.
                Jamais vos mails, vos IBAN ni vos montants.
              </li>
              <li>
                Une attestation d&apos;un partenaire (identité, dirigeant, IBAN) ne s&apos;applique que si le SIREN
                correspond à votre entreprise.
              </li>
            </ul>
          </LegalSection>

          <LegalSection id="api" title="API et badge">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Une clé d&apos;API est personnelle à l&apos;entreprise. Gardez-la secrète et révoquez-la si elle a pu fuiter.
              </li>
              <li>
                Interdit : revendre l&apos;accès, interroger la base de menaces en masse pour la reconstituer, contourner les
                limites d&apos;usage ou les contrôles de sécurité.
              </li>
              <li>
                Le badge « Entreprise vérifiée » ne s&apos;affiche que sur les domaines prouvés par l&apos;entreprise. Le copier
                sur un autre site est interdit : il s&apos;y affiche comme non valide.
              </li>
            </ul>
          </LegalSection>

          <LegalSection id="donnees" title="Données">
            <p>
              Les données de votre entreprise vous appartiennent. Pour les mails, IBAN, factures et fiches de partenaires que
              vous soumettez à l&apos;analyse, Sentinelle agit pour votre compte, sur vos instructions. Un accord de
              sous-traitance (article 28 du RGPD) précisera ces engagements : <ToComplete>accord de sous-traitance, en préparation</ToComplete>.
            </p>
            <p>
              Le détail des données traitées, des durées et de vos droits est dans
              la <Link href="/confidentialite" className={legalLink}>politique de confidentialité</Link>.
            </p>
          </LegalSection>

          <LegalSection id="disponibilite" title="Disponibilité">
            <p>
              Nous faisons notre possible pour que le service reste disponible. Il peut être interrompu pour maintenance,
              mise à jour ou incident. Nous prévenons à l&apos;avance quand c&apos;est possible.
            </p>
          </LegalSection>

          <LegalSection id="responsabilite" title="Responsabilité">
            <p>
              Sentinelle est une aide à la vigilance. Il ne peut pas repérer toutes les fraudes. Chaque membre reste
              responsable de ses paiements, de ses signalements et de l&apos;usage de ses accès.
            </p>
            <p>
              Les limites de responsabilité de l&apos;éditeur seront précisées : <ToComplete>clause de responsabilité, à rédiger avec un conseil juridique</ToComplete>.
              Rien dans ces conditions n&apos;exclut une responsabilité que la loi interdit d&apos;exclure.
            </p>
          </LegalSection>

          <LegalSection id="duree" title="Durée et fin">
            <ul className="list-disc space-y-2 pl-5">
              <li>Les conditions s&apos;appliquent tant que l&apos;espace existe.</li>
              <li>
                Vous pouvez fermer l&apos;espace de l&apos;entreprise à tout moment, en écrivant au contact indiqué dans
                les <Link href="/mentions-legales" className={legalLink}>mentions légales</Link>.
              </li>
              <li>
                En cas de fraude, d&apos;usurpation ou de signalements abusifs, l&apos;accès peut être suspendu. Nous vous
                en donnons la raison.
              </li>
            </ul>
          </LegalSection>

          <LegalSection id="modifications" title="Modifications">
            <p>
              Ces conditions peuvent évoluer. Chaque version porte une date, et la version en vigueur est toujours sur cette
              page. Votre acceptation est enregistrée avec la version acceptée. Après une modification importante, nous vous
              demanderons de l&apos;accepter de nouveau{" "}
              (<Link href="/conditions/accepter" className={legalLink}>page d&apos;acceptation</Link>). Si vous ne
              l&apos;acceptez pas, vous pouvez fermer l&apos;espace de l&apos;entreprise.
            </p>
          </LegalSection>

          <LegalSection id="droit" title="Droit applicable">
            <p>
              Ces conditions sont soumises au droit français. En cas de désaccord, nous cherchons d&apos;abord une solution
              amiable. Tribunal compétent : <ToComplete>tribunal compétent, selon le siège de l&apos;éditeur</ToComplete>.
            </p>
          </LegalSection>

          <LegalSection id="demo" title="Instance de démonstration">
            <p>
              L&apos;instance de démonstration ne contient que des données fictives. Plusieurs vérifications et connecteurs
              y sont simulés et étiquetés comme tels. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
            </p>
          </LegalSection>
        </article>
      </div>

      <NextSteps
        items={[
          { href: "/confidentialite", title: "Confidentialité", text: "Les données traitées, combien de temps, les cookies et vos droits." },
          { href: "/confidentialite/contestation", title: "Contester un signalement", text: "Sans compte : demander l'examen ou le retrait d'une inscription." },
          { href: "/mentions-legales", title: "Mentions légales", text: "Éditeur, hébergement et prestataires techniques." },
        ]}
      />
    </SiteShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { BadgeCheck, Building2, Calculator, Globe, KeyRound, Landmark, Lock, MailWarning, ReceiptText, ShieldCheck, UserRoundX } from "lucide-react";
import { V3Header } from "@/components/site-v3/header";
import { LiveCheck } from "@/components/site-v3/live-check";
import { NetworkBeam } from "@/components/site-v3/network-beam";
import { MotionRoot } from "@/components/site-v3/motion-root";
import { BlurFade } from "@/components/ui/blur-fade";
import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";
import { Timeline } from "@/components/ui/timeline";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

/**
 * PROTOTYPE DE LA REFONTE DU SITE VITRINE (non indexé, adresse d'aperçu).
 * Règle : uniquement des composants de bibliothèques React — shadcn/ui (Card, Tabs, Accordion, Badge, Separator,
 * Navigation Menu, Sheet, Button, Input), Magic UI (Blur Fade, Border Beam, Animated Beam), Aceternity UI (Bento Grid, Timeline).
 * Palette : encre #0B1B3F, action #1A56CF (boutons et liens seulement), vérifié #0F8A5F (seulement ce qui est certifié),
 * ambre / rouge seulement pour les vraies alertes, fond #FAFAF7. Typographie : Geist + Geist Mono.
 * Huit sections, une question du visiteur chacune. Aucune donnée fictive, aucun logo ni témoignage inventé.
 */
export const metadata: Metadata = {
  title: { absolute: "Aperçu · Sentinelle : ne payez plus jamais un escroc" },
  robots: { index: false, follow: false },
};

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const primary = cn(buttonVariants(), "h-12 rounded-xl bg-[#1A56CF] px-6 text-base text-white hover:bg-[#1546AB]");
const secondary = cn(buttonVariants({ variant: "outline" }), "h-12 rounded-xl border-slate-300 bg-white px-6 text-base text-[#0B1B3F]");

function SectionHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <p className="text-sm font-medium text-[#1A56CF]">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0B1B3F] md:text-4xl">{title}</h2>
      {lead && <p className="mt-3 text-lg text-slate-600">{lead}</p>}
    </div>
  );
}

const FRAUDS = [
  { I: ReceiptText, t: "Le faux changement de RIB", d: "Un « fournisseur » annonce un nouvel IBAN. Sentinelle le compare à l'IBAN certifié du vrai fournisseur et lui demande de confirmer.", wide: true },
  { I: UserRoundX, t: "Le faux patron", d: "Un virement urgent et confidentiel, pendant une absence. Sentinelle connaît les absences et les habitudes, et alerte la bonne personne." },
  { I: Globe, t: "Le domaine sosie", d: "votre-entrepr1se.fr apparaît : Sentinelle repère les adresses qui imitent la vôtre ou celles de vos partenaires." },
  { I: MailWarning, t: "Le faux fournisseur", d: "Un mail presque parfait d'un partenaire connu. Sentinelle juge la situation entière : expéditeur, IBAN, montant, historique.", wide: true },
];

const STEPS = [
  { title: "Votre partenaire vous inscrit", content: "Votre banque, votre cabinet d'expertise comptable ou votre assureur inscrit votre entreprise. Il a déjà vérifié votre identité : vous n'avez aucune pièce à envoyer." },
  { title: "Vous confirmez en un clic", content: "Vous recevez un mail. Un clic, vous vérifiez la fiche de votre entreprise, vous confirmez. Rien à installer, rien à configurer." },
  { title: "Vous êtes protégé", content: "Vos fournisseurs sont surveillés, les alertes arrivent à la bonne personne, avec ce qui cloche et quoi faire. On alerte, on ne bloque jamais." },
];

const AUDIENCES = [
  { key: "tpe", label: "TPE et PME", I: Building2, title: "Gratuit, pour toujours", text: "Votre entreprise ne paie jamais, protection comprise. Vous êtes inscrit par votre banque, votre cabinet ou votre assureur.", cta: { href: "/signup", label: "Mon entreprise veut être protégée" } },
  { key: "cabinet", label: "Cabinets", I: Calculator, title: "Équipez votre portefeuille", text: "Inscrivez vos clients par leur SIREN, attestez leur dirigeant, suivez leur niveau de protection. Jamais leurs mails, IBAN ni montants.", cta: { href: "/signup/partenaire", label: "Équiper mes clients" } },
  { key: "banque", label: "Banques", I: Landmark, title: "Certifiez dès l'ouverture du compte", text: "Vous avez déjà vérifié le SIREN, le dirigeant et l'IBAN : votre client démarre au plus haut niveau de confiance.", cta: { href: "/signup/partenaire", label: "Devenir partenaire" } },
  { key: "assureur", label: "Assureurs", I: ShieldCheck, title: "Moins de sinistres de fraude", text: "Financez la protection de vos assurés professionnels : chaque fraude évitée est un sinistre de moins.", cta: { href: "/signup/partenaire", label: "Devenir partenaire" } },
];

const FAQ = [
  { q: "Ma banque ne vérifie-t-elle pas déjà le bénéficiaire ?", a: "Votre banque compare le nom et l'IBAN au moment du virement. Sentinelle intervient avant : il juge la situation entière (mail, IBAN, absences, habitudes) et fait confirmer la demande par le vrai fournisseur." },
  { q: "Qu'est-ce que Sentinelle voit de mes données ?", a: "Ce dont il a besoin pour vous protéger, et rien de plus. Votre partenaire ne voit que des indicateurs (niveau, nombre d'alertes), jamais vos mails, vos IBAN ni vos montants." },
  { q: "Faut-il installer quelque chose ?", a: "Non. Vous confirmez votre inscription en un clic, depuis un ordinateur ou un téléphone. L'application peut s'installer sur le téléphone si vous le souhaitez." },
  { q: "Est-ce que Sentinelle bloque mes paiements ?", a: "Jamais. Sentinelle alerte, explique ce qui cloche et dit quoi faire. La décision vous appartient." },
  { q: "Où sont mes données ?", a: "La base de données est dans l'Union européenne (Francfort). Sentinelle est conçu en France." },
];

export default function SiteV3Preview() {
  return (
    <MotionRoot>
      <div className={cn(geist.variable, geistMono.variable, "min-h-screen bg-[#FAFAF7] text-[#0B1B3F] [font-family:var(--font-geist)] [&_.font-mono]:[font-family:var(--font-geist-mono)]")}>
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2">Aller au contenu</a>
        <V3Header />
        <main id="contenu">
          {/* 1. « C'est quoi ? » */}
          <section className="mx-auto max-w-4xl px-5 pb-12 pt-20 text-center md:pt-28">
            <BlurFade delay={0.05}>
              <Badge className="mb-6 border-0 bg-[#E7F5EE] text-[#0B5D40]"><BadgeCheck className="mr-1 size-3.5" /> Gratuit pour les TPE et PME · Conçu en France</Badge>
            </BlurFade>
            <BlurFade delay={0.15}>
              <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Ne payez plus jamais un escroc.</h1>
            </BlurFade>
            <BlurFade delay={0.25}>
              <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600 md:text-xl">
                Faux RIB, faux patron, faux fournisseur : Sentinelle les repère avant le virement.
              </p>
            </BlurFade>
            <BlurFade delay={0.35}>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/signup" className={primary}>Mon entreprise veut être protégée</Link>
                <a href="#essai" className={secondary}>Vérifier un IBAN maintenant</a>
              </div>
            </BlurFade>
          </section>

          {/* 2. « Ça marche vraiment ? » */}
          <section id="essai" className="mx-auto max-w-3xl scroll-mt-24 px-5 pb-24">
            <BlurFade delay={0.45}><LiveCheck /></BlurFade>
          </section>

          {/* 3. « Ça me concerne ? » */}
          <section className="border-y border-slate-200/70 bg-white py-24">
            <div className="mx-auto max-w-6xl px-5">
              <SectionHead eyebrow="Ce que Sentinelle repère" title="Les fraudes qui visent les petites entreprises" lead="Elles ne passent pas par un virus : elles passent par un mail crédible et un virement fait de bonne foi." />
              <BentoGrid className="md:auto-rows-[15rem]">
                {FRAUDS.map((f) => (
                  <BentoGridItem
                    key={f.t}
                    className={cn("border-slate-200 bg-[#FAFAF7] shadow-none", f.wide && "md:col-span-2")}
                    icon={<f.I className="size-6 text-[#1A56CF]" aria-hidden />}
                    title={<span className="text-lg font-semibold text-[#0B1B3F]">{f.t}</span>}
                    description={<span className="text-sm leading-relaxed text-slate-600">{f.d}</span>}
                  />
                ))}
              </BentoGrid>
            </div>
          </section>

          {/* 4. « C'est compliqué à installer ? » */}
          <section id="comment" className="scroll-mt-16">
            <Timeline
              title="Protégé en trois étapes, sans rien installer"
              description="Vous n'avez pas de service informatique ? Vous n'en avez pas besoin."
              data={STEPS.map((s) => ({ title: s.title, content: <p className="max-w-xl text-lg leading-relaxed text-slate-700">{s.content}</p> }))}
            />
          </section>

          {/* 5. « Pourquoi pas ma banque ? » */}
          <section id="reseau" className="scroll-mt-16 border-y border-slate-200/70 bg-white py-24">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-[#1A56CF]">Le réseau</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Le vrai fournisseur confirme lui-même</h2>
                <p className="mt-4 text-lg leading-relaxed text-slate-600">
                  Un nouvel IBAN, une demande inhabituelle ? Sentinelle demande au vrai fournisseur, par son contact certifié, si la demande vient bien de lui.
                  Chaque fraude déjouée protège aussi tous ses autres clients.
                </p>
                <ul className="mt-6 space-y-3 text-slate-700">
                  <li className="flex gap-3"><BadgeCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-[#0F8A5F]" /> Chaque entreprise du réseau a une identité vérifiée par sa banque ou son cabinet.</li>
                  <li className="flex gap-3"><BadgeCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-[#0F8A5F]" /> Les IBAN certifiés ne changent qu&apos;avec une validation sur le téléphone.</li>
                </ul>
              </div>
              <div className="flex justify-center"><NetworkBeam /></div>
            </div>
          </section>

          {/* 6. « Mes données ? » */}
          <section className="py-24">
            <div className="mx-auto max-w-6xl px-5">
              <SectionHead eyebrow="Sécurité et données" title="Un outil de confiance doit l'être lui-même" />
              <div className="grid gap-5 md:grid-cols-3">
                {[
                  { I: Lock, t: "Ce que votre partenaire ne voit jamais", d: "Vos mails, vos IBAN, vos montants. Il voit seulement votre niveau de protection." },
                  { I: KeyRound, t: "Comptes protégés", d: "Connexion par code et double authentification, validation sur le téléphone pour les actions sensibles, journal de chaque action." },
                  { I: ShieldCheck, t: "Conçu en France", d: "Base de données dans l'Union européenne. Aucune revente de données, aucune publicité." },
                ].map((c) => (
                  <Card key={c.t} className="border-slate-200 bg-white shadow-none">
                    <CardHeader>
                      <c.I aria-hidden className="mb-2 size-6 text-[#1A56CF]" />
                      <CardTitle className="text-lg text-[#0B1B3F]">{c.t}</CardTitle>
                      <CardDescription className="text-base leading-relaxed text-slate-600">{c.d}</CardDescription>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* 7. « Je suis… » */}
          <section id="pour-qui" className="scroll-mt-16 border-y border-slate-200/70 bg-white py-24">
            <div className="mx-auto max-w-4xl px-5">
              <SectionHead eyebrow="Pour qui" title="Gratuit pour l'entreprise, financé par ses partenaires" />
              <Tabs defaultValue="tpe">
                <TabsList className="mx-auto mb-6 flex h-auto w-full flex-wrap justify-center">
                  {AUDIENCES.map((a) => <TabsTrigger key={a.key} value={a.key} className="px-4 py-2">{a.label}</TabsTrigger>)}
                </TabsList>
                {AUDIENCES.map((a) => (
                  <TabsContent key={a.key} value={a.key}>
                    <Card className="border-slate-200 bg-[#FAFAF7] shadow-none">
                      <CardHeader>
                        <a.I aria-hidden className="mb-2 size-7 text-[#1A56CF]" />
                        <CardTitle className="text-2xl text-[#0B1B3F]">{a.title}</CardTitle>
                        <CardDescription className="text-base leading-relaxed text-slate-600">{a.text}</CardDescription>
                      </CardHeader>
                      <CardContent><Link href={a.cta.href} className={primary}>{a.cta.label}</Link></CardContent>
                    </Card>
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          </section>

          {/* 8. « Et si… ? » puis « J'y vais » */}
          <section id="questions" className="scroll-mt-16 py-24">
            <div className="mx-auto max-w-3xl px-5">
              <SectionHead eyebrow="Questions" title="Ce qu'on nous demande le plus" />
              <Accordion className="rounded-2xl border border-slate-200 bg-white px-5">
                {FAQ.map((f) => (
                  <AccordionItem key={f.q} value={f.q}>
                    <AccordionTrigger className="text-left text-base font-medium text-[#0B1B3F]">{f.q}</AccordionTrigger>
                    <AccordionContent className="text-base leading-relaxed text-slate-600">{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="mt-16 grid gap-5 sm:grid-cols-2">
                <Card className="border-slate-200 bg-white shadow-none">
                  <CardHeader>
                    <CardTitle className="text-xl text-[#0B1B3F]">Vous êtes une entreprise</CardTitle>
                    <CardDescription className="text-slate-600">Gratuit, sans engagement, en un clic.</CardDescription>
                  </CardHeader>
                  <CardContent><Link href="/signup" className={primary}>Être protégé</Link></CardContent>
                </Card>
                <Card className="border-slate-200 bg-white shadow-none">
                  <CardHeader>
                    <CardTitle className="text-xl text-[#0B1B3F]">Vous êtes banque, cabinet ou assureur</CardTitle>
                    <CardDescription className="text-slate-600">Équipez vos clients, réduisez les fraudes.</CardDescription>
                  </CardHeader>
                  <CardContent><Link href="/signup/partenaire" className={secondary}>Devenir partenaire</Link></CardContent>
                </Card>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:items-start md:justify-between">
            <div>
              <Logo className="[&_img]:h-7 [&_span]:text-lg" />
              <p className="mt-2 text-sm text-slate-500">Ne payez plus jamais un escroc. Conçu en France.</p>
            </div>
            <nav aria-label="Pied de page" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm text-slate-600">
              <Link href="/site/contact" className="hover:text-[#0B1B3F]">Contact</Link>
              <Link href="/statut" className="hover:text-[#0B1B3F]">État du service</Link>
              <Link href="/nouveautes" className="hover:text-[#0B1B3F]">Nouveautés</Link>
              <Link href="/securite" className="hover:text-[#0B1B3F]">Sécurité</Link>
              <Link href="/confidentialite" className="hover:text-[#0B1B3F]">Confidentialité</Link>
              <Link href="/mentions-legales" className="hover:text-[#0B1B3F]">Mentions légales</Link>
              <Link href="/accessibilite" className="hover:text-[#0B1B3F]">Accessibilité</Link>
            </nav>
          </div>
          <Separator />
          <p className="mx-auto max-w-6xl px-5 py-4 text-xs text-slate-500">Aperçu de la refonte du site · non indexé</p>
        </footer>
      </div>
    </MotionRoot>
  );
}

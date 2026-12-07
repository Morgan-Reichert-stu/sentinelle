import type { ComponentType, SVGProps } from "react";
import { BellRing, Euro, Landmark, MapPin, Server } from "lucide-react";
import { Alveole } from "@/components/site/kit";
import { FRAUD_STATS } from "@/core/site/fraud-stats";
import { MoreLink } from "@/components/site/home/more-link";

/**
 * Bande de rassurance, juste sous le hero : seulement des faits vérifiables (aucun logo de tiers, aucun partenaire).
 * - sources : src/core/lookups (Sirene via l'API Recherche d'entreprises, RNE, BODACC, VIES, BAN) ;
 * - « on alerte, on ne bloque pas » : principe produit (CLAUDE.md) ;
 * - base des comptes : Supabase, Francfort (page Sécurité). Jamais « hébergé en France » (le site est servi par Vercel, États-Unis).
 */
const PROOFS: { icon: ComponentType<SVGProps<SVGSVGElement>>; title: string; text: string }[] = [
  { icon: Landmark, title: "Registres officiels", text: "Sirene (INSEE), RNE, BODACC, VIES et Base Adresse Nationale, consultés à chaque vérification." },
  { icon: BellRing, title: "On alerte, on ne bloque pas", text: "Aucun paiement n'est arrêté. Vous gardez la décision." },
  { icon: Euro, title: "Gratuit pour l'entreprise", text: "Votre banque, votre expert-comptable ou votre assureur vous équipe." },
  { icon: Server, title: "Comptes dans l'Union européenne", text: "La base de données des comptes est à Francfort." },
  { icon: MapPin, title: "Conçu en France", text: "Pour les TPE et PME, en français clair." },
];

// Seuls les chiffres qui concernent les TPE et PME
const STATS = FRAUD_STATS.filter((x) => x.source.startsWith("Cybermalveillance"));

export function ProofStrip() {
  return (
    <section aria-labelledby="garanties" className="border-b border-brand-100 bg-brand-50">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <h2 id="garanties" className="sr-only">Nos garanties</h2>
        <ul className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {PROOFS.map((p, i) => (
            <li key={p.title} className="flex gap-3 lg:flex-col">
              <Alveole tone={i === 0 ? "night" : "brand"} className="h-10 w-9">
                <p.icon aria-hidden className="h-4 w-4 text-white" />
              </Alveole>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{p.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-700">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* Chiffres sur toute la largeur (deux colonnes lisibles), puis les liens sur leur propre ligne */}
        <div className="mt-8 border-t border-brand-100 pt-6">
          <dl className="grid gap-x-10 gap-y-4 md:grid-cols-2">
            {STATS.map((x) => (
              <div key={x.value} className="flex items-baseline gap-4">
                <dt className="w-24 shrink-0 whitespace-nowrap text-3xl font-semibold tabular-nums tracking-tight text-brand-900">{x.value}</dt>
                <dd className="text-[15px] leading-relaxed text-slate-700">
                  {x.label}{" "}
                  <a href={x.href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap underline underline-offset-2 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                    {x.source}
                    <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
                  </a>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-x-8 gap-y-1">
            <MoreLink href="/observatoire">Tous les chiffres dans l&apos;Observatoire</MoreLink>
            <MoreLink href="/securite">Sécurité et données</MoreLink>
          </div>
        </div>
      </div>
    </section>
  );
}

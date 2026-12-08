import Link from "next/link";
import { Logo } from "@/components/logo";
import { MadeInFrance } from "@/components/made-in-france";

/** Pied de page commun au site public : les pages regroupées par besoin. */
const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Le produit", links: [["/comment-ca-marche", "Comment ça marche"], ["/connecteurs", "Connecteurs et API"], ["/securite", "Sécurité et données"], ["/nouveautes", "Nouveautés"], ["/site#tarifs", "Tarifs"]] },
  { title: "Ressources", links: [["/guide", "Que faire si… ?"], ["/observatoire", "Observatoire de la fraude"], ["/questions", "Questions fréquentes"], ["/statut", "État du service"]] },
  { title: "Sentinelle", links: [["/signup", "Mon entreprise veut être protégée"], ["/partenaires-reseau", "Banques, cabinets, assureurs"], ["/signup/partenaire", "Équiper mes clients"], ["/equipe", "L'équipe"], ["/login", "Se connecter"]] },
  { title: "Informations", links: [["/mentions-legales", "Mentions légales"], ["/confidentialite", "Confidentialité et cookies"], ["/accessibilite", "Accessibilité"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white pb-24 sm:pb-0">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div>
          <span translate="no"><Logo className="[&_img]:h-7 [&_span]:text-lg" /></span>
          <p className="mt-3 max-w-xs text-sm text-slate-600">Ne payez plus jamais un escroc. Conçu en France pour les TPE et PME.</p>
          <MadeInFrance className="mt-4" />
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-sm font-semibold text-slate-900">{c.title}</h2>
            <ul className="mt-2">
              {c.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="inline-flex min-h-11 items-center text-sm text-slate-600 hover:text-slate-900 hover:underline">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}

import type { ReactNode } from "react";
import Link from "next/link";
import { Container, Sign } from "./kit";

/** Navigation de la V2 : peu d'entrées (loi de Hick : moins de choix, décision plus rapide). */
const NAV = [
  { href: "/v2/comment-ca-marche", label: "Comment ça marche" },
  { href: "/v2/securite", label: "Sécurité et données" },
  { href: "/v2/questions", label: "Questions" },
];

function Logo() {
  return (
    <Link href="/v2" className="flex min-h-12 items-center gap-2.5 text-xl font-extrabold tracking-tight">
      <Sign kind="safe" className="h-7 w-7" />
      <span translate="no">Sentinelle</span>
    </Link>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-(--v2-ink) bg-(--v2-paper)">
      <Container className="flex min-h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Navigation principale" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="inline-flex min-h-12 items-center whitespace-nowrap rounded-md px-3 text-base font-bold hover:underline hover:underline-offset-4">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <Link href="/login" className="inline-flex min-h-12 items-center whitespace-nowrap rounded-md px-3 text-base font-bold hover:underline hover:underline-offset-4">Se connecter</Link>
          <Link href="/signup" className="v2-anim inline-flex min-h-12 items-center whitespace-nowrap rounded-lg bg-(--v2-blue) px-5 text-base font-bold text-white hover:bg-[#143d80]">Créer ma page gratuite</Link>
        </div>
        {/* Mobile : menu natif <details>, fonctionne au clavier et sans script */}
        <details className="relative xl:hidden">
          <summary className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border-2 border-(--v2-ink) px-4 text-base font-bold">
            <span aria-hidden className="text-lg leading-none">≡</span> Menu
          </summary>
          <nav aria-label="Navigation principale" className="absolute right-0 top-14 w-[min(20rem,calc(100vw-2.5rem))] rounded-xl border-2 border-(--v2-ink) bg-white p-3 shadow-[6px_6px_0_var(--v2-ink)]">
            <ul>
              {[...NAV, { href: "/login", label: "Se connecter" }].map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="flex min-h-12 items-center rounded-md px-3 text-base font-bold hover:bg-(--v2-paper)">{n.label}</Link>
                </li>
              ))}
            </ul>
            <Link href="/signup" className="mt-2 flex min-h-12 items-center justify-center rounded-lg bg-(--v2-blue) px-5 text-base font-bold text-white">Créer ma page gratuite</Link>
          </nav>
        </details>
      </Container>
    </header>
  );
}

function Footer() {
  const cols: { title: string; links: [string, string][] }[] = [
    { title: "Comprendre", links: [["/v2/comment-ca-marche", "Comment ça marche"], ["/v2/securite", "Sécurité et données"], ["/v2/questions", "Questions fréquentes"], ["/guide", "Que faire si… ?"]] },
    { title: "Pour les partenaires", links: [["/partenaires-reseau", "Banques, cabinets, assureurs"], ["/connecteurs", "Connecteurs et API"], ["/observatoire", "Observatoire des arnaques"]] },
    { title: "Informations", links: [["/mentions-legales", "Mentions légales"], ["/confidentialite", "Confidentialité"], ["/accessibilite", "Accessibilité"], ["/conditions", "Conditions"]] },
  ];
  return (
    <footer className="v2-dark bg-(--v2-night) py-14 text-(--v2-paper)">
      <Container>
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2.5 text-xl font-extrabold text-white"><Sign kind="safe" className="h-7 w-7" /> <span translate="no">Sentinelle</span></p>
            <p className="mt-3 max-w-xs text-base">Ne payez plus jamais un escroc. Conçu en France pour les TPE et PME.</p>
            <p className="mt-4 text-base">Urgence&nbsp;: vous avez déjà payé&nbsp;? <Link href="/guide/deja-paye" className="v2-link">Les premiers gestes</Link></p>
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-base font-extrabold text-white">{c.title}</h2>
              <ul className="mt-3">
                {c.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="inline-flex min-h-11 items-center text-base hover:text-white hover:underline hover:underline-offset-4">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-white/20 pt-6 text-sm">Proposition de direction artistique (V2), non indexée. <Link href="/site" className="v2-link">Voir le site actuel</Link></p>
      </Container>
    </footer>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenu" className="sr-only z-50 rounded-lg bg-white px-5 py-3 text-base font-bold text-(--v2-ink) focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" tabIndex={-1} className="outline-none">{children}</main>
      <Footer />
    </>
  );
}

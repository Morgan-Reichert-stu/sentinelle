import { Check } from "lucide-react";
import { Logo } from "@/components/logo";
import { MadeInFrance } from "@/components/made-in-france";
import { DemoBanner } from "@/components/demo-banner";
import { FRAUD_STATS } from "@/core/site/fraud-stats";

/**
 * Connexion et inscription : le formulaire à gauche ; à droite, le même discours que le site
 * (bleu nuit, la promesse, les chiffres officiels de la fraude avec leur source).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:h-screen lg:grid-cols-[1fr_1fr] lg:overflow-hidden">
      <div className="flex flex-col justify-center overflow-y-auto px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <Logo className="mb-10" />
          <DemoBanner />
          {children}
          <MadeInFrance className="mt-8 flex justify-center lg:hidden" />
        </div>
      </div>

      <aside className="hidden bg-brand-900 text-white lg:flex lg:flex-col lg:justify-center lg:px-16 lg:py-12">
        <div className="max-w-md">
          <p className="text-sm font-semibold text-brand-200">Le service de confiance des TPE et PME</p>
          <h2 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight">Sachez à qui vous parlez et qui vous payez.</h2>

          <dl className="mt-10 space-y-6 border-t border-white/15 pt-8">
            {FRAUD_STATS.map((x) => (
              <div key={x.value} className="flex items-baseline gap-5">
                <dt className="w-24 shrink-0 whitespace-nowrap text-3xl font-semibold tabular-nums tracking-tight">{x.value}</dt>
                <dd className="text-sm leading-snug text-brand-100">
                  {x.label}{" "}
                  <a href={x.href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-xs text-brand-300 underline underline-offset-2 hover:text-white">{x.source}</a>
                </dd>
              </div>
            ))}
          </dl>

          <ul className="mt-10 space-y-2 border-t border-white/15 pt-8 text-sm text-brand-100">
            {["Gratuit pour être vérifié", "Trois minutes, sans carte bancaire", "Alerte, ne bloque jamais"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-300" /> {t}</li>
            ))}
          </ul>
          <MadeInFrance inverted className="mt-8" />
        </div>
      </aside>
    </div>
  );
}

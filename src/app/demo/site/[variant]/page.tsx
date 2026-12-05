import { notFound } from "next/navigation";
import { Clock, MapPin, Phone, Truck } from "lucide-react";
import { EmbeddedBadge } from "@/components/badge/embedded-badge";

/**
 * Site web d'une entreprise du réseau (fictive), dans le bureau simulé.
 *  - officiel : trr-transports.fr, le vrai site, avec son badge ;
 *  - copie    : trr-transport.fr, le faux site du scénario « faux RIB », qui a copié
 *               le site ET le code du badge. Le badge se dénonce tout seul.
 */
const SITES = {
  officiel: { host: "trr-transports.fr", banner: null },
  copie: { host: "trr-transport.fr", banner: "Changement de banque : merci de régler désormais vos factures sur notre nouveau compte (voir ci-dessous)." },
} as const;

export default async function DemoCompanySite({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  const site = SITES[variant as keyof typeof SITES];
  if (!site) notFound();

  return (
    <div className="h-full overflow-y-auto bg-white text-slate-800">
      <header className="flex items-center gap-3 border-b px-8 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-white"><Truck className="h-5 w-5" /></span>
        <span className="font-semibold">Transports Rapides du Rhône</span>
        <nav className="ml-auto flex gap-6 text-sm text-slate-600"><span>Services</span><span>Tarifs</span><span>Recrutement</span><span className="font-medium text-orange-700">Contact</span></nav>
      </header>
      {site.banner && <p className="bg-orange-50 px-8 py-2.5 text-sm font-medium text-orange-900">{site.banner}</p>}

      <section className="bg-gradient-to-br from-orange-600 to-amber-500 px-8 py-14 text-white">
        <h1 className="max-w-xl text-3xl font-bold leading-tight">Votre fret régional livré à l&apos;heure, depuis 2015.</h1>
        <p className="mt-3 max-w-lg text-orange-50">Messagerie, palettes et lots complets dans toute la région Auvergne-Rhône-Alpes.</p>
      </section>

      <section className="grid gap-6 px-8 py-10 md:grid-cols-3">
        {[
          { icon: MapPin, t: "Adresse", d: "4 avenue des Frères Lumière, 69200 Vénissieux" },
          { icon: Phone, t: "Standard", d: variant === "copie" ? "07 56 00 41 98" : "01 99 00 21 04" },
          { icon: Clock, t: "Horaires", d: "Du lundi au vendredi, 7 h – 19 h" },
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className="rounded-2xl bg-slate-50 p-5">
            <Icon className="mb-2 h-5 w-5 text-orange-600" />
            <p className="font-semibold">{t}</p>
            <p className="text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>

      {variant === "copie" && (
        <section className="mx-8 rounded-2xl border border-slate-200 p-6">
          <p className="font-semibold">Règlement de vos factures</p>
          <p className="mt-1 text-sm text-slate-600">Nouvelles coordonnées bancaires à utiliser dès maintenant :</p>
          <p className="mt-2 font-mono text-sm">IBAN LT12 1000 0111 0100 1000 · BIC CBVILT2X</p>
        </section>
      )}

      <footer className="mt-10 flex flex-wrap items-center gap-6 border-t bg-slate-50 px-8 py-6 text-sm text-slate-500">
        <span>© 2026 Transports Rapides du Rhône · SAS · SIREN 812 456 788</span>
        <span className="ml-auto"><EmbeddedBadge slug="transports-rapides-du-rhone" demoHost={site.host} /></span>
      </footer>
    </div>
  );
}

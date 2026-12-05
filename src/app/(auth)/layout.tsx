import { Logo } from "@/components/logo";
import { ShieldCheck, Eye, Zap } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="mb-10" />
          {children}
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-700 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="relative max-w-md text-white">
          <h2 className="text-3xl font-semibold leading-tight">
            Le consultant cyber que votre PME ne peut pas se payer.
          </h2>
          <p className="mt-4 text-brand-100">
            Sentinelle connaît vos fournisseurs, repère ce qui cloche avant le virement, et vous dit exactement quoi faire.
          </p>
          <ul className="mt-10 space-y-5 text-sm">
            {[
              { icon: Eye, t: "Branché sur vos outils", d: "Messagerie, banque, compta, CRM : chaque situation est vérifiée en arrière-plan, sans vous ralentir." },
              { icon: ShieldCheck, t: "On alerte, on ne bloque pas", d: "Une alerte claire, avec l'action à faire. Vous gardez la main." },
              { icon: Zap, t: "Vérifié par vos partenaires", d: "Un doute sur un RIB ? Votre fournisseur confirme lui-même, en un clic, via le Réseau Sentinelle." },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="flex gap-3">
                <div className="mt-0.5 rounded-lg bg-white/15 p-2"><Icon className="h-4 w-4" /></div>
                <div>
                  <p className="font-medium">{t}</p>
                  <p className="text-brand-100">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

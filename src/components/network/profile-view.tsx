import { BadgeCheck, Globe, Landmark, MapPin, Phone, ShieldCheck, UserCheck } from "lucide-react";
import type { PartnerProfile } from "@/core/network/registry";
import { Avatar } from "@/components/ui";
import { LevelBadge, LevelProgress } from "./level-badge";

/** Page entreprise certifiée, telle que la voient les partenaires. */
export function ProfileView({ p, showContacts = true }: { p: PartnerProfile; showContacts?: boolean }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200">
      <div className="relative bg-gradient-to-br from-brand-600 to-indigo-700 px-6 pb-6 pt-8 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="rounded-2xl bg-white p-1"><Avatar name={p.name} size="lg" /></div>
          <div className="flex-1">
            <h2 className="text-2xl font-semibold">{p.name}</h2>
            <p className="text-sm text-brand-100">SIREN {p.siren ?? "—"}{p.address ? ` · ${p.address}` : ""}</p>
          </div>
          <LevelBadge level={p.level} size="md" className={p.level === 4 ? "" : "bg-white/15 text-white ring-white/30"} />
        </div>
        <div className="relative mt-4 max-w-sm [&_span]:bg-white/25 [&_.bg-emerald-500]:bg-white"><LevelProgress level={p.level} /></div>
      </div>

      <div className="grid gap-5 p-6 md:grid-cols-2">
        {p.description && <p className="text-sm text-slate-600 md:col-span-2">{p.description}</p>}

        {p.securityPolicy && (
          <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 md:col-span-2">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <p><span className="font-semibold">Notre politique de sécurité : </span>{p.securityPolicy}</p>
          </div>
        )}

        <Block icon={Globe} title="Domaines de messagerie certifiés">
          {p.domains.length ? p.domains.map((d) => <Line key={d}><BadgeCheck className="h-4 w-4 text-emerald-600" /> {d}</Line>) : <Empty />}
        </Block>
        <Block icon={Landmark} title="Coordonnées bancaires certifiées">
          {p.ibans.length ? (
            p.ibans.map((i) => (
              <Line key={i.masked}>
                <BadgeCheck className="h-4 w-4 text-emerald-600" /> <span className="font-mono">{i.masked}</span>
                {i.bank && <span className="text-xs text-slate-500">· {i.bank}</span>}
              </Line>
            ))
          ) : (
            <Empty />
          )}
        </Block>
        {showContacts && (
          <Block icon={Phone} title="Contacts de confiance">
            {p.contacts.length ? p.contacts.map((c) => <Line key={c.phone}><b>{c.name}</b> · {c.role} · {c.phone}</Line>) : <Empty />}
          </Block>
        )}
        <Block icon={UserCheck} title="Informations">
          <Line><UserCheck className="h-4 w-4 text-slate-400" /> Dirigeant {p.representativeVerified ? "vérifié au registre" : "non vérifié"}</Line>
          {p.paymentTerms && <Line><Landmark className="h-4 w-4 text-slate-400" /> {p.paymentTerms}</Line>}
          {p.website && <Line><MapPin className="h-4 w-4 text-slate-400" /> {p.website}</Line>}
        </Block>
      </div>
    </div>
  );
}

function Block({ icon: Icon, title, children }: { icon: typeof Globe; title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400"><Icon className="h-3.5 w-3.5" /> {title}</p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}
const Line = ({ children }: { children: React.ReactNode }) => <p className="flex flex-wrap items-center gap-1.5 text-sm text-slate-800">{children}</p>;
const Empty = () => <p className="text-sm text-slate-400">Non certifié pour le moment.</p>;

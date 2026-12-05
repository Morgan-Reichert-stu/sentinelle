import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, GraduationCap, Sparkles, Trophy, Users } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { caseOfTheWeek } from "@/core/training/case-of-week";
import { MODULES } from "@/core/training/modules";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Avatar, Badge, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Formations" };

/** Mini-formations : le cas de la semaine (vraie alerte), les parcours par rôle, le suivi d'équipe. */
export default async function TrainingPage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const [cw, { data: members }, { data: done }] = await Promise.all([
    caseOfTheWeek(org),
    supabase.from("organization_members").select("id, full_name, job_title").eq("organization_id", org).eq("is_active", true).neq("role", "viewer").order("created_at"),
    supabase.from("training_completions").select("member_id, module_id, score, total, completed_at").eq("organization_id", org).order("completed_at", { ascending: false }),
  ]);
  const completions = done ?? [];
  const mine = new Set(completions.filter((c) => c.member_id === session.member.id).map((c) => c.module_id));
  const team = (members ?? []).map((m) => {
    const c = completions.filter((x) => x.member_id === m.id);
    const modules = new Set(c.map((x) => x.module_id));
    return { ...m, modules: modules.size, last: c[0]?.completed_at ?? null, good: c.filter((x) => x.score === x.total).length };
  });
  const participation = team.length ? Math.round((team.filter((t) => t.modules > 0).length / team.length) * 100) : 0;
  const champion = [...team].sort((a, b) => b.good - a.good)[0];

  return (
    <div className="space-y-6">
      {cw && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-700 p-6 text-white">
          <div className="absolute -right-12 -top-12 size-48 rounded-full bg-white/10" />
          <p className="relative flex items-center gap-2 text-sm text-brand-100"><Sparkles className="size-4" /> Cas de la semaine · tiré d&apos;une vraie alerte de {session.organization.name}</p>
          <h2 className="relative mt-2 text-2xl font-semibold">{cw.module.title}</h2>
          <p className="relative mt-1 max-w-2xl text-brand-100">{cw.title}. Saurez-vous repérer les indices ? {cw.module.minutes} minutes.</p>
          <Link href={`/protection/formations/${cw.module.id}?alert=${cw.alertId}`} className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            Commencer <ArrowRight className="size-4" />
          </Link>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Section title="Parcours par rôle" icon={<GraduationCap />} description="Des modules de 2 à 3 minutes, avec un quiz de 3 questions.">
          <ul className="grid gap-3 sm:grid-cols-2">
            {MODULES.map((m) => (
              <li key={m.id}>
                <Link href={`/protection/formations/${m.id}`} className="group flex h-full flex-col rounded-xl border p-4 transition hover:border-brand-200 hover:shadow-soft">
                  <div className="flex flex-wrap gap-1.5">{m.roles.map((r) => <Badge key={r} tone="blue">{r}</Badge>)}</div>
                  <p className="mt-3 font-semibold">{m.title}</p>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{m.pitch}</p>
                  <p className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="size-3.5" /> {m.minutes} min</span>
                    {mine.has(m.id) ? <Badge tone="green">Terminé</Badge> : <span className="font-medium text-brand-700 group-hover:underline">Commencer</span>}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Suivi de l'équipe" icon={<Users />} description={`${participation} % de l'équipe a suivi au moins un module.`}>
          {champion && champion.good > 0 && (
            <p className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <Trophy className="size-4" /> Bravo {champion.full_name.split(" ")[0]} : {champion.good} module(s) réussi(s) sans faute.
            </p>
          )}
          <ul className="divide-y">
            {team.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={t.full_name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.full_name}</p>
                  <p className="truncate text-xs text-muted-foreground">{t.job_title}</p>
                </div>
                <div className="flex w-24 gap-0.5" aria-label={`${t.modules} module(s) sur ${MODULES.length}`}>
                  {MODULES.map((m, i) => <span key={m.id} className={`h-1.5 flex-1 rounded-full ${i < t.modules ? "bg-emerald-500" : "bg-slate-200"}`} />)}
                </div>
                <span className="w-16 text-right text-xs text-muted-foreground">{t.last ? smartTime(t.last) : "—"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">On valorise les bons réflexes : aucun classement nominatif des erreurs, jamais.</p>
        </Section>
      </div>
    </div>
  );
}

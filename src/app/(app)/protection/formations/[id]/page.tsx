import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Lightbulb, Search, ShieldCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { caseOfTheWeek } from "@/core/training/case-of-week";
import { moduleById } from "@/core/training/modules";
import { Badge, Section } from "@/components/ui";
import { Quiz } from "@/components/protection/quiz";
import { saveTraining } from "../../actions";

/** Un module : (le vrai cas) → les indices → le bon réflexe → le quiz. */
export default async function ModulePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ alert?: string }> }) {
  const [{ id }, { alert }] = await Promise.all([params, searchParams]);
  const m = moduleById(id);
  if (!m) notFound();
  const session = await getSession();
  const cw = alert ? await caseOfTheWeek(session.organization.id) : null;
  const realCase = cw && cw.alertId === alert ? cw : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/protection/formations" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:bg-surface-2">
        <ArrowLeft className="size-4" /> Formations
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {m.roles.map((r) => <Badge key={r} tone="blue">{r}</Badge>)}
          <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3.5" /> {m.minutes} min</span>
        </div>
        <h2 className="mt-2 text-2xl font-semibold">{m.title}</h2>
        <p className="mt-1 text-muted-foreground">{m.pitch}</p>
      </div>

      {realCase?.email && (
        <Section title="Le cas réel, reçu par votre entreprise" icon={<Search />}>
          <div className="rounded-xl border bg-surface-2/50 p-4 text-sm">
            <p className="text-muted-foreground">De : <span className="font-mono text-foreground">{realCase.email.from}</span></p>
            <p className="text-muted-foreground">Objet : <span className="text-foreground">{realCase.email.subject}</span></p>
            <p className="mt-3 whitespace-pre-line text-foreground">{realCase.email.excerpt}…</p>
          </div>
          <details className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <summary className="cursor-pointer font-semibold">Avez-vous repéré les indices ? Afficher ce que Sentinelle a vu</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">{realCase.clues.map((c) => <li key={c}>{c}</li>)}</ul>
          </details>
        </Section>
      )}

      <Section title="Les indices qui doivent alerter" icon={<Lightbulb />}>
        <ul className="space-y-2">
          {m.clues.map((c) => (
            <li key={c} className="flex gap-2 text-sm"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" /> {c}</li>
          ))}
        </ul>
      </Section>

      <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" />
        <p className="text-sm"><span className="font-semibold">Le bon réflexe : </span>{m.reflex}</p>
      </div>

      <h3 className="text-lg font-semibold">Quiz : 3 questions</h3>
      <Quiz questions={m.quiz} moduleId={m.id} alertId={realCase?.alertId} save={saveTraining} />
    </div>
  );
}

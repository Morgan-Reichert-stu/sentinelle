import { CHANNEL_LABEL, type ShiftChannel } from "@/core/support/ticket-labels";

/**
 * « Équipe disponible maintenant » : prénoms affichés et canal des membres de permanence (fonction support_on_duty).
 * Aucune autre donnée : ni nom complet, ni planning. Rendu serveur, sans donnée fictive : liste vide = message honnête.
 */
export function OnDutyBox({ duty, className = "" }: { duty: { public_name: string; channel: ShiftChannel; ends_at: string }[]; className?: string }) {
  const until = (d: string) => new Date(d).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
  return (
    <section aria-labelledby="on-duty-title" className={`rounded-xl border p-4 ${duty.length ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50"} ${className}`}>
      <h2 id="on-duty-title" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${duty.length ? "bg-emerald-600" : "bg-slate-400"}`} />
        {duty.length ? "Équipe disponible maintenant" : "Pas d'équipe disponible en ce moment"}
      </h2>
      {duty.length ? (
        <ul className="mt-2 space-y-1 text-sm text-emerald-950">
          {duty.map((d, i) => (
            <li key={`${d.public_name}-${d.channel}-${i}`}>
              <span className="font-semibold">{d.public_name}</span> ({CHANNEL_LABEL[d.channel] ?? d.channel}) · jusqu&apos;à {until(d.ends_at)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-slate-700">Écrivez-nous quand même : votre demande est enregistrée et nous répondons dès que possible.</p>
      )}
    </section>
  );
}

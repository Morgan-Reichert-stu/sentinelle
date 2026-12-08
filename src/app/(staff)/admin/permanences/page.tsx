import { requireStaff } from "@/core/staff/staff";
import { can, STAFF_ROLE_LABELS, type StaffRole } from "@/core/staff/permissions";
import { nowMs } from "@/core/staff/db";
import { listShifts, staffLabels, type Shift } from "@/core/support/tickets";
import { CHANNEL_LABEL, SHIFT_CHANNELS } from "@/core/support/ticket-labels";
import { PageTitle, Panel, Pill, Table, Td, ButtonLink, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { createShiftAction, deleteShiftAction } from "../_actions/tickets";

export const metadata = { title: "Permanences" };

const TZ = "Europe/Paris";
const COVER_FROM = 9; // heures ouvrées attendues sur le canal « Tickets » (jours ouvrés)
const COVER_TO = 18;

/** Date UTC correspondant à une heure de Paris (gère l'heure d'été). */
function parisToUtc(y: number, m: number, d: number, h: number, min = 0): Date {
  const asUtc = new Date(Date.UTC(y, m - 1, d, h, min));
  const paris = new Date(asUtc.toLocaleString("en-US", { timeZone: TZ }));
  const utc = new Date(asUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(asUtc.getTime() - (paris.getTime() - utc.getTime()));
}
function parisYmd(d: Date) {
  const [y, m, day] = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split("-").map(Number);
  return { y, m, d: day };
}
const fmtTime = (d: Date | string) => new Date(d).toLocaleTimeString("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const fmtDay = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
const fmtFull = (d: string) => new Date(d).toLocaleString("fr-FR", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
function parisInput(d: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d).replace(" ", "T");
}

/** Intervalles non couverts entre `from` et `to` par les créneaux donnés. */
function gaps(from: number, to: number, shifts: Shift[]): [number, number][] {
  const iv = shifts.map((s) => [Math.max(from, new Date(s.starts_at).getTime()), Math.min(to, new Date(s.ends_at).getTime())] as [number, number]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let cur = from;
  for (const [a, b] of iv) {
    if (a > cur) out.push([cur, a]);
    cur = Math.max(cur, b);
  }
  if (cur < to) out.push([cur, to]);
  return out.filter(([a, b]) => b - a >= 15 * 60_000);
}

export default async function ShiftsPage() {
  const staff = await requireStaff("shifts.take", "/admin/permanences");
  const manage = can(staff.role, "shifts.manage");
  const now = nowMs();
  const today = parisYmd(new Date(now));
  const start = parisToUtc(today.y, today.m, today.d, 0);
  const days = Array.from({ length: 14 }, (_, i) => {
    const s = parisToUtc(today.y, today.m, today.d + i, 0);
    const { y, m, d } = parisYmd(new Date(s.getTime() + 12 * 3_600_000));
    return { y, m, d, start: parisToUtc(y, m, d, 0), end: parisToUtc(y, m, d + 1, 0) };
  });
  const end = days[days.length - 1].end;
  const [shifts, team] = await Promise.all([listShifts(start.toISOString(), end.toISOString()), staffLabels()]);
  const labels = new Map(team.map((t) => [t.userId, t]));
  const who = (uid: string) => (uid === staff.userId ? "Vous" : (labels.get(uid)?.label ?? "Ancien membre"));
  const current = shifts.filter((s) => new Date(s.starts_at).getTime() <= now && new Date(s.ends_at).getTime() > now);
  const mine = shifts.filter((s) => s.staff_user_id === staff.userId && new Date(s.ends_at).getTime() > now);
  const canRemove = (s: Shift) => (s.staff_user_id === staff.userId || manage) && new Date(s.ends_at).getTime() > now;

  const defaultStart = new Date(Math.ceil(now / 1_800_000) * 1_800_000);
  const defaultEnd = new Date(defaultStart.getTime() + 4 * 3_600_000);

  return (
    <>
      <PageTitle
        title="Permanences"
        description="Qui répond aux clients, et quand. Pendant votre créneau, votre prénom et le canal sont affichés aux clients (console « Aide et support » et page de contact du site) ; les nouveaux tickets vous sont attribués automatiquement si vous êtes de permanence sur « Tickets »."
        help={<>Seuls le <strong>prénom affiché</strong>, le canal et l&apos;heure de fin sont montrés au public : jamais votre nom complet, votre adresse ni votre planning. Les jours ouvrés, le canal « Tickets » devrait être couvert de {COVER_FROM} h à {COVER_TO} h : les trous sont signalés dans le planning.</>}
        actions={<ButtonLink href="/admin/tickets">Voir les tickets</ButtonLink>}
      />

      <Panel title="De garde maintenant" id="now" description="Ce que voient les clients en ce moment.">
        {current.length === 0 ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">Personne n&apos;est de permanence en ce moment : les clients voient « Pas d&apos;équipe disponible, nous répondons dès que possible » et les nouveaux tickets restent non attribués.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {current.map((s) => (
              <li key={s.id} className="rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
                <p className="font-heading text-base font-semibold text-emerald-900">{s.public_name}</p>
                <p className="text-sm text-emerald-900">{CHANNEL_LABEL[s.channel]} · jusqu&apos;à {fmtTime(s.ends_at)}</p>
                <p className="mt-1 text-xs text-emerald-800">Compte : {who(s.staff_user_id)}</p>
                {canRemove(s) && (
                  <StaffForm action={deleteShiftAction} submit="Arrêter maintenant" tone="secondary" confirm="Arrêter cette permanence maintenant ?">
                    <input type="hidden" name="id" value={s.id} />
                  </StaffForm>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={manage ? "Planifier une permanence" : "Prendre une permanence"} id="take" description="Créneau de 24 heures au plus, jusqu'à 90 jours à l'avance. Heures de Paris.">
        <StaffForm action={createShiftAction} submit="Enregistrer le créneau">
          <div className="flex flex-wrap items-end gap-3">
            {manage && (
              <div>
                <label htmlFor="who" className={labelCls}>Membre</label>
                <select id="who" name="staff_user_id" defaultValue={staff.userId} className={inputCls}>
                  {team.map((m) => <option key={m.userId} value={m.userId}>{m.userId === staff.userId ? "Moi" : m.label} ({STAFF_ROLE_LABELS[m.role as StaffRole] ?? m.role})</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="starts_at" className={labelCls}>Début</label>
              <input id="starts_at" name="starts_at" type="datetime-local" required defaultValue={parisInput(defaultStart)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="ends_at" className={labelCls}>Fin</label>
              <input id="ends_at" name="ends_at" type="datetime-local" required defaultValue={parisInput(defaultEnd)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="channel" className={labelCls}>Canal</label>
              <select id="channel" name="channel" defaultValue="tickets" className={inputCls}>
                {SHIFT_CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="public_name" className={labelCls}>Prénom affiché aux clients</label>
              <input id="public_name" name="public_name" required maxLength={40} defaultValue={mine[0]?.public_name ?? ""} placeholder="Votre prénom" autoComplete="given-name" className={`${inputCls} w-48`} />
            </div>
          </div>
        </StaffForm>
      </Panel>

      <Panel title="Planning des 14 prochains jours" id="plan" description={`Créneaux de tous les membres. « Non couvert » : heures ouvrées (${COVER_FROM} h – ${COVER_TO} h, du lundi au vendredi) sans personne sur le canal « Tickets ».`} flush>
        <Table caption="Planning des permanences par jour" head={["Jour", "Créneaux", "Couverture « Tickets »"]}>
          {days.map((day) => {
            const list = shifts.filter((s) => new Date(s.starts_at) < day.end && new Date(s.ends_at) > day.start);
            const weekday = new Date(day.start.getTime() + 12 * 3_600_000).toLocaleDateString("en-US", { timeZone: TZ, weekday: "short" });
            const workday = !["Sat", "Sun"].includes(weekday);
            const from = Math.max(parisToUtc(day.y, day.m, day.d, COVER_FROM).getTime(), now);
            const to = parisToUtc(day.y, day.m, day.d, COVER_TO).getTime();
            const holes = workday && to > from ? gaps(from, to, list.filter((s) => s.channel === "tickets")) : [];
            return (
              <tr key={`${day.y}-${day.m}-${day.d}`}>
                <Td className="whitespace-nowrap font-medium capitalize">{fmtDay(new Date(day.start.getTime() + 12 * 3_600_000))}</Td>
                <Td>
                  {list.length === 0 ? <span className="text-slate-400">Aucun créneau</span> : (
                    <ul className="space-y-1.5">
                      {list.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs">{fmtTime(s.starts_at)} – {fmtTime(s.ends_at)}</span>
                          <Pill tone={s.channel === "tickets" ? "blue" : "slate"}>{CHANNEL_LABEL[s.channel]}</Pill>
                          <span className="text-sm">{s.public_name} <span className="text-xs text-slate-500">({who(s.staff_user_id)})</span></span>
                          {canRemove(s) && new Date(s.starts_at).getTime() > now && (
                            <StaffForm action={deleteShiftAction} submit="Retirer" tone="secondary" className="[&>div]:mt-0" confirm={`Retirer le créneau du ${fmtFull(s.starts_at)} ?`}>
                              <input type="hidden" name="id" value={s.id} />
                            </StaffForm>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Td>
                <Td>
                  {!workday ? <span className="text-xs text-slate-500">Week-end</span> : to <= from ? <span className="text-xs text-slate-500">Journée passée</span> : holes.length === 0 ? (
                    <Pill tone="green">Couvert</Pill>
                  ) : (
                    <div className="space-y-1">
                      {holes.map(([a, b]) => <Pill key={a} tone="red">Non couvert {fmtTime(new Date(a))} – {fmtTime(new Date(b))}</Pill>)}
                    </div>
                  )}
                </Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}

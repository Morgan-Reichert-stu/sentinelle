import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BellRing, CalendarOff, ChevronDown, Network, Pencil, Plane, RefreshCw, Trash2, UserPlus, Users } from "lucide-react";
import { getSimpleMode } from "@/core/simple-mode";
import { getSession } from "@/core/auth/session";
import { can, ROLE_LABELS, ROLE_RANK, ROLES, type Role } from "@/core/auth/permissions";
import { ALERT_CATEGORIES } from "@/core/team/alert-categories";
import { createClient } from "@/lib/supabase/server";
import { daysAgoIso, eurRound, shortDate, smartTime } from "@/lib/format";
import { Avatar, Badge, PageHeader, cn, type Tone } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { addAbsence, addMember, deleteAbsence, resetMemberMfa, saveAlertRoute, setMemberActive, syncSirh, updateMember } from "./actions";

export const metadata: Metadata = { title: "Équipe et rôles" };

const ROLE_TONE: Record<Role, Tone> = { owner: "violet", admin: "blue", manager: "teal", accountant: "orange", employee: "slate", viewer: "slate" };
const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm";

type M = { id: string; full_name: string; email: string; job_title: string | null; role: string; manager_id: string | null; approval_limit: number; is_active: boolean; source: string; user_id: string | null };

/** Réglages > Équipe : qui est qui, qui valide quoi, qui est absent, qui reçoit quelles alertes. */
export default async function TeamPage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const manage = can(session.member.role, "team.manage");
  const { simple } = await getSimpleMode();

  const [{ data: members }, { data: absences }, { data: routes }, { data: sirh }] = await Promise.all([
    supabase.from("organization_members").select("id, full_name, email, job_title, role, manager_id, approval_limit, is_active, source, user_id").eq("organization_id", org).order("created_at"),
    supabase
      .from("calendar_events")
      .select("id, member_id, kind, title, starts_at, ends_at, location, country, source")
      .eq("organization_id", org)
      .in("kind", ["absence", "travel"])
      .gte("ends_at", daysAgoIso(0))
      .order("starts_at")
      .limit(12),
    supabase.from("alert_routes").select("category, member_id").eq("organization_id", org),
    supabase.from("integrations").select("last_sync_at").eq("organization_id", org).eq("provider", "demo-sirh").maybeSingle(),
  ]);
  const all = (members ?? []) as M[];
  const sorted = [...all].sort((a, b) => Number(b.is_active) - Number(a.is_active) || ROLE_RANK[a.role as Role] - ROLE_RANK[b.role as Role]);
  const active = all.filter((m) => m.is_active);
  const nameOf = (id: string | null) => all.find((m) => m.id === id)?.full_name;
  const myRole = session.member.role;
  const editable = (m: M) => manage && (m.id === session.member.id || myRole === "owner" || ROLE_RANK[m.role as Role] > ROLE_RANK[myRole]);
  const assignable = ROLES.filter((r) => myRole === "owner" || ROLE_RANK[r] > ROLE_RANK[myRole]);
  const fromSirh = all.filter((m) => m.source === "sirh").length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-6 xl:px-8">
      <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> Réglages
      </Link>
      <PageHeader
        title="Équipe et rôles"
        description="Qui valide quoi, qui est absent, qui reçoit quelles alertes."
      />

      {!simple && (
      <>
      {/* Logiciel RH */}
      <section className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
        <span className="rounded-xl bg-slate-50 p-3 text-slate-700"><RefreshCw className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            Logiciel RH de démonstration
            <Badge tone={sirh ? "green" : "slate"}>{sirh ? "Connecté" : "Non synchronisé"}</Badge>
          </p>
          <p className="text-sm text-slate-500">
            Arrivées, départs et absences arrivent tout seuls : un départ coupe l&apos;accès, une absence renforce la vigilance.
            {sirh?.last_sync_at && ` Dernière synchronisation ${smartTime(sirh.last_sync_at)} · ${fromSirh} membre${fromSirh > 1 ? "s" : ""} synchronisé${fromSirh > 1 ? "s" : ""}.`}
          </p>
        </div>
        {manage && <ActionForm action={syncSirh} submit="Synchroniser maintenant" className="space-y-0" />}
      </section>

      </>
      )}
      {/* Membres */}
      <section className="rounded-xl border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-slate-400" /> Membres <span className="text-sm font-normal text-slate-400">{active.length} actifs</span></h2>
            <p className="text-sm text-slate-500">Le plafond est le montant qu&apos;une personne peut valider seule ; au-delà, Sentinelle demande l&apos;accord de son responsable.</p>
          </div>
        </div>

        {manage && (
          <details className="group mb-4 rounded-xl bg-surface-2/60 px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand-700">
              <UserPlus className="h-4 w-4" /> Ajouter un membre <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
            </summary>
            <ActionForm action={addMember} submit="Ajouter" className="mt-3">
              <div className="grid gap-3 md:grid-cols-3">
                <Labeled label="Nom complet"><input name="fullName" required className={input} /></Labeled>
                <Labeled label="Adresse mail professionnelle"><input name="email" type="email" required placeholder={`prenom@${session.organization.emailDomains[0] ?? "entreprise.fr"}`} className={input} /></Labeled>
                <Labeled label="Poste"><input name="jobTitle" className={input} /></Labeled>
                <Labeled label="Rôle"><RoleSelect roles={assignable} value="employee" /></Labeled>
                <Labeled label="Responsable"><ManagerSelect members={active} /></Labeled>
                <Labeled label="Plafond de validation (€)"><input name="approvalLimit" type="number" min={0} step={100} defaultValue={0} className={input} /></Labeled>
              </div>
            </ActionForm>
          </details>
        )}

        <ul className="divide-y divide-slate-100">
          {sorted.map((m) => (
            <li key={m.id} className={cn("py-3", !m.is_active && "opacity-60")}>
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 rounded-xl px-2 py-1 hover:bg-surface-2/60">
                  <Avatar name={m.full_name} size="sm" />
                  <div className="min-w-[12rem] flex-1">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {m.full_name}
                      {m.id === session.member.id && <span className="text-xs font-normal text-slate-400">(vous)</span>}
                    </p>
                    <p className="truncate text-xs text-slate-500">{m.job_title ?? "—"} · {m.email}</p>
                  </div>
                  <Badge tone={ROLE_TONE[m.role as Role]}>{ROLE_LABELS[m.role as Role]}</Badge>
                  <span className="w-36 truncate text-xs text-slate-500">{m.manager_id ? `→ ${nameOf(m.manager_id)}` : "Sans responsable"}</span>
                  <span className="w-24 text-right text-sm tabular-nums text-slate-700">{Number(m.approval_limit) > 0 ? eurRound(m.approval_limit) : "—"}</span>
                  <Badge tone={m.source === "sirh" ? "teal" : "slate"}>{m.source === "sirh" ? "Logiciel RH" : "Manuel"}</Badge>
                  {!m.is_active && <Badge tone="red">Désactivé</Badge>}
                  {editable(m) && <Pencil className="h-4 w-4 text-slate-300 group-open:text-brand-600" aria-label="Modifier" />}
                </summary>
                {editable(m) && (
                  <div className="mt-3 rounded-xl bg-surface-2/60 p-4">
                    <ActionForm action={updateMember} submit="Enregistrer" hidden={{ id: m.id }}>
                      <div className="grid gap-3 md:grid-cols-4">
                        <Labeled label="Poste"><input name="jobTitle" defaultValue={m.job_title ?? ""} className={input} /></Labeled>
                        <Labeled label="Rôle">
                          {m.id === session.member.id ? (
                            <>
                              <input type="hidden" name="role" value={m.role} />
                              <p className="py-2 text-sm text-slate-500">{ROLE_LABELS[m.role as Role]} (non modifiable par vous-même)</p>
                            </>
                          ) : (
                            <RoleSelect roles={assignable.includes(m.role as Role) ? assignable : [m.role as Role, ...assignable]} value={m.role} />
                          )}
                        </Labeled>
                        <Labeled label="Responsable"><ManagerSelect members={active.filter((x) => x.id !== m.id)} value={m.manager_id} /></Labeled>
                        <Labeled label="Plafond de validation (€)"><input name="approvalLimit" type="number" min={0} step={100} defaultValue={Number(m.approval_limit)} className={input} /></Labeled>
                      </div>
                    </ActionForm>
                    {m.id !== session.member.id && (
                      <form action={setMemberActive} className="mt-3 border-t border-slate-200 pt-3">
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="active" value={String(!m.is_active)} />
                        <button className={cn("text-sm font-medium hover:underline", m.is_active ? "text-red-700" : "text-brand-700")}>
                          {m.is_active ? "Désactiver l'accès (départ, fin de mission)" : "Réactiver l'accès"}
                        </button>
                      </form>
                    )}
                    {m.id !== session.member.id && m.is_active && m.user_id && (
                      <form action={resetMemberMfa} className="mt-2">
                        <input type="hidden" name="id" value={m.id} />
                        <button className="text-sm text-slate-600 hover:text-slate-900 hover:underline">Réinitialiser sa double authentification (téléphone perdu)</button>
                      </form>
                    )}
                  </div>
                )}
              </details>
            </li>
          ))}
        </ul>
      </section>

      <div className={cn("grid gap-6", !simple && "xl:grid-cols-2")}>
        {!simple && (
          <>
        {/* Organigramme */}
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><Network className="h-4 w-4 text-slate-400" /> Organigramme</h2>
          <p className="mb-4 text-sm text-slate-500">Sert à savoir qui doit valider au-delà d&apos;un plafond, et qui est vraiment « le chef » quand un mail l&apos;invoque.</p>
          <OrgTree members={active} parent={null} />
        </section>

          </>
        )}
        {/* Absences */}
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><CalendarOff className="h-4 w-4 text-slate-400" /> Absences et déplacements</h2>
          <p className="mb-4 text-sm text-slate-500">Une demande urgente « du dirigeant » pendant son absence est un signal fort de fraude au président.</p>
          <ul className="space-y-2">
            {(absences ?? []).map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl bg-surface-2/60 px-3 py-2.5 text-sm">
                {a.kind === "travel" ? <Plane className="h-4 w-4 shrink-0 text-brand-600" /> : <CalendarOff className="h-4 w-4 shrink-0 text-amber-600" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{nameOf(a.member_id)} · {a.title}</p>
                  <p className="text-xs text-slate-500">
                    {shortDate(a.starts_at)} → {shortDate(a.ends_at)}
                    {a.location && ` · ${a.location}`}
                    {a.country && a.country !== "FR" && ` (${a.country})`}
                  </p>
                </div>
                {a.source === "sirh" && <Badge tone="teal">Logiciel RH</Badge>}
                {manage && (
                  <form action={deleteAbsence}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-red-600" aria-label="Supprimer"><Trash2 className="h-4 w-4" /></button>
                  </form>
                )}
              </li>
            ))}
            {!absences?.length && <li className="text-sm text-slate-500">Aucune absence à venir.</li>}
          </ul>
          {manage && (
            <details className="group mt-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-brand-700">
                Ajouter une absence ou un déplacement <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <ActionForm action={addAbsence} submit="Enregistrer" className="mt-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Labeled label="Membre">
                    <select name="memberId" required className={input}>
                      {active.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                    </select>
                  </Labeled>
                  <Labeled label="Type">
                    <select name="kind" className={input}>
                      <option value="absence">Absence / congés</option>
                      <option value="travel">Déplacement</option>
                    </select>
                  </Labeled>
                  <Labeled label="Intitulé"><input name="title" required placeholder="Congés, salon, mission…" className={input} /></Labeled>
                  <Labeled label="Lieu (optionnel)"><input name="location" className={input} /></Labeled>
                  <Labeled label="Du"><input name="startsOn" type="date" required className={input} /></Labeled>
                  <Labeled label="Au"><input name="endsOn" type="date" required className={input} /></Labeled>
                  <Labeled label="Pays (code, ex. IT)"><input name="country" maxLength={2} placeholder="FR" className={input} /></Labeled>
                </div>
              </ActionForm>
            </details>
          )}
        </section>
      </div>

      {simple ? (
        <details className="group rounded-xl border bg-card">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4">
            <span className="flex-1">
              <span className="font-semibold text-slate-800">Réglages avancés</span>
              <span className="block text-sm text-slate-500">Organigramme, destinataires des alertes par catégorie, logiciel RH. Par défaut, les alertes vont à la personne concernée et au dirigeant.</span>
            </span>
            <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
          </summary>
          <div className="space-y-6 border-t border-slate-100 p-5">
            {/* Organigramme */}
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><Network className="h-4 w-4 text-slate-400" /> Organigramme</h2>
          <p className="mb-4 text-sm text-slate-500">Sert à savoir qui doit valider au-delà d&apos;un plafond, et qui est vraiment « le chef » quand un mail l&apos;invoque.</p>
          <OrgTree members={active} parent={null} />
        </section>

      {/* Destinataires des alertes */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><BellRing className="h-4 w-4 text-slate-400" /> Qui reçoit quelles alertes</h2>
        <p className="mb-4 text-sm text-slate-500">
          La bonne alerte à la bonne personne, sans noyer les autres. Sans choix, l&apos;alerte va à toute l&apos;équipe concernée par le mail ou le paiement.
        </p>
        <div className="space-y-3">
          {ALERT_CATEGORIES.map((c) => {
            const chosen = new Set((routes ?? []).filter((r) => r.category === c.id && r.member_id).map((r) => r.member_id!));
            return (
              <div key={c.id} className="rounded-xl bg-surface-2/60 p-4">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">{c.label} <span className="font-normal text-slate-500">· {c.hint}</span></p>
                  <span className="text-xs text-slate-500">{chosen.size ? `${chosen.size} destinataire${chosen.size > 1 ? "s" : ""}` : "Toute l'équipe concernée"}</span>
                </div>
                {manage ? (
                  <ActionForm action={saveAlertRoute} submit="Enregistrer" hidden={{ category: c.id }} className="space-y-2" submitClassName="px-3 py-1.5 text-xs">
                    <div className="flex flex-wrap gap-2">
                      {active.map((m) => (
                        <label key={m.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs ring-1 ring-slate-200 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800 has-[:checked]:ring-brand-300">
                          <input type="checkbox" name="memberIds" value={m.id} defaultChecked={chosen.has(m.id)} className="accent-brand-600" />
                          {m.full_name}
                        </label>
                      ))}
                    </div>
                  </ActionForm>
                ) : (
                  <p className="text-sm text-slate-600">{chosen.size ? [...chosen].map(nameOf).join(", ") : "Toute l'équipe concernée"}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
      {/* Logiciel RH */}
      <section className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
        <span className="rounded-xl bg-slate-50 p-3 text-slate-700"><RefreshCw className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            Logiciel RH de démonstration
            <Badge tone={sirh ? "green" : "slate"}>{sirh ? "Connecté" : "Non synchronisé"}</Badge>
          </p>
          <p className="text-sm text-slate-500">
            Arrivées, départs et absences arrivent tout seuls : un départ coupe l&apos;accès, une absence renforce la vigilance.
            {sirh?.last_sync_at && ` Dernière synchronisation ${smartTime(sirh.last_sync_at)} · ${fromSirh} membre${fromSirh > 1 ? "s" : ""} synchronisé${fromSirh > 1 ? "s" : ""}.`}
          </p>
        </div>
        {manage && <ActionForm action={syncSirh} submit="Synchroniser maintenant" className="space-y-0" />}
      </section>

          </div>
        </details>
      ) : (
      <>
      {/* Destinataires des alertes */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><BellRing className="h-4 w-4 text-slate-400" /> Qui reçoit quelles alertes</h2>
        <p className="mb-4 text-sm text-slate-500">
          La bonne alerte à la bonne personne, sans noyer les autres. Sans choix, l&apos;alerte va à toute l&apos;équipe concernée par le mail ou le paiement.
        </p>
        <div className="space-y-3">
          {ALERT_CATEGORIES.map((c) => {
            const chosen = new Set((routes ?? []).filter((r) => r.category === c.id && r.member_id).map((r) => r.member_id!));
            return (
              <div key={c.id} className="rounded-xl bg-surface-2/60 p-4">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">{c.label} <span className="font-normal text-slate-500">· {c.hint}</span></p>
                  <span className="text-xs text-slate-500">{chosen.size ? `${chosen.size} destinataire${chosen.size > 1 ? "s" : ""}` : "Toute l'équipe concernée"}</span>
                </div>
                {manage ? (
                  <ActionForm action={saveAlertRoute} submit="Enregistrer" hidden={{ category: c.id }} className="space-y-2" submitClassName="px-3 py-1.5 text-xs">
                    <div className="flex flex-wrap gap-2">
                      {active.map((m) => (
                        <label key={m.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs ring-1 ring-slate-200 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800 has-[:checked]:ring-brand-300">
                          <input type="checkbox" name="memberIds" value={m.id} defaultChecked={chosen.has(m.id)} className="accent-brand-600" />
                          {m.full_name}
                        </label>
                      ))}
                    </div>
                  </ActionForm>
                ) : (
                  <p className="text-sm text-slate-600">{chosen.size ? [...chosen].map(nameOf).join(", ") : "Toute l'équipe concernée"}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
      </>
      )}
    </div>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function RoleSelect({ roles, value }: { roles: readonly Role[]; value: string }) {
  return (
    <select name="role" defaultValue={value} className={input}>
      {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
    </select>
  );
}

function ManagerSelect({ members, value }: { members: M[]; value?: string | null }) {
  return (
    <select name="managerId" defaultValue={value ?? ""} className={input}>
      <option value="">Aucun</option>
      {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
    </select>
  );
}

/** Organigramme récursif (les membres sans responsable sont à la racine). */
function OrgTree({ members, parent, depth = 0 }: { members: M[]; parent: string | null; depth?: number }) {
  const children = members.filter((m) => m.manager_id === parent || (parent === null && m.manager_id && !members.some((x) => x.id === m.manager_id)));
  if (!children.length || depth > 8) return null;
  return (
    <ul className={cn("space-y-1.5", depth > 0 && "ml-4 border-l border-slate-200 pl-4")}>
      {children.map((m) => (
        <li key={m.id}>
          <div className="flex items-center gap-2.5 py-1">
            <Avatar name={m.full_name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{m.full_name}</p>
              <p className="truncate text-xs text-slate-500">{m.job_title ?? ROLE_LABELS[m.role as Role]}</p>
            </div>
            {Number(m.approval_limit) > 0 && <span className="text-xs tabular-nums text-slate-500">valide ≤ {eurRound(m.approval_limit)}</span>}
          </div>
          <OrgTree members={members} parent={m.id} depth={depth + 1} />
        </li>
      ))}
    </ul>
  );
}

import type { Metadata } from "next";
import { Building2, Check, Globe, Landmark, Lock, Phone, UserCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { createClient } from "@/lib/supabase/server";
import { maskIban } from "@/lib/iban";
import { Badge, cn } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { IdentityMethods } from "@/components/network/identity-methods";
import { createAdminClient } from "@/lib/supabase/admin";
import { LevelBadge, LevelProgress } from "@/components/network/level-badge";
import { addContact, addDomain, addIban, verifyContact, verifyDomain, verifyIbanWithBank, verifyIdentity, verifyRepresentative } from "../actions";
import { publishRibChange } from "../../protection/actions";
import { IbanInput, PhoneInput } from "@/components/forms/smart-inputs";
import { must } from "@/lib/supabase/query";
import { numericDate } from "@/lib/format";

export const metadata: Metadata = { title: "Certification" };

const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm";

/** Parcours de certification de la page entreprise, en 5 étapes. */
export default async function CertificationPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const [orgRes, channelsRes] = await Promise.all([
    supabase.from("organizations").select("name, siren, address, certification_level, registry_verified, representative_name, representative_verified, representative_registry_match, representative_role, representative_identity_method").eq("id", session.organization.id).maybeSingle(),
    supabase.from("org_channels").select("*").eq("organization_id", session.organization.id).order("created_at"),
  ]);
  // Une panne de base doit afficher la page d'erreur, jamais une certification vide.
  const org = must(orgRes, "certification");
  const channels = must(channelsRes, "certification : canaux");
  if (!org) return null;
  // Partenaire agréé (cabinet, banque) qui a déjà attesté l'identité du dirigeant
  const { data: attest } = await createAdminClient().from("partner_portfolios").select("partner_org_id").eq("client_org_id", session.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle();
  const { data: attester } = attest ? await createAdminClient().from("organizations").select("name").eq("id", attest.partner_org_id).single() : { data: null };
  const level = org.certification_level;
  const ch = channels ?? [];
  const of = (k: string) => ch.filter((c) => c.kind === k);
  const registry = org.siren ? await lookupCompanyRecord(org.siren) : null;
  const manage = can(session.member.role, "network.manage");

  const steps = [
    { n: 1, title: "Identité de l'entreprise", icon: Building2, done: org.registry_verified, available: true, why: "Votre SIREN est vérifié au registre officiel des entreprises." },
    { n: 2, title: "Domaine de messagerie", icon: Globe, done: of("domain").some((c) => c.status === "verified"), available: level >= 1, why: "Prouve que vous contrôlez votre messagerie : vos clients reconnaîtront vos vrais mails." },
    { n: 3, title: "Coordonnées bancaires", icon: Landmark, done: of("iban").some((c) => c.status === "verified"), available: level >= 2, why: "Votre banque confirme que l'IBAN vous appartient : plus personne ne peut en déclarer un faux à votre place." },
    { n: 4, title: "Contacts de confiance", icon: Phone, done: of("contact").some((c) => c.status === "verified"), available: level >= 1, why: "Les numéros que vos clients appelleront en cas de doute." },
    { n: 5, title: "Dirigeant", icon: UserCheck, done: org.representative_verified, available: level >= 3, why: "Le déclarant est bien le représentant légal inscrit au registre." },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <ol className="space-y-4">
        {welcome && (
          <li className="rounded-xl bg-emerald-500 p-5 text-white">
            <p className="text-lg font-semibold">Votre espace est prêt</p>
            <p className="text-sm text-emerald-50">
              Dernière ligne droite : certifiez votre domaine, vos coordonnées bancaires et vos contacts (environ 10 minutes). Vos partenaires pourront alors vérifier vos mails et vos IBAN, et vous protéger des usurpations.
            </p>
          </li>
        )}
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <li key={s.n} className={cn("rounded-xl border p-5 transition", s.done ? "border-emerald-200 bg-emerald-50/30" : s.available ? "border-brand-200" : "border-slate-200 opacity-60")}>
              <div className="flex items-start gap-4">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", s.done ? "bg-emerald-500 text-white" : s.available ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400")}>
                  {s.done ? <Check className="h-5 w-5" /> : s.available ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-slate-400">Étape {s.n}</p>
                  <h2 className="font-semibold text-slate-900">{s.title}</h2>
                  <p className="text-sm text-slate-500">{s.why}</p>

                  {/* --- Étape 1 --- */}
                  {s.n === 1 && (s.done ? (
                    <div className="mt-3 rounded-xl bg-white p-4 text-sm ring-1 ring-emerald-200">
                      <p className="font-semibold">{org.name}</p>
                      <p className="text-slate-500">SIREN {org.siren} · {org.address ?? "adresse non communiquée"}</p>
                      {registry && <p className="mt-1 text-xs text-slate-500">{registry.legalForm} · {registry.activity} · {registry.createdOn && <>créée le {numericDate(registry.createdOn)}</>}</p>}
                    </div>
                  ) : manage && (
                    <ActionForm action={verifyIdentity} submit="Vérifier au registre" className="mt-3">
                      <input name="siren" required inputMode="numeric" placeholder="SIREN (9 chiffres)" defaultValue={org.siren ?? ""} className={cn(input, "max-w-xs font-mono")} />
                    </ActionForm>
                  ))}

                  {/* --- Étape 2 --- */}
                  {s.n === 2 && s.available && (
                    <div className="mt-3 space-y-3">
                      {of("domain").map((c) => (
                        <div key={c.id} className="rounded-xl bg-white p-4 text-sm ring-1 ring-slate-200">
                          <div className="flex items-center gap-2">
                            <span className="flex-1 font-medium">{c.value}</span>
                            <Badge tone={c.status === "verified" ? "green" : "amber"}>{c.status === "verified" ? "Certifié" : "En attente"}</Badge>
                          </div>
                          {c.status !== "verified" && manage && (
                            <div className="mt-3 space-y-2 text-xs text-slate-600">
                              <p>Ajoutez cet enregistrement dans la zone DNS de votre domaine (votre prestataire informatique le fait en 2 minutes) :</p>
                              <div className="grid gap-1 rounded-xl bg-slate-50 p-3 font-mono text-[12px]">
                                <span>Type : <b>TXT</b> · Nom : <b>@</b></span>
                                <span className="break-all">Valeur : <b>{c.challenge}</b></span>
                              </div>
                              <ActionForm action={verifyDomain} submit="Vérifier l'enregistrement" hidden={{ channelId: c.id }} />
                            </div>
                          )}
                        </div>
                      ))}
                      {manage && (
                        <ActionForm action={addDomain} submit="Ajouter le domaine" className="flex flex-wrap items-start gap-2 space-y-0 [&>p]:w-full [&>div]:w-full">
                          <input name="domain" required placeholder="mon-entreprise.fr" className={cn(input, "max-w-xs")} />
                        </ActionForm>
                      )}
                    </div>
                  )}

                  {/* --- Étape 3 --- */}
                  {s.n === 3 && s.available && (
                    <div className="mt-3 space-y-3">
                      {of("iban").map((c) => (
                        <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 text-sm ring-1 ring-slate-200">
                          <span className="flex-1 font-mono">{maskIban(c.value)}</span>
                          {c.label && <span className="text-xs text-slate-500">{c.label}</span>}
                          {c.status === "verified" ? (
                            <Badge tone="green">Confirmé par la banque</Badge>
                          ) : c.status === "revoked" ? (
                            <Badge tone="slate">Ancien compte</Badge>
                          ) : manage ? (
                            <ActionForm action={verifyIbanWithBank} submit="Connecter ma banque" hidden={{ channelId: c.id }} className="w-full sm:w-auto" />
                          ) : null}
                        </div>
                      ))}
                      {manage && s.done ? (
                        <details className="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
                          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-brand-900">
                            <Landmark className="size-4" /> Vous changez de banque ? Publiez un changement de RIB certifié
                          </summary>
                          <p className="mt-2 text-sm text-slate-500">
                            Déclarez votre nouvel IBAN une seule fois : après preuve par votre banque, <b>tous vos clients reliés sont prévenus</b> par un canal sûr et mettent à jour leur fiche en un clic. Tout « changement de RIB » reçu par mail à votre nom sera alors démasqué.
                          </p>
                          <ActionForm action={publishRibChange} approval="rib.publish" submit="Publier le changement certifié" className="mt-3">
                            <div className="grid items-start gap-2 sm:grid-cols-[2fr_1fr]">
                              <IbanInput name="iban" required placeholder="Nouvel IBAN" className={cn(input, "w-full")} />
                              <input name="bank" placeholder="Banque" className={input} />
                            </div>
                            <label className="flex items-start gap-2 text-sm text-slate-500">
                              <input type="checkbox" name="bankProof" className="mt-1" />
                              J&apos;ai connecté ma banque : le nouveau compte est bien au nom de l&apos;entreprise. (Connexion bancaire simulée en mode démo.)
                            </label>
                          </ActionForm>
                        </details>
                      ) : manage && (
                        <ActionForm action={addIban} approval="iban.add" submit="Déclarer l'IBAN">
                          <div className="grid items-start gap-2 sm:grid-cols-[2fr_1fr]">
                            <IbanInput name="iban" required placeholder="FR76 3000 4000 …" className={cn(input, "w-full")} />
                            <input name="bank" placeholder="Banque (optionnel)" className={input} />
                          </div>
                        </ActionForm>
                      )}
                    </div>
                  )}

                  {/* --- Étape 4 --- */}
                  {s.n === 4 && s.available && (
                    <div className="mt-3 space-y-3">
                      {of("contact").map((c) => (
                        <div key={c.id} className="rounded-xl bg-white p-4 text-sm ring-1 ring-slate-200">
                          <div className="flex items-center gap-2">
                            <span className="flex-1"><b>{c.contact_name}</b> · {c.label ?? "Contact"} · {c.value}</span>
                            <Badge tone={c.status === "verified" ? "green" : "amber"}>{c.status === "verified" ? "Vérifié" : "Code envoyé"}</Badge>
                          </div>
                          {c.status !== "verified" && manage && (
                            <ActionForm action={verifyContact} submit="Valider le code" hidden={{ channelId: c.id }} className="mt-3">
                              <p className="text-xs text-slate-500">SMS simulé (mode démo) : le code est <b className="font-mono">{c.challenge}</b></p>
                              <input name="code" required inputMode="numeric" maxLength={6} placeholder="Code à 6 chiffres" className={cn(input, "max-w-[180px] font-mono tracking-widest")} />
                            </ActionForm>
                          )}
                        </div>
                      ))}
                      {manage && (
                        <ActionForm action={addContact} submit="Ajouter et envoyer un code">
                          <div className="grid items-start gap-2 sm:grid-cols-3">
                            <input name="name" required placeholder="Nom" className={input} />
                            <input name="role" placeholder="Rôle (ex. Comptabilité)" className={input} />
                            <PhoneInput name="phone" required placeholder="Téléphone" className={cn(input, "w-full")} />
                          </div>
                        </ActionForm>
                      )}
                    </div>
                  )}

                  {/* --- Étape 5 --- */}
                  {s.n === 5 && s.available && (s.done ? (
                    <div className="mt-3 rounded-xl bg-white p-4 text-sm ring-1 ring-emerald-200">
                      <p><b>{org.representative_name}</b>{org.representative_role ? `, ${org.representative_role}` : ""}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {org.representative_registry_match ? "Inscrit au Registre national des entreprises" : "Déclaré (démo)"} · identité prouvée par {IDENTITY_LABEL[org.representative_identity_method ?? ""] ?? "vérification"}
                      </p>
                    </div>
                  ) : manage && (org.representative_name ? (
                    <>
                      <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                        <b>{org.representative_name}</b>{org.representative_role ? ` · ${org.representative_role}` : ""} : {org.representative_registry_match ? "inscrit au Registre national des entreprises ✓" : "déclaré (démo : aucun dirigeant publié pour ce SIREN)"}
                      </p>
                      <IdentityMethods partnerName={attester?.name ?? null} />
                    </>
                  ) : (
                    <ActionForm action={verifyRepresentative} submit="Vérifier au registre" className="mt-3">
                      <p className="text-xs text-slate-500">Comparé aux dirigeants inscrits au Registre national des entreprises (INPI), en direct. Rien n&apos;est conservé d&apos;autre que le résultat.</p>
                      <input name="fullName" required placeholder="Prénom et nom du dirigeant" defaultValue={session.member.fullName} className={cn(input, "max-w-sm")} />
                    </ActionForm>
                  )))}

                  {!s.available && <p className="mt-2 text-xs text-slate-400">Disponible après l&apos;étape précédente.</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <aside className="h-fit space-y-4 rounded-xl border bg-card p-5 xl:sticky xl:top-4">
        <p className="text-sm text-slate-500">Votre niveau</p>
        <LevelBadge level={level} size="md" />
        <LevelProgress level={level} />
        <ul className="space-y-2 text-sm">
          {["Entreprise identifiée", "Domaine certifié", "IBAN certifié", "Dirigeant vérifié"].map((l, i) => (
            <li key={l} className={cn("flex items-center gap-2", i < level ? "text-emerald-700" : "text-slate-400")}>
              {i < level ? <Check className="h-4 w-4" /> : <span className="h-4 w-4 rounded-full border border-slate-300" />} {l}
            </li>
          ))}
        </ul>
        <p className="rounded-xl bg-surface-2/70 p-3 text-xs text-slate-500">
          Plus votre niveau est élevé, plus vos clients peuvent vérifier automatiquement vos mails et vos coordonnées bancaires, sans vous déranger.
        </p>
      </aside>
    </div>
  );
}

const IDENTITY_LABEL: Record<string, string> = { digital_id: "identité numérique certifiée", id_document: "pièce d'identité et selfie", partner: "attestation d'un partenaire agréé" };

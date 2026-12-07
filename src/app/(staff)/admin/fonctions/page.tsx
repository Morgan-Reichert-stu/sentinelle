import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate } from "@/core/staff/db";
import { FEATURE_KEYS, FEATURE_LABELS } from "@/core/staff/features";
import { PageTitle, Panel, Pill, inputCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { toggleFeature } from "../_actions/tools";

export const metadata = { title: "Fonctions et coupe-circuits" };

export default async function FeaturesPage() {
  const staff = await requireStaff("features.manage", "/admin/fonctions");
  const { data } = await staffDb().from("feature_flags").select("key, enabled, message, updated_at");
  const flags = new Map((data ?? []).map((f: { key: string; enabled: boolean; message: string | null; updated_at: string }) => [f.key, f]));
  const killswitch = can(staff.role, "killswitch");

  return (
    <>
      <PageTitle
        title="Fonctions et coupe-circuits"
        description="Couper une fonction affiche le message indiqué aux utilisateurs. Effet sous 30 secondes. Couper demande un nouveau code TOTP ; la lecture seule générale demande en plus la validation d'une autre personne de l'équipe."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {FEATURE_KEYS.map((key) => {
          const f = flags.get(key);
          const isKill = key === "global_readonly";
          const on = f?.enabled ?? !isKill;
          if (isKill && !killswitch) {
            return (
              <Panel key={key} title={FEATURE_LABELS[key]} id={key} actions={<Pill tone={on ? "red" : "green"}>{on ? "ACTIVÉE" : "désactivée"}</Pill>}>
                <p className="text-sm text-slate-600">Réservé à la super-administration.</p>
              </Panel>
            );
          }
          // Pour la lecture seule, « activé » veut dire que le site est bloqué en écriture : l'affichage est inversé
          const healthy = isKill ? !on : on;
          return (
            <Panel key={key} title={FEATURE_LABELS[key]} id={key} actions={<Pill tone={healthy ? "green" : "red"}>{isKill ? (on ? "ACTIVÉE" : "désactivée") : on ? "en service" : "coupée"}</Pill>}>
              <p className="font-mono text-xs text-slate-500">{key} · modifié le {fmtDate(f?.updated_at)}</p>
              <StaffForm action={toggleFeature} submit={isKill ? (on ? "Désactiver la lecture seule" : "Demander la lecture seule") : on ? "Couper" : "Remettre en service"} tone={healthy ? "danger" : "primary"} confirm={healthy ? "Confirmer cette coupure ?" : undefined}>
                <input type="hidden" name="key" value={key} />
                <input type="hidden" name="enabled" value={String(!on)} />
                <label htmlFor={`m-${key}`} className="mt-2 block text-sm font-medium">Message affiché aux utilisateurs</label>
                <input id={`m-${key}`} name="message" defaultValue={f?.message ?? ""} maxLength={300} className={`${inputCls} w-full`} />
              </StaffForm>
            </Panel>
          );
        })}
      </div>
    </>
  );
}

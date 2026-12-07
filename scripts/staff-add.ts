/**
 * Ajoute (ou change de niveau) un membre de l'équipe Sentinelle, pour la console /admin.
 *   pnpm staff:add <adresse> <support|moderator|admin|superadmin>
 *   (= node --env-file=.env.local --experimental-strip-types scripts/staff-add.ts <adresse> <rôle>)
 * Le compte doit déjà exister (connexion une première fois). La console exige ensuite la double authentification.
 * Seul moyen de créer le premier super-administrateur (la console n'attribue jamais un niveau ≥ au sien).
 */
import { createClient } from "@supabase/supabase-js";

const ROLES = ["support", "moderator", "admin", "superadmin"];
const [email, role] = process.argv.slice(2);

if (!email || !role || !ROLES.includes(role)) {
  console.error(`Usage : pnpm staff:add <adresse> <${ROLES.join("|")}>`);
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

async function findUser(target: string) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === target.toLowerCase());
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

const user = await findUser(email);
if (!user) {
  console.error(`Aucun compte pour ${email}. La personne doit d'abord se connecter une fois.`);
  process.exit(1);
}
const { error } = await db.from("staff_members").upsert({ user_id: user.id, role });
if (error) {
  console.error("Échec :", error.message);
  process.exit(1);
}
await db.from("staff_audit").insert({ staff_user_id: null, action: "staff.cli_set_role", target_type: "staff", target_id: user.id, detail: { role, via: "scripts/staff-add.ts" } });
console.log(`✅ ${email} est maintenant « ${role} » dans l'équipe Sentinelle. Double authentification requise pour /admin.`);

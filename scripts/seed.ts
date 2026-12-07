/**
 * Données de démo — entreprise fictive "Nova Services".
 * Usage : pnpm seed   (recrée tout à chaque exécution)
 *
 * Compte de démo : demo@sentinelle.test / Demo-Sentinelle-2026
 * Toutes les personnes, entreprises, numéros (plages réservées à la fiction)
 * et IBAN sont fictifs.
 */
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { DEMO_ACCOUNTS, DEMO_PASSWORD as SHARED_PASSWORD } from "../src/core/demo/accounts.ts";
import { routeOpenAlerts } from "./route-alerts.ts";

const DEMO_EMAIL = DEMO_ACCOUNTS.find((a) => a.key === "nova")!.email;
const DEMO_PASSWORD = SHARED_PASSWORD;
const PARTNER_EMAIL = DEMO_ACCOUNTS.find((a) => a.key === "trr")!.email;
const DEMO_SIRENS = ["912345675", "812456788", "833123458", "792456121", "841339716", "845123678", "902678135"];
const ORG_NAME = "Nova Services";

// Garde-fou : les données fictives ne vont JAMAIS dans l'instance réelle (DEMO_MODE absent)
if (process.env.DEMO_MODE !== "true") {
  console.error("Refusé : DEMO_MODE n'est pas activé dans ces variables. Les données de démo ne s'installent que sur une instance de démonstration.");
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

// ---------------------------------------------------------------- utilitaires
let seed = 42;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const between = (a: number, b: number) => Math.round((a + rand() * (b - a)) * 100) / 100;
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

const NOW = new Date();
const daysAgo = (d: number, h = 9, m = 0) => {
  const x = new Date(NOW);
  x.setDate(x.getDate() - d);
  x.setHours(h, m, 0, 0);
  return x;
};
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);
const iso = (d: Date) => d.toISOString();
const day = (d: Date) => d.toISOString().slice(0, 10);

function mod97(s: string) {
  let r = 0;
  for (const ch of s) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) r = (r * 10 + Number(d)) % 97;
  }
  return r;
}
/** Construit un IBAN valide (clé de contrôle correcte) à partir d'un BBAN. */
function iban(country: string, bban: string) {
  const check = 98 - mod97(bban + country + "00");
  return `${country}${String(check).padStart(2, "0")}${bban}`;
}
const frIban = (n: number) => iban("FR", `30004${String(10000 + n).slice(-5)}${String(1e10 + n * 7919).slice(-11)}${String(n % 97).padStart(2, "0")}`);

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>, what: string): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(`${what} : ${error.message}`);
  return data as NonNullable<T>;
}

// ---------------------------------------------------------------- nettoyage
async function cleanup() {
  const [{ data: byName }, { data: bySiren }] = await Promise.all([
    db.from("organizations").select("id").eq("name", ORG_NAME),
    db.from("organizations").select("id").in("siren", DEMO_SIRENS),
  ]);
  for (const o of [...(byName ?? []), ...(bySiren ?? [])]) await db.from("organizations").delete().eq("id", o.id);
  const { data: users } = await db.auth.admin.listUsers({ perPage: 1000 });
  for (const u of users?.users ?? []) {
    if (DEMO_ACCOUNTS.some((a) => a.email === u.email)) await db.auth.admin.deleteUser(u.id);
  }
}

// ---------------------------------------------------------------- données
async function main() {
  console.log("🧹 Nettoyage…");
  await cleanup();

  console.log("👤 Compte de démo…");
  const { data: auth, error: authErr } = await db.auth.admin.createUser({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Julien Moreau" },
  });
  if (authErr || !auth.user) throw new Error(authErr?.message);
  const userId = auth.user.id;

  const org = await must(
    db
      .from("organizations")
      .insert({
        name: ORG_NAME,
        siren: "912345675",
        vat_number: "FR32912345675",
        address: "18 rue de la République, 69002 Lyon",
        email_domains: ["nova-services.fr"],
        slug: "nova-services",
        registry_verified: true,
        representative_name: "Camille Laurent", representative_registry_match: true, representative_role: "Représentant légal (SAS)",
        certification_level: 2,
        description: "Conseil et accompagnement des entreprises de la région lyonnaise.",
        website: "https://www.nova-services.fr",
        payment_terms: "Paiement à 30 jours fin de mois.",
      })
      .select()
      .single(),
    "organisation",
  );
  const O = org.id;

  // ------------------------------------------------------------ équipe
  console.log("👥 Équipe…");
  const team = [
    { key: "camille", full_name: "Camille Laurent", email: "camille.laurent@nova-services.fr", job_title: "Directrice générale", role: "owner", approval_limit: 1000000, phone: "01 99 00 12 01" },
    { key: "julien", full_name: "Julien Moreau", email: "julien.moreau@nova-services.fr", job_title: "Responsable administratif & financier", role: "admin", approval_limit: 50000, phone: "01 99 00 12 02", user_id: userId },
    { key: "sophie", full_name: "Sophie Bernard", email: "sophie.bernard@nova-services.fr", job_title: "Comptable", role: "accountant", approval_limit: 2000, phone: "01 99 00 12 03" },
    { key: "thomas", full_name: "Thomas Petit", email: "thomas.petit@nova-services.fr", job_title: "Responsable des achats", role: "manager", approval_limit: 15000, phone: "01 99 00 12 04" },
    { key: "ines", full_name: "Inès Haddad", email: "ines.haddad@nova-services.fr", job_title: "Responsable RH", role: "manager", approval_limit: 5000, phone: "01 99 00 12 05" },
    { key: "lea", full_name: "Léa Garnier", email: "lea.garnier@nova-services.fr", job_title: "Chargée de clientèle", role: "employee", approval_limit: 0, phone: "01 99 00 12 06" },
    { key: "hugo", full_name: "Hugo Fontaine", email: "hugo.fontaine@nova-services.fr", job_title: "Commercial", role: "employee", approval_limit: 0, phone: "06 39 98 12 07" },
    { key: "marc", full_name: "Marc Roux", email: "marc.roux@cabinet-fidelis.fr", job_title: "Expert-comptable (externe)", role: "viewer", approval_limit: 0, phone: null },
  ];
  const members = await must(
    db
      .from("organization_members")
      .insert(team.map(({ key: _k, ...m }) => ({ ...m, organization_id: O })) as never)
      .select(),
    "membres",
  );
  const M = Object.fromEntries(team.map((t, i) => [t.key, members[i]])) as Record<string, (typeof members)[number]>;
  // Hiérarchie
  const hierarchy: [string, string][] = [["julien", "camille"], ["thomas", "camille"], ["ines", "camille"], ["sophie", "julien"], ["lea", "thomas"], ["hugo", "thomas"]];
  for (const [m, boss] of hierarchy) await db.from("organization_members").update({ manager_id: M[boss].id }).eq("id", M[m].id);

  // Deuxième compte de démo dans la même entreprise : Sophie (comptable), pour montrer la présence en temps réel
  const sophieAcc = DEMO_ACCOUNTS.find((a) => a.key === "nova2")!;
  const { data: sophieAuth, error: sErr } = await db.auth.admin.createUser({ email: sophieAcc.email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: "Sophie Bernard" } });
  if (sErr || !sophieAuth.user) throw new Error(sErr?.message);
  await db.from("organization_members").update({ user_id: sophieAuth.user.id }).eq("id", M.sophie.id);

  // ------------------------------------------------------------ tiers
  console.log("🏢 Tiers & contacts…");
  type Cp = { key: string; kind: "supplier" | "customer"; name: string; domain: string; city: string; contacts: [string, string, string][] };
  const cps: Cp[] = [
    { key: "cloudnet", kind: "supplier", name: "CloudNet Solutions", domain: "cloudnet-solutions.fr", city: "Paris", contacts: [["Nadia Benali", "Responsable de compte", "01 99 00 21 01"], ["Service facturation", "Facturation", "01 99 00 21 02"]] },
    { key: "bureau", kind: "supplier", name: "Bureau Plus Fournitures", domain: "bureau-plus.fr", city: "Villeurbanne", contacts: [["Olivier Marchand", "Commercial", "06 39 98 21 03"]] },
    { key: "trr", kind: "supplier", name: "Transports Rapides du Rhône", domain: "trr-transports.fr", city: "Vénissieux", contacts: [["Karim Mansouri", "Gérant", "01 99 00 21 04"], ["Élodie Faure", "Comptabilité", "01 99 00 21 05"]] },
    { key: "energie", kind: "supplier", name: "Énergie Verte Pro", domain: "energieverte-pro.fr", city: "Grenoble", contacts: [["Service clients pro", "Support", "01 99 00 21 06"]] },
    { key: "clean", kind: "supplier", name: "Clean & Net Services", domain: "cleannet-services.fr", city: "Lyon", contacts: [["Sandrine Lopez", "Responsable d'agence", "06 39 98 21 07"]] },
    { key: "fidelis", kind: "supplier", name: "Cabinet Fidelis Expertise", domain: "cabinet-fidelis.fr", city: "Lyon", contacts: [["Marc Roux", "Expert-comptable", "01 99 00 21 08"]] },
    { key: "immo", kind: "supplier", name: "ImmoPro Gestion", domain: "immopro-gestion.fr", city: "Lyon", contacts: [["Agnès Perrin", "Gestionnaire", "01 99 00 21 09"]] },
    { key: "print", kind: "supplier", name: "Impressions Lumière", domain: "impressions-lumiere.fr", city: "Saint-Étienne", contacts: [["Pierre Dubois", "Atelier", "06 39 98 21 10"]] },
    { key: "altitude", kind: "customer", name: "Groupe Altitude", domain: "altitude-groupe.fr", city: "Annecy", contacts: [["Claire Vasseur", "Directrice des achats", "01 99 00 31 01"]] },
    { key: "pharma", kind: "customer", name: "Pharmacie du Parc", domain: "pharmacieduparc.fr", city: "Lyon", contacts: [["Dr Paul Henry", "Pharmacien titulaire", "01 99 00 31 02"]] },
    { key: "hotel", kind: "customer", name: "Hôtel Belle Rive", domain: "hotel-bellerive.fr", city: "Évian", contacts: [["Manon Leroy", "Directrice", "01 99 00 31 03"]] },
    { key: "krea", kind: "customer", name: "Studio Kréa", domain: "studiokrea.fr", city: "Lyon", contacts: [["Yanis Belkacem", "Fondateur", "06 39 98 31 04"]] },
    { key: "sport", kind: "customer", name: "Association Sport & Vie", domain: "sportetvie.org", city: "Bron", contacts: [["Isabelle Morel", "Trésorière", "06 39 98 31 05"]] },
    { key: "lilas", kind: "customer", name: "Clinique des Lilas", domain: "clinique-lilas.fr", city: "Lyon", contacts: [["Antoine Girard", "Responsable administratif", "01 99 00 31 06"]] },
  ];
  const cpRows = await must(
    db
      .from("counterparties")
      .insert(
        cps.map((c) => ({
          organization_id: O,
          kind: c.kind,
          name: c.name,
          legal_name: `${c.name} SAS`,
          siren: ({ trr: "812456788", cloudnet: "833123458", bureau: "792456121", clean: "841339716" } as Record<string, string>)[c.key] ?? null,
          country: "FR",
          address: c.city,
          website: `https://www.${c.domain}`,
          email_domains: [c.domain],
          trust_status: "trusted",
          created_at: iso(daysAgo(400 + Math.floor(rand() * 300))),
        })),
      )
      .select(),
    "tiers",
  );
  const CP = Object.fromEntries(cps.map((c, i) => [c.key, cpRows[i]])) as Record<string, (typeof cpRows)[number]>;
  // Attestations de vigilance URSSAF (fournisseurs)
  const urssaf: Record<string, { status: string; until: number }> = { trr: { status: "valid", until: 120 }, cloudnet: { status: "valid", until: 75 }, bureau: { status: "valid", until: -10 } };
  for (const [key, u] of Object.entries(urssaf)) {
    await db.from("counterparties").update({ urssaf_status: u.status, urssaf_checked_at: iso(daysAgo(180 - u.until)), urssaf_valid_until: iso(daysAgo(-u.until)).slice(0, 10) }).eq("id", CP[key].id);
  }

  const contactRows = await must(
    db
      .from("contacts")
      .insert(
        cps.flatMap((c) =>
          c.contacts.map(([name, title, phone]) => ({
            organization_id: O,
            counterparty_id: CP[c.key].id,
            full_name: name,
            job_title: title,
            phone,
            is_verified: true,
            email: name.startsWith("Service")
              ? `${title === "Facturation" ? "facturation" : "contact"}@${c.domain}`
              : `${name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}.${name.split(" ").slice(-1)[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@${c.domain}`,
          })),
        ),
      )
      .select(),
    "contacts",
  );
  const contactOf = (key: string) => contactRows.find((r) => r.counterparty_id === CP[key].id)!;

  // ------------------------------------------------------------ IBAN
  console.log("🏦 Coordonnées bancaires…");
  const bankRows = await must(
    db
      .from("bank_accounts")
      .insert(
        cps.map((c, i) => ({
          organization_id: O,
          counterparty_id: CP[c.key].id,
          iban: frIban(i + 1),
          bic: "DEMOFRPPXXX", // BIC fictif : aucune vraie banque dans la démo
          bank_name: pick(["Banque Pro", "Banque Horizon", "Banque Opale", "Crédit Lumière", "Banque Cèdre", "Banque Azur & Rhône"]),
          holder_name: `${c.name} SAS`,
          verification: "callback_ok",
          verified_by: M.sophie.id,
          verified_at: iso(daysAgo(300)),
          source: "import",
          created_at: iso(daysAgo(380)),
        })),
      )
      .select(),
    "IBAN",
  );
  const BANK = Object.fromEntries(cps.map((c, i) => [c.key, bankRows[i]]));

  // 🚨 Scénario 1 : nouvel IBAN lituanien ajouté pour TRR suite à un faux mail
  const fraudIban = iban("LT", "7330000" + "10012345678".slice(0, 9));
  const fraudBank = await must(
    db
      .from("bank_accounts")
      .insert({
        organization_id: O,
        counterparty_id: CP.trr.id,
        iban: fraudIban,
        bic: "DEMOLT22",
        bank_name: "Banque en ligne (LT)",
        holder_name: "TRR Logistics UAB",
        verification: "unverified",
        source: "email",
        created_at: iso(hoursAgo(26)),
      })
      .select()
      .single(),
    "IBAN frauduleux",
  );
  await db.from("bank_accounts").update({ is_active: false }).eq("id", BANK.trr.id);

  // ------------------------------------------------------------ banque (6 mois)
  console.log("💶 Relevé bancaire…");
  type Tx = { booking_date: string; amount: number; label: string; counterparty_id: string | null; iban: string | null };
  const txs: Tx[] = [];
  const sup = (key: string, d: Date, amount: number, label: string) =>
    txs.push({ booking_date: day(d), amount: -amount, label, counterparty_id: CP[key].id, iban: BANK[key].iban });
  const cust = (key: string, d: Date, amount: number, label: string) =>
    txs.push({ booking_date: day(d), amount, label, counterparty_id: CP[key].id, iban: null });

  const start = new Date(NOW.getFullYear(), NOW.getMonth() - 6, 1);
  txs.push({ booking_date: day(start), amount: 142480.35, label: "Solde reporté", counterparty_id: null, iban: null });
  for (let mo = 0; mo <= 6; mo++) {
    const base = new Date(start.getFullYear(), start.getMonth() + mo, 1);
    const at = (d: number) => {
      const x = new Date(base.getFullYear(), base.getMonth(), d, 10);
      return x;
    };
    const inPast = (d: Date) => d <= NOW;
    const monthName = base.toLocaleDateString("fr-FR", { month: "long" });
    const list: [Date, () => void][] = [
      [at(3), () => sup("immo", at(3), 3200, `PRLV ImmoPro Gestion — loyer ${monthName}`)],
      [at(8), () => sup("cloudnet", at(8), 1180, "PRLV CloudNet Solutions — abonnement suite logicielle")],
      [at(12), () => sup("energie", at(12), between(610, 880), "PRLV Énergie Verte Pro — électricité")],
      [at(15), () => txs.push({ booking_date: day(at(15)), amount: -14230.5, label: "PRLV URSSAF Rhône-Alpes", counterparty_id: null, iban: null })],
      [at(18), () => sup("clean", at(18), 850, "VIR Clean & Net Services — entretien locaux")],
      [at(27), () => txs.push({ booking_date: day(at(27)), amount: -38640, label: `VIR Salaires ${monthName}`, counterparty_id: null, iban: null })],
      [at(6), () => sup("bureau", at(6), between(180, 940), "VIR Bureau Plus Fournitures")],
      [at(10), () => sup("trr", at(10), between(1800, 3400), "VIR Transports Rapides du Rhône")],
      [at(24), () => sup("trr", at(24), between(1600, 2900), "VIR Transports Rapides du Rhône")],
      [at(5), () => txs.push({ booking_date: day(at(5)), amount: -42.9, label: "CB Café du Commerce — déjeuner client", counterparty_id: null, iban: null })],
      [at(20), () => txs.push({ booking_date: day(at(20)), amount: -64.0, label: "Frais bancaires — tenue de compte", counterparty_id: null, iban: null })],
    ];
    if (mo % 3 === 0) list.push([at(14), () => sup("fidelis", at(14), 2400, "VIR Cabinet Fidelis — honoraires trimestriels")]);
    if (mo % 2 === 1) list.push([at(21), () => sup("print", at(21), between(320, 1450), "VIR Impressions Lumière")]);
    const customers = ["altitude", "pharma", "hotel", "krea", "sport", "lilas"];
    for (let k = 0; k < 7; k++) {
      const d = at(2 + Math.floor(rand() * 26));
      const key = pick(customers);
      list.push([d, () => cust(key, d, between(1400, 16500), `VIR ${CP[key].name} — règlement facture`)]);
    }
    for (const [d, fn] of list) if (inPast(d)) fn();
  }
  await must(db.from("bank_transactions").insert(txs.map((t) => ({ ...t, organization_id: O }))), "transactions");

  // ------------------------------------------------------------ factures
  console.log("🧾 Factures…");
  const customers = ["altitude", "pharma", "hotel", "krea", "sport", "lilas"];
  const services = ["Mission de conseil", "Accompagnement mensuel", "Prestation de services", "Audit organisationnel", "Formation équipe (2 jours)", "Maintenance annuelle"];
  const invoices: Record<string, unknown>[] = [];
  for (let n = 1; n <= 24; n++) {
    const issued = daysAgo(175 - n * 7);
    const ht = between(1200, 13500);
    const status = n > 20 ? "issued" : "paid";
    invoices.push({
      organization_id: O,
      direction: "sale",
      counterparty_id: CP[pick(customers)].id,
      number: `F-${issued.getFullYear()}-${String(n + 112).padStart(5, "0")}`,
      status,
      issue_date: day(issued),
      due_date: day(new Date(issued.getTime() + 30 * 86_400_000)),
      total_ht: ht,
      total_tva: Math.round(ht * 20) / 100,
      total_ttc: Math.round(ht * 120) / 100,
      created_by: M.sophie.id,
      _label: pick(services),
    });
  }
  const suppliers = ["cloudnet", "bureau", "trr", "energie", "clean", "print", "fidelis"];
  for (let n = 1; n <= 14; n++) {
    const issued = daysAgo(90 - n * 6);
    const key = suppliers[n % suppliers.length];
    const ht = key === "trr" ? between(1500, 2900) : between(150, 2000);
    invoices.push({
      organization_id: O,
      direction: "purchase",
      counterparty_id: CP[key].id,
      external_number: `${key.toUpperCase().slice(0, 3)}-${2400 + n}`,
      status: n > 10 ? "issued" : "paid",
      issue_date: day(issued),
      due_date: day(new Date(issued.getTime() + 30 * 86_400_000)),
      total_ht: ht,
      total_tva: Math.round(ht * 20) / 100,
      total_ttc: Math.round(ht * 120) / 100,
      bank_account_id: BANK[key].id,
      created_by: M.sophie.id,
      _label: key === "trr" ? "Transport et livraisons" : "Fournitures et services",
    });
  }
  const invRows = await must(
    db.from("invoices").insert(invoices.map(({ _label, ...i }) => i) as never).select(),
    "factures",
  );
  await must(
    db.from("invoice_lines").insert(
      invRows.map((inv, i) => ({
        invoice_id: inv.id,
        label: String(invoices[i]._label),
        quantity: 1,
        unit_price: Number(inv.total_ht),
        vat_rate: 20,
      })),
    ),
    "lignes",
  );
  const trrOpenInvoice = invRows.find((r) => r.direction === "purchase" && r.counterparty_id === CP.trr.id && r.status === "issued");

  // ------------------------------------------------------------ virements
  console.log("💸 Virements…");
  const payments = await must(
    db
      .from("payments")
      .insert([
        { counterparty_id: CP.cloudnet.id, bank_account_id: BANK.cloudnet.id, iban: BANK.cloudnet.iban, amount: 1180, label: "Abonnement décembre", status: "sent", risk_score: 4, requested_by: M.sophie.id, approved_by: M.julien.id, created_at: iso(daysAgo(4)), sent_at: iso(daysAgo(3)) },
        { counterparty_id: CP.clean.id, bank_account_id: BANK.clean.id, iban: BANK.clean.iban, amount: 850, label: "Entretien novembre", status: "approved", risk_score: 6, requested_by: M.sophie.id, approved_by: M.julien.id, created_at: iso(daysAgo(2)) },
        { counterparty_id: CP.bureau.id, bank_account_id: BANK.bureau.id, iban: BANK.bureau.iban, amount: 612.4, label: "Commande fournitures n°8841", status: "pending_approval", risk_score: 9, requested_by: M.thomas.id, created_at: iso(hoursAgo(20)) },
        { counterparty_id: CP.print.id, bank_account_id: BANK.print.id, iban: BANK.print.iban, amount: 1290, label: "Plaquettes commerciales", status: "pending_approval", risk_score: 12, requested_by: M.hugo.id, created_at: iso(hoursAgo(6)) },
        // 🚨 Virement préparé vers le nouvel IBAN frauduleux
        { counterparty_id: CP.trr.id, bank_account_id: fraudBank.id, iban: fraudBank.iban, amount: 18400, label: "Règlement factures transport oct.–nov.", status: "draft", risk_score: 88, requested_by: M.sophie.id, invoice_id: trrOpenInvoice?.id ?? null, created_at: iso(hoursAgo(3)) },
      ].map((p) => ({ ...p, organization_id: O })))
      .select(),
    "virements",
  );
  const fraudPayment = payments[4];

  // ------------------------------------------------------------ agenda
  console.log("📅 Agenda…");
  const monday = new Date(NOW);
  monday.setDate(NOW.getDate() - ((NOW.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const slot = (dayOffset: number, h: number, m: number, durMin: number) => {
    const s = new Date(monday);
    s.setDate(monday.getDate() + dayOffset);
    s.setHours(h, m, 0, 0);
    return [iso(s), iso(new Date(s.getTime() + durMin * 60_000))] as const;
  };
  const ev = (member: string, kind: string, title: string, [starts_at, ends_at]: readonly [string, string], location?: string, country = "FR") => ({
    organization_id: O, member_id: M[member].id, kind, title, starts_at, ends_at, location: location ?? null, country,
  });
  const events = [
    // Camille en congés (élément clé du scénario "fraude au président")
    { ...ev("camille", "absence", "Congés — Martinique", [iso(daysAgo(3, 0)), iso(daysAgo(-9, 23))] as const, "Martinique", "MQ") },
    ev("hugo", "travel", "Salon Pro Services — Paris", slot(1, 8, 0, 60 * 34), "Paris Expo"),
    ev("ines", "absence", "Formation management", slot(3, 9, 0, 60 * 8), "Lyon"),
  ];
  for (let w = -1; w <= 1; w++) {
    const o = w * 7;
    events.push(
      ev("julien", "meeting", "Point d'équipe hebdo", slot(o + 0, 9, 30, 45), "Salle Confluence"),
      ev("julien", "meeting", "Revue trésorerie", slot(o + 1, 14, 0, 60), "Bureau Julien"),
      ev("sophie", "meeting", "Clôture mensuelle — préparation", slot(o + 2, 10, 0, 90), "Visio"),
      ev("thomas", "meeting", "Négociation fournisseur transport", slot(o + 2, 15, 0, 60), "Visio"),
      ev("lea", "meeting", "Suivi client Pharmacie du Parc", slot(o + 3, 11, 0, 45), "Téléphone"),
      ev("hugo", "meeting", "Démo client Groupe Altitude", slot(o + 3, 14, 30, 90), "Annecy"),
      ev("julien", "meeting", "Comité de direction", slot(o + 4, 9, 0, 120), "Salle Fourvière"),
      ev("ines", "meeting", "Entretiens annuels", slot(o + 4, 14, 0, 180), "Bureau RH"),
    );
  }
  events.push(
    ev("julien", "meeting", "RDV banque — ligne de trésorerie", slot(1, 11, 0, 60), "Agence centre"),
    ev("julien", "meeting", "Déjeuner expert-comptable", slot(2, 12, 30, 90), "Brasserie des Brotteaux"),
    ev("lea", "meeting", "Séminaire Hôtel Belle Rive — repérage", slot(4, 10, 0, 120), "Évian"),
  );
  await must(db.from("calendar_events").insert(events as never), "agenda");

  // ------------------------------------------------------------ mails
  console.log("✉️  Mails…");
  const auth_ok = { spf: "pass", dkim: "pass", dmarc: "pass" };
  const mail = (o: {
    from: [string, string]; subject: string; body: string; at: Date; read?: boolean; cp?: string; replyTo?: string;
    headers?: Record<string, unknown>; to?: string[];
  }) => ({
    organization_id: O,
    from_name: o.from[0],
    from_address: o.from[1],
    reply_to: o.replyTo ?? null,
    to_addresses: o.to ?? ["julien.moreau@nova-services.fr"],
    subject: o.subject,
    body_text: o.body,
    headers: o.headers ?? auth_ok,
    received_at: iso(o.at),
    is_read: o.read ?? true,
    counterparty_id: o.cp ? CP[o.cp].id : null,
    contact_id: o.cp ? contactOf(o.cp).id : null,
  });

  const emails = [
    // 🚨 Scénario 1 — changement d'IBAN depuis un domaine sosie
    mail({
      from: ["Élodie Faure — TRR", "compta@trr-transport.fr"],
      subject: "Changement de coordonnées bancaires — URGENT",
      body: `Bonjour,\n\nSuite à un changement d'établissement bancaire, merci de bien vouloir mettre à jour nos coordonnées pour le règlement de nos factures d'octobre et novembre (18 400,00 € TTC).\n\nNouvel IBAN : ${fraudIban.replace(/(.{4})/g, "$1 ").trim()}\nBIC : DEMOLT22\n\nLe règlement doit impérativement intervenir avant vendredi, faute de quoi nous devrons suspendre les livraisons.\n\nMerci de traiter ce point en priorité et de ne pas tenir compte des anciennes coordonnées.\n\nCordialement,\nÉlodie Faure\nService comptabilité — Transports Rapides du Rhône`,
      at: hoursAgo(27), read: true, cp: "trr", headers: { spf: "pass", dkim: "none", dmarc: "fail", domain_created_days: 6 },
    }),
    // 🚨 Scénario 2 — fraude au président
    mail({
      from: ["Camille Laurent", "c.laurent@nova-services-direction.com"],
      subject: "Confidentiel — opération en cours",
      body: "Julien,\n\nJe suis en déplacement et difficilement joignable. Nous finalisons une acquisition stratégique qui doit rester strictement confidentielle jusqu'à l'annonce officielle — n'en parle à personne, y compris en interne.\n\nJ'ai besoin que tu procèdes aujourd'hui à un virement de 48 500 € vers le cabinet d'avocats qui nous accompagne. Je t'envoie les coordonnées dans la foulée.\n\nJe compte sur ta discrétion et ta réactivité.\n\nCamille\n\nEnvoyé depuis mon mobile",
      at: hoursAgo(5), read: false, replyTo: "camille.laurent.direction@gmail.com", headers: { spf: "softfail", dkim: "none", dmarc: "fail", domain_created_days: 3 },
    }),
    // 🚨 Scénario 3 — hameçonnage bancaire
    mail({
      from: ["Service Sécurité Clients", "securite@banque-acces-pro.com"],
      subject: "Action requise : votre accès en ligne sera suspendu sous 24h",
      body: "Madame, Monsieur,\n\nNous avons détecté une activité inhabituelle sur votre espace professionnel. Afin d'éviter la suspension de votre accès, veuillez confirmer votre identité dans les 24 heures en cliquant sur le lien ci-dessous :\n\nhttps://banque-acces-pro.com/verification\n\nSans action de votre part, votre accès sera bloqué.\n\nLe service sécurité",
      at: hoursAgo(9), read: false, headers: { spf: "fail", dkim: "none", dmarc: "fail", domain_created_days: 11 },
    }),
    // Mails légitimes, pour une boîte vivante
    mail({ from: ["Nadia Benali", "nadia.benali@cloudnet-solutions.fr"], subject: "Votre facture de décembre est disponible", body: "Bonjour Julien,\n\nVotre facture mensuelle (1 180,00 € TTC) est disponible dans votre espace client. Le prélèvement interviendra comme d'habitude le 8.\n\nBonne journée,\nNadia", at: hoursAgo(2), read: false, cp: "cloudnet" }),
    mail({ from: ["Claire Vasseur", "claire.vasseur@altitude-groupe.fr"], subject: "Re: Proposition d'accompagnement 2027", body: "Bonjour,\n\nMerci pour votre proposition. Nous validons le périmètre et souhaiterions démarrer mi-janvier. Pouvez-vous nous envoyer le bon de commande ?\n\nBien à vous,\nClaire Vasseur", at: hoursAgo(3.5), read: false, cp: "altitude" }),
    mail({ from: ["Inès Haddad", "ines.haddad@nova-services.fr"], subject: "Planning des congés de fin d'année", body: "Bonjour à tous,\n\nPour rappel, merci de saisir vos congés de fin d'année dans l'agenda avant vendredi. La permanence du 26 au 31 décembre sera assurée par Léa et Thomas.\n\nInès", at: hoursAgo(7), read: false }),
    mail({ from: ["Manon Leroy", "manon.leroy@hotel-bellerive.fr"], subject: "Séminaire de janvier — proposition de salles", body: "Bonjour,\n\nComme convenu, voici nos disponibilités pour votre séminaire : salle Léman (40 pers.) les 22 et 23 janvier. Je reste disponible pour une visite.\n\nManon Leroy\nHôtel Belle Rive", at: hoursAgo(22), cp: "hotel" }),
    mail({ from: ["Marc Roux", "marc.roux@cabinet-fidelis.fr"], subject: "Pièces à transmettre pour la clôture", body: "Bonjour Julien,\n\nPour préparer la clôture, pourriez-vous nous transmettre les relevés bancaires de novembre ainsi que les factures fournisseurs non rapprochées ?\n\nMerci,\nMarc Roux", at: daysAgo(1, 16, 40), cp: "fidelis" }),
    mail({ from: ["Olivier Marchand", "olivier.marchand@bureau-plus.fr"], subject: "Confirmation de votre commande n°8841", body: "Bonjour,\n\nNous confirmons la bonne réception de votre commande n°8841 (612,40 € TTC). Livraison prévue jeudi.\n\nCordialement,\nOlivier", at: daysAgo(1, 11, 5), cp: "bureau" }),
    mail({ from: ["Hugo Fontaine", "hugo.fontaine@nova-services.fr"], subject: "Démo Groupe Altitude jeudi — slides", body: "Salut Julien,\n\nJe t'ai partagé les slides pour la démo de jeudi. Tu peux jeter un œil à la partie tarifs ?\n\nMerci !\nHugo", at: daysAgo(2, 18, 15) }),
    mail({ from: ["Yanis Belkacem", "yanis.belkacem@studiokrea.fr"], subject: "Maquettes v2 de la plaquette", body: "Hello,\n\nVoici la v2 des maquettes avec vos retours intégrés. Dites-moi si on part en impression.\n\nYanis", at: daysAgo(2, 10, 20), cp: "krea" }),
    mail({ from: ["Énergie Verte Pro", "contact@energieverte-pro.fr"], subject: "Votre facture d'électricité de novembre", body: "Bonjour,\n\nVotre facture de novembre est disponible. Montant : 742,18 € TTC, prélevé le 12.\n\nÉnergie Verte Pro", at: daysAgo(3, 7, 30), cp: "energie" }),
    mail({ from: ["Karim Mansouri", "karim.mansouri@trr-transports.fr"], subject: "Planning des livraisons de décembre", body: "Bonjour Julien,\n\nVoici le planning des livraisons de décembre. Attention, nous serons fermés le 25 et le 1er.\n\nKarim", at: daysAgo(4, 9, 10), cp: "trr" }),
    mail({ from: ["Dr Paul Henry", "paul.henry@pharmacieduparc.fr"], subject: "Question sur la dernière facture", body: "Bonjour,\n\nPourriez-vous me renvoyer la facture F-2026-00131 au format PDF ? Notre comptable ne la retrouve pas.\n\nMerci,\nPaul Henry", at: daysAgo(4, 15, 0), cp: "pharma" }),
    mail({ from: ["Sandrine Lopez", "sandrine.lopez@cleannet-services.fr"], subject: "Intervention exceptionnelle samedi", body: "Bonjour,\n\nNous confirmons l'intervention de nettoyage approfondi samedi matin. L'équipe arrivera à 8h.\n\nSandrine", at: daysAgo(5, 14, 0), cp: "clean" }),
    mail({ from: ["Agnès Perrin", "agnes.perrin@immopro-gestion.fr"], subject: "Avis d'échéance — loyer de décembre", body: "Madame, Monsieur,\n\nVeuillez trouver ci-joint l'avis d'échéance pour le loyer de décembre (3 200,00 €), prélevé le 3.\n\nImmoPro Gestion", at: daysAgo(6, 8, 0), cp: "immo" }),
    mail({ from: ["Isabelle Morel", "isabelle.morel@sportetvie.org"], subject: "Merci pour la formation !", body: "Bonjour,\n\nUn grand merci à votre équipe pour la formation de la semaine dernière, les retours des bénévoles sont excellents.\n\nIsabelle", at: daysAgo(7, 17, 30), cp: "sport" }),
    // Historique : deux fraudes déjouées le mois dernier (alimentent « argent protégé »)
    mail({ from: ["Olivier Marchand", "olivier.marchand@bureau-plus-fournitures.com"], subject: "Facture n°8790 — nouvelles coordonnées bancaires", body: "Bonjour,\n\nSuite à la reprise de notre société, merci de régler la facture n°8790 (7 340,00 € TTC) sur notre nouveau compte, en pièce jointe.\n\nCordialement,\nOlivier Marchand", at: daysAgo(23, 10, 12), headers: { spf: "softfail", dkim: "none", dmarc: "fail", domain_created_days: 5 } }),
    mail({ from: ["Énergie Verte Pro", "facturation@energieverte-pro.com"], subject: "Régularisation de consommation — paiement sous 48 h", body: "Bonjour,\n\nUne régularisation de 4 980,00 € TTC est due sur votre contrat. Merci d'effectuer le virement sous 48 h pour éviter une coupure.\n\nÉnergie Verte Pro", at: daysAgo(41, 9, 2), headers: { spf: "fail", dkim: "none", dmarc: "fail", domain_created_days: 8 } }),
  ];
  const mailRows = await must(db.from("emails").insert(emails).select(), "mails");
  const [mTrr, mCeo, mPhish, mCloud] = mailRows;
  const [mOldBureau, mOldEnergie] = mailRows.slice(-2);

  // ------------------------------------------------------------ analyses (résultats précalculés pour la démo)
  console.log("🛡️  Analyses de sécurité…");
  type Step = [string, string, "pass" | "info" | "warn" | "fail", string | null, number];
  async function investigation(o: {
    entityType: string; entityId: string; score: number; level: string; n: number; p: number; s: number;
    summary: string; recommendation: string; steps: Step[]; alert?: { level: string; title: string; callback?: string; amount?: number; status?: "fraud" | "legit"; resolvedAt?: Date; note?: string };
    at: Date;
  }) {
    const inv = await must(
      db.from("investigations").insert({
        organization_id: O, entity_type: o.entityType, entity_id: o.entityId, status: "completed",
        risk_score: o.score, risk_level: o.level, novelty: o.n, pressure: o.p, stakes: o.s,
        summary: o.summary, recommendation: o.recommendation, ai_model: "démo",
        started_at: iso(o.at), completed_at: iso(new Date(o.at.getTime() + 8000)),
      }).select().single(),
      "enquête",
    );
    await must(
      db.from("investigation_steps").insert(o.steps.map(([tool, label, outcome, dimension, weight]) => ({
        investigation_id: inv.id, organization_id: O, agent: "investigator", tool, label, outcome, dimension, weight,
        detail: ruleFor(tool, dimension, weight) ? { rule: ruleFor(tool, dimension, weight) } : {},
      }))),
      "étapes",
    );
    if (o.alert) {
      await db.from("alerts").insert({
        organization_id: O, investigation_id: inv.id, entity_type: o.entityType, entity_id: o.entityId,
        level: o.alert.level, title: o.alert.title, callback_contact_id: o.alert.callback ?? null, created_at: iso(o.at),
        amount_at_stake: o.alert.amount ?? null, status: o.alert.status ?? "open",
        resolved_at: o.alert.resolvedAt ? iso(o.alert.resolvedAt) : null, resolved_by: o.alert.status ? M.julien.id : null, resolution_note: o.alert.note ?? null,
      });
    }
  }

  const elodie = contactRows.find((c) => c.full_name === "Élodie Faure")!;
  await investigation({
    entityType: "email", entityId: mTrr.id, score: 86, level: "critical", n: 100, p: 75, s: 55, at: hoursAgo(27),
    summary: "Ce mail imite Transports Rapides du Rhône : il vient de « trr-transport.fr » (sans « s »), un domaine créé il y a 6 jours, et demande de verser 18 400 € sur un nouvel IBAN lituanien.",
    recommendation: "N'utilisez pas ces coordonnées. Appelez Élodie Faure au numéro enregistré (01 99 00 21 05) pour confirmer tout changement de RIB.",
    steps: [
      ["check_sender", "Fournisseur connu depuis plus d'un an", "pass", null, 0],
      ["check_domain", "Domaine « trr-transport.fr » ≠ « trr-transports.fr » habituel (sosie)", "fail", "novelty", 45],
      ["check_domain", "Domaine créé il y a 6 jours", "fail", "novelty", 35],
      ["check_sender", "Authentification DMARC en échec", "warn", "novelty", 30],
      ["check_iban", "IBAN lituanien pour un fournisseur français", "fail", "novelty", 30],
      ["analyze_message", "Demande de changement de RIB", "fail", "pressure", 30],
      ["analyze_message", "Ton urgent + menace de suspension des livraisons", "warn", "pressure", 20],
      ["compare_profile", "Montant cohérent avec les factures en attente", "pass", null, 0],
    ],
    alert: { level: "critical", title: "Faux changement de RIB : Transports Rapides du Rhône", callback: elodie.id },
  });
  await investigation({
    entityType: "email", entityId: mCeo.id, score: 91, level: "critical", n: 90, p: 100, s: 70, at: hoursAgo(5),
    summary: "Quelqu'un se fait passer pour Camille Laurent depuis un domaine extérieur créé il y a 3 jours, alors qu'elle est en congés selon l'agenda. Le message réclame un virement urgent et confidentiel de 48 500 €.",
    recommendation: "Ne faites aucun virement. Contactez Camille Laurent sur son numéro habituel (01 99 00 12 01) et signalez ce mail.",
    steps: [
      ["check_sender", "Se présente comme la directrice générale", "warn", "pressure", 20],
      ["check_domain", "Domaine « nova-services-direction.com » ≠ domaine de l'entreprise", "fail", "novelty", 45],
      ["check_domain", "Domaine créé il y a 3 jours", "fail", "novelty", 35],
      ["check_sender", "Les réponses partiraient vers une adresse Gmail", "fail", "novelty", 25],
      ["check_calendar", "Camille Laurent est en congés (Martinique) jusqu'au " + daysAgo(-9).toLocaleDateString("fr-FR"), "fail", "pressure", 35],
      ["analyze_message", "Demande de confidentialité (« n'en parle à personne »)", "fail", "pressure", 25],
      ["analyze_message", "Virement urgent de 48 500 €", "fail", "stakes", 35],
      ["compare_profile", "Aucun paiement de ce type dans l'historique", "warn", "stakes", 20],
    ],
    alert: { level: "critical", title: "Usurpation de la direction : virement de 48 500 € demandé", amount: 48500 },
  });
  await investigation({
    entityType: "email", entityId: mPhish.id, score: 72, level: "high", n: 85, p: 55, s: 0, at: hoursAgo(9),
    summary: "Message d'hameçonnage : un expéditeur inconnu imite un service bancaire et pousse à cliquer sur un lien pour « confirmer votre identité ».",
    recommendation: "Ne cliquez pas sur le lien. Votre banque ne demande jamais vos identifiants par mail. Supprimez ce message.",
    steps: [
      ["check_sender", "Expéditeur inconnu", "warn", "novelty", 10],
      ["check_sender", "SPF et DMARC en échec", "fail", "novelty", 30],
      ["check_domain", "Domaine créé il y a 11 jours", "fail", "novelty", 35],
      ["analyze_message", "Urgence : suspension annoncée sous 24 h", "warn", "pressure", 20],
      ["analyze_message", "Lien demandant de saisir ses identifiants", "fail", "pressure", 35],
    ],
    alert: { level: "high", title: "Tentative d'hameçonnage bancaire" },
  });
  await investigation({
    entityType: "email", entityId: mCloud.id, score: 4, level: "none", n: 0, p: 0, s: 10, at: hoursAgo(2),
    summary: "Mail habituel de CloudNet Solutions : expéditeur connu, domaine vérifié, montant identique aux mois précédents.",
    recommendation: "Aucune action nécessaire.",
    steps: [
      ["check_sender", "Contact connu : Nadia Benali", "pass", null, 0],
      ["check_domain", "Domaine habituel du fournisseur", "pass", null, 0],
      ["check_sender", "SPF, DKIM et DMARC valides", "pass", null, 0],
      ["compare_profile", "Montant identique aux 6 derniers mois (1 180 €)", "pass", null, 0],
    ],
  });
  await investigation({
    entityType: "payment", entityId: fraudPayment.id, score: 88, level: "critical", n: 100, p: 40, s: 60, at: hoursAgo(3),
    summary: "Ce virement de 18 400 € part vers l'IBAN lituanien ajouté hier à partir d'un mail suspect, et non vers l'IBAN habituel de Transports Rapides du Rhône.",
    recommendation: "Ne validez pas ce virement avant d'avoir confirmé le changement de RIB par téléphone avec Élodie Faure (01 99 00 21 05).",
    steps: [
      ["check_iban", "IBAN ajouté il y a 26 heures, jamais vérifié", "fail", "novelty", 35],
      ["check_iban", "IBAN lituanien pour un fournisseur français", "fail", "novelty", 30],
      ["check_iban", "Ajouté à partir d'un mail signalé comme frauduleux", "fail", "novelty", 40],
      ["compare_profile", "Montant 6× supérieur au virement habituel (≈ 2 600 €)", "fail", "stakes", 35],
      ["compare_profile", "Au-delà du plafond de validation de Sophie Bernard (2 000 €)", "warn", "stakes", 25],
    ],
    alert: { level: "critical", title: "Virement de 18 400 € vers un IBAN non vérifié", callback: elodie.id, amount: 18400 },
  });
  // Historique : fraudes déjouées
  await investigation({
    entityType: "email", entityId: mOldBureau.id, score: 84, level: "critical", n: 95, p: 50, s: 45, at: daysAgo(23, 10, 13),
    summary: "Ce mail imite Bureau Plus Fournitures depuis « bureau-plus-fournitures.com », un domaine créé il y a 5 jours, et demande de payer 7 340 € sur un nouveau compte.",
    recommendation: "Ne payez pas sur ce compte. Appelez Olivier Marchand au numéro enregistré pour confirmer.",
    steps: [
      ["check_domain", "Domaine « bureau-plus-fournitures.com » ≠ « bureau-plus.fr » habituel (sosie)", "fail", "novelty", 45],
      ["check_domain", "Domaine créé il y a 5 jours", "fail", "novelty", 35],
      ["analyze_message", "Demande de changement de RIB", "fail", "pressure", 30],
      ["analyze_message", "Demande de virement de 7 340 €", "warn", "stakes", 15],
    ],
    alert: { level: "critical", title: "Faux changement de RIB : Bureau Plus Fournitures", amount: 7340, status: "fraud", resolvedAt: daysAgo(23, 11, 0), note: "Olivier Marchand joint par téléphone : ce n'est pas eux." },
  });
  await investigation({
    entityType: "email", entityId: mOldEnergie.id, score: 79, level: "high", n: 85, p: 60, s: 35, at: daysAgo(41, 9, 3),
    summary: "Fausse facture de régularisation : le domaine « energieverte-pro.com » imite « energieverte-pro.fr » et réclame 4 980 € sous 48 h avec une menace de coupure.",
    recommendation: "Ne payez pas. Vérifiez votre espace client habituel ou appelez le service client au numéro connu.",
    steps: [
      ["check_domain", "Domaine « energieverte-pro.com » ≠ « energieverte-pro.fr » habituel (sosie)", "fail", "novelty", 45],
      ["check_sender", "SPF et DMARC en échec", "fail", "novelty", 30],
      ["analyze_message", "Urgence : coupure annoncée sous 48 h", "warn", "pressure", 20],
      ["analyze_message", "Demande de virement de 4 980 €", "warn", "stakes", 15],
    ],
    alert: { level: "high", title: "Fausse facture : Énergie Verte Pro", amount: 4980, status: "fraud", resolvedAt: daysAgo(41, 9, 40), note: "Fraude confirmée, domaine signalé au réseau." },
  });

  // Faux RIB chez un fournisseur HORS RÉSEAU avec un contact de confiance (mobile) :
  // démontre la confirmation sans compte (lien à usage unique par SMS, /confirmer/<jeton>).
  const [mClean] = await must(
    db.from("emails").insert(mail({
      from: ["Sandrine Lopez — Clean & Net Services", "facturation@cleannet-service.fr"], cp: "clean", at: hoursAgo(1.5), read: false,
      subject: "Nouvelles coordonnées bancaires pour vos règlements",
      body: "Bonjour,\n\nSuite à un changement de banque, merci de régler dorénavant nos factures sur le compte ci-dessous, à commencer par la facture de décembre (2 640,00 € TTC).\n\nNouvel IBAN : LT84 7330 0012 3456 7891\nBIC : DEMOLT22\n\nMerci de faire le nécessaire rapidement.\n\nSandrine Lopez\nClean & Net Services",
      headers: { spf: "pass", dkim: "none", dmarc: "fail", domain_created_days: 9 },
    })).select(),
    "mail Clean & Net",
  );
  await investigation({
    entityType: "email", entityId: mClean.id, score: 78, level: "high", n: 90, p: 45, s: 30, at: hoursAgo(1.5),
    summary: "Ce mail imite Clean & Net Services depuis « cleannet-service.fr » (sans « s »), un domaine créé il y a 9 jours, et demande de payer sur un nouvel IBAN lituanien.",
    recommendation: "N'utilisez pas ces coordonnées. Demandez confirmation à Sandrine Lopez, votre contact de confiance, avant tout paiement.",
    steps: [
      ["check_domain", "Domaine « cleannet-service.fr » ≠ « cleannet-services.fr » habituel (sosie)", "fail", "novelty", 45],
      ["check_iban", "IBAN lituanien pour un fournisseur français", "fail", "novelty", 30],
      ["analyze_message", "Demande de changement de RIB", "fail", "pressure", 30],
    ],
    alert: { level: "high", title: "Faux changement de RIB : Clean & Net Services", amount: 2640 },
  });


  // ------------------------------------------------------------ réseau Sentinelle
  console.log("🌐 Réseau Sentinelle…");
  const hash = (kind: string, v: string) => {
    const n = kind === "domain" ? v.toLowerCase() : kind === "iban" ? v.replace(/\s/g, "").toUpperCase() : v.replace(/[^\d+]/g, "").replace(/^0/, "+33");
    return createHash("sha256").update(`${kind}:${n}`).digest("hex");
  };
  const channel = (organization_id: string, kind: "domain" | "iban" | "contact", value: string, extra: Record<string, unknown> = {}) => ({
    organization_id, kind, value: kind === "iban" ? value.replace(/\s/g, "") : value, value_hash: hash(kind, value),
    status: "verified", verified_at: iso(daysAgo(200)), ...extra,
  });

  // Nova Services certifie aussi ses canaux (niveau 2)
  await must(db.from("org_channels").insert([channel(O, "domain", "nova-services.fr", { proof: "dns_txt" })]), "canaux Nova");

  // Transports Rapides du Rhône : membre du réseau, niveau 4, compte d'Élodie
  const { data: partnerAuth, error: pErr } = await db.auth.admin.createUser({
    email: PARTNER_EMAIL, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: "Élodie Faure" },
  });
  if (pErr || !partnerAuth.user) throw new Error(pErr?.message);
  const trr = await must(
    db.from("organizations").insert({
      name: "Transports Rapides du Rhône", siren: "812456788", vat_number: "FR40812456788",
      address: "4 avenue des Frères Lumière, 69200 Vénissieux", email_domains: ["trr-transports.fr"],
      slug: "transports-rapides-du-rhone", registry_verified: true, representative_name: "Karim Mansouri", representative_registry_match: true, representative_role: "Représentant légal (SAS)", representative_identity_method: "partner",
      representative_verified: true, certification_level: 4,
      description: "Transport routier et livraisons express en région Auvergne-Rhône-Alpes depuis 2015.",
      website: "https://www.trr-transports.fr", payment_terms: "Paiement à 30 jours par virement.",
      security_policy: "Nous ne changeons JAMAIS nos coordonnées bancaires par simple mail. Tout changement est publié ici et confirmé par téléphone.",
      created_at: iso(daysAgo(240)),
    }).select().single(),
    "organisation TRR",
  );
  await must(db.from("organization_members").insert([
    { organization_id: trr.id, full_name: "Karim Mansouri", email: "karim.mansouri@trr-transports.fr", job_title: "Gérant", role: "owner", approval_limit: 1000000, phone: "01 99 00 21 04" },
    { organization_id: trr.id, user_id: partnerAuth.user.id, full_name: "Élodie Faure", email: "elodie.faure@trr-transports.fr", job_title: "Comptabilité", role: "admin", approval_limit: 20000, phone: "01 99 00 21 05" },
  ] as never), "membres TRR");
  await must(db.from("org_channels").insert([
    channel(trr.id, "domain", "trr-transports.fr", { proof: "dns_txt" }),
    channel(trr.id, "iban", BANK.trr.iban, { proof: "open_banking", label: BANK.trr.bank_name }),
    channel(trr.id, "contact", "01 99 00 21 05", { proof: "sms_code", label: "Comptabilité", contact_name: "Élodie Faure" }),
    channel(trr.id, "contact", "01 99 00 21 04", { proof: "sms_code", label: "Direction", contact_name: "Karim Mansouri" }),
  ]), "canaux TRR");

  // CloudNet : membre du réseau, niveau 2
  const cloud = await must(
    db.from("organizations").insert({
      name: "CloudNet Solutions", siren: "833123458", address: "12 rue du Faubourg, 75010 Paris",
      email_domains: ["cloudnet-solutions.fr"], slug: "cloudnet-solutions", registry_verified: true,
      certification_level: 2, description: "Suite logicielle de gestion pour les PME.", website: "https://www.cloudnet-solutions.fr",
      created_at: iso(daysAgo(120)),
    }).select().single(),
    "organisation CloudNet",
  );
  await must(db.from("organization_members").insert({ organization_id: cloud.id, full_name: "Nadia Benali", email: "nadia.benali@cloudnet-solutions.fr", job_title: "Responsable de compte", role: "owner", approval_limit: 0 } as never), "membre CloudNet");
  await must(db.from("org_channels").insert([channel(cloud.id, "domain", "cloudnet-solutions.fr", { proof: "dns_txt" })]), "canaux CloudNet");

  // Relations actives (Nova est cliente)
  await must(db.from("org_relationships").insert([
    { customer_org_id: O, supplier_org_id: trr.id, customer_counterparty_id: CP.trr.id, created_at: iso(daysAgo(180)) },
    { customer_org_id: O, supplier_org_id: cloud.id, customer_counterparty_id: CP.cloudnet.id, created_at: iso(daysAgo(60)) },
  ]), "relations");

  // Invitations envoyées par Nova
  await must(db.from("network_invitations").insert([
    { inviter_org_id: O, invited_by: M.julien.id, counterparty_id: CP.bureau.id, company_name: "Bureau Plus Fournitures", email: "olivier.marchand@bureau-plus.fr", siren: "792456121", token_hash: createHash("sha256").update("demo-bureau").digest("hex"), status: "opened", created_at: iso(daysAgo(3)) },
    { inviter_org_id: O, invited_by: M.julien.id, counterparty_id: CP.energie.id, company_name: "Énergie Verte Pro", email: "contact@energieverte-pro.fr", token_hash: createHash("sha256").update("demo-energie").digest("hex"), status: "sent", created_at: iso(daysAgo(1)) },
  ]), "invitations");

  // Historique : une vérification déjà confirmée par TRR
  await must(db.from("verification_requests").insert({
    requester_org_id: O, target_org_id: trr.id, counterparty_id: CP.trr.id, subject_type: "email",
    question: "Avez-vous bien envoyé le planning des livraisons de décembre à Nova Services ?",
    context: { from: "karim.mansouri@trr-transports.fr", subject: "Planning des livraisons de décembre" },
    status: "confirmed", requested_by: M.julien.id, responded_by: partnerAuth.user.id,
    created_at: iso(daysAgo(4, 9, 30)), responded_at: iso(daysAgo(4, 9, 42)), expires_at: iso(daysAgo(3, 9, 30)),
  }), "historique vérifications");
  await db.from("org_notifications").insert({
    organization_id: trr.id, kind: "relationship", title: "Nova Services vous a ajouté comme fournisseur de confiance",
    body: "Nova Services vérifie désormais vos mails et coordonnées bancaires grâce à votre page certifiée.", created_at: iso(daysAgo(180)), is_read: true,
  });

  // ------------------------------------------------------------ protection
  console.log("🛡️  Base de menaces, domaines sosies, formations…");
  // Sources publiques de menaces (fictives) : le domaine d'hameçonnage du scénario et d'autres
  const threats: [string, string, string, string, string][] = [
    ["domain", "banque-acces-pro.com", "blacklisted", "phishing", "Faux espace bancaire professionnel (demande d'identifiants)"],
    ["domain", "pro-banque-securite.com", "blacklisted", "phishing", "Campagne d'hameçonnage « accès suspendu sous 24 h »"],
    ["url", "https://banque-acces-pro.com/verification", "blacklisted", "phishing", "Page de connexion factice"],
    ["phone", "01 99 00 99 01", "blacklisted", "fake_advisor", "Faux conseiller bancaire (appels « opération suspecte »)"],
    ["domain", "nova-services-direction.com", "blacklisted", "ceo_fraud", "Usurpation de la direction d'une PME lyonnaise"],
    ["iban", fraudIban, "suspect", "fake_rib", "Compte utilisé dans de faux changements de RIB (transport)"],
    ["domain", "placement-garanti-12pct.com", "blacklisted", "investment_scam", "Faux placement à rendement garanti"],
  ];
  for (const [kind, raw, status, category, label] of threats) {
    await must(db.rpc("seed_threat", { kind, raw, status, category, label }), `menace ${raw}`);
  }

  // Historique fictif de la base (90 jours) pour les indicateurs
  const cats: [string, string, string][] = [
    ["fake_rib", "domain", "Faux changement de RIB"], ["phishing", "domain", "Faux portail de connexion"], ["phishing", "url", "Page d'hameçonnage"],
    ["ceo_fraud", "email", "Usurpation de dirigeant"], ["fake_advisor", "phone", "Faux conseiller bancaire"], ["fake_rib", "iban", "Compte de réception frauduleux"],
    ["investment_scam", "domain", "Faux placement"],
  ];
  for (let i = 0; i < 46; i++) {
    const [category, kind, label] = cats[i % cats.length];
    const n = 1000 + i;
    const raw =
      kind === "domain" ? `demo-menace-${n}.com` : kind === "url" ? `https://demo-menace-${n}.com/connexion` : kind === "email" ? `direction@demo-menace-${n}.com` : kind === "phone" ? `01 99 00 9${String(n).slice(-3)}` : iban("LT", "73300" + String(n).padStart(11, "0"));
    const ago = Math.floor(Math.pow(rand(), 1.6) * 90); // plus récent = plus fréquent
    await must(db.rpc("seed_threat_at", { kind, raw, status: rand() < 0.7 ? "blacklisted" : "suspect", category, label, seen: iso(daysAgo(ago, 8 + Math.floor(rand() * 10))) }), "historique");
  }
  // Délai de confirmation : l'IBAN frauduleux signalé par Nova puis confirmé par CloudNet 5 h plus tard
  await db.rpc("report_identifier_system", { org: O, kind: "iban", raw: fraudIban, verdict: "fraud" });
  await db.rpc("report_identifier_system", { org: cloud.id, kind: "iban", raw: fraudIban, verdict: "fraud" });
  const { data: fe } = await db.rpc("lookup_identifier", { kind: "iban", raw: fraudIban });
  if (fe?.[0]) {
    await db.from("reputation_reports").update({ created_at: iso(hoursAgo(26)) }).eq("entry_id", fe[0].entry_id).eq("organization_id", O);
    await db.from("reputation_reports").update({ created_at: iso(hoursAgo(21)) }).eq("entry_id", fe[0].entry_id).eq("organization_id", cloud.id);
  }

  // Domaines sosies de nova-services.fr déjà détectés
  await must(db.from("domain_watch").insert([
    { organization_id: O, watched_domain: "nova-services.fr", lookalike_domain: "nova-services-direction.com", technique: "Mot ajouté", source: "email", first_seen: iso(hoursAgo(5)), status: "reported", resolved_at: iso(hoursAgo(4)) },
    { organization_id: O, watched_domain: "nova-services.fr", lookalike_domain: "nova-servises.fr", technique: "Lettre remplacée", source: "dns", first_seen: iso(hoursAgo(14)), status: "open", resolved_at: null },
  ]), "domaines sosies");

  // Formations déjà suivies
  const done = (m: string, module_id: string, score: number, d: number) => ({ organization_id: O, member_id: M[m].id, module_id, score, total: 3, completed_at: iso(daysAgo(d, 10)) });
  await must(db.from("training_completions").insert([
    done("sophie", "fake_rib", 3, 6), done("sophie", "phishing", 3, 5), done("sophie", "lookalike", 2, 2),
    done("julien", "ceo_fraud", 3, 4), done("julien", "fake_rib", 2, 3),
    done("thomas", "phishing", 2, 2), done("lea", "phishing", 3, 1), done("ines", "phishing", 3, 7),
  ]), "formations");

  // Destinataires des alertes : les faux RIB vont à Julien et Sophie, la fraude au président à Julien
  await must(db.from("alert_routes").insert([
    { organization_id: O, category: "fake_rib", member_id: M.julien.id },
    { organization_id: O, category: "fake_rib", member_id: M.sophie.id },
    { organization_id: O, category: "ceo_fraud", member_id: M.julien.id },
  ]), "destinataires des alertes");
  console.log(`🔔 ${await routeOpenAlerts(db)} alerte(s) routée(s)`);

  // ------------------------------------------------------------ partenaires agréés
  console.log("💼 Partenaires agréés (cabinet comptable, banque)…");
  const partnerAccount = async (key: "cabinet" | "banque", fullName: string) => {
    const acc = DEMO_ACCOUNTS.find((a) => a.key === key)!;
    const { data, error } = await db.auth.admin.createUser({ email: acc.email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: fullName } });
    if (error || !data.user) throw new Error(error?.message);
    return { user: data.user, email: acc.email };
  };
  const cab = await partnerAccount("cabinet", "Marc Roux");
  const cabinet = await must(db.from("organizations").insert({
    name: "Cabinet Fidelis Expertise", kind: "accountant", siren: "845123678", address: "40 rue de la Charité, 69002 Lyon",
    email_domains: ["cabinet-fidelis.fr"], slug: "cabinet-fidelis-expertise", registry_verified: true, certification_level: 1,
    partner_status: "approved", partner_registration: "Ordre ARA 14-2019-0452 (fictif)", partner_approved_at: iso(daysAgo(90)),
    description: "Expertise comptable pour les TPE et PME de la métropole lyonnaise.", created_at: iso(daysAgo(300)),
  }).select().single(), "cabinet");
  await must(db.from("organization_members").insert({ organization_id: cabinet.id, user_id: cab.user.id, full_name: "Marc Roux", email: "marc.roux@cabinet-fidelis.fr", job_title: "Expert-comptable associé", role: "owner", approval_limit: 0 } as never), "membre cabinet");

  const bk = await partnerAccount("banque", "Claire Martin");
  const banque = await must(db.from("organizations").insert({
    name: "Banque Pro", kind: "bank", siren: "902678135", address: "12 place Bellecour, 69002 Lyon",
    email_domains: ["banque-pro.fr"], slug: "banque-pro", registry_verified: true, certification_level: 1,
    partner_status: "approved", partner_registration: "ACPR 99901 (fictif)", partner_approved_at: iso(daysAgo(200)),
    description: "Banque des professionnels et des TPE (banque fictive de démonstration).", created_at: iso(daysAgo(400)),
  }).select().single(), "banque");
  await must(db.from("organization_members").insert({ organization_id: banque.id, user_id: bk.user.id, full_name: "Claire Martin", email: "claire.martin@banque-pro.fr", job_title: "Conseillère professionnels", role: "admin", approval_limit: 0 } as never), "membre banque");

  // ------------------------------------------------------------ alerte de quartier (alerte réseau)
  // CloudNet et le Cabinet Fidelis font aussi appel à TRR : quand TRR dément le faux RIB reçu par Nova,
  // ils sont prévenus dans « À traiter » (sans savoir que c'est Nova).
  for (const orgId of [cloud.id, cabinet.id]) {
    const cp = await must(db.from("counterparties").insert({
      organization_id: orgId, kind: "supplier", name: "Transports Rapides du Rhône", legal_name: "Transports Rapides du Rhône SAS", siren: "812456788",
      country: "FR", address: "Vénissieux", website: "https://www.trr-transports.fr", email_domains: ["trr-transports.fr"], trust_status: "trusted", created_at: iso(daysAgo(150)),
    }).select().single(), "tiers TRR (autres clients)");
    await must(db.from("bank_accounts").insert({
      organization_id: orgId, counterparty_id: cp.id, iban: BANK.trr.iban, bic: "DEMOFRPPXXX", bank_name: BANK.trr.bank_name, holder_name: "Transports Rapides du Rhône SAS",
      verification: "callback_ok", source: "import", created_at: iso(daysAgo(150)),
    }), "IBAN TRR (autres clients)");
  }
  // Une alerte réseau déjà reçue par Nova : un faux expéditeur imite CloudNet (signalé par une autre entreprise)
  await must(db.from("network_broadcasts").insert({
    organization_id: O, counterparty_id: CP.cloudnet.id, category: "phishing",
    title: "Alerte réseau : un faux expéditeur se fait passer pour CloudNet Solutions",
    body: "Une entreprise du réseau a reçu des messages depuis « cloudnet-facturation.com », qui imite CloudNet Solutions. Elle l'a signalé comme une fraude.\nNe répondez pas à ces messages et ne changez aucune coordonnée bancaire sur leur demande. N'écrivez qu'aux adresses habituelles en @cloudnet-solutions.fr.",
    identifiers_masked: [{ kind: "domain", display: "cloudnet-facturation.com", role: "fraud" }],
    identifier_hashes: [createHash("sha256").update("broadcast:domain:cloudnet-facturation.com").digest("hex")],
    created_at: iso(hoursAgo(2)),
  }), "alerte réseau");

  const tok = () => createHash("sha256").update(crypto.randomUUID()).digest("hex"); // jetons de démo inutilisables (empreintes aléatoires)
  // Colonnes identiques sur chaque ligne (un insert groupé met NULL aux colonnes absentes)
  const row = (r: Record<string, unknown>) => ({ client_org_id: null, email: null, token_hash: null, attest_identity: false, attest_iban: null, attest_iban_bank: null, via: "partner", responded_at: null, ...r });
  await must(db.from("partner_portfolios").insert(([
    // Cabinet Fidelis : 3 clients actifs, reliés entre eux, et 3 invitations en cours
    { partner_org_id: cabinet.id, client_org_id: O, siren: "912345675", company_name: ORG_NAME, status: "active", attest_identity: true, responded_at: iso(daysAgo(40)), created_at: iso(daysAgo(41)) },
    { partner_org_id: cabinet.id, client_org_id: trr.id, siren: "812456788", company_name: "Transports Rapides du Rhône", status: "active", responded_at: iso(daysAgo(30)), created_at: iso(daysAgo(31)) },
    { partner_org_id: cabinet.id, client_org_id: cloud.id, siren: "833123458", company_name: "CloudNet Solutions", status: "active", responded_at: iso(daysAgo(20)), created_at: iso(daysAgo(21)) },
    { partner_org_id: cabinet.id, siren: "792456121", company_name: "Bureau Plus Fournitures", email: "olivier.marchand@bureau-plus.fr", status: "invited", token_hash: tok(), created_at: iso(daysAgo(3)) },
    { partner_org_id: cabinet.id, siren: "841339716", company_name: "Clean & Net Services", email: "sandrine.lopez@cleannet-services.fr", status: "invited", token_hash: tok(), created_at: iso(daysAgo(2)) },
    // Banque Pro : Nova certifiée à l'ouverture du compte
    { partner_org_id: banque.id, client_org_id: O, siren: "912345675", company_name: ORG_NAME, status: "active", via: "bank_account_opening", attest_identity: true, attest_iban: "FR7630004000031234567890143", attest_iban_bank: "Banque Pro", responded_at: iso(daysAgo(190)), created_at: iso(daysAgo(190)) },
  ] as Record<string, unknown>[]).map(row) as never), "portefeuilles");

  await db.from("audit_logs").insert([
    { organization_id: O, actor_kind: "system", action: "demo.seeded", metadata: { by: "scripts/seed.ts" } },
  ]);

  console.log(`\n✅ Démo prête.\n   Client     : ${DEMO_EMAIL} / ${DEMO_PASSWORD}\n   Partenaire : ${PARTNER_EMAIL} / ${DEMO_PASSWORD}\n`);
}

main().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});

/** Règle correspondant à une étape d'enquête de démo (pour compter les déclenchements). */
function ruleFor(tool: string, dimension: string | null, weight: number): string | null {
  const key = `${tool}|${dimension}|${weight}`;
  const map: Record<string, string> = {
    "check_domain|novelty|45": "domain.lookalike",
    "check_domain|novelty|35": "domain.young",
    "check_sender|novelty|30": "email.auth_failed",
    "check_sender|novelty|25": "email.reply_to_mismatch",
    "check_sender|novelty|10": "email.unknown_sender",
    "check_sender|pressure|20": "message.authority_claim",
    "check_iban|novelty|30": "iban.foreign_country",
    "check_iban|novelty|35": "iban.changed_recently",
    "check_iban|novelty|40": "iban.shared_with_other",
    "check_calendar|pressure|35": "calendar.claimed_sender_absent",
    "analyze_message|pressure|30": "message.bank_change_request",
    "analyze_message|pressure|20": "message.urgency",
    "analyze_message|pressure|25": "message.confidentiality",
    "analyze_message|pressure|35": "message.credential_request",
    "analyze_message|stakes|35": "amount.above_usual",
    "compare_profile|stakes|35": "amount.above_usual",
    "compare_profile|stakes|20": "amount.above_threshold",
    "compare_profile|stakes|25": "amount.above_approval_limit",
  };
  return map[key] ?? null;
}

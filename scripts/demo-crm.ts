/**
 * DÉMO — joue « un CRM qui signale un changement d'IBAN » via l'API publique.
 * Usage : pnpm demo:crm <clé d'API>   (ou SENTINELLE_API_KEY=… pnpm demo:crm)
 */
const key = process.argv[2] ?? process.env.SENTINELLE_API_KEY;
const base = process.env.SENTINELLE_URL ?? "http://localhost:3000";
if (!key) {
  console.error("❌ Indiquez une clé d'API : pnpm demo:crm stl_live_…  (Réglages > API et intégrations)");
  process.exit(1);
}

// IBAN lituanien fictif mais valide (clé de contrôle calculée)
const bban = "73300" + String(Math.floor(Math.random() * 1e11)).padStart(11, "0");
let r = 0;
for (const ch of bban + "LT00") for (const d of /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch) r = (r * 10 + Number(d)) % 97;
const iban = `LT${String(98 - r).padStart(2, "0")}${bban}`;

const payload = {
  event: "company.payment_details_updated",
  company: { id: "crm-4815", legal_name: "Transports Rapides du Rhône", siren: "812456788", email_domain: "trr-transports.fr", country_code: "FR" },
  payment_details: { iban, bic: "DEMOLT22", bank: "Banque en ligne (LT)", account_holder: "TRR Logistics UAB" },
};

console.log(`📨 Le CRM envoie à Sentinelle : « nouvel IBAN pour Transports Rapides du Rhône » (${iban.slice(0, 4)}…)`);
const res = await fetch(`${base}/api/v1/webhooks/demo-crm`, {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});
console.log(`↩️  ${res.status}`, JSON.stringify(await res.json(), null, 2));
if (res.ok) console.log("\n👀 Ouvrez « À traiter » : l'alerte apparaît dans quelques secondes.");

export {};

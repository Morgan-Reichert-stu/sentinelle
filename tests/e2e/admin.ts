/**
 * BOUT EN BOUT (navigateur) — administration de la plateforme : accès réservé, vue d'ensemble,
 * schéma des agents, mise à l'arrêt puis remise en service d'un agent.
 *
 *   node --experimental-strip-types tests/e2e/admin.ts [url] [dossier-captures]
 *
 * Nécessite : base locale + `pnpm seed`, `pnpm dev` avec DEMO_MODE=true et SUPER_ADMIN_EMAILS=demo@sentinelle.test.
 */
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3001";
const shots = process.argv[3] ?? ".";
const ok = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`ÉCHEC : ${msg}`);
  console.log(`  ✓ ${msg}`);
};
const login = async (page: import("playwright").Page, who: string) => {
  await page.goto(`${base}/login`);
  await page.locator("#email").fill(who);
  await page.locator("#email").press("Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
};

const browser = await chromium.launch({ channel: "chrome" });
try {
  // Sans connexion : renvoi vers la connexion
  const anon = await browser.newPage();
  await anon.goto(`${base}/admin`);
  ok(anon.url().includes("/login"), "sans connexion : renvoi vers la connexion");
  await anon.close();

  // Connecté mais pas administrateur : la page n'existe pas
  const other = await (await browser.newContext()).newPage();
  await login(other, "trr");
  ok((await other.goto(`${base}/admin`))?.status() === 404, "membre d'une autre entreprise, non autorisé : 404");
  ok((await other.goto(`${base}/admin/agents`))?.status() === 404, "idem pour le schéma des agents");
  await other.context().close();

  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page, "demo");
  await page.goto(`${base}/admin`);
  await page.getByRole("heading", { name: "La plateforme, d'un coup d'œil" }).waitFor();
  const home = await page.locator("main").innerText();
  ok(/Nova Services/.test(home) && /Banque Pro/.test(home), "toutes les entreprises listées");
  ok(!/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}/.test(home) && !/@[a-z0-9-]+\.[a-z]{2,}/i.test(home), "aucun IBAN ni adresse mail à l'écran");
  await page.screenshot({ path: `${shots}/admin-home.png`, fullPage: true });

  await page.getByRole("link", { name: "Agents IA" }).click();
  await page.getByRole("heading", { name: "Les agents IA" }).waitFor();
  const schema = page.locator("[data-agent-schema]");
  for (const code of ["leader", "triage", "email_analyst", "identity_verifier", "payment_guard", "reviewer", "assistant", "watcher"]) await schema.locator(`[data-agent="${code}"]`).waitFor();
  ok(true, "les 8 agents sont dans le schéma");
  ok((await page.getByText("Garde-fous, vérifiés à l'instant").locator("..").locator("li svg.text-emerald-600").count()) === 3, "les 3 garde-fous sont verts");
  ok(/agent_tasks[\s\S]*lignes/.test(await page.locator("[data-data-schema]").innerText()), "schéma des données avec le nombre de lignes");

  // Arrêt puis remise en service du veilleur ; le chef d'orchestre est verrouillé
  const sw = page.getByRole("switch", { name: /^Veilleur/ });
  ok((await sw.getAttribute("aria-checked")) === "true", "veilleur en service au départ");
  await sw.click();
  await page.getByRole("switch", { name: "Veilleur : à l'arrêt" }).waitFor();
  ok(await schema.locator('[data-agent="watcher"]').getByText("à l'arrêt").isVisible(), "arrêté : visible dans le schéma");
  await page.screenshot({ path: `${shots}/admin-agents.png`, fullPage: true });
  await page.getByRole("switch", { name: "Veilleur : à l'arrêt" }).click();
  await page.getByRole("switch", { name: "Veilleur : en service" }).waitFor();
  ok(true, "remis en service");
  ok(await page.getByRole("switch", { name: /^Chef d'orchestre/ }).isDisabled(), "le chef d'orchestre ne peut pas être arrêté");
  ok(errors.length === 0, `aucune erreur de page${errors.length ? ` :\n${errors.join("\n")}` : ""}`);
  console.log("E2E administration : OK");
} finally {
  await browser.close();
}

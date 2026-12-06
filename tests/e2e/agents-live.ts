/**
 * BOUT EN BOUT (navigateur) — page publique /agents : sans connexion, scène 3D rendue (WebGL),
 * une attaque lancée au clic est analysée en direct par les 7 agents.
 *
 *   node --experimental-strip-types tests/e2e/agents-live.ts [url] [dossier-captures]
 *
 * Nécessite : base locale + `pnpm seed`, `pnpm dev` avec DEMO_MODE=true et AGENT_POOL=true, Chrome installé.
 */
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3001";
const shots = process.argv[3] ?? ".";
const errors: string[] = [];
const ok = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`ÉCHEC : ${msg}`);
  console.log(`  ✓ ${msg}`);
};

// Vraie carte graphique (Chrome repasse seul en rendu logiciel s'il n'y en a pas)
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()} ${r.url()}`));

  const res = await page.goto(`${base}/agents`, { waitUntil: "domcontentloaded" });
  ok(res?.status() === 200 && !page.url().includes("/login"), "page accessible sans connexion");
  await page.getByRole("heading", { name: "Les agents en direct" }).waitFor();

  // Scène 3D : un canvas WebGL non vide
  const canvas = page.locator("canvas");
  await canvas.waitFor({ timeout: 20_000 });
  // R3F redimensionne le canevas après la première mesure de son conteneur
  await page.waitForFunction(() => (document.querySelector("canvas")?.getBoundingClientRect().width ?? 0) > 1000, null, { timeout: 15_000 }).catch(() => {});
  const size = await canvas.boundingBox();
  ok(size && size.width > 1000 && size.height > 600, `canevas 3D affiché (${Math.round(size?.width ?? 0)}×${Math.round(size?.height ?? 0)})`);
  ok(await page.evaluate(() => !!document.querySelector("canvas")?.getContext("webgl2")), "contexte WebGL actif");
  // Étiquettes 3D : cherchées dans le conteneur du canevas (pas dans le fil, qui cite aussi les agents)
  const scene = page.locator("[data-agents-scene]");
  for (const name of ["Chef d'orchestre", "Tri", "Analyste mail", "Vérificateur d'identité", "Gardien des paiements", "Relecteur", "Assistant"]) {
    await scene.getByText(name, { exact: true }).waitFor({ timeout: 15_000 });
  }
  ok(true, "les 7 agents sont nommés dans la scène 3D");

  // Lancer une fraude au président et suivre l'analyse en direct
  await page.getByRole("button", { name: /Fraude au président/ }).click();
  await page.getByText("en direct", { exact: true }).waitFor({ timeout: 15_000 });
  ok(true, "analyse en direct démarrée au clic");
  await page.screenshot({ path: `${shots}/agents-live-running.png` });

  await page.getByText(/Propositions des agents/).waitFor({ timeout: 90_000 });
  const result = await page.locator("section").filter({ hasText: "/100 · règles" }).innerText();
  ok(/Risque (élevé|critique)|À vérifier/.test(result), "résultat affiché avec le niveau de risque");
  ok(result.includes("Fraude au président"), "type d'attaque reconnu : fraude au président");
  ok(result.includes("en attente d'une personne"), "propositions en attente de validation humaine");
  ok(result.includes("Contre-appel au numéro connu"), "proposition : rappeler le dirigeant sur son numéro habituel");
  const feed = await page.locator("aside").innerText();
  ok(/Chef d'orchestre : analyse terminée/.test(feed), "le chef d'orchestre clôture l'analyse dans le fil");
  ok(!/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}/.test(feed + result), "aucun IBAN en clair à l'écran");
  await page.waitForTimeout(800);
  ok(/Score des règles : \d+\/100/.test(await scene.innerText()), "le chef d'orchestre affiche le score des règles dans la scène");
  await page.screenshot({ path: `${shots}/agents-live-done.png` });

  // « Failed to load resource » est doublé par la ligne « HTTP … » qui donne l'adresse
  const relevant = errors.filter((e) => !/Download the React DevTools|Failed to load resource/.test(e));
  ok(relevant.length === 0, `aucune erreur dans la console${relevant.length ? ` :\n${relevant.join("\n")}` : ""}`);
  console.log("E2E agents en direct : OK");
} finally {
  await browser.close();
}

/**
 * BOUT EN BOUT (navigateur) — pièges (Protection > Pièges) et assistant de la console.
 *   node --experimental-strip-types tests/e2e/traps-assistant.ts [url] [dossier-captures]
 * Nécessite : base locale + `pnpm seed`, `pnpm dev` avec DEMO_MODE=true. Compte « demo ».
 * Les pièges créés portent le libellé « E2E … » (à supprimer ensuite de la table honeypots).
 */
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3001";
const shots = process.argv[3] ?? ".";
const ok = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`ÉCHEC : ${msg}`);
  console.log(`  ✓ ${msg}`);
};
const browser = await chromium.launch({ channel: "chrome" });
const errors: string[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}/login`);
  await page.locator("#email").fill("demo");
  await page.locator("#email").press("Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 });

  // Poser une adresse piège, puis simuler une attaque dessus
  await page.goto(`${base}/protection/pieges`);
  const run = Date.now() % 100000;
  const local = `e2e-compta-${run}`;
  await page.locator("#trap-local").fill(local);
  await page.locator("#trap-label").fill(`E2E code source du site ${run}`);
  await page.getByRole("button", { name: "Créer le piège" }).click();
  await page.getByText(`${local}@nova-services.fr`).waitFor({ timeout: 15_000 });
  ok(true, "adresse piège créée sur le domaine de l'entreprise");
  const row = page.locator("[data-traps] li").filter({ hasText: local });
  await row.getByRole("button", { name: "Simuler une attaque" }).click();
  await page.waitForTimeout(500);
  // L'analyse tourne en arrière-plan : on attend le déclenchement
  for (let i = 0; i < 40 && !(await page.locator("[data-trap-hits] li").filter({ hasText: `E2E code source du site ${run}` }).count()); i++) {
    await page.waitForTimeout(1500);
    await page.reload();
  }
  ok(await page.locator("[data-trap-hits] li").filter({ hasText: `E2E code source du site ${run}` }).count(), "mail sur l'adresse piège : déclenchement listé");
  ok(await page.locator("[data-trap-hits] li").filter({ hasText: `E2E code source du site ${run}` }).getByRole("link", { name: "Voir l'alerte" }).count(), "une alerte a été créée");

  // Lien piège : page neutre pour le visiteur, déclenchement pour l'entreprise
  await page.getByText("Lien", { exact: true }).click();
  await page.locator("#trap-label").fill(`E2E dossier partagé Banque ${run}`);
  await page.getByRole("button", { name: "Créer le piège" }).click();
  const linkRow = page.locator("[data-traps] li").filter({ hasText: `E2E dossier partagé Banque ${run}` });
  await linkRow.waitFor({ timeout: 15_000 });
  const url = (await linkRow.locator(".font-mono").innerText()).trim();
  const visitor = await browser.newPage();
  await visitor.goto(url);
  ok((await visitor.content()).includes("Ce document n'est plus disponible.") && !/sentinelle|piège/i.test(await visitor.content()), "le visiteur voit une page neutre, sans trace de Sentinelle");
  await visitor.close();
  await page.reload();
  ok(await page.locator("[data-trap-hits] li").filter({ hasText: `E2E dossier partagé Banque ${run}` }).count(), "ouverture du lien piège : déclenchement listé");
  await page.screenshot({ path: `${shots}/traps.png`, fullPage: true });

  // Assistant
  await page.locator("[data-assistant-toggle]").click();
  await page.locator("[data-assistant]").waitFor();
  // Attendre la réponse NOUVELLE (l'historique contient déjà des réponses semblables)
  // Avec une clé Claude, la réponse est rédigée par le modèle (plus lente, formulation libre) : on attend
  // une bulle de plus, et on vérifie le fond, pas la phrase exacte.
  const bubbles = page.locator("[data-assistant] .mr-4");
  let seen = 0;
  const reply = async () => {
    await page.waitForFunction((k) => document.querySelectorAll("[data-assistant] .mr-4").length > k, seen, { timeout: 120_000 });
    await page.locator("[data-assistant-pending]").waitFor({ state: "detached", timeout: 120_000 });
    return bubbles.last();
  };
  await page.waitForTimeout(1500); // historique chargé
  seen = await bubbles.count();
  await page.getByRole("button", { name: "Qu'est-ce qui m'attend ?" }).click();
  const todo = await reply();
  ok(/alertes?\b.{0,40}ouvertes?|alerte\(s\) ouverte\(s\)/i.test(await todo.innerText()) && (await todo.getByRole("link", { name: /À traiter/ }).count()), "assistant : ce qui m'attend, avec le lien vers « À traiter »");
  seen = await bubbles.count();
  await page.locator("#assistant-input").fill("Est-ce que contact@pro-banque-securite.com est fiable ?");
  await page.locator("#assistant-input").press("Enter");
  ok(/Ne faites pas confiance|Prudence|Non vérifié|pas fiable|danger/i.test(await (await reply()).innerText()), "assistant : vérification d'une adresse collée");
  seen = await bubbles.count();
  await page.locator("#assistant-input").fill("J'ai déjà fait le virement, que faire ?");
  await page.locator("#assistant-input").press("Enter");
  ok(/rappel des fonds/.test(await (await reply()).innerText()), "assistant : marche à suivre en cas de fraude");
  await page.screenshot({ path: `${shots}/assistant.png` });
  ok(errors.length === 0, `aucune erreur dans la page${errors.length ? ` : ${errors.join(" | ")}` : ""}`);
  console.log("E2E pièges + assistant : OK");
} finally {
  await browser.close();
}

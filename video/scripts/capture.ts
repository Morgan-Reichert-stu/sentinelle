/**
 * CAPTURE DE LA VRAIE INTERFACE pour la vidéo de démo.
 *   node --env-file=.env.local --experimental-strip-types video/scripts/capture.ts
 * Chrome du système, 1920×1080 à 2× (images 3840×2160 pour des zooms nets).
 * Aucune donnée n'est modifiée : l'inscription n'est pas validée, la demande n'est pas répondue.
 */
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Page, type BrowserContext } from "playwright";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const OUT = fileURLToPath(new URL("../captures/", import.meta.url));
mkdirSync(OUT, { recursive: true });
const PASSWORD = "Demo-Sentinelle-2026";

const browser = await chromium.launch({ channel: "chrome" });
const ctx = (opts = {}) => browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, locale: "fr-FR", ...opts });

async function shot(page: Page, name: string, url?: string, prepare?: (p: Page) => Promise<void>) {
  if (url) await page.goto(BASE + url, { waitUntil: "networkidle" });
  if (prepare) await prepare(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log("📸", name);
}

async function login(c: BrowserContext, email: string) {
  const p = await c.newPage();
  await p.goto(BASE + "/login", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Utiliser un mot de passe" }).click();
  await p.getByPlaceholder("prenom@votre-entreprise.fr").fill(email);
  await p.getByLabel("Mot de passe").fill(PASSWORD);
  await p.keyboard.press("Enter");
  await p.waitForURL((u) => !u.pathname.startsWith("/login"));
  return p;
}
const scrollInner = (p: Page, text: string) =>
  p.evaluate((t) => {
    const el = [...document.querySelectorAll("h2,h3,p,span")].find((e) => e.textContent?.trim().startsWith(t));
    el?.scrollIntoView({ block: "center" });
  }, text);

// --- Visiteur non connecté : connexion et inscription ---
{
  const c = await ctx();
  const p = await c.newPage();
  await shot(p, "01-login", "/login");
  await shot(p, "02-signup-siren", "/signup", async (pg) => {
    await pg.getByPlaceholder("123 456 789").fill("881 234 561");
    await pg.getByRole("button", { name: "Rechercher" }).click();
    await pg.getByText("Trouvée au registre").waitFor();
  });
  await shot(p, "03-signup-you", undefined, async (pg) => {
    await pg.getByRole("button", { name: "C'est bien mon entreprise" }).click();
    await pg.getByPlaceholder("Camille Martin").fill("Claire Dumont");
    await pg.getByPlaceholder("Dirigeant(e), comptable…").fill("Dirigeant(e)");
    await pg.getByPlaceholder("camille@martin-industries.fr").fill("claire.dumont@pharmacie-tilleuls.fr");
  });
  await shot(p, "04-fiche-alerte", "/v/transports-rapides-du-rhone?demo_from=trr-transport.fr");
  await c.close();
}

// --- Nova Services (client) ---
{
  const c = await ctx();
  const p = await login(c, "demo@sentinelle.test");
  await shot(p, "10-accueil", "/");
  await shot(p, "11-certification", "/reseau/certification");
  await shot(p, "12-badge", "/reseau/badge", async (pg) => { await pg.waitForTimeout(1500); await scrollInner(pg, "Ce que voient"); await pg.waitForTimeout(800); });
  await shot(p, "13-mail-faux-rib", "/demo/mail?id=0330506c-31c9-4cd4-8802-be54cde66964", async (pg) => { await pg.waitForTimeout(1500); });
  await shot(p, "14-alerte-analyse", "/a-traiter?f=all&item=alert:77fc747b-d9e6-44c6-ac6d-bf555ce8a9ff");
  await shot(p, "15-site-officiel", "/demo/site/officiel", async (pg) => { await pg.waitForTimeout(1200); await pg.evaluate(() => document.querySelector("footer")?.scrollIntoView({ block: "end" })); await pg.waitForTimeout(800); });
  await shot(p, "16-site-copie", "/demo/site/copie", async (pg) => { await pg.waitForTimeout(1200); await pg.evaluate(() => document.querySelector("footer")?.scrollIntoView({ block: "end" })); await pg.waitForTimeout(800); });
  await shot(p, "17-alerte-destinataires", "/a-traiter?f=mine&item=alert:a8af930f-e5c9-449e-99fb-f27dc03b9dfa", async (pg) => { await scrollInner(pg, "Personnes prévenues"); });
  await shot(p, "18-equipe", "/settings/equipe", async (pg) => { await scrollInner(pg, "Organigramme"); });
  await shot(p, "19-indicateurs", "/protection/indicateurs?p=90", async (pg) => { await pg.waitForTimeout(800); });
  await shot(p, "20-annuaire", "/annuaire?q=Transports");
  await shot(p, "21-regles", "/rules");
  await c.close();
}

// --- TRR (le vrai fournisseur) ---
{
  const c = await ctx();
  const p = await login(c, "elodie@trr.test");
  await shot(p, "30-trr-demande", "/a-traiter?f=all&item=request:69343fb3-bf0c-4ad4-af3d-cc598863abe2");
  await c.close();
}

await browser.close();
console.log("✅ Captures dans video/captures/");

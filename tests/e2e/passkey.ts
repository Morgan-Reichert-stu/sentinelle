/**
 * BOUT EN BOUT (navigateur) — second facteur par clé d'accès, avec un authentificateur virtuel de Chrome.
 *
 *   node --experimental-strip-types tests/e2e/passkey.ts [url]
 *
 * Nécessite : base locale + `pnpm seed`, `pnpm dev` avec DEMO_MODE=true. Compte utilisé : « demo 2 ».
 * NETTOYAGE : supprimer ensuite les clés créées (table member_passkeys), sinon ce compte reste verrouillé.
 */
import { chromium, type BrowserContext, type Page } from "playwright";

const base = process.argv[2] ?? "http://localhost:3001";
const ok = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`ÉCHEC : ${msg}`);
  console.log(`  ✓ ${msg}`);
};

async function login(page: Page) {
  await page.goto(`${base}/login`);
  await page.locator("#email").fill("demo 2");
  await page.locator("#email").press("Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 });
}
async function virtualKey(context: BrowserContext, page: Page) {
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  return { cdp, authenticatorId };
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const { cdp, authenticatorId } = await virtualKey(context, page);

  await login(page);
  ok(!page.url().includes("/second-facteur"), "sans clé d'accès : connexion comme avant");

  await page.goto(`${base}/second-facteur?creer=1`);
  await page.locator("#passkey-label").fill("Appareil de test");
  await page.getByRole("button", { name: "Créer ma clé d'accès" }).click();
  await page.getByText("Clé d'accès enregistrée.").waitFor({ timeout: 20_000 });
  await page.getByText("Appareil de test").waitFor();
  ok(true, "clé d'accès créée et listée");
  await page.goto(`${base}/a-traiter`);
  ok(page.url().endsWith("/a-traiter"), "console accessible juste après la création");

  // Vol de session : mêmes cookies de connexion, sans le témoin du second facteur
  const stolen = (await context.cookies()).filter((c) => c.name !== "stl_2fa");
  const thief = await browser.newContext();
  await thief.addCookies(stolen);
  const thiefPage = await thief.newPage();
  await thiefPage.goto(`${base}/a-traiter`);
  ok(thiefPage.url().includes("/second-facteur"), "connecté sans avoir présenté la clé : renvoyé vers l'écran de la clé d'accès");
  await thiefPage.locator("[data-passkey=verify]").waitFor();
  await thiefPage.getByRole("button", { name: "Utiliser ma clé d'accès" }).click();
  await thiefPage.getByRole("alert").waitFor({ timeout: 20_000 });
  await thiefPage.goto(`${base}/partenaires`);
  ok(thiefPage.url().includes("/second-facteur"), "sans l'appareil : la console reste fermée");
  await thief.close();

  // Nouvelle connexion avec l'appareil : la clé est demandée puis acceptée
  await context.clearCookies();
  await login(page);
  await page.waitForURL(/second-facteur/, { timeout: 15_000 });
  ok(true, "nouvelle connexion : la clé d'accès est demandée");
  await page.getByRole("button", { name: "Utiliser ma clé d'accès" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/second-facteur"), { timeout: 20_000 });
  await page.goto(`${base}/a-traiter`);
  ok(page.url().endsWith("/a-traiter"), "clé présentée : console ouverte");

  await cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId });
  console.log("E2E clé d'accès : OK");
} finally {
  await browser.close();
}

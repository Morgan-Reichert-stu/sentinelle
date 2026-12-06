/**
 * VISITE GUIDÉE : captures de la vraie interface + position des éléments à montrer.
 *   node --env-file=.env.local --experimental-strip-types video/visite/capture.ts
 * Sortie : public/visite/captures/*.jpg et public/visite/data.json (lu par public/visite/index.html).
 * Lecture seule : aucune action n'est validée (pas d'inscription, pas de réponse envoyée).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Page, type BrowserContext } from "playwright";
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const ROOT = fileURLToPath(new URL("../../public/visite/", import.meta.url));
const OUT = ROOT + "captures/";
mkdirSync(OUT, { recursive: true });
const W = 1600, H = 1000;

type Box = { x: number; y: number; w: number; h: number };
const boxes: Record<string, Record<string, Box | null>> = {};

const browser = await chromium.launch({ channel: "chrome" });
const ctx = () => browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, locale: "fr-FR" });

/** Repère un élément par son texte (le plus petit élément visible qui commence par ce texte). */
async function find(page: Page, text: string): Promise<Box | null> {
  if (text.startsWith("sel:")) {
    const b = await page.locator(text.slice(4)).first().boundingBox().catch(() => null);
    return b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null;
  }
  // « =texte » : l'élément lui-même ; sinon le bloc qui le contient (carte, section, formulaire…)
  const exact = text.startsWith("=");
  return page.evaluate(([t, exact]) => {
    const all = [...document.querySelectorAll("body *")] as HTMLElement[];
    const hits = all.filter((e) => {
      const s = (e.innerText ?? "").trim();
      if (!s.startsWith(t)) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
    });
    hits.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height);
    let el = hits[0];
    if (el && !exact) {
      let p = el.parentElement;
      while (p && p !== document.body) {
        const r = p.getBoundingClientRect(), cs = getComputedStyle(p);
        if (r.width * r.height > innerWidth * innerHeight * 0.4 || r.height > innerHeight * 0.75) break;
        const boxy = cs.borderTopWidth !== "0px" || (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== getComputedStyle(p.parentElement!).backgroundColor) || /^(SECTION|FORM|LI|ASIDE|ARTICLE|TABLE)$/.test(p.tagName);
        if (boxy) { el = p; break; }
        p = p.parentElement;
      }
    }
    const r = el?.getBoundingClientRect();
    if (!r) return null;
    const top = Math.max(r.y, 0), bottom = Math.min(r.y + r.height, innerHeight);
    return { x: Math.round(r.x), y: Math.round(top), w: Math.round(r.width), h: Math.round(bottom - top) };
  }, [exact ? text.slice(1) : text, exact] as const);
}

async function shot(page: Page, name: string, url: string | null, marks: Record<string, string> = {}, prepare?: (p: Page) => Promise<void>) {
  if (url) await page.goto(BASE + url, { waitUntil: "networkidle" });
  if (prepare) await prepare(page);
  await page.waitForTimeout(900);
  boxes[name] = {};
  for (const [k, t] of Object.entries(marks)) boxes[name][k] = await find(page, t);
  await page.screenshot({ path: `${OUT}${name}.jpg`, type: "jpeg", quality: 82 });
  console.log("capture", name, Object.entries(boxes[name]).map(([k, v]) => `${k}:${v ? "ok" : "ABSENT"}`).join(" "));
}

/** Connexion par le raccourci de démo (DEMO_MODE) : « demo », « trr », « cabinet », « banque ». */
async function login(c: BrowserContext, shortcut: string) {
  const p = await c.newPage();
  await p.goto(BASE + "/login", { waitUntil: "networkidle" });
  await p.getByPlaceholder("prenom@votre-entreprise.fr").first().fill(shortcut);
  await p.keyboard.press("Enter");
  await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 });
  return p;
}
// Données réelles de l'analyse du faux RIB (pour la scène « coulisses »)
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data: mails } = await db.from("emails").select("id, from_address, subject").order("received_at", { ascending: false }).limit(40);
const mailId = (from: string) => mails?.find((m) => m.from_address.startsWith(from))?.id;
const { data: alert } = await db.from("alerts").select("id, title, investigation_id").ilike("title", "Faux changement de RIB : Transports%").maybeSingle();
const { data: inv } = alert ? await db.from("investigations").select("risk_score, summary, recommendation").eq("id", alert.investigation_id).single() : { data: null };
const { data: steps } = alert ? await db.from("investigation_steps").select("tool, label, outcome, weight").eq("investigation_id", alert.investigation_id).order("id") : { data: [] };
const { data: ceo } = await db.from("alerts").select("id").ilike("title", "Usurpation de la direction%").maybeSingle();

// 1. Le partenaire équipe ses clients (la banque)
{
  const c = await ctx();
  const p = await login(c, "banque");
  await shot(p, "banque-portefeuille", "/portefeuille", { siren: "Certifier à l'ouverture", list: "Votre portefeuille" });
  await c.close();
}

// 2. Inscription (visiteur)
{
  const c = await ctx();
  const p = await c.newPage();
  await shot(p, "signup-type", "/signup", { company: "Une entreprise", bank: "Une banque" });
  await shot(p, "signup-siren", null, { found: "Trouvée au registre", input: "Votre entreprise" }, async (pg) => {
    await pg.getByText("Une entreprise", { exact: true }).click();
    await pg.getByPlaceholder("Nom de l'entreprise ou SIREN").fill("881234561");
    await pg.keyboard.press("Escape");
    await pg.getByRole("button", { name: "Rechercher" }).click();
    await pg.getByText("Trouvée au registre").waitFor();
  });
  await shot(p, "signup-vous", null, { form: "Votre fonction", email: "Adresse mail professionnelle" }, async (pg) => {
    await pg.getByRole("button", { name: "C'est bien mon entreprise" }).click();
    await pg.getByPlaceholder("Camille Martin").fill("Claire Dumont");
    await pg.getByPlaceholder("Dirigeant(e), comptable…").fill("Dirigeant(e)");
    await pg.getByPlaceholder("camille@martin-industries.fr").fill("claire.dumont@pharmacie-tilleuls.fr");
  });
  await c.close();
}

// 3. Nova Services : mise en place, quotidien, réseau
{
  const c = await ctx();
  const p = await login(c, "demo");
  await shot(p, "certification", "/reseau/certification", { domain: "Domaine", bank: "Coordonnées bancaires" });
  await shot(p, "connecteurs", "/connectors", { mail: "Messagerie" });
  await shot(p, "import", "/import", { drop: "Déposez" });
  await shot(p, "accueil", "/", { todo: "À faire", status: "sel:section[aria-label='État de la protection']", kpi: "En chiffres" });
  await shot(p, "badge", "/reseau/badge", { code: "Code à coller" });
  await shot(p, "site-officiel", "/demo/site/officiel", { badge: "sel:[data-sentinelle-badge]" }, async (pg) => { await pg.waitForTimeout(1500); await pg.evaluate(() => document.querySelector("footer")?.scrollIntoView({ block: "end" })); await pg.waitForTimeout(800); });
  await shot(p, "site-copie", "/demo/site/copie", { badge: "sel:[data-sentinelle-badge]" }, async (pg) => { await pg.waitForTimeout(1500); await pg.evaluate(() => document.querySelector("footer")?.scrollIntoView({ block: "end" })); await pg.waitForTimeout(800); });
  await shot(p, "mail-certifie", `/demo/mail?id=${mailId("nadia.benali")}`, { banner: "Vérifié par Sentinelle" }, async (pg) => { await pg.waitForTimeout(1500); });
  await shot(p, "mail-faux-rib", `/demo/mail?id=${mailId("compta@trr-transport")}`, { banner: "[Sentinelle] Attention", side: "Ne payez pas" }, async (pg) => { await pg.waitForTimeout(2000); });
  // Le même mail, Sentinelle désactivé (avant / après)
  await c.addCookies([{ name: "sentinelle_demo", value: "off", url: BASE }]);
  await shot(p, "mail-sans", `/demo/mail?id=${mailId("compta@trr-transport")}`, { body: "Changement de coordonnées" }, async (pg) => { await pg.waitForTimeout(1500); });
  await c.addCookies([{ name: "sentinelle_demo", value: "on", url: BASE }]);
  // L'assistant
  await shot(p, "assistant", "/a-traiter", { panel: "sel:[aria-label='Assistant Sentinelle']" }, async (pg) => {
    await pg.evaluate(() => sessionStorage.removeItem("sentinelle_assistant"));
    await pg.reload({ waitUntil: "networkidle" });
    await pg.getByRole("button", { name: "Ouvrir l'assistant" }).click();
    const ask = async (q: string) => { await pg.locator("#assistant-input").fill(q); await pg.keyboard.press("Enter"); await pg.waitForTimeout(2500); };
    await ask("Qu'est-ce qui m'attend ?");
    await ask("LT11 7300 0012 3456 7890");
  });
  // L'agent qui apprend (entraînement déjà lancé sur la base locale)
  await shot(p, "entrainement", "/rules", { section: "L'agent apprend de vos décisions" }, async (pg) => {
    await pg.evaluate(() => [...document.querySelectorAll("h2")].find((h) => h.textContent?.startsWith("L'agent apprend"))?.scrollIntoView({ block: "start" }));
    await pg.waitForTimeout(600);
  });
  await shot(p, "alerte", `/a-traiter?f=all&item=alert:${alert?.id}`, { verdict: "Ne payez pas", why: "Pourquoi", ask: "=Vérifier auprès de" });
  await shot(p, "banque-virement", "/demo/banque", { card: "Virements en attente" }, async (pg) => { await pg.waitForTimeout(1500); });
  await shot(p, "president", `/a-traiter?f=all&item=alert:${ceo?.id}`, { verdict: "Ne payez pas", why: "Pourquoi" });
  await shot(p, "menaces", "/protection", { search: "sel:form input", list: "Vos derniers signalements" });
  await shot(p, "urgence", "/urgence", { timer: "Indiquez l'heure" });
  await shot(p, "formation", "/protection/formations", { case: "Cas de la semaine" });
  await c.close();
}

// 4. TRR : le partenaire usurpé
{
  const c = await ctx();
  const p = await login(c, "trr");
  await shot(p, "trr-reseau", "/reseau", { notif: "Notifications" });
  await c.close();
}

// 5. Le cabinet comptable
{
  const c = await ctx();
  const p = await login(c, "cabinet");
  await shot(p, "cabinet", "/portefeuille", { graph: "Le réseau entre vos clients", list: "Votre portefeuille" });
  await c.close();
}

await browser.close();
writeFileSync(ROOT + "data.json", JSON.stringify({ size: { w: W, h: H }, boxes, analysis: { title: alert?.title, score: inv?.risk_score, summary: inv?.summary, recommendation: inv?.recommendation, steps } }, null, 1));
console.log("data.json écrit");

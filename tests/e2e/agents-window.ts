/**
 * BOUT EN BOUT (navigateur) — page « Agents en direct » de la console : elle montre en direct ce que font les agents de SON entreprise.
 *
 *   node --experimental-strip-types tests/e2e/agents-window.ts [url] [dossier-captures]
 *
 * Nécessite : base locale + `pnpm seed`, `pnpm dev` avec DEMO_MODE=true et AGENT_POOL=true.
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
  const anon = await browser.newPage();
  ok((await anon.request.get(`${base}/api/agent-activity`, { maxRedirects: 0 })).status() !== 200, "sans connexion : aucune donnée");
  await anon.close();

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page, "demo");

  // La page s'ouvre dans la console, comme les autres : depuis le menu ou la barre du haut
  await page.locator("[data-agents-window]").click();
  await page.waitForURL((u) => u.pathname === "/agents-direct");
  await page.getByRole("heading", { name: "Agents en direct" }).waitFor();
  ok((await page.getByRole("link", { name: "Agents", exact: true }).count()) > 0 && (await ctx.pages()).length === 1, "page de la console (menu de gauche), sans nouvel onglet");
  // Un second onglet de la même session suit le direct pendant qu'on simule l'attaque dans le premier
  const popup = await ctx.newPage();
  popup.on("pageerror", (e) => errors.push(e.message));
  await popup.goto(`${base}/agents-direct`);
  await popup.locator('[data-feed="notifications"] li[data-kind]').first().waitFor({ timeout: 20_000 });
  for (const code of ["leader", "triage", "email_analyst", "identity_verifier", "payment_guard", "reviewer", "rules", "you", "assistant", "watcher"]) await popup.locator(`[data-agent-node="${code}"]`).waitFor();
  ok(true, "schéma : les 8 agents, les règles et la personne");
  const before = await popup.locator('[data-feed="work"] li').first().innerText();

  // Une attaque simulée dans la messagerie : la fenêtre se met à jour seule
  await page.goto(`${base}/demo/mail`);
  await page.getByRole("button", { name: /Simuler/ }).click();
  await page.getByRole("button", { name: /Fraude au président/ }).click();
  await popup.bringToFront();
  await popup.waitForFunction((b) => document.querySelector('[data-feed="work"] li')?.textContent !== b, before.replace(/\n/g, ""), { timeout: 60_000 }).catch(() => {});
  await popup.getByText(/agents? au travail/).waitFor({ timeout: 30_000 });
  ok(true, "analyse en cours : « agent(s) au travail » sans recharger");
  await popup.locator('[data-agent-node][data-running="1"]').first().waitFor({ timeout: 30_000 });
  ok((await popup.locator("[data-agent-graph] svg circle").count()) > 0, "schéma animé : un agent allumé et un point qui circule sur sa liaison");
  await popup.locator('[data-agent-node="identity_verifier"][data-running="1"], [data-agent-node="payment_guard"][data-running="1"]').first().waitFor({ timeout: 60_000 }).catch(() => {});
  await popup.screenshot({ path: `${shots}/agents-window-live.png` });
  await popup.getByText(/^Alerte ouverte/).first().waitFor({ timeout: 120_000 });
  ok(true, "l'alerte ouverte par les agents arrive dans le fil");

  // Tout tient dans la fenêtre : schéma, notifications et travail en direct, sans défilement
  await popup.setViewportSize({ width: 1440, height: 900 });
  await popup.waitForTimeout(400);
  const fit = await popup.evaluate(() => {
    const vis = (sel: string) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return !!r && r.width > 0 && r.top >= 0 && r.top < innerHeight; };
    const main = document.querySelector("main > div")!;
    return { page: document.documentElement.scrollHeight <= innerHeight + 1 && main.scrollHeight <= main.clientHeight + 1, graph: vis("[data-agent-graph]"), notif: vis('[data-feed="notifications"] li[data-kind]'), work: vis('[data-feed="work"] li[data-kind]'), scrollers: [...document.querySelectorAll("[data-agent-activity] *")].filter((e) => ["auto", "scroll"].includes(getComputedStyle(e).overflowY)).length };
  });
  ok(fit.page && fit.scrollers === 0, "aucun défilement : ni la page, ni le cadre de la console, ni les listes");
  ok(fit.graph && fit.notif && fit.work, "schéma, notifications et travail en direct visibles ensemble");
  const kinds = (feed: string) => popup.locator(`[data-feed="${feed}"] li[data-kind]`).evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("data-kind")))].sort().join(","));
  ok(/^(notification|proposal|notification,proposal)$/.test(await kinds("notifications")), "colonne des notifications : alertes, messages et propositions seulement");
  ok(/^(execution|finding|execution,finding)$/.test(await kinds("work")), "colonne du travail : constats et exécutions seulement");
  const text = await popup.locator("[data-agent-activity]").innerText();
  ok(!/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}/.test(text), "aucun IBAN en clair dans la fenêtre");
  await popup.screenshot({ path: `${shots}/agents-window.png` });

  // Le même direct dans le panneau de l'assistant
  await page.goto(`${base}/`);
  await page.locator("[data-assistant-toggle]").click();
  await page.locator("[data-assistant]").getByRole("tab", { name: "En direct" }).click();
  const live = page.locator("[data-assistant-live]");
  await live.locator('[data-agent-node="leader"]').waitFor({ timeout: 20_000 });
  await live.locator('[data-feed="notifications"] li[data-kind]').first().waitFor();
  ok(true, "panneau de l'assistant : onglet « En direct » avec le schéma et les notifications");
  await page.screenshot({ path: `${shots}/assistant-live.png` });
  await page.locator("[data-assistant]").getByRole("tab", { name: "Discussion" }).click();
  await page.locator("#assistant-input").waitFor();
  ok(true, "retour à la discussion");

  // Isolation : une autre entreprise ne voit rien de celle-ci
  const other = await (await browser.newContext()).newPage();
  await login(other, "trr");
  const theirs = (await (await other.request.get(`${base}/api/agent-activity`)).json()) as { items: { title: string; detail: string | null }[] };
  ok(!JSON.stringify(theirs.items).includes("Urgent et confidentiel"), "une autre entreprise ne voit pas cette activité");
  ok(errors.length === 0, `aucune erreur de page${errors.length ? ` :\n${errors.join("\n")}` : ""}`);
  console.log("E2E fenêtre des agents : OK");
} finally {
  await browser.close();
}

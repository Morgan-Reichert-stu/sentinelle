/**
 * Génère les icônes de la PWA à partir du logo (public/brand/sentinelle-mark.png) :
 *   node --experimental-strip-types scripts/make-icons.ts
 * Fond blanc ; icônes « any » arrondies, « maskable » avec le logo dans la zone sûre (≈ 52 %).
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../public/icons/", import.meta.url));
const mark = readFileSync(fileURLToPath(new URL("../public/brand/sentinelle-mark.png", import.meta.url))).toString("base64");
const html = (size: number, ratio: number, radius: number) => `
<div style="width:${size}px;height:${size}px;background:#fff;border-radius:${radius * size}px;display:flex;align-items:center;justify-content:center">
  <img src="data:image/png;base64,${mark}" style="width:${ratio * size}px;height:auto">
</div>`;
const ICONS = [
  { name: "icon-192.png", size: 192, ratio: 0.66, radius: 0.22 },
  { name: "icon-512.png", size: 512, ratio: 0.66, radius: 0.22 },
  { name: "icon-maskable-512.png", size: 512, ratio: 0.52, radius: 0 },
  { name: "apple-touch-icon.png", size: 180, ratio: 0.66, radius: 0 },
];
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
for (const i of ICONS) {
  await page.setViewportSize({ width: i.size, height: i.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${html(i.size, i.ratio, i.radius)}</body></html>`);
  await page.locator("div").screenshot({ path: out + i.name, omitBackground: true });
  console.log("🖼 ", i.name);
}
await browser.close();

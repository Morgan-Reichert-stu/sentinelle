/** Génère les icônes de la PWA (logo Sentinelle) : node --experimental-strip-types scripts/make-icons.ts */
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../public/icons/", import.meta.url));
// fond plein (bleu nuit dégradé) + deux cercles du logo ; maskable = logo dans la zone sûre (≈ 60 %)
const svg = (size: number, logoScale: number, radius: number) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14205a"/><stop offset="1" stop-color="#0b1430"/></linearGradient></defs>
  <rect width="100" height="100" rx="${radius}" fill="url(#g)"/>
  <g transform="translate(50 50) scale(${logoScale}) translate(-22 -14)">
    <circle cx="14" cy="14" r="13" fill="#2563eb"/>
    <circle cx="30" cy="14" r="13" fill="#14b8a6" fill-opacity="0.9"/>
  </g>
</svg>`;
const ICONS = [
  { name: "icon-192.png", size: 192, scale: 1.55, radius: 22 },
  { name: "icon-512.png", size: 512, scale: 1.55, radius: 22 },
  { name: "icon-maskable-512.png", size: 512, scale: 1.25, radius: 0 },
  { name: "apple-touch-icon.png", size: 180, scale: 1.45, radius: 0 },
];
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
for (const i of ICONS) {
  await page.setViewportSize({ width: i.size, height: i.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(i.size, i.scale, i.radius)}</body></html>`);
  await page.locator("svg").screenshot({ path: out + i.name, omitBackground: true });
  console.log("🖼 ", i.name);
}
await browser.close();

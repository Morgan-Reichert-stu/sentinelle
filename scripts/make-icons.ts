/** Génère les icônes de la PWA (logo Sentinelle) : node --experimental-strip-types scripts/make-icons.ts */
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../public/icons/", import.meta.url));
// fond papier + sceau « l'œil qui veille » ; maskable = logo dans la zone sûre (≈ 60 %)
const svg = (size: number, logoScale: number, radius: number) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${radius}" fill="#f6f3ec"/>
  <g transform="translate(50 50) scale(${logoScale}) translate(-16 -16)">
    <circle cx="16" cy="16" r="15" fill="#1d1a17"/>
    <path d="M5.5 17.2 C 9 10.6, 23 10.2, 26.5 16.6" fill="none" stroke="#f6f3ec" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="16" cy="18.2" r="4.6" fill="#2f6ae0"/>
    <circle cx="17.6" cy="16.7" r="1.3" fill="#f6f3ec"/>
  </g>
</svg>`;
const ICONS = [
  { name: "icon-192.png", size: 192, scale: 2.3, radius: 22 },
  { name: "icon-512.png", size: 512, scale: 2.3, radius: 22 },
  { name: "icon-maskable-512.png", size: 512, scale: 1.8, radius: 0 },
  { name: "apple-touch-icon.png", size: 180, scale: 2.2, radius: 0 },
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

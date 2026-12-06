/**
 * Génère toutes les images du logo à partir des SVG de public/brand/ :
 *   node --experimental-strip-types scripts/make-icons.ts
 *  - icônes de l'appli installable (public/icons/) sur fond blanc ;
 *  - favicon (src/app/icon.png) ;
 *  - versions PNG haute définition du logo (public/brand/*.png), fond transparent.
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const svg = (name: string) => readFileSync(path(`public/brand/${name}.svg`), "utf8").replace(/ width="\d+" height="\d+"/, "");

type Job = { out: string; w: number; h: number; src: string; ratio: number; bg?: string; radius?: number };
const JOBS: Job[] = [
  { out: "public/icons/icon-192.png", w: 192, h: 192, src: svg("sentinelle-mark"), ratio: 0.62, bg: "#fff", radius: 0.22 },
  { out: "public/icons/icon-512.png", w: 512, h: 512, src: svg("sentinelle-mark"), ratio: 0.62, bg: "#fff", radius: 0.22 },
  { out: "public/icons/icon-maskable-512.png", w: 512, h: 512, src: svg("sentinelle-mark"), ratio: 0.5, bg: "#fff" },
  { out: "public/icons/apple-touch-icon.png", w: 180, h: 180, src: svg("sentinelle-mark"), ratio: 0.62, bg: "#fff" },
  { out: "src/app/icon.png", w: 256, h: 256, src: svg("sentinelle-mark"), ratio: 0.92 },
  { out: "public/brand/sentinelle-mark.png", w: 1000, h: 1000, src: svg("sentinelle-mark"), ratio: 1 },
  { out: "public/brand/sentinelle-mark-black.png", w: 1000, h: 1000, src: svg("sentinelle-mark-black"), ratio: 1 },
  { out: "public/brand/sentinelle-mark-white.png", w: 1000, h: 1000, src: svg("sentinelle-mark-white"), ratio: 1 },
  { out: "public/brand/sentinelle-logo.png", w: 1516, h: 420, src: svg("sentinelle-logo"), ratio: 1 },
  { out: "public/brand/sentinelle-logo-white.png", w: 1516, h: 420, src: svg("sentinelle-logo-white"), ratio: 1 },
];

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.goto("about:blank");
for (const j of JOBS) {
  await page.setViewportSize({ width: j.w, height: j.h });
  await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@600&display=block" rel="stylesheet"></head>
    <body style="margin:0;background:transparent">
    <div id="c" style="width:${j.w}px;height:${j.h}px;background:${j.bg ?? "transparent"};border-radius:${(j.radius ?? 0) * j.w}px;display:flex;align-items:center;justify-content:center">
      <div style="width:${j.ratio * j.w}px;height:${j.ratio * j.h}px;display:flex">${j.src.replace("<svg ", '<svg style="width:100%;height:100%" ')}</div>
    </div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#c").screenshot({ path: path(j.out), omitBackground: true });
  console.log("🖼 ", j.out);
}
await browser.close();

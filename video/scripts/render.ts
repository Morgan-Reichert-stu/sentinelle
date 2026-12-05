/**
 * FABRICATION DE LA VIDÉO
 *   node --experimental-strip-types video/scripts/render.ts            → video/sentinelle-demo.mp4
 *   node --experimental-strip-types video/scripts/render.ts --stills 5,20,40   → images de contrôle
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const stillsArg = process.argv.indexOf("--stills");
const browser = await chromium.launch({ channel: "chrome", args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("console", (m) => console.log("  ", m.text()));
page.on("pageerror", (e) => console.error("❌", e.message));
await page.goto(pathToFileURL(here("./render.html")).href);
await page.evaluate((dir) => (window as never as { VIDEO: { load: (d: string) => Promise<void> } }).VIDEO.load(dir), pathToFileURL(here("../captures")).href);
const total = await page.evaluate(() => (window as never as { VIDEO: { total: number } }).VIDEO.total);
console.log(`🎬 Durée : ${total.toFixed(1)} s`);

if (stillsArg > -1) {
  const out = here("../frames/");
  mkdirSync(out, { recursive: true });
  for (const t of process.argv[stillsArg + 1].split(",").map(Number)) {
    const data = await page.evaluate((T) => (window as never as { VIDEO: { still: (t: number) => string } }).VIDEO.still(T), t);
    writeFileSync(`${out}t${String(t).padStart(5, "0")}.jpg`, Buffer.from(data.split(",")[1], "base64"));
  }
  console.log("🖼  Images de contrôle dans video/frames/");
} else {
  const t0 = Date.now();
  const size = await page.evaluate(() => (window as never as { VIDEO: { encode: () => Promise<number> } }).VIDEO.encode());
  const parts: Buffer[] = [];
  for (let i = 0; i < size; i += 4_000_000) {
    const b64 = await page.evaluate(([s, l]) => (window as never as { VIDEO: { chunk: (s: number, l: number) => string } }).VIDEO.chunk(s, l), [i, 4_000_000]);
    parts.push(Buffer.from(b64, "base64"));
  }
  const file = here("../sentinelle-demo.mp4");
  writeFileSync(file, Buffer.concat(parts));
  console.log(`✅ ${file} — ${(size / 1e6).toFixed(1)} Mo en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();

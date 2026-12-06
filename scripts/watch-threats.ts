/**
 * VEILLE EN CONTINU — déclenche la tournée du veilleur à intervalle régulier (hors Vercel).
 *   pnpm watch:threats                 une tournée toutes les 30 minutes, sans fin
 *   pnpm watch:threats --every 10      toutes les 10 minutes
 *   pnpm watch:threats --once          une seule tournée
 * Nécessite l'application démarrée et CRON_SECRET dans .env.local. APP_URL : http://localhost:3001 par défaut.
 */
const args = process.argv.slice(2);
const once = args.includes("--once");
const every = Math.max(1, Number(args[args.indexOf("--every") + 1]) || 30);
const base = process.env.APP_URL ?? "http://localhost:3001";
const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error("CRON_SECRET manquant dans .env.local");
  process.exit(1);
}

async function round() {
  const at = new Date().toLocaleTimeString("fr-FR");
  try {
    const res = await fetch(`${base}/api/cron/threat-watch`, { headers: { authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(90_000) });
    const body = (await res.json()) as { added?: number; failed?: number; sources?: { source: string; read: number; kept: number; added: number; error: string | null }[]; error?: string };
    if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
    console.log(`[${at}] veille : ${body.added} nouvelle(s) publication(s), ${body.failed} source(s) en échec`);
    for (const s of body.sources ?? []) console.log(`    ${s.source.padEnd(18)} lues ${String(s.read).padStart(3)} · retenues ${String(s.kept).padStart(3)} · nouvelles ${String(s.added).padStart(3)}${s.error ? ` · ERREUR ${s.error}` : ""}`);
    return true;
  } catch (e) {
    console.error(`[${at}] veille en échec : ${e instanceof Error ? e.message : e}`);
    return false;
  }
}

export {};

const ok = await round();
if (once) process.exit(ok ? 0 : 1);
setInterval(() => void round(), every * 60_000);
console.log(`Prochaine tournée dans ${every} min (Ctrl+C pour arrêter).`);

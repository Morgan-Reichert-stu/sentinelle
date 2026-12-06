/**
 * VEILLE — lecture d'un flux public RSS ou Atom. Aucune dépendance : le flux est découpé par
 * motifs, le HTML retiré, les textes tronqués. Tout ce qui en sort est une donnée non fiable.
 */

export type FeedItem = { url: string; title: string; summary: string | null; publishedAt: string | null };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", laquo: "«", raquo: "»", hellip: "…", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç" };

function decode(text: string) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16) || 32))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10) || 32))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m);
}

/** Texte brut : CDATA ouvert, entités décodées, balises retirées (deux passes : le HTML est souvent encodé). */
export function plain(raw: string | undefined, max: number) {
  if (!raw) return "";
  let t = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  for (let i = 0; i < 2; i++) t = decode(t).replace(/<[^>]*>/g, " ");
  t = t.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

const tag = (block: string, names: string[]) => {
  for (const n of names) {
    const m = block.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i"));
    if (m) return m[1];
  }
  return undefined;
};

function linkOf(block: string) {
  // Atom : <link href="…"/> (on préfère rel="alternate" ou sans rel) ; RSS : <link>…</link>
  const hrefs = [...block.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]);
  const pick = hrefs.find((a) => /href=/.test(a) && (!/rel=/.test(a) || /rel=["']alternate["']/.test(a)));
  const href = pick?.match(/href=["']([^"']+)["']/)?.[1];
  return decode((href ?? plain(tag(block, ["link", "guid", "id"]), 600)).trim());
}

/** Le lien doit être en https et rester sur le site de la source (ou un de ses sous-domaines). */
export function sameSite(url: string, sourceUrl: string) {
  try {
    const u = new URL(url);
    const host = new URL(sourceUrl).hostname.replace(/^www\./, "");
    const h = u.hostname.replace(/^www\./, "");
    return u.protocol === "https:" && (h === host || h.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

export function parseFeed(xml: string, sourceUrl: string, limit = 60): FeedItem[] {
  const blocks = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].slice(0, limit).map((m) => m[2]);
  const items: FeedItem[] = [];
  for (const b of blocks) {
    const url = linkOf(b);
    const title = plain(tag(b, ["title"]), 300);
    if (!title || !sameSite(url, sourceUrl)) continue;
    const date = plain(tag(b, ["pubDate", "published", "updated", "dc:date"]), 60);
    const ms = date ? Date.parse(date) : NaN;
    items.push({
      url,
      title,
      summary: plain(tag(b, ["description", "summary", "content", "content:encoded"]), 600) || null,
      publishedAt: Number.isNaN(ms) ? null : new Date(ms).toISOString(),
    });
  }
  return items;
}

const MAX_BYTES = 2_000_000;

/** Télécharge un flux : 10 s au plus, 2 Mo au plus, aucune donnée de l'entreprise envoyée. */
export async function fetchFeed(url: string) {
  const res = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; feed-reader)", accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error("Flux trop volumineux");
  return text;
}

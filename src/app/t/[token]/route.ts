import { NextResponse, type NextRequest } from "next/server";
import { recordLinkHit } from "@/core/honeypots/hits";
import { createLimiter } from "@/core/pool/rate-limit";

/**
 * GET /t/<jeton> — lien piège. La réponse est TOUJOURS la même page neutre, piège ou non :
 * rien ne révèle à l'attaquant qu'il a été repéré.
 */
export const dynamic = "force-dynamic";
const limited = createLimiter(20, 60_000);

const PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Document indisponible</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#334155}</style></head><body><p>Ce document n'est plus disponible.</p></body></html>`;

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "inconnue";
  if (/^[A-Za-z0-9_-]{16,64}$/.test(token) && !limited(ip)) {
    await recordLinkHit(token, { ip, userAgent: req.headers.get("user-agent"), referer: req.headers.get("referer") }).catch((e) => console.error("[pièges] lien :", (e as Error).message));
  }
  return new NextResponse(PAGE, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

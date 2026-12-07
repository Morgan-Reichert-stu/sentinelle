import { NextResponse, type NextRequest } from "next/server";
import { ipFrom, trip } from "@/core/security/shield";
import { classify, consolePage, dataJson, envFile, fakeShell, gitConfig, loginPage, slowBody } from "@/core/security/labyrinth";

/**
 * Point d'arrivée des pièges (le proxy y réécrit les chemins pièges et les appels d'API d'un réseau banni).
 * Chaque passage est enregistré et prolonge le bannissement ; la réponse est lente tant que le réseau
 * n'a pas dépassé son quota de ralentissement, puis instantanée (le coût reste de notre côté minime).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 25;

function tarpitSeconds(hits24h: number) {
  if (hits24h <= 20) return 15;
  if (hits24h <= 60) return 4;
  return 0;
}

async function handle(req: NextRequest) {
  const original = req.headers.get("x-shield-path") || "/";
  const path = original.slice(0, 300);
  const ip = ipFrom(req.headers);
  const kind = classify(path, req.method);
  const step = Number(/[?&]step=(\d{1,4})/.exec(path)?.[1] ?? (req.method === "POST" ? 1 : 0));
  const pageNo = Number(/[?&]page=(\d{1,5})/.exec(path)?.[1] ?? 1);

  // Jamais de mot de passe stocké : on note seulement qu'un formulaire piège a été envoyé.
  const detail = { method: req.method, ua: (req.headers.get("user-agent") ?? "").slice(0, 160), step, page: pageNo };
  const event = req.method === "POST" ? "trap_login" : kind === "data" || kind === "console" ? "labyrinth" : "honeypot";
  const banMinutes = event === "trap_login" ? 7 * 24 * 60 : 24 * 60;
  const hits = await trip(ip, event, path, detail, banMinutes);
  const seconds = tarpitSeconds(hits);

  const headers = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };
  if (kind === "shell") {
    const q = new URLSearchParams(path.split("?")[1] ?? "");
    let cmd = q.get("cmd") ?? q.get("c") ?? "";
    if (req.method === "POST") cmd = String((await req.formData().catch(() => null))?.get("cmd") ?? cmd);
    return new NextResponse(slowBody(fakeShell(cmd), seconds), { headers: { ...headers, "content-type": "text/plain; charset=utf-8" } });
  }
  if (kind === "env") return new NextResponse(slowBody(envFile(path), seconds), { headers: { ...headers, "content-type": "text/plain; charset=utf-8" } });
  if (kind === "git") return new NextResponse(slowBody(gitConfig(path), seconds), { headers: { ...headers, "content-type": "text/plain; charset=utf-8" } });
  if (kind === "data") return new NextResponse(slowBody(JSON.stringify(dataJson(path, pageNo), null, 1), seconds), { headers: { ...headers, "content-type": "application/json" } });
  const html = kind === "console" ? consolePage(Math.max(1, step)) : loginPage(path.split("?")[0]);
  return new NextResponse(slowBody(html, seconds), { headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

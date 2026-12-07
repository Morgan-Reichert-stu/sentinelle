import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isLimited } from "@/core/security/rate-limit";
import { ipFromHeaders } from "@/lib/client-ip";
import { quickCheck } from "@/core/verify/quick-check";
import { featureGuard } from "@/core/staff/features";

/**
 * ESSAI EN DIRECT du site vitrine : la vraie vérification de l'écran « Vérifier », sans compte.
 * - Contexte : aucune entreprise (règle de l'équipe : aucune donnée fictive sur le site public).
 *   Seuls le réseau certifié, la base de menaces et les registres publics comptent.
 * - Public mais limité : 10 essais par minute et par adresse IP ; rien n'est enregistré.
 * - Réponse réduite : verdict, titre, raisons ; jamais de numéro de rappel ni d'identifiant interne,
 *   ni le nom de l'entreprise à qui appartient un IBAN ou un numéro (« une entreprise vérifiée du réseau »).
 */

const NO_ORG = "00000000-0000-0000-0000-000000000000";

export async function POST(req: NextRequest) {
  // Coupe-circuit de l'équipe (rien n'est écrit : la lecture seule générale ne la coupe pas)
  const off = await featureGuard("public_check", { writes: false });
  if (off) return NextResponse.json({ error: off }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const ip = ipFromHeaders(req.headers);
  if (await isLimited("tryIp", ip)) return NextResponse.json({ error: "Beaucoup d'essais d'un coup : patientez une minute." }, { status: 429 });
  const parsed = z.object({ q: z.string().trim().min(3).max(120) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Collez un IBAN, une adresse mail, un numéro ou un site." }, { status: 400 });
  try {
    const r = await quickCheck(NO_ORG, parsed.data.q, { publicView: true });
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: 400 });
    return NextResponse.json({
      verdict: r.verdict,
      title: r.title,
      display: r.display,
      reasons: r.reasons.slice(0, 4),
    });
  } catch {
    return NextResponse.json({ error: "Vérification indisponible pour l'instant." }, { status: 503 });
  }
}

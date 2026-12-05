import { badgeStatus, callerHost } from "@/core/badge/badge";

/**
 * GET /api/badge/{slug} — statut du badge pour la page qui l'affiche.
 * Public, sans cookie ; la réponse dépend de l'origine fournie par le navigateur.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demoHost = new URL(req.url).searchParams.get("demo_host");
  const result = await badgeStatus(slug, callerHost(req, demoHost));
  return Response.json(result, {
    status: result.status === "not_found" ? 404 : 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
      Vary: "Origin, Referer",
    },
  });
}

export function OPTIONS() {
  return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET" } });
}

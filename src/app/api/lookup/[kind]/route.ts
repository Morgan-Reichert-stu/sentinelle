import { NextResponse, type NextRequest } from "next/server";
import { suggestCompanies } from "@/core/lookups/company";
import { suggestAddresses } from "@/core/lookups/address";
import { checkVat } from "@/core/lookups/vat";
import { isLimited } from "@/core/security/rate-limit";

/**
 * Autocomplétion des formulaires (entreprise, adresse, TVA) à partir des API publiques.
 * Publique (l'inscription se fait avant connexion) mais limitée : 40 requêtes par minute
 * et par adresse IP, requêtes courtes, aucune donnée personnelle renvoyée.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (await isLimited("publicLookupIp", ip)) return NextResponse.json({ error: "Trop de requêtes, patientez un instant." }, { status: 429 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 120);
  const headers = { "cache-control": "private, max-age=60" };
  if (kind === "company") return NextResponse.json(await suggestCompanies(q), { headers });
  if (kind === "address") return NextResponse.json(await suggestAddresses(q), { headers });
  if (kind === "vat") {
    if (!/^\d{9}$/.test(q)) return NextResponse.json({ error: "SIREN attendu (9 chiffres)." }, { status: 400 });
    return NextResponse.json(await checkVat(q), { headers });
  }
  return NextResponse.json({ error: "Recherche inconnue." }, { status: 404 });
}

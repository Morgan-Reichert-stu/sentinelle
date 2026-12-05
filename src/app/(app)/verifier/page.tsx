import type { Metadata } from "next";
import { VerifyScreen } from "./verify-screen";

export const metadata: Metadata = { title: "Vérifier" };

/** « Vérifier » : le geste principal sur téléphone — coller, savoir, agir. */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const demo = process.env.DEMO_MODE === "true";
  return <VerifyScreen initial={q ?? ""} examples={demo ? EXAMPLES : []} />;
}

// Exemples de la démo (données fictives)
const EXAMPLES = [
  { label: "IBAN du faux RIB", value: "LT11 7330 0001 0012 3456" },
  { label: "IBAN certifié de TRR", value: "FR62 3000 4100 0310 0000 2375 703" },
  { label: "Mail du fraudeur", value: "compta@trr-transport.fr" },
  { label: "Site sosie", value: "nova-servises.fr" },
  { label: "Numéro donné dans un mail", value: "06 12 98 44 10" },
];

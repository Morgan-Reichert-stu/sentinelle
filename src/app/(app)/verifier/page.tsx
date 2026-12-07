import type { Metadata } from "next";
import { VerifyScreen } from "./verify-screen";

export const metadata: Metadata = { title: "Vérifier" };

/** « Vérifier » : le geste principal sur téléphone — coller, savoir, agir. */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <VerifyScreen initial={q ?? ""} />;
}

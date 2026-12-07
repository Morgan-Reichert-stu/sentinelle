import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import { env } from "@/lib/env";
import "./v2.css";

/**
 * DIRECTION ARTISTIQUE V2 (proposition, /v2). Note de DA : docs/DA-V2.md.
 * Copie du site public avec une autre direction, à comparer avec /site. Le site actuel n'est pas touché.
 * Visible seulement en DEMO_MODE, jamais indexée.
 * Police : Atkinson Hyperlegible (Braille Institute), dessinée pour distinguer les caractères ambigus (I/l/1, O/0, B/8).
 */
const text = Atkinson_Hyperlegible_Next({ variable: "--v2-font", subsets: ["latin"], weight: ["400", "500", "700", "800"] });
const mono = Atkinson_Hyperlegible_Mono({ variable: "--v2-mono", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function V2Layout({ children }: { children: ReactNode }) {
  if (!env.DEMO_MODE) notFound();
  return <div className={`v2 ${text.variable} ${mono.variable}`}>{children}</div>;
}

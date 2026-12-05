import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const main = Figtree({ variable: "--font-main", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Sentinelle", template: "%s · Sentinelle" },
  description: "L'ERP des PME qui repère la fraude avant le virement.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={main.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans" suppressHydrationWarning>{children}</body>
    </html>
  );
}

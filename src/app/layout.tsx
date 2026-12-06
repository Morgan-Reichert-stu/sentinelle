import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { ServiceWorker } from "@/components/pwa/service-worker";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
// Titres de la console : une sérifée chaleureuse (« lettre », pas « tableau de bord »)
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "Sentinelle", template: "%s · Sentinelle" },
  description: "Le registre de confiance des entreprises : identité vérifiée, alertes expliquées, confirmation par le vrai partenaire.",
  applicationName: "Sentinelle",
  appleWebApp: { capable: true, title: "Sentinelle", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

/** Barre système aux couleurs de Sentinelle, plein écran sous les encoches. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0b1430" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1430" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${figtree.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body className="min-h-screen font-sans" suppressHydrationWarning>
        {children}
        <ServiceWorker />
        <Toaster position="bottom-right" richColors closeButton toastOptions={{ className: "font-sans" }} />
      </body>
    </html>
  );
}

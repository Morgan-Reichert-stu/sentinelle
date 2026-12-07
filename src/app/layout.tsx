import type { Metadata, Viewport } from "next";
import { Red_Hat_Display, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { ServiceWorker } from "@/components/pwa/service-worker";
import { CookieNotice } from "@/components/cookie-notice";

/** Polices : Red Hat Text (texte), Red Hat Display (titres), Red Hat Mono (IBAN, SIREN, codes). Une seule famille, sérieuse et nette. */
const text = Red_Hat_Text({ variable: "--font-text", subsets: ["latin"] });
const display = Red_Hat_Display({ variable: "--font-display", subsets: ["latin"] });
const mono = Red_Hat_Mono({ variable: "--font-code", subsets: ["latin"] });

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
    <html lang="fr" className={`${text.variable} ${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen font-sans" suppressHydrationWarning>
        {children}
        <ServiceWorker />
        <CookieNotice />
        <Toaster position="bottom-right" richColors closeButton toastOptions={{ className: "font-sans" }} />
      </body>
    </html>
  );
}

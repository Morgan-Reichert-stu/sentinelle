"use client";

import { useEffect } from "react";
import { ReportErrorButton } from "@/components/support/bug-report-button";

/**
 * Dernier filet : erreur dans la mise en page racine elle-même.
 * Styles en ligne (la feuille de style globale peut ne pas être chargée).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[global] erreur", error.digest ?? error.message);
  }, [error]);

  const button = {
    minHeight: 44,
    padding: "0 20px",
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 16,
    cursor: "pointer",
    fontFamily: "inherit",
  } as const;

  return (
    <html lang="fr">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f7fb", fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", color: "#0f172a", padding: 16, boxSizing: "border-box" }}>
        <main role="alert" style={{ maxWidth: 520, width: "100%", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16, padding: 32, textAlign: "center", boxSizing: "border-box" }}>
          <h1 style={{ margin: 0, fontSize: 24, color: "#0d2556" }}>Sentinelle est momentanément indisponible</h1>
          <p style={{ marginTop: 12, color: "#475569", lineHeight: 1.5 }}>Vos données sont intactes. Réessayez dans un instant.</p>
          {error.digest && <p style={{ marginTop: 12, fontFamily: "ui-monospace, monospace", fontSize: 12, color: "#64748b" }}>Référence : {error.digest}</p>}
          {/* Bouton client autonome (aucun contexte de mise en page requis) ; styles en ligne au cas où la feuille ne serait pas chargée */}
          <div style={{ marginTop: 8, fontSize: 14, color: "#1a56cf" }}>
            <ReportErrorButton error={error} />
          </div>
          <div style={{ marginTop: 28, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button type="button" onClick={reset} style={{ ...button, border: "none", background: "#1a56cf", color: "#fff" }}>
              Réessayer
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...button, display: "inline-flex", alignItems: "center", border: "1px solid #cbd5e1", background: "#fff", color: "#0d2556", textDecoration: "none" }}>
              Revenir à l&apos;accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}

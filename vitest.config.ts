import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests : unitaires (logique pure) et d'intégration (base Supabase LOCALE uniquement).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // « server-only » refuse d'être importé hors de Next.js : neutralisé pour les tests.
      "server-only": fileURLToPath(new URL("./tests/support/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    setupFiles: ["./tests/support/setup.ts"],
    include: ["tests/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    // L'intégration partage la base locale : un fichier à la fois
    fileParallelism: false,
  },
});

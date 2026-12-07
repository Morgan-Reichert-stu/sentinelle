import { vi } from "vitest";

// Variables d'environnement factices : les tests unitaires ne lisent aucun secret.
vi.mock("@/lib/env", () => ({
  env: {
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    ANTHROPIC_API_KEY: "",
    DEMO_MODE: false,
  },
}));

// Aucune requête en base dans un test unitaire : tout appel échoue bruyamment.
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => {
    throw new Error("Base de données interdite dans les tests unitaires");
  },
}));

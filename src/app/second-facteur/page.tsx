import { redirect } from "next/navigation";
import { logout } from "@/app/(auth)/actions";
import { secondFactorGate, secondFactorVerified } from "@/core/auth/second-factor";
import { getSessionWithoutSecondFactor } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { PasskeyScreen } from "./passkey-screen";

export const metadata = { title: "Clé d'accès" };

/** Second facteur : présenter sa clé d'accès après la connexion, en créer une, gérer ses clés. */
export default async function SecondFactorPage({ searchParams }: { searchParams: Promise<{ creer?: string; next?: string }> }) {
  const session = await getSessionWithoutSecondFactor();
  const { creer } = await searchParams;
  const gate = await secondFactorGate(session.userId, session.member.role);
  if (gate === "ok" && !creer) redirect("/");
  const { data: keys } = await createAdminClient().from("member_passkeys").select("id, label, created_at, last_used_at").eq("user_id", session.userId).order("created_at");
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-2 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <PasskeyScreen
          mode={gate === "verify" ? "verify" : "manage"}
          required={gate === "enrol"}
          verified={await secondFactorVerified(session.userId)}
          firstName={session.member.fullName.split(" ")[0]}
          keys={(keys ?? []).map((k) => ({ id: k.id, label: k.label ?? "Clé d'accès", createdAt: k.created_at, lastUsedAt: k.last_used_at }))}
        />
        <form action={logout} className="mt-6 text-center">
          <button className="text-sm text-slate-500 underline-offset-4 hover:underline">Se déconnecter</button>
        </form>
      </div>
    </main>
  );
}

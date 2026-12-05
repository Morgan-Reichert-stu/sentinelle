"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { SENTINELLE_COOKIE, isSentinelleOn } from "@/core/demo/mode";

export async function toggleSentinelle() {
  const on = await isSentinelleOn();
  (await cookies()).set(SENTINELLE_COOKIE, on ? "off" : "on", { path: "/", sameSite: "lax", httpOnly: true });
  revalidatePath("/demo", "layout");
}

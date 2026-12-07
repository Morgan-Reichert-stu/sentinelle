import "server-only";
import { headers } from "next/headers";

/** Adresse IP du visiteur (première de x-forwarded-for, posée par l'hébergeur). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

/** Adresse tronquée (/24 en IPv4, /48 en IPv6) : assez pour reconnaître un réseau, jamais la personne. */
export function ipPrefix(ip: string): string | null {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return ip.split(".").slice(0, 3).join(".") + ".0/24";
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::/48";
  return null;
}

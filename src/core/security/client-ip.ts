import "server-only";
import { headers } from "next/headers";

/** Adresse IP du visiteur (première de x-forwarded-for, posée par l'hébergeur). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

/** Adresse tronquée (/24 en IPv4, /48 en IPv6) : assez pour reconnaître un réseau, jamais la personne. */
export function ipPrefix(ip: string): string | null {
  if (ip === "local" || ip === "::1" || ip.startsWith("127.") || ip.startsWith("::ffff:127.")) return null;
  const v4 = /(\d+\.\d+\.\d+)\.\d+$/.exec(ip);
  if (v4) return `${v4[1]}.0/24`;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return ip.split(".").slice(0, 3).join(".") + ".0/24";
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::/48";
  return null;
}

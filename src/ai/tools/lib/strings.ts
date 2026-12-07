export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Remplace les caractères souvent utilisés pour tromper l'œil. */
export function deconfuse(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/0/g, "o")
    .replace(/[1|]/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s");
}

export function domainOf(email: string): string {
  return email.split("@")[1]?.toLowerCase().trim() ?? "";
}

/** "mail.dupont-sa.fr" -> { label: "dupont-sa", tld: "fr" } (approximation : ignore les suffixes publics à deux niveaux) */
export function splitDomain(domain: string) {
  const parts = domain.toLowerCase().split(".");
  const tld = parts.pop() ?? "";
  const label = parts.pop() ?? "";
  return { label, tld };
}

export const FREE_EMAIL_PROVIDERS = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "outlook.fr", "hotmail.com", "hotmail.fr", "live.com", "live.fr",
  "yahoo.com", "yahoo.fr", "icloud.com", "me.com", "aol.com", "gmx.com", "gmx.fr", "proton.me", "protonmail.com",
  "laposte.net", "orange.fr", "free.fr", "sfr.fr", "wanadoo.fr", "mail.com", "yandex.com",
]);

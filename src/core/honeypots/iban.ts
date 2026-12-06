/**
 * IBAN LEURRE (démo) : IBAN français bien formé (clé RIB et clé IBAN justes) sur un code
 * banque fictif 99999, qui n'est attribué à aucun établissement. En production : un compte
 * fermé ou dédié fourni par la banque de l'entreprise. Logique pure.
 */
const mod97 = (digits: string) => {
  let r = 0;
  for (const d of digits) r = (r * 10 + Number(d)) % 97;
  return r;
};

export const DECOY_BANK_CODE = "99999";

export function decoyIban(random: () => number = Math.random) {
  const digits = (n: number) => Array.from({ length: n }, () => Math.floor(random() * 10)).join("");
  const bank = DECOY_BANK_CODE;
  const branch = digits(5);
  const account = digits(11);
  const ribKey = String(97 - ((89 * Number(bank) + 15 * Number(branch) + 3 * Number(account)) % 97)).padStart(2, "0");
  const bban = `${bank}${branch}${account}${ribKey}`;
  const check = String(98 - mod97(`${bban}152700`)).padStart(2, "0"); // F=15, R=27
  return `FR${check}${bban}`;
}

/** Vrai si l'IBAN est un leurre de démonstration (code banque fictif). */
export const isDemoDecoy = (iban: string) => iban.replace(/\s/g, "").toUpperCase().slice(4, 9) === DECOY_BANK_CODE;

"use client";

import { useState } from "react";
import { FileText, X } from "lucide-react";
import { FecError, MAX_BYTES, MAX_SUPPLIERS, parseFec } from "@/lib/fec";

/**
 * FEC DU CLIENT (facultatif) : lu DANS CE NAVIGATEUR. Seuls les noms des fournisseurs et leur numéro de compte
 * auxiliaire partent vers Sentinelle (jamais les montants ni les écritures). Le FEC ne contient pas d'IBAN.
 * Les fournisseurs seront sous surveillance dès que le client active son espace.
 */
export function FecSeedField() {
  const [seed, setSeed] = useState<{ name: string; auxNum?: string }[] | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});

  async function onFile(f: File | undefined) {
    setSeed(null);
    setFile(null);
    if (!f) return setState({});
    if (f.size > MAX_BYTES) return setState({ error: "Fichier trop lourd (20 Mo au plus)." });
    setState({ busy: true });
    try {
      const parsed = await parseFec(await f.text());
      const list = parsed.suppliers.slice(0, MAX_SUPPLIERS).map((s) => ({ name: s.name.slice(0, 200), ...(s.auxNum ? { auxNum: s.auxNum.slice(0, 40) } : {}) }));
      if (list.length === 0) return setState({ error: "Aucun fournisseur trouvé dans ce fichier (comptes 401)." });
      setSeed(list);
      setFile(f.name);
      setState({});
    } catch (e) {
      setState({ error: e instanceof FecError ? e.message : "Ce fichier n'a pas pu être lu. Vérifiez qu'il s'agit bien du FEC exporté par le logiciel comptable." });
    }
  }

  return (
    <div className="rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200">
      <p className="font-medium text-slate-700">Fournisseurs du client <span className="font-normal text-slate-500">(facultatif)</span></p>
      <p className="mt-0.5 text-xs text-slate-500">
        Joignez son FEC : il est lu sur votre ordinateur et seuls les noms des fournisseurs sont transmis, jamais les montants. Le client n&apos;aura rien à saisir.
      </p>
      {seed ? (
        <p className="mt-2 flex items-center gap-2 text-emerald-800">
          <FileText aria-hidden className="h-4 w-4" />
          <span><b>{seed.length} fournisseur{seed.length > 1 ? "s" : ""}</b> seront surveillés dès l&apos;activation ({file}).</span>
          <button type="button" onClick={() => onFile(undefined)} aria-label="Retirer le fichier" className="rounded p-1 text-slate-500 hover:bg-slate-100">
            <X aria-hidden className="h-4 w-4" />
          </button>
        </p>
      ) : (
        <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-50">
          <FileText aria-hidden className="h-4 w-4" /> {state.busy ? "Lecture du fichier…" : "Choisir le FEC (.txt, .csv)"}
          <input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      )}
      {state.error && <p role="alert" className="mt-1.5 text-xs text-red-700">{state.error}</p>}
      <input type="hidden" name="supplierSeed" value={seed ? JSON.stringify(seed) : ""} />
    </div>
  );
}

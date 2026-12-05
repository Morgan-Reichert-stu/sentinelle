"use client";

import { useState } from "react";
import { cn } from "@/components/ui";
import { emailSuggestion, ibanHint, phoneHint } from "@/lib/smart-fields";
import { Autocomplete } from "./autocomplete";
import { FieldHint } from "./hint";

type Base = { name: string; className?: string; placeholder?: string; required?: boolean; defaultValue?: string; id?: string };

/** IBAN : mise en forme par blocs de 4, pays, clé de contrôle, correction d'une inversion. */
export function IbanInput({ name, className, placeholder = "FR76 3000 4000 …", required, defaultValue = "", id }: Base) {
  const [v, setV] = useState(defaultValue);
  const hint = ibanHint(v);
  return (
    <div className="min-w-0">
      <input
        id={id}
        name={name}
        required={required}
        value={v}
        onChange={(e) => setV(e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trimEnd())}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className={cn(className, "font-mono tracking-wide", hint?.tone === "bad" && hint.formatted.replace(/\s/g, "").length >= 15 && "ring-1 ring-red-300")}
      />
      {hint && hint.formatted.replace(/\s/g, "").length >= 5 && (
        <FieldHint tone={hint.tone}>
          {hint.message}
          {hint.suggestion && (
            <>
              {" "}
              <button type="button" onClick={() => setV(hint.suggestion!)} className="font-semibold underline">
                Corriger en {hint.suggestion}
              </button>
            </>
          )}
        </FieldHint>
      )}
    </div>
  );
}

/** Téléphone : format français, type de ligne, alerte sur les numéros surtaxés. */
export function PhoneInput({ name, className, placeholder = "06 12 34 56 78", required, defaultValue = "", id }: Base) {
  const [v, setV] = useState(defaultValue);
  const hint = phoneHint(v);
  return (
    <div className="min-w-0">
      <input
        id={id}
        name={name}
        required={required}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => hint && hint.tone !== "bad" && hint.formatted.replace(/\D/g, "").length === 10 && setV(hint.formatted)}
        placeholder={placeholder}
        className={className}
      />
      {hint && <FieldHint tone={hint.tone}>{hint.type && <b>{hint.type} · </b>}{hint.message}</FieldHint>}
    </div>
  );
}

/** Mail : « Vouliez-vous dire … ? » sur une faute de frappe du domaine. */
export function EmailTypoHint({ value, onFix }: { value: string; onFix: (v: string) => void }) {
  const s = emailSuggestion(value);
  if (!s) return null;
  return (
    <FieldHint tone="warn">
      Vouliez-vous dire{" "}
      <button type="button" onClick={() => onFix(s)} className="font-semibold underline">{s}</button> ?
    </FieldHint>
  );
}

type Addr = { label: string; postcode: string; city: string };

/** Adresse : suggestions de la Base Adresse Nationale (IGN). */
export function AddressInput({ name, className, placeholder = "18 rue de la République, Lyon", required, defaultValue = "", id }: Base) {
  const [v, setV] = useState(defaultValue);
  const [checked, setChecked] = useState(false);
  return (
    <div className="min-w-0">
      <Autocomplete<Addr>
        source="address"
        value={v}
        onChange={(x) => { setV(x); setChecked(false); }}
        onPick={(a) => { setV(a.label); setChecked(true); }}
        itemKey={(a) => a.label}
        minLength={4}
        render={(a) => <span className="text-slate-800">{a.label}</span>}
        footer="Base Adresse Nationale · IGN"
        inputProps={{ id, name, required, placeholder, className }}
      />
      {checked && <FieldHint tone="ok">Adresse reconnue par la Base Adresse Nationale.</FieldHint>}
    </div>
  );
}

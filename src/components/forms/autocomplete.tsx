"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/components/ui";

/**
 * Champ avec suggestions (combobox accessible) : interroge `/api/lookup/<source>`,
 * flèches haut/bas pour choisir, Entrée pour valider, Échap pour fermer.
 */
export function Autocomplete<T>({
  source,
  value,
  onChange,
  onPick,
  render,
  itemKey,
  minLength = 3,
  inputProps,
  className,
  footer,
}: {
  source: "company" | "address" | "partner";
  value: string;
  onChange: (v: string) => void;
  onPick: (item: T) => void;
  render: (item: T) => ReactNode;
  itemKey: (item: T) => string;
  minLength?: number;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  className?: string;
  footer?: ReactNode;
}) {
  const [items, setItems] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const skipNext = useRef(false); // la valeur posée par un choix ne relance pas la recherche
  const listId = useId();

  useEffect(() => {
    const q = value.trim();
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    if (q.length < minLength) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/lookup/${source}?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = res.ok ? ((await res.json()) as T[]) : [];
        setItems(Array.isArray(data) ? data : []);
        setActive(0);
        setOpen(true);
      } catch {
        /* requête annulée ou réseau indisponible : on laisse la saisie libre */
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value, source, minLength]);

  const pick = (item: T) => {
    skipNext.current = true;
    onPick(item);
    setOpen(false);
    setItems([]);
  };
  const show = open && value.trim().length >= minLength && items.length > 0;

  return (
    <div className={cn("relative", className)}>
      <input
        {...inputProps}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          if (e.target.value.trim().length < minLength) setOpen(false);
        }}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!show) return inputProps?.onKeyDown?.(e);
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + items.length) % items.length); }
          else if (e.key === "Enter") { e.preventDefault(); pick(items[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
        className={cn("w-full", inputProps?.className)}
      />
      {loading && <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />}
      {/* Nombre de suggestions annoncé par les lecteurs d'écran (WCAG 4.1.3, RGAA 7.5) : région toujours présente, texte changeant. */}
      <p role="status" className="sr-only">
        {show ? `${items.length} suggestion${items.length > 1 ? "s" : ""} disponible${items.length > 1 ? "s" : ""}, flèches haut et bas pour choisir.` : ""}
      </p>
      {show && (
        <div className="pop absolute inset-x-0 top-full z-30 mt-1.5 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200">
        <ul id={listId} role="listbox" aria-label="Suggestions" className="max-h-80 overflow-y-auto">
          {items.map((item, i) => (
            <li
              key={itemKey(item)}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(item); }}
              onMouseEnter={() => setActive(i)}
              className={cn("cursor-pointer rounded-xl px-3 py-2.5 text-sm", i === active ? "bg-brand-50" : "")}
            >
              {render(item)}
            </li>
          ))}
        </ul>
          {footer && <p className="px-3 pb-1 pt-2 text-xs text-slate-600">{footer}</p>}
        </div>
      )}
    </div>
  );
}

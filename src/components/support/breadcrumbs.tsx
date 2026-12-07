"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { scrub, scrubPath } from "@/core/support/scrub";

/**
 * FIL D'ACTIONS ANONYME pour « Signaler un problème » (aucune interface).
 * Garde en mémoire, dans l'onglet seulement, les 40 derniers événements : changements de page, clics (rôle,
 * balise, nom accessible tronqué à 60 caractères — JAMAIS la valeur d'un champ), envois de formulaire (id du
 * formulaire), erreurs (message et première ligne de pile), requêtes en échec (méthode, chemin sans paramètres,
 * statut). Tout est nettoyé (mails, IBAN, téléphones, 6 chiffres et plus, UUID) avant d'être gardé.
 * Rien n'est envoyé tant que la personne ne clique pas sur « Envoyer ».
 */
export type Crumb = { t: number; type: "route" | "click" | "submit" | "error" | "fetch"; msg: string };

const MAX = 40;
const buffer: Crumb[] = [];
const start = typeof performance !== "undefined" ? performance.now() : 0;
let installed = 0;

export function addCrumb(type: Crumb["type"], msg: string) {
  const t = Math.max(0, Math.round((typeof performance !== "undefined" ? performance.now() : 0) - start));
  buffer.push({ t, type, msg: scrub(msg, 300) });
  if (buffer.length > MAX) buffer.splice(0, buffer.length - MAX);
}

/** Copie du fil (les 40 derniers événements, anonymisés). */
export function getBreadcrumbs(): Crumb[] {
  return buffer.slice();
}

function accessibleName(el: Element): string {
  const aria = el.getAttribute("aria-label");
  if (aria) return aria;
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    const txt = labelledby.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
    if (txt.trim()) return txt;
  }
  const tag = el.tagName.toLowerCase();
  // Champs de saisie : jamais la valeur, seulement l'étiquette associée
  if (tag === "input" || tag === "textarea" || tag === "select") {
    const id = el.getAttribute("id");
    const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent : null;
    return label ?? el.getAttribute("placeholder") ?? el.getAttribute("type") ?? tag;
  }
  if (tag === "img") return el.getAttribute("alt") ?? "";
  return el.getAttribute("title") ?? el.textContent ?? "";
}

function describeClick(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const el = target.closest("button, a, [role], input, select, textarea, summary, label") ?? target;
  const role = el.getAttribute("role") ?? "";
  const tag = el.tagName.toLowerCase();
  const name = accessibleName(el).replace(/\s+/g, " ").trim().slice(0, 60);
  return `${tag}${role ? `[${role}]` : ""}${name ? ` « ${name} »` : ""}`;
}

function firstStackLine(stack: string | undefined): string {
  return (stack ?? "").split("\n").find((l) => l.trim().startsWith("at ") || l.includes("@"))?.trim().slice(0, 200) ?? "";
}

function install() {
  const onClick = (e: MouseEvent) => {
    const d = describeClick(e.target);
    if (d) addCrumb("click", d);
  };
  const onSubmit = (e: SubmitEvent) => {
    const form = e.target instanceof HTMLFormElement ? e.target : null;
    addCrumb("submit", `formulaire ${form?.id ? `#${form.id}` : "(sans id)"}`);
  };
  const onError = (e: ErrorEvent) => addCrumb("error", `${e.message} ${firstStackLine(e.error?.stack)}`);
  const onRejection = (e: PromiseRejectionEvent) => {
    const r = e.reason;
    addCrumb("error", r instanceof Error ? `${r.message} ${firstStackLine(r.stack)}` : `Promesse rejetée : ${String(r).slice(0, 120)}`);
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    try {
      const first = args[0];
      const msg = first instanceof Error ? `${first.message} ${firstStackLine(first.stack)}` : args.map((a) => (typeof a === "string" ? a : a instanceof Error ? a.message : "")).join(" ");
      addCrumb("error", `console.error : ${msg.slice(0, 250)}`);
    } catch {
      /* jamais bloquant */
    }
    origError.apply(console, args);
  };

  const origFetch = window.fetch;
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    let path = "";
    try {
      const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
      path = url.origin === window.location.origin ? url.pathname : `${url.host}${url.pathname}`;
    } catch {
      path = "(adresse illisible)";
    }
    try {
      const res = await origFetch(input, init);
      if (!res.ok) addCrumb("fetch", `${method} ${scrubPath(path)} → ${res.status}`);
      return res;
    } catch (err) {
      addCrumb("fetch", `${method} ${scrubPath(path)} → échec réseau`);
      throw err;
    }
  };

  document.addEventListener("click", onClick, { capture: true });
  document.addEventListener("submit", onSubmit, { capture: true });
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    document.removeEventListener("click", onClick, { capture: true });
    document.removeEventListener("submit", onSubmit, { capture: true });
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
    console.error = origError;
    window.fetch = origFetch;
  };
}

/** À monter une fois dans la mise en page (console, site). Ne rend rien. */
export function BreadcrumbRecorder() {
  const pathname = usePathname();

  useEffect(() => {
    installed += 1;
    if (installed > 1) return () => void (installed -= 1);
    const uninstall = install();
    return () => {
      installed -= 1;
      uninstall();
    };
  }, []);

  useEffect(() => {
    if (pathname) addCrumb("route", `page ${scrubPath(pathname)}`);
  }, [pathname]);

  return null;
}

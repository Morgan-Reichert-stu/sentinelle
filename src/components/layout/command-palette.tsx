"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Inbox, LayoutDashboard, MonitorPlay, Search, Settings, ShieldAlert, Users } from "lucide-react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@/components/ui/command";

export type PaletteData = {
  partners: { id: string; name: string; kind: string }[];
  alerts: { id: string; title: string }[];
};

const PAGES = [
  { label: "Accueil", href: "/", icon: LayoutDashboard },
  { label: "À traiter", href: "/a-traiter", icon: Inbox },
  { label: "Partenaires", href: "/partenaires", icon: Users },
  { label: "Annuaire des entreprises", href: "/annuaire", icon: Building2 },
  { label: "Mon entreprise", href: "/reseau", icon: Building2 },
  { label: "Certification", href: "/reseau/certification", icon: Building2 },
  { label: "Réglages", href: "/settings", icon: Settings },
  { label: "API et intégrations", href: "/settings/api", icon: Settings },
  { label: "Bureau simulé", href: "/demo", icon: MonitorPlay },
];

/** Recherche globale ⌘K / Ctrl+K : pages, partenaires, alertes. */
export function CommandPalette({ data }: { data: PaletteData }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Rechercher"
        className="flex h-11 w-11 shrink-0 items-center justify-center gap-3 rounded-full bg-surface-2 text-left text-[15px] text-muted-foreground transition hover:bg-white hover:shadow-soft sm:w-full sm:max-w-2xl sm:justify-start sm:px-5"
      >
        <Search className="size-5 shrink-0" />
        <span className="hidden flex-1 truncate sm:inline">Rechercher une alerte, un partenaire, une page…</span>
        <kbd className="hidden rounded-md border bg-white px-1.5 py-0.5 font-mono text-xs text-muted-foreground sm:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Recherche" description="Rechercher dans Sentinelle">
        <Command>
        <CommandInput placeholder="Tapez pour rechercher…" />
        <CommandList>
          <CommandEmpty>Aucun résultat.</CommandEmpty>
          {data.alerts.length > 0 && (
            <CommandGroup heading="À traiter">
              {data.alerts.map((a) => (
                <CommandItem key={a.id} value={`alerte ${a.title}`} onSelect={() => go(`/a-traiter?item=alert:${a.id}`)}>
                  <ShieldAlert className="text-red-600" /> {a.title}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandGroup heading="Pages">
            {PAGES.map(({ label, href, icon: Icon }) => (
              <CommandItem key={href} value={`page ${label}`} onSelect={() => go(href)}>
                <Icon /> {label}
                {href === "/a-traiter" && <CommandShortcut>Priorité</CommandShortcut>}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Partenaires">
            {data.partners.map((p) => (
              <CommandItem key={p.id} value={`partenaire ${p.name}`} onSelect={() => go(`/partenaires?id=${p.id}`)}>
                <Users /> {p.name}
                <CommandShortcut>{p.kind === "supplier" ? "Fournisseur" : "Client"}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

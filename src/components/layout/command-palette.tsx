"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command as CommandPrimitive } from "cmdk";
import { ArrowLeft, Building2, Inbox, LayoutDashboard, MonitorPlay, Search, Settings, ShieldAlert, Users } from "lucide-react";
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
  { label: "Protection · base de menaces", href: "/protection", icon: ShieldAlert },
  { label: "Domaines surveillés", href: "/protection/domaines", icon: ShieldAlert },
  { label: "Formations", href: "/protection/formations", icon: ShieldAlert },
  { label: "Indicateurs", href: "/protection/indicateurs", icon: ShieldAlert },
  { label: "Badge pour mon site", href: "/reseau/badge", icon: Building2 },
  { label: "Réglages", href: "/settings", icon: Settings },
  { label: "Équipe et rôles", href: "/settings/equipe", icon: Users },
  { label: "Règles de détection", href: "/rules", icon: Settings },
  { label: "API et intégrations", href: "/settings/api", icon: Settings },
  { label: "Bureau simulé", href: "/demo", icon: MonitorPlay },
  { label: "J'ai payé un fraudeur (procédure d'urgence)", href: "/urgence", icon: ShieldAlert },
];

/** Recherche par texte (insensible aux accents et à la casse), plutôt que par lettres éparses. */
const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const textFilter = (value: string, search: string) => (norm(value).includes(norm(search.trim())) ? 1 : 0);

/** Recherche globale ⌘K / Ctrl+K : pages, partenaires, alertes. */
export function CommandPalette({ data }: { data: PaletteData }) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const router = useRouter();

  // Sur téléphone : la recherche prend toute la barre du haut, résultats en dessous
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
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
      {mobile ? (
        open && (
          <div className="fixed inset-0 z-50 flex flex-col bg-background animate-in fade-in-0 duration-150" role="dialog" aria-modal="true" aria-label="Recherche">
            <Command className="flex h-full flex-col bg-transparent" loop filter={textFilter}>
              {/* Barre de recherche : remplace tout l'en-tête */}
              <div className="flex shrink-0 items-center gap-2 border-b px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] shadow-sm">
                <button type="button" onClick={() => setOpen(false)} aria-label="Fermer la recherche" className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-surface-2">
                  <ArrowLeft className="size-5" />
                </button>
                <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-surface-2 px-4">
                  <Search className="size-4 shrink-0 text-muted-foreground" />
                  <CommandPrimitive.Input autoFocus placeholder="Alerte, partenaire, page…" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" />
                </div>
              </div>
              {/* Résultats déroulés en dessous, sur toute la hauteur */}
              <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-top-2 duration-200 [&_[data-slot=command-list]]:max-h-none [&_[cmdk-item]]:py-3 [&_[cmdk-item]]:text-[15px]">
                  <CommandList>
                    <CommandEmpty>Aucun résultat.</CommandEmpty>
                    {data.alerts.length > 0 && (
                      <CommandGroup heading="À traiter">
                        {data.alerts.map((a) => (
                          <CommandItem key={a.id} value={a.title} onSelect={() => go(`/a-traiter?item=alert:${a.id}`)}>
                            <ShieldAlert className="text-red-600" /> {a.title}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    )}
                    <CommandGroup heading="Pages">
                      {PAGES.map(({ label, href, icon: Icon }) => (
                        <CommandItem key={href} value={label} onSelect={() => go(href)}>
                          <Icon /> {label}
                          {href === "/a-traiter" && <CommandShortcut>Priorité</CommandShortcut>}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                    <CommandSeparator />
                    <CommandGroup heading="Partenaires">
                      {data.partners.map((p) => (
                        <CommandItem key={p.id} value={`${p.name} ${p.kind === "supplier" ? "fournisseur" : "client"}`} onSelect={() => go(`/partenaires?id=${p.id}`)}>
                          <Users /> {p.name}
                          <CommandShortcut>{p.kind === "supplier" ? "Fournisseur" : "Client"}</CommandShortcut>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
              </div>
            </Command>
          </div>
        )
      ) : (
        <CommandDialog open={open} onOpenChange={setOpen} title="Recherche" description="Rechercher dans Sentinelle" className="top-[12vh] w-[calc(100%-2rem)] max-w-2xl sm:max-w-2xl rounded-2xl! [&_[data-slot=command-list]]:max-h-[min(60vh,32rem)] [&_[data-slot=command-input-wrapper]]:p-2 [&_[data-slot=command-input-wrapper]>*]:h-12! [&_[data-slot=command-input-wrapper]>*]:rounded-xl! [&_[data-slot=command-input]]:text-base [&_[cmdk-group-heading]]:text-[13px] [&_[cmdk-item]]:gap-3 [&_[cmdk-item]]:rounded-xl [&_[cmdk-item]]:px-3 [&_[cmdk-item]]:py-2.5 [&_[cmdk-item]]:text-[15px] [&_[cmdk-item]_svg]:size-[18px]">
          <Command filter={textFilter}>
          <CommandInput placeholder="Tapez pour rechercher…" />
          <CommandList>
            <CommandEmpty>Aucun résultat.</CommandEmpty>
            {data.alerts.length > 0 && (
              <CommandGroup heading="À traiter">
                {data.alerts.map((a) => (
                  <CommandItem key={a.id} value={a.title} onSelect={() => go(`/a-traiter?item=alert:${a.id}`)}>
                    <ShieldAlert className="text-red-600" /> {a.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            <CommandGroup heading="Pages">
              {PAGES.map(({ label, href, icon: Icon }) => (
                <CommandItem key={href} value={label} onSelect={() => go(href)}>
                  <Icon /> {label}
                  {href === "/a-traiter" && <CommandShortcut>Priorité</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Partenaires">
              {data.partners.map((p) => (
                <CommandItem key={p.id} value={`${p.name} ${p.kind === "supplier" ? "fournisseur" : "client"}`} onSelect={() => go(`/partenaires?id=${p.id}`)}>
                  <Users /> {p.name}
                  <CommandShortcut>{p.kind === "supplier" ? "Fournisseur" : "Client"}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          </Command>
        </CommandDialog>
      )}
    </>
  );
}

import type { ComponentProps, ReactNode } from "react";
import { Button as UiButton } from "./button";
import { Input as UiInput } from "./input";
import { cn } from "@/lib/utils";

/**
 * KIT D'INTERFACE SENTINELLE — façade au-dessus de shadcn/ui.
 * Les pages importent d'ici ; les primitives accessibles (focus, clavier,
 * ARIA) viennent de shadcn/ui (Base UI). Un seul endroit pour le style.
 */
export { cn };

const BUTTON_VARIANT = { primary: "default", secondary: "outline", ghost: "ghost", danger: "destructive" } as const;

export function Button({
  variant = "primary",
  className,
  ...props
}: Omit<ComponentProps<typeof UiButton>, "variant"> & { variant?: keyof typeof BUTTON_VARIANT }) {
  return (
    <UiButton
      variant={BUTTON_VARIANT[variant]}
      className={cn(
        "h-10 rounded-full px-5 text-sm",
        variant === "primary" && "shadow-soft hover:bg-brand-700",
        variant === "danger" && "bg-red-600 text-white hover:bg-red-700",
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: ComponentProps<typeof UiInput>) {
  return <UiInput className={cn("h-10 rounded-xl bg-white px-3.5 text-sm shadow-none", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-xl border border-input bg-white px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-foreground">
      {children}
    </label>
  );
}

export function Field({ label, name, children, hint }: { label: string; name: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border bg-card text-card-foreground", className)} {...props} />;
}

/** Section titrée : la brique de base des pages (remplace les « cartes dans des cartes »). */
export function Section({
  title,
  description,
  icon,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5", className)}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            {icon && <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>}
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function CardHeader({ icon, title, action }: { icon?: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-5 pb-2 pt-5">
      <div className="flex items-center gap-2 text-sm font-semibold">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        {title}
      </div>
      {action}
    </div>
  );
}

export type Tone = "slate" | "green" | "amber" | "red" | "blue" | "violet" | "pink" | "teal" | "orange";

const TONES: Record<Tone, { badge: string; avatar: string }> = {
  slate: { badge: "text-slate-700 bg-slate-100 ring-slate-200", avatar: "bg-slate-100 text-slate-700" },
  green: { badge: "text-emerald-700 bg-emerald-50 ring-emerald-200", avatar: "bg-emerald-100 text-emerald-800" },
  amber: { badge: "text-amber-800 bg-amber-50 ring-amber-200", avatar: "bg-amber-100 text-amber-800" },
  red: { badge: "text-red-700 bg-red-50 ring-red-200", avatar: "bg-red-100 text-red-800" },
  blue: { badge: "text-brand-700 bg-brand-50 ring-brand-200", avatar: "bg-brand-100 text-brand-800" },
  violet: { badge: "text-violet-700 bg-violet-50 ring-violet-200", avatar: "bg-violet-100 text-violet-800" },
  pink: { badge: "text-pink-700 bg-pink-50 ring-pink-200", avatar: "bg-pink-100 text-pink-800" },
  teal: { badge: "text-teal-700 bg-teal-50 ring-teal-200", avatar: "bg-teal-100 text-teal-800" },
  orange: { badge: "text-orange-700 bg-orange-50 ring-orange-200", avatar: "bg-orange-100 text-orange-800" },
};

/** Badge en pilule : la couleur porte un SENS (voir le système de design). */
export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", TONES[tone].badge)}>
      {children}
    </span>
  );
}

const AVATAR_TONES: Tone[] = ["violet", "orange", "teal", "pink", "blue", "amber", "green"];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Avatar à initiales ; couleur stable déduite du nom. */
export function Avatar({ name, size = "md", tone }: { name: string; size?: "sm" | "md" | "lg"; tone?: Tone }) {
  const t = tone ?? AVATAR_TONES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  const sizes = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-11 text-sm" }[size];
  return (
    <div className={cn("flex shrink-0 select-none items-center justify-center rounded-full font-semibold", sizes, TONES[t].avatar)} aria-hidden>
      {initials(name)}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
      {message}
    </p>
  );
}

/** En-tête de page unique : titre, description, action principale à droite. */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      {icon && <div className="mb-4 rounded-2xl bg-brand-50 p-3.5 text-brand-600">{icon}</div>}
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

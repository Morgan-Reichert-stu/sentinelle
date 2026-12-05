import type { ComponentProps, ReactNode } from "react";

/** Composants d'interface de base, partagés par tous les modules. */

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  const styles = {
    primary: "bg-brand-600 text-white hover:bg-brand-700 hover:shadow-soft",
    secondary: "bg-white text-brand-700 ring-1 ring-slate-300 hover:bg-brand-50",
    ghost: "text-slate-600 hover:bg-slate-100",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        styles,
        className,
      )}
      {...props}
    />
  );
}

const fieldBase =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldBase, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(fieldBase, className)} {...props} />;
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
      {children}
    </label>
  );
}

export function Field({ label, name, children }: { label: string; name: string; children: ReactNode }) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      {children}
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-slate-200/80 bg-white", className)} {...props} />;
}

export function CardHeader({ icon, title, action }: { icon?: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-5 pb-2 pt-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        {icon && <span className="text-slate-400">{icon}</span>}
        {title}
      </div>
      {action}
    </div>
  );
}

export type Tone = "slate" | "green" | "amber" | "red" | "blue" | "violet" | "pink" | "teal" | "orange";

const TONES: Record<Tone, { badge: string; avatar: string }> = {
  slate: { badge: "text-slate-600 ring-slate-300 bg-slate-50", avatar: "bg-slate-100 text-slate-600" },
  green: { badge: "text-emerald-600 ring-emerald-300 bg-emerald-50/60", avatar: "bg-emerald-100 text-emerald-700" },
  amber: { badge: "text-amber-700 ring-amber-300 bg-amber-50/60", avatar: "bg-amber-100 text-amber-700" },
  red: { badge: "text-red-600 ring-red-300 bg-red-50/60", avatar: "bg-red-100 text-red-700" },
  blue: { badge: "text-brand-600 ring-brand-300 bg-brand-50/60", avatar: "bg-brand-100 text-brand-700" },
  violet: { badge: "text-violet-600 ring-violet-300 bg-violet-50/60", avatar: "bg-violet-100 text-violet-700" },
  pink: { badge: "text-pink-600 ring-pink-300 bg-pink-50/60", avatar: "bg-pink-100 text-pink-700" },
  teal: { badge: "text-teal-600 ring-teal-300 bg-teal-50/60", avatar: "bg-teal-100 text-teal-700" },
  orange: { badge: "text-orange-600 ring-orange-300 bg-orange-50/60", avatar: "bg-orange-100 text-orange-700" },
};

/** Badge en pilule, contour coloré (style maquette). */
export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset", TONES[tone].badge)}>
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
  const sizes = { sm: "h-7 w-7 text-[10px]", md: "h-9 w-9 text-xs", lg: "h-11 w-11 text-sm" }[size];
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold", sizes, TONES[t].avatar)}>
      {initials(name)}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{message}</p>;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
      {icon && <div className="mb-4 rounded-2xl bg-brand-50 p-3.5 text-brand-600">{icon}</div>}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </Card>
  );
}

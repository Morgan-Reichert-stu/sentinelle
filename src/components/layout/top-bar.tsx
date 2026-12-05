import { Search, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui";
import { Logo } from "@/components/logo";
import { logout } from "@/app/(auth)/actions";
import { AccountSwitcher } from "@/components/demo/account-switcher";

export function TopBar({ name, orgName, roleLabel, protectedOk, email }: { name: string; orgName: string; roleLabel: string; protectedOk: boolean; email: string }) {
  return (
    <header className="flex h-16 items-center gap-4 px-4">
      <div className="w-[15.5rem] shrink-0 pl-2">
        <Logo />
      </div>
      <form action="/search" className="flex h-12 max-w-3xl flex-1 items-center gap-3 rounded-full bg-surface-2 px-5 transition focus-within:bg-white focus-within:shadow-float">
        <Search className="h-5 w-5 text-slate-500" />
        <input
          name="q"
          placeholder="Rechercher une alerte, un fournisseur, un domaine, un IBAN…"
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-slate-500"
        />
      </form>
      <div className="ml-auto flex items-center gap-3">
        <AccountSwitcher currentEmail={email} />
        <span
          className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium md:flex ${
            protectedOk ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          {protectedOk ? "Protégé" : "À vérifier"}
        </span>
        <div className="hidden text-right text-xs leading-tight sm:block">
          <p className="font-semibold text-slate-700">{orgName}</p>
          <p className="text-slate-500">{roleLabel}</p>
        </div>
        <form action={logout} title={`${name} — se déconnecter`}>
          <button type="submit" className="rounded-full ring-2 ring-transparent transition hover:ring-brand-200">
            <Avatar name={name} />
          </button>
        </form>
      </div>
    </header>
  );
}

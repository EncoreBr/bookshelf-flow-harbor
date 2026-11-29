import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabBar } from "./reading-ui";

export function AppShell({ children, active = "Início" }: { children: ReactNode; active?: string }) {
  const navigate = useNavigate();
  return <div className="mx-auto min-h-dvh w-full max-w-[720px] bg-paper text-ink">
    <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link to="/" className="ui-control flex min-h-11 items-center gap-3 rounded-md no-underline">
        <svg width="28" height="28" viewBox="0 0 1024 1024" aria-hidden="true" className="shrink-0">
          <rect width="1024" height="1024" rx="224" className="fill-brand" />
          <path d="M300 232H380A80 135 0 0 1 380 502A80 145 0 0 1 380 792H300Z" className="fill-[var(--cover-spine)]" />
          <path d="M396 232H579A135 135 0 0 1 579 502H589A145 145 0 0 1 589 792H396A80 145 0 0 0 396 502A80 135 0 0 0 396 232Z" className="fill-on-brand" />
        </svg><span className="font-display text-xl font-semibold">BookShelf</span>
      </Link>
      <Button variant="ghost" size="icon" asChild><Link to="/explorar" search={{ q: "", nivel: null, maxMinutos: null, tema: null }} aria-label="Buscar"><Search /></Link></Button>
    </header>
    <main className="px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 sm:px-8">{children}</main>
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[720px] bg-surface pb-[env(safe-area-inset-bottom)]">
      <TabBar active={active} onChange={tab => {
        const to = tab === "Explorar" ? "/explorar" : tab === "Estante" ? "/estante" : tab === "Perfil" ? "/perfil" : "/";
        void navigate(tab === "Explorar" ? { to, search: { q: "", nivel: null, maxMinutos: null, tema: null } } : { to });
      }} />
    </div>
  </div>;
}
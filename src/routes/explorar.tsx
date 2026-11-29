import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/explorar")({
  head: () => pageHead("Explorar", "Explore os clássicos em domínio público do BookShelf."),
  component: () => <AppShell active="Explorar"><h1 className="font-display text-2xl font-semibold">Explorar</h1></AppShell>,
});
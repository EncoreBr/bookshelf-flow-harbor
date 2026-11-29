import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/estante")({
  head: () => pageHead("Estante", "Sua estante de clássicos no BookShelf."),
  component: () => <AppShell active="Estante"><h1 className="font-display text-2xl font-semibold">Estante</h1></AppShell>,
});
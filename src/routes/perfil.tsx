import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/perfil")({
  head: () => pageHead("Perfil", "Seu perfil de leitura no BookShelf."),
  component: () => <AppShell active="Perfil"><h1 className="font-display text-2xl font-semibold">Perfil</h1></AppShell>,
});
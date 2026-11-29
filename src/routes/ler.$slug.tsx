import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/ler/$slug")({
  head: () => pageHead("Leitor", "O leitor de clássicos do BookShelf estará disponível em breve."),
  component: ReaderPage,
});

function ReaderPage() {
  return <AppShell><h1 className="font-display text-2xl font-semibold">Leitor em breve</h1></AppShell>;
}

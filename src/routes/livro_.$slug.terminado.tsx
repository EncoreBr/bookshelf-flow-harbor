import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogError, CatalogNotFound, HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { Button } from "@/components/ui/button";
import { useReadingTime, useReadingSession } from "@/hooks/use-reading-data";
import { livroOptions } from "@/lib/supabase";
import { readerBookOptions } from "@/lib/supabase";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/livro_/$slug/terminado")({
  loader: async ({ context, params }) => {
    const [book] = await Promise.all([context.queryClient.ensureQueryData(livroOptions(params.slug)), context.queryClient.ensureQueryData(readerBookOptions(params.slug))]);
    if (!book) throw notFound();
    return { title: book.titulo };
  },
  head: ({ loaderData }) => pageHead(loaderData ? `Você terminou ${loaderData.title}` : "Leitura concluída", "Celebre sua leitura de um clássico em domínio público no BookShelf."),
  pendingComponent: HomeSkeleton, errorComponent: CatalogError, notFoundComponent: CatalogNotFound,
  component: FinishedPage,
});
function FinishedPage() {
  const { slug } = Route.useParams();
  const { data: book } = useSuspenseQuery(livroOptions(slug));
  const { data: reader } = useSuspenseQuery(readerBookOptions(slug));
  const time = useReadingTime(book?.id ?? 0);
  const auth = useReadingSession();
  if (!book) return <CatalogNotFound />;
  const index = reader?.contos.findIndex(story => story.id === book.id) ?? -1;
  const next = index >= 0 ? reader?.contos[index + 1] : undefined;
  const seconds = Math.round(time.data ?? 0);
  const duration = seconds >= 3600 ? `${Math.floor(seconds / 3600)} h ${Math.floor(seconds % 3600 / 60)} min` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
  return <AppShell><section className="space-y-5 py-10">
    <h1 className="break-words font-display text-2xl font-semibold">Você terminou {book.titulo}</h1>
    <p className="text-sm text-ink-muted">{book.autores}</p>
    {!auth.ready || (auth.session && time.isPending) ? <div role="status" aria-label="Carregando tempo de leitura" className="h-5 w-40 rounded-sm bg-line motion-safe:animate-pulse" /> : time.isError ? <div role="alert"><p className="text-sm text-ink-muted">Não conseguimos carregar seu tempo de leitura.</p><Button variant="ghost" onClick={() => void time.refetch()}>Tentar de novo</Button></div> : <p className="text-sm text-ink-muted">{auth.session ? `Tempo total lido: ${duration}` : "Tempo total lido indisponível sem sessão."}</p>}
    <div className="flex flex-wrap gap-3"><Button variant="primary" asChild><Link to="/">Voltar ao início</Link></Button>{next && <Button variant="secondary" asChild><Link to="/ler/$slug" params={{ slug: next.slug }}>Próximo conto</Link></Button>}</div>
  </section></AppShell>;
}
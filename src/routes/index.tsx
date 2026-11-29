import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookCover, LevelBadge } from "@/components/bookshelf/reading-ui";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogEmpty, CatalogError, CatalogNotFound, HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { useVitrine, useTrilhas, vitrineOptions, trilhasOptions } from "@/lib/supabase";
import { STARTER_FILTERS, SHORT_READS_FILTERS, trailCountLabel, diverseShelf } from "@/lib/catalog-rules";
import { useShelf } from "@/hooks/use-shelf";
import { pageHead } from "@/lib/page-head";
import { ContinueReading } from "@/components/bookshelf/continue-reading";
import { SavePlacePrompt } from "@/components/bookshelf/save-place-prompt";
import { PersonalRows } from "@/components/bookshelf/personal-rows";

export const Route = createFileRoute("/")({
  head: () => pageHead("Início", "Encontre leituras curtas e trilhas de clássicos em domínio público, no seu ritmo."),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(vitrineOptions(STARTER_FILTERS)),
      context.queryClient.ensureQueryData(vitrineOptions(SHORT_READS_FILTERS)),
      context.queryClient.ensureQueryData(trilhasOptions()),
    ]);
  },
  pendingMs: 0, pendingMinMs: 150,
  pendingComponent: HomeSkeleton, errorComponent: CatalogError, notFoundComponent: CatalogNotFound,
  component: HomePage,
});

function HomePage() {
  const { data: starters } = useVitrine(STARTER_FILTERS);
  const { data: allShort } = useVitrine(SHORT_READS_FILTERS);
  const shelf = useShelf();
  const books = diverseShelf(allShort, new Set((shelf.data ?? []).filter(b => b.estado !== "quero_ler").map(b => b.livro_id)));
  const { data: trails } = useTrilhas();
  const starter = starters[0];
  return <AppShell><SavePlacePrompt /><div className="space-y-9">
    <ContinueReading fallback={<section aria-labelledby="starter-heading">
      <h1 id="starter-heading" className="mb-5 font-display text-2xl font-semibold">Comece por aqui</h1>
      {starter ? <article className="rounded-card border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-4 sm:gap-6">
          <BookCover title={starter.titulo} author={starter.autores ?? ""} variant={starter.capa_variante ?? "brand"} className="w-[108px] sm:w-[120px]" />
          <div className="min-w-0 flex-1 space-y-3">
            <h2 className="break-words font-display text-xl font-semibold leading-snug">{starter.titulo}</h2>
            <p className="text-[13px] text-ink-muted">{starter.autores}</p>
            {starter.colecao_titulo && <p className="text-[13px] text-ink-muted">de {starter.colecao_titulo}</p>}
            {(starter.nivel_linguagem === 1 || starter.nivel_linguagem === 2 || starter.nivel_linguagem === 3) && <LevelBadge level={starter.nivel_linguagem} />}
            <p className="text-[13px] text-ink-muted">≈ {starter.minutos_leitura ?? "—"} min · sem cadastro</p>
          </div>
        </div>
        <Button variant="primary" className="mt-5 w-full sm:w-auto" asChild><Link to="/livro/$slug" params={{ slug: starter.slug }}><BookOpen aria-hidden="true" />Ler agora</Link></Button>
      </article> : <CatalogEmpty />}
    </section>} />
    <section aria-labelledby="short-heading">
      <h2 id="short-heading" className="mb-5 font-display text-xl font-semibold leading-snug">Leituras curtas · até 15 minutos</h2>
      {books.length ? <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 pt-1">
        {books.map(book => <li key={book.id} className="w-[108px] shrink-0 snap-start">
          <Link to="/livro/$slug" params={{ slug: book.slug }} className="ui-control flex min-h-11 text-sm text-ink h-auto min-w-0 w-full flex-col items-start justify-start gap-3 whitespace-normal rounded-cover p-0 text-left font-normal no-underline hover:bg-transparent">
              <BookCover title={book.titulo} author={book.autores ?? ""} variant={book.capa_variante ?? "brand"} className="h-[150px] w-[108px]" />
              <span className="w-full break-words text-sm font-semibold leading-snug">{book.titulo}</span>
              <span className="w-full break-words text-[13px] leading-snug text-ink-muted">{book.autores}</span>
              {book.colecao_titulo && <span className="w-full break-words text-[13px] leading-snug text-ink-muted">de {book.colecao_titulo}</span>}
            </Link>
        </li>)}
      </ul> : <CatalogEmpty />}
    </section>
    <PersonalRows />
    {trails.length > 0 && <section aria-labelledby="trails-heading">
      <h2 id="trails-heading" className="mb-5 font-display text-xl font-semibold">Por onde começar</h2>
      <ul className="space-y-4">{trails.map(trail => <li key={trail.id}>
        <Link to="/trilha/$slug" params={{ slug: trail.slug }} className="ui-control block rounded-card border border-line bg-surface p-5 text-left no-underline hover:border-line-strong">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="min-w-0 flex-1 space-y-2">
              <h3 className="break-words font-display text-lg font-semibold">{trail.titulo}</h3>
              {trail.descricao && <p className="text-sm leading-relaxed text-ink-muted">{trail.descricao}</p>}
            </div>
            <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:flex-col sm:items-end">
              <div className="flex gap-[6px]">{trail.livros.slice(0, 3).map(book => <BookCover key={book.id} title={book.titulo} author={book.autores ?? ""} variant={book.capa_variante ?? "brand"} size="custom" className="h-14 w-10" />)}</div>
              <p className="flex shrink-0 items-center gap-2 text-[13px] text-ink-muted">{trailCountLabel(trail.livros)}<ArrowRight aria-hidden="true" className="size-4" /></p>
            </div>
          </div>
        </Link>
      </li>)}</ul>
    </section>}
  </div></AppShell>;
}

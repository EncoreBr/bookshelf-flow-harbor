import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogError, CatalogNotFound, HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { BookCard, Chip } from "@/components/bookshelf/reading-ui";
import { Button } from "@/components/ui/button";
import { categoriasOptions, explorarOptions } from "@/lib/supabase";
import { EXPLORE_PAGE_SIZE, parseExploreSearch, type ExploreFilters } from "@/lib/catalog-rules";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/explorar")({
  validateSearch: parseExploreSearch,
  loaderDeps: ({ search }) => ({ q: search.q, nivel: search.nivel, maxMinutos: search.maxMinutos, tema: search.tema }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(explorarOptions(deps)),
      context.queryClient.ensureQueryData(categoriasOptions()),
    ]);
  },
  head: () => pageHead("Explorar", "Busque clássicos por título, autor ou tema e encontre uma leitura no seu ritmo."),
  pendingMs: 1000, pendingMinMs: 300,
  pendingComponent: () => <HomeSkeleton active="Explorar" />,
  errorComponent: () => <CatalogError active="Explorar" />,
  notFoundComponent: CatalogNotFound,
  component: ExplorePage,
});

const durations = [{ label: "Até 15 min", value: 15 }, { label: "Até 1 h", value: 60 }, { label: "Até 3 h", value: 180 }, { label: "Qualquer", value: null }] as const;
const levels = [{ label: "Leitura fluida", value: 1 }, { label: "Leitura atenta", value: 2 }, { label: "Leitura densa", value: 3 }] as const;

function ExplorePage() {
  const filters = Route.useSearch();
  const navigate = useNavigate();
  const { data: books } = useSuspenseQuery(explorarOptions(filters));
  const { data: categories } = useSuspenseQuery(categoriasOptions());
  const [query, setQuery] = useState(filters.q);
  const [visible, setVisible] = useState(EXPLORE_PAGE_SIZE);

  useEffect(() => setQuery(filters.q), [filters.q]);
  useEffect(() => {
    if (query === filters.q) return;
    const timeout = window.setTimeout(() => {
      void navigate({ to: "/explorar", search: previous => ({
        q: query, nivel: previous.nivel ?? null, maxMinutos: previous.maxMinutos ?? null, tema: previous.tema ?? null,
      }), replace: true, resetScroll: false });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [query, filters.q, navigate]);
  useEffect(() => setVisible(EXPLORE_PAGE_SIZE), [filters.q, filters.nivel, filters.maxMinutos, filters.tema]);

  function changeFilters(next: Partial<ExploreFilters>) {
    void navigate({ to: "/explorar", search: previous => ({
      q: previous.q ?? "", nivel: previous.nivel ?? null, maxMinutos: previous.maxMinutos ?? null, tema: previous.tema ?? null, ...next,
    }), resetScroll: false });
  }

  return <AppShell active="Explorar"><div className="space-y-7">
    <h1 className="font-display text-2xl font-semibold">Explorar</h1>
    <div>
      <label htmlFor="catalog-search" className="mb-2 block text-sm font-semibold">Buscar por título, autor ou tema</label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
        <input id="catalog-search" type="search" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Ex.: Machado de Assis" autoComplete="off"
          className="ui-control min-h-12 w-full rounded-card border border-line-strong bg-surface py-3 pl-12 pr-4 text-base text-ink outline-none placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" />
      </div>
    </div>

    {categories.length > 0 && <section aria-labelledby="themes-heading">
      <h2 id="themes-heading" className="mb-3 font-sans text-sm font-semibold">Temas</h2>
      <div className="flex flex-wrap gap-2">{categories.map(category => <Chip key={category.id}
        selected={filters.tema === category.id}
        onSelectedChange={selected => changeFilters({ tema: selected ? category.id : null })}>{category.nome}</Chip>)}</div>
    </section>}

    <div className="space-y-5">
      <section aria-labelledby="duration-heading">
        <h2 id="duration-heading" className="mb-3 font-sans text-sm font-semibold">Duração</h2>
        <div className="flex flex-wrap gap-2">{durations.map(duration => <Chip key={duration.label}
          selected={filters.maxMinutos === duration.value}
          onSelectedChange={() => changeFilters({ maxMinutos: duration.value })}>{duration.label}</Chip>)}</div>
      </section>
      <section aria-labelledby="level-heading">
        <h2 id="level-heading" className="mb-3 font-sans text-sm font-semibold">Linguagem</h2>
        <div className="flex flex-wrap gap-2">{levels.map(level => <Chip key={level.value}
          selected={filters.nivel === level.value}
          onSelectedChange={selected => changeFilters({ nivel: selected ? level.value : null })}>{level.label}</Chip>)}</div>
      </section>
    </div>

    <section aria-labelledby="results-heading" aria-live="polite">
      <h2 id="results-heading" className="mb-4 font-sans text-sm font-semibold">{books.length} {books.length === 1 ? "livro" : "livros"}</h2>
      {books.length ? <>
        <ul className="space-y-4">{books.slice(0, visible).map(book => <li key={book.id}>
          <BookCard title={book.titulo} author={book.autores ?? "Autor não informado"}
            level={book.nivel_linguagem === 1 || book.nivel_linguagem === 2 || book.nivel_linguagem === 3 ? book.nivel_linguagem : null}
            variant={book.capa_variante ?? "brand"} collection={book.colecao_titulo} minutes={book.minutos_leitura}
            coverClassName="h-20 w-14" onClick={() => void navigate({ to: "/livro/$slug", params: { slug: book.slug } })} />
        </li>)}</ul>
        {visible < books.length && <Button variant="secondary" className="mt-5 w-full" onClick={() => setVisible(current => current + EXPLORE_PAGE_SIZE)}>Mostrar mais</Button>}
      </> : <p className="rounded-card border border-line bg-surface p-5 text-sm leading-relaxed text-ink-muted">
        {filters.q ? `Nada encontrado para '${filters.q}'. Tente o nome do autor.` : "Nada encontrado com esses filtros. Tente ampliar a duração."}
      </p>}
    </section>
  </div></AppShell>;
}

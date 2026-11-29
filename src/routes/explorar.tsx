import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogError, CatalogNotFound } from "@/components/bookshelf/catalog-states";
import { Chip } from "@/components/bookshelf/reading-ui";
import { AuthorIdentity, AuthorMonogram, AuthorWorksSection, CatalogBookCard, CatalogCarousel, CoverCarousel, SectionEmpty, SectionError, SectionLoading } from "@/components/bookshelf/catalog-browse";
import { Button } from "@/components/ui/button";
import { autoresOptions, categoriasOptions, explorarOptions, vitrineOptions } from "@/lib/supabase";
import { BOOK_TYPES, EXPLORE_PAGE_SIZE, isBrowseMode, parseExploreSearch, SEARCH_DEBOUNCE_MS, SEARCH_MIN_LENGTH, SHORT_READS_FILTERS, topWorkAuthors, diverseShelf, type ExploreFilters } from "@/lib/catalog-rules";
import { pageHead } from "@/lib/page-head";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/explorar")({
  validateSearch: parseExploreSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    // Never block a search navigation: the mounted input and previous results remain in place.
    void context.queryClient.prefetchQuery(categoriasOptions());
    if (isBrowseMode(deps)) {
      void context.queryClient.prefetchQuery(autoresOptions());
      void context.queryClient.prefetchQuery(vitrineOptions(SHORT_READS_FILTERS));
    } else if (!deps.q.trim() || deps.q.trim().length >= SEARCH_MIN_LENGTH) {
      void context.queryClient.prefetchQuery(explorarOptions(deps));
    }
  },
  head: () => pageHead("Explorar", "Encontre clássicos por título, autor ou tema e navegue por obras e contos dos seus autores favoritos."),
  errorComponent: () => <CatalogError active="Explorar" />,
  notFoundComponent: CatalogNotFound,
  component: ExplorePage,
});
const durations = [{ label: "Até 15 min", value: 15 }, { label: "Até 1 h", value: 60 }, { label: "Até 3 h", value: 180 }, { label: "Qualquer", value: null }] as const;
const levels = [{ label: "Leitura fluida", value: 1 }, { label: "Leitura atenta", value: 2 }, { label: "Leitura densa", value: 3 }] as const;

function ExplorePage() {
  const filters = Route.useSearch();
  const navigate = useNavigate();
  const [query, setQuery] = useState(filters.q);
  const [visible, setVisible] = useState(EXPLORE_PAGE_SIZE);
  const focused = useRef(false);
  const ownQueries = useRef(new Set<string>());
  const externalQuery = useRef<string | null>(null);
  const urlQuery = useRef(filters.q);
  urlQuery.current = filters.q;
  const browse = isBrowseMode({ ...filters, q: query });
  const tooShort = query.trim().length > 0 && query.trim().length < SEARCH_MIN_LENGTH;
  const results = useQuery({ ...explorarOptions(filters), placeholderData: keepPreviousData,
    enabled: !browse && !tooShort && (!filters.q.trim() || filters.q.trim().length >= SEARCH_MIN_LENGTH) });
  const categories = useQuery(categoriasOptions());
  const authors = useQuery({ ...autoresOptions(), enabled: browse });
  const shorts = useQuery({ ...vitrineOptions(SHORT_READS_FILTERS), enabled: browse });
  const books = results.data ?? [];

  useEffect(() => {
    if (ownQueries.current.delete(filters.q)) return;
    if (focused.current) externalQuery.current = filters.q;
    else setQuery(filters.q);
  }, [filters.q]);
  useEffect(() => {
    if (query === urlQuery.current) return;
    const timeout = window.setTimeout(() => {
      if (query === urlQuery.current) return;
      ownQueries.current.add(query);
      void navigate({ to: "/explorar", search: previous => ({ ...parseExploreSearch(previous), q: query }), replace: true, resetScroll: false });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeout);
  }, [query, navigate]);
  useEffect(() => setVisible(EXPLORE_PAGE_SIZE), [filters.q, filters.nivel, filters.maxMinutos, filters.tema, filters.tipo]);

  function changeFilters(next: Partial<ExploreFilters>) {
    if (query !== filters.q) ownQueries.current.add(query);
    void navigate({ to: "/explorar", search: { ...filters, q: query, ...next }, resetScroll: false });
  }
  const searching = !tooShort && (results.isFetching || query !== filters.q);

  return <AppShell active="Explorar"><div className="space-y-8">
    <h1 className="font-display text-2xl font-semibold">Explorar</h1>
    <div><label htmlFor="catalog-search" className="mb-2 block text-sm font-semibold">Buscar por título, autor ou tema</label>
      <div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
        <input id="catalog-search" type="search" value={query} onChange={event => setQuery(event.target.value)}
          onFocus={() => { focused.current = true; }} onBlur={() => {
            focused.current = false;
            if (externalQuery.current !== null) { setQuery(externalQuery.current); externalQuery.current = null; }
          }}
          placeholder="Ex.: Machado de Assis" autoComplete="off"
          className="ui-control min-h-12 w-full rounded-card border border-line-strong bg-surface py-3 pl-12 pr-4 text-base text-ink outline-none placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" />
      </div>
    </div>
    {categories.isPending ? <SectionLoading /> : categories.isError ? <SectionError retry={() => void categories.refetch()} /> : categories.data.length > 0 && <section aria-labelledby="themes-heading">
      <h2 id="themes-heading" className="mb-3 font-sans text-sm font-semibold">Temas</h2>
      <div className="flex flex-wrap gap-2">{categories.data.map(category => <Chip key={category.id} selected={filters.tema === category.id} onSelectedChange={selected => changeFilters({ tema: selected ? category.id : null })}>{category.nome}</Chip>)}</div>
    </section>}

    {browse ? <>
      <section aria-labelledby="authors-heading" className="space-y-4"><h2 id="authors-heading" className="font-display text-xl font-semibold">Autores</h2>
        {authors.isPending ? <SectionLoading /> : authors.isError ? <SectionError authors retry={() => void authors.refetch()} /> : authors.data.length ? <CatalogCarousel label="Autores" authors>{authors.data.map(author => <li key={author.id} className="w-40 shrink-0 snap-start">
          <Link to="/autor/$slug" params={{ slug: author.slug }} className="ui-control flex min-h-11 text-sm text-ink h-full min-h-48 w-full flex-col items-start justify-start gap-3 whitespace-normal rounded-card border border-line bg-surface p-4 text-left no-underline hover:border-line-strong hover:bg-surface font-semibold"><AuthorMonogram name={author.nome} /><span className="w-full break-words text-sm font-semibold">{author.nome}</span><AuthorIdentity author={author} /></Link>
        </li>)}</CatalogCarousel> : <SectionEmpty>Nenhum autor disponível no momento.</SectionEmpty>}
      </section>
      <section aria-labelledby="short-reads-heading" className="space-y-4"><h2 id="short-reads-heading" className="font-display text-xl font-semibold">Leituras curtas · até 15 minutos</h2>
        {shorts.isPending ? <SectionLoading /> : shorts.isError ? <SectionError retry={() => void shorts.refetch()} /> : shorts.data.length ? <CoverCarousel label="Leituras curtas" books={diverseShelf(shorts.data)} showAuthor /> : <SectionEmpty />}
      </section>
      {authors.data && topWorkAuthors(authors.data).map(author => <AuthorWorksSection key={author.id} slug={author.slug} name={author.nome} />)}
      <section aria-labelledby="types-heading"><h2 id="types-heading" className="mb-4 font-display text-xl font-semibold">Por tipo</h2><div className="flex flex-wrap gap-2">{BOOK_TYPES.map(type => <Chip key={type.value} onSelectedChange={() => changeFilters({ tipo: type.value })}>{type.label}</Chip>)}</div></section>
    </> : <>
      <div className="space-y-5"><section aria-labelledby="duration-heading"><h2 id="duration-heading" className="mb-3 font-sans text-sm font-semibold">Duração</h2><div className="flex flex-wrap gap-2">{durations.map(duration => <Chip key={duration.label} selected={filters.maxMinutos === duration.value} onSelectedChange={() => changeFilters({ maxMinutos: duration.value })}>{duration.label}</Chip>)}</div></section>
        <section aria-labelledby="level-heading"><h2 id="level-heading" className="mb-3 font-sans text-sm font-semibold">Linguagem</h2><div className="flex flex-wrap gap-2">{levels.map(level => <Chip key={level.value} selected={filters.nivel === level.value} onSelectedChange={selected => changeFilters({ nivel: selected ? level.value : null })}>{level.label}</Chip>)}</div></section>
        <section aria-labelledby="result-types-heading"><h2 id="result-types-heading" className="mb-3 font-sans text-sm font-semibold">Tipo</h2><div className="flex flex-wrap gap-2">{BOOK_TYPES.map(type => <Chip key={type.value} selected={filters.tipo === type.value} onSelectedChange={selected => changeFilters({ tipo: selected ? type.value : null })}>{type.label}</Chip>)}</div></section>
      </div>
      <section aria-labelledby="results-heading"><div className="mb-4 flex flex-wrap items-center gap-3"><h2 id="results-heading" className="font-sans text-sm font-semibold">{books.length} {books.length === 1 ? "livro" : "livros"}</h2><span role="status" aria-live="polite" className="text-[13px] text-ink-muted">{searching ? "Buscando…" : ""}</span></div>
        {tooShort ? <SectionEmpty>Digite pelo menos 2 caracteres para buscar.</SectionEmpty> : results.isError ? <SectionError retry={() => void results.refetch()} /> : results.isPending ? <SectionLoading /> : books.length ? <>
          <ul className="space-y-4">{books.slice(0, visible).map(book => <li key={book.id}><CatalogBookCard book={book} /></li>)}</ul>
          {visible < books.length && <Button variant="secondary" className="mt-5 w-full" onClick={() => setVisible(current => current + EXPLORE_PAGE_SIZE)}>Mostrar mais</Button>}
        </> : <SectionEmpty>{filters.q ? `Nada encontrado para '${filters.q}'. Tente o nome do autor.` : "Nada encontrado com esses filtros. Tente ampliar a duração."}</SectionEmpty>}
      </section>
    </>}
  </div></AppShell>;
}

import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BookOpen, Bookmark } from "lucide-react";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogError, CatalogNotFound, HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { BookCover, BottomSheet, LevelBadge } from "@/components/bookshelf/reading-ui";
import { Button } from "@/components/ui/button";
import { useShelfToggle } from "@/hooks/use-shelf";
import { livroOptions } from "@/lib/supabase";
import { formatReadingTime } from "@/lib/catalog-rules";
import { pageHead } from "@/lib/page-head";
import { useBookProgress } from "@/hooks/use-reading-data";

export const Route = createFileRoute("/livro/$slug")({
  loader: async ({ context, params }) => {
    const book = await context.queryClient.ensureQueryData(livroOptions(params.slug));
    if (!book) throw notFound();
    return { title: book.titulo, description: book.sinopse ?? `Leia ${book.titulo}, um clássico em domínio público no BookShelf.` };
  },
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "Livro indisponível", loaderData?.description ?? "Clássicos em domínio público no BookShelf."),
  pendingComponent: HomeSkeleton, errorComponent: CatalogError, notFoundComponent: CatalogNotFound,
  component: BookPage,
});

const levelExplanations = [
  { level: 1 as const, text: "Frases e vocabulário mais diretos, para avançar com leveza." },
  { level: 2 as const, text: "Pede um pouco mais de atenção à linguagem e ao ritmo." },
  { level: 3 as const, text: "Tem linguagem mais elaborada e convida a uma leitura com calma." },
];

function BookPage() {
  const { slug } = Route.useParams();
  const { data: book } = useSuspenseQuery(livroOptions(slug));
  const progress = useBookProgress(book?.id ?? 0);
  if (!book) return <CatalogNotFound />;
  const level = book.nivel_linguagem === 1 || book.nivel_linguagem === 2 || book.nivel_linguagem === 3 ? book.nivel_linguagem : null;
  const readingTime = book.minutos_leitura !== null ? formatReadingTime(book.minutos_leitura) : "Tempo de leitura não informado";
  const chapters = book.capitulos_qtd === null ? "capítulos não informados" : `${book.capitulos_qtd} ${book.capitulos_qtd === 1 ? "capítulo" : "capítulos"}`;

  return <AppShell><div className="space-y-9">
    <section aria-labelledby="book-heading">
      <div className="flex items-start gap-5">
        <BookCover title={book.titulo} author={book.autores ?? ""} variant={book.capa_variante ?? "brand"} className="h-[220px] w-[150px]" />
        <div className="min-w-0 flex-1 space-y-3 pt-1">
          <h1 id="book-heading" className="break-words font-display text-2xl font-semibold leading-tight">{book.titulo}</h1>
          <p className="text-sm leading-relaxed text-ink-muted">{book.autoresLinks.length ? book.autoresLinks.map((author, index) => <span key={author.slug}>{index > 0 && ", "}<Link to="/autor/$slug" params={{ slug: author.slug }} className="ui-control inline-flex min-h-11 items-center rounded-sm underline underline-offset-4">{author.nome}</Link></span>) : book.autores}{book.ano_publicacao ? ` · ${book.ano_publicacao}` : ""}</p>
          {book.tradutores && <p className="text-[13px] leading-relaxed text-ink-muted">Tradução de {book.tradutores}</p>}
          {book.tipo === "conto" && book.colecao && <p className="text-[13px] text-ink-muted">de <Link to="/livro/$slug" params={{ slug: book.colecao.slug }} className="ui-control rounded-sm underline underline-offset-4">{book.colecao.titulo}</Link></p>}
        </div>
      </div>
      <p className="mt-6 text-sm leading-relaxed text-ink-muted">{readingTime} · {chapters}</p>
      {level && <div className="mt-3"><BottomSheet title="Níveis de leitura" trigger={<LevelBadge level={level} />}
        triggerVariant="ghost" triggerClassName="-ml-2 h-11 min-h-11 px-2 no-underline hover:bg-transparent">
        <ul className="space-y-5">{levelExplanations.map(item => <li key={item.level} className="space-y-2">
          <LevelBadge level={item.level} /><p className="text-sm leading-relaxed text-ink-muted">{item.text}</p>
        </li>)}</ul>
      </BottomSheet></div>}
      <div className="mt-6 flex gap-3">
        <Button variant="primary" className="flex-1" asChild><Link to="/ler/$slug" params={{ slug: book.slug }}><BookOpen aria-hidden="true" />{progress.data ? `Continuar · ${Math.round(progress.data.pct_livro * 100)}%` : "Ler agora"}</Link></Button>
        <SaveToShelf bookId={book.id} />
      </div>
    </section>

    {book.sinopse && <section aria-labelledby="synopsis-heading">
      <h2 id="synopsis-heading" className="mb-3 font-display text-xl font-semibold">Sinopse</h2>
      <p className="whitespace-pre-line text-sm leading-7 text-ink-muted">{book.sinopse}</p>
    </section>}

    {book.contos.length > 0 && <section aria-labelledby="stories-heading">
      <h2 id="stories-heading" className="mb-3 font-display text-xl font-semibold">Contos deste livro</h2>
      <ul className="divide-y divide-line rounded-card border border-line bg-surface px-5">{book.contos.map(story => <li key={story.id}>
        <Link to="/livro/$slug" params={{ slug: story.slug }} className="ui-control flex min-h-11 text-sm text-ink h-auto min-h-11 w-full justify-between gap-4 whitespace-normal rounded-md px-0 py-3 text-left no-underline hover:bg-transparent font-semibold">
            <span className="break-words font-semibold">{story.titulo}</span>
            <span className="shrink-0 text-[13px] font-normal text-ink-muted">{story.minutos_leitura !== null ? `≈ ${story.minutos_leitura} min` : "Tempo não informado"}</span>
          </Link>
      </li>)}</ul>
    </section>}

    {book.maisDoAutor.length > 0 && <section aria-labelledby="more-heading">
      <h2 id="more-heading" className="mb-5 font-display text-xl font-semibold">Mais de {book.autorPrincipal}</h2>
      <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 pt-1">{book.maisDoAutor.map(related => <li key={related.id} className="w-[108px] shrink-0 snap-start">
        <Link to="/livro/$slug" params={{ slug: related.slug }} className="ui-control flex min-h-11 text-sm text-ink h-auto w-full min-w-0 flex-col items-start justify-start gap-3 whitespace-normal rounded-cover p-0 text-left font-normal no-underline hover:bg-transparent">
            <BookCover title={related.titulo} author={related.autores ?? ""} variant={related.capa_variante ?? "brand"} className="h-[150px] w-[108px]" />
            <span className="w-full break-words text-sm font-semibold leading-snug">{related.titulo}</span>
            {related.minutos_leitura !== null && <span className="text-[13px] text-ink-muted">≈ {related.minutos_leitura} min</span>}
          </Link>
      </li>)}</ul>
    </section>}
  </div></AppShell>;
}

function SaveToShelf({ bookId }: { bookId: number }) {
  const shelf = useShelfToggle(bookId);
  const estado = shelf.entry?.estado ?? null;
  const fixo = estado === "lendo" || estado === "lido";
  const label = estado === "lido" ? "Livro lido, está na sua estante" : estado === "lendo" ? "Lendo, está na sua estante" : estado ? "Remover de Quero ler" : "Salvar em Quero ler";
  return <span className="contents">
    <Button variant="secondary" size="icon" aria-label={label} aria-pressed={!!estado} disabled={!shelf.ready || fixo} loading={shelf.pending}
      onClick={shelf.toggle} className={estado ? "border-brand bg-brand-subtle" : undefined}>
      <Bookmark aria-hidden="true" className={estado ? "fill-current" : undefined} />
    </Button>
    <span role="status" className="sr-only">{shelf.failed ? "Não conseguimos atualizar sua estante." : estado === "quero_ler" ? "Salvo em Quero ler." : ""}</span>
  </span>;
}

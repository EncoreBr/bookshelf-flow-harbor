import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { BookCard, BookCover } from "./reading-ui";
import { authorInitials, authorYears, countLabel } from "@/lib/catalog-rules";
import { autorOptions } from "@/lib/supabase";

export function SectionLoading() {
  return <div role="status" aria-label="Carregando" className="space-y-3 motion-safe:animate-pulse"><div className="h-24 rounded-card bg-line" /><div className="h-4 w-2/3 rounded-sm bg-line" /></div>;
}
export function SectionError({ retry, authors = false }: { retry: () => void; authors?: boolean }) {
  return <div role="alert" className="space-y-3"><p className="text-sm text-ink-muted">{authors ? "Não conseguimos carregar os autores." : "Não conseguimos carregar os livros."}</p><Button variant="secondary" onClick={retry}>Tentar de novo</Button></div>;
}
export function SectionEmpty({ children = "O acervo está chegando. Volte em instantes." }: { children?: ReactNode }) {
  return <p className="py-3 text-sm text-ink-muted">{children}</p>;
}
export function CatalogCarousel({ label, children, authors = false }: { label: string; children: ReactNode; authors?: boolean }) {
  return <ul aria-label={label} tabIndex={0}
    onKeyDown={event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      event.currentTarget.scrollBy({ left: (event.key === "ArrowRight" ? 1 : -1) * 176, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }}
    className={`ui-control flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-sm pb-4 pl-1 pr-12 pt-1 ${authors ? "gap-3" : "gap-4"}`}>
    {children}
  </ul>;
}
type CoverBook = { id: number; slug: string; titulo: string; autores: string | null; capa_variante: "brand" | "deep" | "paper" | null; minutos_leitura: number | null; colecao_titulo?: string | null };
export function CoverCarousel({ label, books, showAuthor = false }: { label: string; books: CoverBook[]; showAuthor?: boolean }) {
  return <CatalogCarousel label={label}>{books.map(book => <li key={book.id} className="w-[108px] shrink-0 snap-start">
    <Link to="/livro/$slug" params={{ slug: book.slug }} className="ui-control flex min-h-11 text-sm text-ink h-auto w-full min-w-0 flex-col items-start justify-start gap-3 whitespace-normal rounded-cover p-0 text-left font-normal no-underline hover:bg-transparent">
        <BookCover title={book.titulo} author={book.autores ?? ""} size="custom" variant={book.capa_variante ?? "brand"} className="h-[150px] w-[108px]" />
        <span className="w-full break-words text-sm font-semibold leading-snug">{book.titulo}</span>
        {showAuthor && <span className="text-[13px] text-ink-muted">{book.autores}</span>}
        {showAuthor && book.colecao_titulo && <span className="text-[13px] text-ink-muted">de {book.colecao_titulo}</span>}
        {!showAuthor && <span className="text-[13px] text-ink-muted">{book.minutos_leitura !== null ? `≈ ${book.minutos_leitura} min` : "Tempo não informado"}</span>}
      </Link>
  </li>)}</CatalogCarousel>;
}
export function AuthorMonogram({ name, large = false }: { name: string; large?: boolean }) {
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-brand-subtle font-display font-semibold text-ink ${large ? "size-[72px] text-2xl" : "size-12 text-lg"}`}>{authorInitials(name)}</span>;
}
export function AuthorIdentity({ author }: { author: { nome: string; ano_nascimento: number | null; ano_morte: number | null; obras: number; contos: number } }) {
  return <><span className="text-[13px] font-normal text-ink-muted">{authorYears(author.ano_nascimento, author.ano_morte)}</span><span className="text-[13px] font-normal text-ink-muted">{countLabel(author.obras, "obra", "obras")} · {countLabel(author.contos, "conto", "contos")}</span></>;
}
export function AuthorWorksSection({ slug, name }: { slug: string; name: string }) {
  const query = useQuery(autorOptions(slug));
  return <section aria-label={`Obras de ${name}`} className="space-y-4">
    <div className="flex items-center justify-between gap-3"><h2 className="font-display text-xl font-semibold">{name}</h2><Button variant="ghost" asChild className="shrink-0 px-2"><Link to="/autor/$slug" params={{ slug }}>Ver tudo</Link></Button></div>
    {query.isPending ? <SectionLoading /> : query.isError ? <SectionError retry={() => void query.refetch()} /> : query.data?.livros.obras.length ? <CoverCarousel label={`Obras de ${name}`} books={query.data.livros.obras} /> : <SectionEmpty />}
  </section>;
}
export function CatalogBookCard({ book }: { book: CoverBook & { nivel_linguagem: number | null } }) {
  return <BookCard title={book.titulo} author={book.autores ?? "Autor não informado"}
    level={book.nivel_linguagem === 1 || book.nivel_linguagem === 2 || book.nivel_linguagem === 3 ? book.nivel_linguagem : null}
    variant={book.capa_variante ?? "brand"} collection={book.colecao_titulo ?? null} minutes={book.minutos_leitura}
    coverClassName="h-20 w-14" to={book.slug} />;
}
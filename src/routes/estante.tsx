import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { BookCard, ProgressBar } from "@/components/bookshelf/reading-ui";
import { Button } from "@/components/ui/button";
import { finishedThisMonth, useShelf, type ShelfBook, type ShelfState } from "@/hooks/use-shelf";
import { useReadingSession } from "@/hooks/use-reading-data";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/estante")({
  head: () => pageHead("Estante", "Sua estante de clássicos no BookShelf."),
  component: ShelfPage,
});

const tabs: { value: ShelfState; label: string }[] = [
  { value: "lendo", label: "Lendo" }, { value: "quero_ler", label: "Quero ler" }, { value: "lido", label: "Lidos" },
];
const level = (n: number | null) => (n === 1 || n === 2 || n === 3 ? n : null);
const date = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });

function ShelfPage() {
  const { ready } = useReadingSession();
  const shelf = useShelf();
  const [tab, setTab] = useState<ShelfState>("lendo");
  const books = shelf.data ?? [];
  const list = books.filter(book => book.estado === tab)
    .sort((a, b) => (b.terminado_em ?? b.adicionado_em).localeCompare(a.terminado_em ?? a.adicionado_em));
  const month = finishedThisMonth(books);

  return <AppShell active="Estante"><div className="space-y-7">
    <h1 className="font-display text-2xl font-semibold">Estante</h1>
    {!ready || shelf.isPending ? <div role="status" aria-label="Carregando estante" className="space-y-4 motion-safe:animate-pulse"><div className="h-20 rounded-card bg-line" /><div className="h-32 rounded-card bg-line" /></div>
      : shelf.isError ? <div role="alert" className="space-y-3"><p className="text-sm text-ink-muted">Não conseguimos carregar sua estante.</p><Button variant="secondary" onClick={() => void shelf.refetch()}>Tentar de novo</Button></div>
      : !books.length ? <EmptyShelf />
      : <>
        <section aria-label="Resumo do mês" className="flex items-center gap-4 rounded-card border border-line bg-surface p-5">
          <strong className="font-display text-[40px] font-semibold leading-none text-ink">{month}</strong>
          <span className="text-[15px] leading-snug">{month === 1 ? "livro terminado" : "livros terminados"} este mês</span>
        </section>
        <div role="tablist" aria-label="Listas da estante" className="flex gap-2 overflow-x-auto">
          {tabs.map(item => {
            const total = books.filter(book => book.estado === item.value).length;
            return <Button key={item.value} role="tab" aria-selected={tab === item.value} variant="secondary"
              className={tab === item.value ? "h-11 border-brand bg-brand text-on-brand hover:bg-brand-pressed" : "h-11"}
              onClick={() => setTab(item.value)}>{item.label} · {total}</Button>;
          })}
        </div>
        <section role="tabpanel" aria-label={tabs.find(item => item.value === tab)?.label}>
          {list.length ? <ul className="space-y-4">{list.map(book => <li key={book.livro_id}><ShelfItem book={book} /></li>)}</ul>
            : <p className="rounded-card border border-line bg-surface p-5 text-sm text-ink-muted">{tab === "lendo" ? "Nenhuma leitura em andamento." : tab === "quero_ler" ? "Toque no marcador de um livro para guardá-lo aqui." : "Os livros que você terminar aparecem aqui."}</p>}
        </section>
      </>}
  </div></AppShell>;
}

function ShelfItem({ book }: { book: ShelfBook }) {
  return <div className="space-y-2">
    <BookCard title={book.titulo} author={book.autores ?? ""} level={level(book.nivel_linguagem)} variant={book.capa_variante ?? "brand"}
      collection={book.colecao_titulo} minutes={book.minutos_leitura} coverClassName="h-20 w-14" to={book.slug} />
    {book.estado === "lendo" && book.pct !== null && <ProgressBar value={book.pct} className="px-1" />}
    {book.estado === "lido" && book.terminado_em && <p className="px-1 text-[13px] text-ink-muted">Terminado em {date(book.terminado_em)}</p>}
  </div>;
}

function EmptyShelf() {
  return <section className="space-y-4 rounded-card border border-line bg-surface p-6 text-center">
    <svg width="160" height="120" viewBox="0 0 160 120" aria-hidden="true" className="mx-auto">
      <line x1="8" y1="110" x2="152" y2="110" stroke="var(--line-strong)" strokeWidth="2" />
      <rect x="30" y="34" width="22" height="76" rx="5" fill="var(--brand)" /><rect x="30" y="34" width="6" height="76" rx="3" fill="var(--ink)" />
      <rect x="58" y="50" width="18" height="60" rx="5" fill="var(--line-strong)" /><rect x="58" y="50" width="5" height="60" rx="3" fill="var(--ink)" />
      <rect x="82" y="24" width="16" height="86" rx="5" fill="var(--brand-pressed)" /><rect x="82" y="24" width="5" height="86" rx="3" fill="var(--ink)" />
      <g transform="rotate(12 104 110)"><rect x="104" y="58" width="22" height="52" rx="5" fill="var(--brand)" /><rect x="104" y="58" width="6" height="52" rx="3" fill="var(--ink)" /></g>
    </svg>
    <h2 className="font-display text-2xl font-semibold">Sua estante está esperando</h2>
    <p className="text-[15px] text-ink-muted">Os livros que você começar, guardar ou terminar aparecem aqui.</p>
    <Button variant="primary" asChild className="w-full sm:w-auto"><Link to="/explorar" search={{ q: "", nivel: null, maxMinutos: 15, tema: null, tipo: null }}>Ver leituras de até 15 minutos</Link></Button>
  </section>;
}


import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReaderSheet } from "@/components/bookshelf/reader-sheet";
import { ReaderSettings } from "@/components/bookshelf/reader-settings";
import { useReaderPreferences } from "@/hooks/use-reader-preferences";
import { chapterSupportOptions, readerBookOptions, readerChapterOptions } from "@/lib/supabase";
import { ChapterSupportContent } from "@/components/bookshelf/chapter-support";
import { HighlightBar, type PendingHighlight } from "@/components/bookshelf/highlight-bar";
import { useHighlights } from "@/hooks/use-highlights";
import { paragraphSegments, paragraphStarts, selectionToHighlight, type Highlight } from "@/lib/highlights";
import { chapterNumber, chapterScrollPercent, FOCUS_REVEAL_MS, readerParagraphs } from "@/lib/reader-rules";
import { pageHead } from "@/lib/page-head";
import { useReadingSession } from "@/hooks/use-reading-data";
import { useReadingTracker } from "@/hooks/use-reading-tracker";

export const Route = createFileRoute("/ler/$slug")({
  validateSearch: (search: Record<string, unknown>): { cap?: number } => search["cap"] === undefined ? {} : { cap: chapterNumber(search["cap"]) },
  loaderDeps: ({ search }) => ({ cap: search.cap ?? 1 }),
  loader: async ({ context, params, deps }) => {
    const book = await context.queryClient.ensureQueryData(readerBookOptions(params.slug));
    if (!book) throw notFound();
    let initialChapter = null;
    try { initialChapter = await context.queryClient.ensureQueryData(readerChapterOptions(book.id, deps.cap)); }
    catch { /* Render the chapter retry state without losing the reader controls. */ }
    const index = book.capitulos.findIndex(chapter => chapter.ordem === deps.cap);
    const next = index >= 0 ? book.capitulos[index + 1] : undefined;
    if (next) void context.queryClient.prefetchQuery(readerChapterOptions(book.id, next.ordem));
    return { title: book.titulo, initialChapter };
  },
  head: ({ loaderData }) => pageHead(loaderData ? `Ler ${loaderData.title}` : "Leitura indisponível", loaderData ? `Leia ${loaderData.title} em domínio público, com conforto no BookShelf.` : "Leitor de clássicos em domínio público do BookShelf."),
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderUnavailable,
  component: ReaderPage,
});
function ReaderPending() {
  return <main className="reader-theme flex min-h-dvh items-center justify-center px-6"><div role="status" aria-label="Carregando leitura" className="w-full max-w-lg space-y-5 motion-safe:animate-pulse">{[1, 2, 3, 4].map(n => <div key={n} className="h-4 rounded-sm bg-reader-line" />)}</div></main>;
}
function ReaderError() {
  const router = useRouter();
  return <main className="reader-theme flex min-h-dvh items-center justify-center px-6"><div role="alert" className="space-y-5"><p>Não conseguimos carregar esta leitura.</p><Button onClick={() => void router.invalidate()}>Tentar de novo</Button></div></main>;
}
function ReaderUnavailable() {
  return <main className="reader-theme flex min-h-dvh items-center justify-center px-6"><div className="space-y-5"><p>Esta leitura não está disponível.</p><Button asChild><Link to="/">Voltar ao início</Link></Button></div></main>;
}
function ReaderPage() {
  const { slug } = Route.useParams();
  const { cap } = Route.useSearch();
  const { identity } = useReadingSession();
  const { data: book } = useSuspenseQuery(readerBookOptions(slug));
  if (!book) return <ReaderUnavailable />;
  return <ReaderContent key={`${book.id}:${identity}`} book={book} cap={cap ?? 1} explicitCap={cap !== undefined} />;
}
type ReaderBook = NonNullable<Awaited<ReturnType<typeof import("@/lib/catalog.functions").getReaderBook>>>;
function ReaderContent({ book, cap, explicitCap }: { book: ReaderBook; cap: number; explicitCap: boolean }) {
  const { initialChapter } = Route.useLoaderData();
  const chapter = useQuery({ ...readerChapterOptions(book.id, cap),
    ...(initialChapter?.ordem === cap ? { initialData: initialChapter } : {}),
  });
  const queryClient = useQueryClient();
  const { preferences, update } = useReaderPreferences();
  const { failed } = useReadingSession();
  const scroller = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [percent, setPercent] = useState(0);
  const currentIndex = book.capitulos.findIndex(item => item.ordem === cap);
  const current = book.capitulos[currentIndex];
  const next = currentIndex >= 0 ? book.capitulos[currentIndex + 1] : undefined;
  const title = current?.titulo ?? `Capítulo ${cap}`;
  const barsVisible = !preferences.modo_foco || revealed || sheetOpen;
  const text = chapter.data ? (preferences.grafia === "original" ? chapter.data.texto_original : chapter.data.texto_atual) : "";
  const paragraphs = readerParagraphs(text);
  const marking = preferences.grafia !== "original";
  const starts = paragraphStarts(paragraphs);
  const support = useQuery({ ...chapterSupportOptions(chapter.data?.id ?? 0), enabled: !!chapter.data });
  const marks = useHighlights(book.id, chapter.data?.id);
  const [pending, setPending] = useState<PendingHighlight | null>(null);
  const [active, setActive] = useState<Highlight | null>(null);
  useEffect(() => { setPending(null); setActive(null); }, [cap, preferences.grafia]);
  useEffect(() => {
    if (!marking || !marks.available) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) { setPending(null); return; }
      const range = selection.getRangeAt(0);
      const element = (node: Node) => (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>("[data-reading-paragraph]");
      const paragraph = element(range.startContainer);
      if (!paragraph || paragraph !== element(range.endContainer)) { setPending(null); return; }
      const index = Number(paragraph.dataset["index"]);
      const before = document.createRange();
      before.selectNodeContents(paragraph);
      before.setEnd(range.startContainer, range.startOffset);
      const from = before.toString().length;
      const picked = selectionToHighlight(paragraphs[index] ?? "", starts[index] ?? 0, from, from + range.toString().length);
      setPending(picked); if (picked) setActive(null);
    };
    const handler = () => { clearTimeout(wait); wait = setTimeout(read, 200); };
    document.addEventListener("selectionchange", handler);
    return () => { clearTimeout(wait); document.removeEventListener("selectionchange", handler); };
  }, [marking, marks.available, text]);
  const tracking = useReadingTracker({ book, cap, explicitCap, loaded: !!chapter.data, scroller, focus: preferences.modo_foco, layoutKey: `${preferences.tamanho_fonte}:${preferences.tema}:${preferences.grafia}` });
  function clearTimer() { if (timer.current) clearTimeout(timer.current); }
  function reveal() {
    clearTimer(); setRevealed(true);
    timer.current = setTimeout(() => setRevealed(false), FOCUS_REVEAL_MS);
  }
  function sheetVisibility(open: boolean) {
    clearTimer(); setSheetOpen(open);
    if (!open) reveal();
  }
  useEffect(() => {
    setRevealed(false); clearTimer();
    return clearTimer;
  }, [preferences.modo_foco]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !sheetOpen) reveal();
      if (sheetOpen || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("button,a,input,[role=switch]")) return;
      const element = scroller.current;
      if (!element) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "PageDown" || event.key === "PageUp") {
        event.preventDefault();
        const direction = event.key === "ArrowUp" || event.key === "PageUp" ? -1 : 1;
        tracking.activity(false);
        element.scrollBy({ top: direction * (event.key.startsWith("Page") ? element.clientHeight * 0.85 : 48), behavior: "auto" });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [sheetOpen]);
  useEffect(() => {
    setPercent(0);
    if (next) void queryClient.prefetchQuery(readerChapterOptions(book.id, next.ordem));
  }, [cap, book.id, next, queryClient]);
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const measure = () => setPercent(chapterScrollPercent(element.scrollTop, element.scrollHeight, element.clientHeight));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, [text, preferences.tamanho_fonte, tracking.initialized]);

  return <div className={`reader-theme relative h-dvh overflow-hidden ${preferences.tema === "escuro" ? "dark" : ""}`} data-theme={preferences.tema} data-contrast={preferences.alto_contraste} style={{ "--reader-font-size": `${preferences.tamanho_fonte}px` } as React.CSSProperties}>
    <header aria-hidden={!barsVisible} className={`absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-1 border-b border-reader-line bg-reader-paper px-2 text-reader-ink transition-opacity ${barsVisible ? "visible opacity-100" : "invisible pointer-events-none opacity-0"}`}>
      <Button variant="ghost" size="icon" asChild className="size-11 min-h-11 min-w-11 text-reader-ink"><Link to="/livro/$slug" params={{ slug: book.slug }} aria-label="Voltar ao livro"><ArrowLeft /></Link></Button>
      <div className="min-w-0 flex-1 font-sans"><span className="block truncate text-[13px] font-semibold" title={title}>{title}</span>{book.colecao_id !== null && <span className="block truncate text-[12px] text-reader-ink/75">{book.colecao_titulo} · {book.ordem_colecao} de {book.contos.length}</span>}</div>
      <ReaderSheet title="Sumário" {...(book.colecao_titulo ? { subtitle: `de ${book.colecao_titulo}` } : {})} trigger="Sumário" onVisibilityChange={sheetVisibility}>{close => book.colecao_id !== null ? <ul className="divide-y divide-line">{book.contos.map(item => <li key={item.id}><Link to="/ler/$slug" params={{ slug: item.slug }} search={{ cap: 1 }} onClick={close} aria-current={item.id === book.id ? "step" : undefined} className={`ui-control flex min-h-11 items-center justify-between gap-3 rounded-sm px-2 py-3 text-sm text-ink ${item.id === book.id ? "bg-brand-subtle font-semibold" : "hover:bg-brand-subtle"}`}>
        <span className="flex min-w-0 items-center gap-2">{item.id === book.id && <Check aria-hidden="true" className="size-4 shrink-0" />}<span className="break-words">{item.titulo}{item.id === book.id && <span className="block text-[13px] text-ink-muted">Lendo agora</span>}</span></span><span className="shrink-0 text-[13px] text-ink-muted">{item.minutos_leitura !== null ? `≈ ${item.minutos_leitura} min` : "—"}</span>
      </Link></li>)}</ul> : <ul className="divide-y divide-line">{book.capitulos.map(item => <li key={item.id}><Link to="/ler/$slug" params={{ slug: book.slug }} search={{ cap: item.ordem }} onClick={close} aria-current={item.ordem === cap ? "step" : undefined} className={`ui-control flex min-h-11 items-center justify-between gap-3 rounded-sm px-2 py-3 text-sm text-ink ${item.ordem === cap ? "bg-brand-subtle font-semibold" : "hover:bg-brand-subtle"}`}>
        <span className="flex min-w-0 items-center gap-2">{item.ordem === cap && <Check aria-hidden="true" className="size-4 shrink-0" />}<span className="break-words">{item.titulo ?? `Capítulo ${item.ordem}`}{item.ordem === cap && <span className="block text-[13px] text-ink-muted">Capítulo atual</span>}</span></span><span className="shrink-0 text-[13px] text-ink-muted">{item.minutos_leitura !== null ? `≈ ${item.minutos_leitura} min` : "—"}</span>
      </Link></li>)}</ul>}</ReaderSheet>
      {support.data && <ReaderSheet title="Apoio de leitura" subtitle={title} trigger="Apoio" onVisibilityChange={sheetVisibility}>{() => <ChapterSupportContent support={support.data!} />}</ReaderSheet>}
      <ReaderSheet title="Ajustes de leitura" label="Ajustes de leitura" trigger="Aa" onVisibilityChange={sheetVisibility}>{() => <ReaderSettings preferences={preferences} update={update} />}</ReaderSheet>
    </header>
    <main ref={scroller} tabIndex={0} aria-label="Texto do capítulo" onPointerDown={() => tracking.activity(false)} onTouchMove={() => tracking.activity(false)} onWheel={() => tracking.activity(false)} onKeyDown={() => tracking.activity(false)} onScroll={event => { setPercent(chapterScrollPercent(event.currentTarget.scrollTop, event.currentTarget.scrollHeight, event.currentTarget.clientHeight)); tracking.activity(true); }}
      onClick={event => {
        if (!preferences.modo_foco || event.target instanceof HTMLElement && event.target.closest("a,button")) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX >= bounds.left + bounds.width * 0.15 && event.clientX <= bounds.left + bounds.width * 0.85) reveal();
      }} className="ui-control h-full overflow-y-auto overscroll-y-contain px-6 pb-24 pt-24 outline-none">
      <article className="reader-column font-display">
        {failed && <p role="status" className="mb-5 font-sans text-[13px] text-reader-ink">Não conseguimos salvar seu lugar agora; ele fica guardado neste aparelho.</p>}
        <h1 className="mb-8 font-display text-[22px] font-semibold leading-snug">{title}</h1>
        {chapter.isPending ? <div role="status" aria-label="Carregando capítulo" className="space-y-5 motion-safe:animate-pulse">{[1, 2, 3, 4, 5].map(n => <div key={n} className="h-4 rounded-sm bg-reader-line" />)}</div> : chapter.isError ? <div role="alert" className="space-y-5 font-sans text-base"><p>Não conseguimos carregar este capítulo.</p><Button onClick={() => void chapter.refetch()}>Tentar de novo</Button></div> : !chapter.data ? <div className="space-y-5 font-sans text-base"><p>Este capítulo não está disponível.</p><Button onClick={() => void chapter.refetch()}>Tentar de novo</Button></div> : <>
          {paragraphs.length ? paragraphs.map((paragraph, index) => <div key={`${cap}-${preferences.grafia}-${index}`} className="relative"><span aria-hidden="true" className={`pointer-events-none absolute -left-3 top-1 h-6 w-[3px] rounded-full bg-brand transition-opacity duration-150 ${tracking.highlight === index ? "opacity-100" : "opacity-0"}`} /><span aria-live="polite" className={`pointer-events-none absolute -top-6 left-0 rounded-pill bg-brand-subtle px-2 py-[2px] font-sans text-[12px] leading-4 text-ink transition-opacity duration-150 ${tracking.highlight === index && tracking.labelVisible ? "opacity-100" : "opacity-0"}`}>Você parou aqui</span><p data-reading-paragraph data-index={index}>{marking && marks.highlights.length ? paragraphSegments(paragraph, starts[index] ?? 0, marks.highlights).map((part, n) => part.highlight ? <mark key={n} tabIndex={0} data-highlight={part.highlight.id} onClick={event => { event.stopPropagation(); setPending(null); setActive(part.highlight!); }} onKeyDown={event => { if (event.key === "Enter") setActive(part.highlight!); }} className={`reader-mark ${part.highlight.nota ? "reader-mark-note" : ""}`}>{part.text}</mark> : <span key={n}>{part.text}</span>) : paragraph}</p></div>) : <p>O texto deste capítulo não está disponível.</p>}
          <div className="mt-12 font-sans">{next ? <Button variant="primary" asChild className="h-auto min-h-12 max-w-full whitespace-normal px-6 py-3"><Link to="/ler/$slug" params={{ slug: book.slug }} search={{ cap: next.ordem }} resetScroll={false}>Próximo capítulo{next.minutos_leitura !== null ? ` · ≈ ${next.minutos_leitura} min` : ""}</Link></Button> : <Button variant="primary" disabled={!tracking.initialized} onClick={tracking.complete} className="h-auto min-h-12 max-w-full whitespace-normal px-6 py-3">Terminar</Button>}
          {!next && book.colecao && <Button variant="ghost" asChild className="mt-3 h-auto min-h-11 max-w-full whitespace-normal text-reader-ink"><Link to="/livro/$slug" params={{ slug: book.colecao.slug }}>Voltar a {book.colecao_titulo ?? book.colecao.titulo}</Link></Button>}</div>
        </>}
      </article>
    </main>
    <HighlightBar pending={pending} active={active} busy={marks.add.isPending || marks.note.isPending || marks.remove.isPending}
      onSave={async nota => { if (!pending) return; await marks.add.mutateAsync({ ...pending, nota }); window.getSelection()?.removeAllRanges(); setPending(null); }}
      onNote={async nota => { if (!active) return; await marks.note.mutateAsync({ id: active.id, nota }); setActive(null); }}
      onRemove={async () => { if (!active) return; await marks.remove.mutateAsync(active.id); setActive(null); }}
      onClose={() => { setActive(null); setPending(null); window.getSelection()?.removeAllRanges(); }} />
    <footer aria-hidden={!barsVisible} className={`absolute inset-x-0 bottom-0 z-20 bg-reader-paper text-reader-ink transition-opacity ${barsVisible ? "visible opacity-100" : "invisible pointer-events-none opacity-0"}`}>
      <div role="progressbar" aria-label="Rolagem do capítulo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-[3px] w-full bg-reader-line"><div className="h-full bg-brand" style={{ width: `${percent}%` }} /></div>
      <p className="px-6 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 text-center font-sans text-[13px]">Cap. {currentIndex >= 0 ? currentIndex + 1 : cap} de {book.capitulos.length} · {percent}%</p>
    </footer>
  </div>;
}

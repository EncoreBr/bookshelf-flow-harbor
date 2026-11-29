import { useEffect, useRef, useState, type RefObject } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useBookProgress, useReadingSession } from "./use-reading-data";
import { addReadRange, bookFraction, deviceLabel, IDLE_MS, MAX_UNFINISHED_FRACTION, paragraphAtPosition, pendingPoint, RESUME_HIGHLIGHT_MS, resumeParagraphOffset, SAVE_INTERVAL_MS, sessionSeconds, storePoint, textPosition } from "@/lib/reading-progress";
import { enqueueSession, flushReadingQueue } from "@/lib/reading-writes";

type Book = { id: number; slug: string; capitulos: Array<{ id: number; ordem: number; palavras: number }> };
type LiveSession = { start: number; last: number; first: number; lastChapter: number; focus: boolean; ranges: Map<number, Array<[number, number]>> };
export function useReadingTracker({ book, cap, explicitCap, loaded, scroller, focus, layoutKey = "" }: {
  book: Book; cap: number; explicitCap: boolean; loaded: boolean; scroller: RefObject<HTMLElement | null>; focus: boolean; layoutKey?: string;
}) {
  const auth = useReadingSession();
  const progress = useBookProgress(book.id);
  const navigate = useNavigate();
  const router = useRouter();
  const client = useQueryClient();
  const [highlight, setHighlight] = useState<number | null>(null);
  const [labelVisible, setLabelVisible] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const state = useRef({ live: null as LiveSession | null, completing: false, previous: 0, previousTop: 0,
    inputUntil: 0, settled: false, skipFirst: true, resumeTop: null as number | null, layout: "" });
  const latest = useRef({ auth, focus, cap, layoutKey });
  latest.current = { auth, focus, cap, layoutKey };
  const resume = useRef<{ chapter: number; position: number } | null>(null);
  const chose = useRef(false);
  const restoredCap = useRef<number | null>(null);
  const owner = auth.session?.user.id ?? null;
  const flush = useRef<(unload?: boolean) => Promise<void>>(async () => {});
  flush.current = async (unload = false) => {
    const session = latest.current.auth.session;
    if (!session) return;
    const changed = await flushReadingQueue(session, unload);
    if (changed.length) void client.invalidateQueries({ queryKey: ["private-reading", session.user.id] });
  };
  const finishSession = useRef<(end: number) => void>(() => {});
  finishSession.current = end => {
    const s = state.current;
    const live = s.live;
    s.live = null;
    if (!live) return;
    const seconds = sessionSeconds(live.start, Math.min(end, live.last + IDLE_MS));
    if (seconds === null) return;
    const currentOwner = latest.current.auth.session?.user.id ?? null;
    let words = 0;
    for (const chapter of book.capitulos) {
      const covered = (live.ranges.get(chapter.id) ?? []).reduce((sum, range) => sum + range[1] - range[0], 0);
      words += chapter.palavras * covered;
    }
    enqueueSession(currentOwner, book.id, { user_id: currentOwner ?? "guest", livro_id: book.id, inicio: new Date(live.start).toISOString(),
      fim: new Date(live.start + seconds * 1000).toISOString(), palavras_lidas: Math.round(words),
      capitulo_inicio: live.first, capitulo_fim: live.lastChapter, dispositivo: deviceLabel(window.innerWidth), modo_foco: live.focus });
  };
  function startSession(now: number, chapterId: number) {
    state.current.live = { start: now, last: now, first: chapterId, lastChapter: chapterId, focus: latest.current.focus, ranges: new Map() };
  }
  useEffect(() => {
    if (!auth.ready || progress.isPending || chose.current) return;
    chose.current = true;
    const point = progress.data;
    const chapter = point && book.capitulos.find(item => item.id === point.capitulo_id);
    if (!explicitCap && point && chapter) {
      resume.current = { chapter: chapter.ordem, position: point.posicao };
      if (chapter.ordem !== cap) void navigate({ to: "/ler/$slug", params: { slug: book.slug }, search: { cap: chapter.ordem }, replace: true });
    }
    setInitialized(true);
  }, [auth.ready, progress.isPending, progress.data, explicitCap, cap, book, navigate]);

  // Wait for text and fonts, then locate the saved character in the actual rendered paragraphs.
  useEffect(() => {
    const element = scroller.current;
    const chapter = book.capitulos.find(item => item.ordem === cap);
    if (!initialized || !loaded || !element || !chapter || restoredCap.current === cap) return;
    const target = resume.current;
    if (target && target.chapter !== cap) return;
    state.current.settled = false;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void (async () => {
      await document.fonts?.ready;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      if (disposed) return;
      const nodes = Array.from(element.querySelectorAll<HTMLElement>("[data-reading-paragraph]"));
      const paragraphs = nodes.map(node => node.textContent ?? "");
      const index = target ? paragraphAtPosition(paragraphs, target.position) : 0;
      const node = nodes[index];
      if (target && node) {
        const top = node.getBoundingClientRect().top - element.getBoundingClientRect().top + element.scrollTop;
        element.scrollTop = resumeParagraphOffset(top, element.clientHeight);
        setHighlight(index); setLabelVisible(true);
        state.current.resumeTop = element.scrollTop;
        timer = setTimeout(() => setLabelVisible(false), RESUME_HIGHLIGHT_MS);
      } else { element.scrollTop = 0; setHighlight(null); setLabelVisible(false); }
      state.current.previous = target?.position ?? 0;
      state.current.previousTop = element.scrollTop;
      state.current.skipFirst = true;
      state.current.inputUntil = 0;
      state.current.layout = latest.current.layoutKey;
      state.current.settled = true;
      restoredCap.current = cap;
      resume.current = null;
      if (state.current.live) state.current.live.lastChapter = chapter.id;
      else startSession(Date.now(), chapter.id);
    })();
    return () => { disposed = true; if (timer) clearTimeout(timer); void flush.current(); };
  }, [initialized, cap, loaded, scroller, book.id]);

  useEffect(() => {
    const s = state.current;
    s.layout = layoutKey; s.inputUntil = 0; s.skipFirst = true;
    s.previousTop = scroller.current?.scrollTop ?? 0;
  }, [layoutKey, scroller]);
  useEffect(() => { if (state.current.live && focus) state.current.live.focus = true; }, [focus]);
  useEffect(() => { if (owner) void flush.current(); }, [owner]);
  useEffect(() => {
    if (!initialized) return;
    const tick = setInterval(() => {
      const live = state.current.live;
      const now = Date.now();
      if (live && now - live.last >= IDLE_MS) finishSession.current(live.last + IDLE_MS);
      else if (live && now - live.start >= 21_600_000) {
        const last = live.lastChapter;
        finishSession.current(live.start + 21_600_000); startSession(now, last);
      }
      void flush.current();
    }, SAVE_INTERVAL_MS);
    const hide = () => { if (document.visibilityState === "hidden") void flush.current(true); };
    const leave = () => { finishSession.current(Date.now()); void flush.current(true); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    const unsubscribe = router.subscribe("onBeforeNavigate", event => {
      if (event.toLocation.pathname !== `/ler/${book.slug}`) leave();
      else void flush.current();
    });
    return () => { clearInterval(tick); document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", leave); unsubscribe(); leave(); };
  }, [initialized, book.slug, router]);

  function activity(scrolled: boolean) {
    const element = scroller.current;
    const chapter = book.capitulos.find(item => item.ordem === cap);
    const s = state.current;
    if (!initialized || !loaded || !s.settled || !element || !chapter || s.completing || document.visibilityState === "hidden") return;
    const now = Date.now();
    if (!scrolled) { s.inputUntil = now + 3000; return; }
    if (s.layout !== latest.current.layoutKey || now > s.inputUntil) return;
    if (s.skipFirst) { s.skipFirst = false; s.previousTop = element.scrollTop; return; }
    if (element.scrollTop === s.previousTop) return;
    s.previousTop = element.scrollTop;
    // A fitting text body and layout/restore scroll events never create progress.
    const nodes = Array.from(element.querySelectorAll<HTMLElement>("[data-reading-paragraph]"));
    const first = nodes[0]; const last = nodes[nodes.length - 1];
    if (!first || !last || last.getBoundingClientRect().bottom - first.getBoundingClientRect().top <= element.clientHeight - 152) return;
    if (s.resumeTop !== null && Math.abs(element.scrollTop - s.resumeTop) > element.clientHeight) {
      setHighlight(null); setLabelVisible(false); s.resumeTop = null;
    }
    if (s.live && now - s.live.last >= IDLE_MS) finishSession.current(s.live.last + IDLE_MS);
    if (!s.live) startSession(now, chapter.id);
    const live = s.live;
    if (live) { live.last = now; live.lastChapter = chapter.id; live.focus ||= focus; }
    const readingTop = element.getBoundingClientRect().top + 56;
    let index = nodes.findIndex(node => node.getBoundingClientRect().bottom > readingTop);
    if (index < 0) index = nodes.length - 1;
    const position = textPosition(nodes.map(node => node.textContent ?? ""), index);
    if (position === s.previous) return;
    if (live) live.ranges.set(chapter.id, addReadRange(live.ranges.get(chapter.id) ?? [], s.previous, position));
    s.previous = position;
    const fraction = Math.min(MAX_UNFINISHED_FRACTION, bookFraction(book.capitulos, chapter.id, position));
    storePoint(latest.current.auth.session?.user.id ?? null, book.id, { capitulo_id: chapter.id, posicao: position, pct_livro: fraction, lido_em: new Date(now).toISOString() });
  }
  async function complete() {
    const chapter = book.capitulos.find(item => item.ordem === cap);
    if (!initialized || !loaded || !chapter || book.capitulos[book.capitulos.length - 1]?.id !== chapter.id || state.current.completing) return;
    state.current.completing = true;
    storePoint(owner, book.id, { capitulo_id: chapter.id, posicao: 1, pct_livro: 1, lido_em: new Date().toISOString(), terminado: true });
    finishSession.current(Date.now());
    await flush.current();
    // Offline completion is durably queued first; the next session-ready cycle sends it.
    void navigate({ to: "/livro/$slug/terminado", params: { slug: book.slug } });
  }
  return { highlight, labelVisible, initialized, activity, complete };
}

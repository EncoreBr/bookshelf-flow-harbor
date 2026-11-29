import { useEffect, useRef, useState, type RefObject } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useBookProgress, useReadingSession } from "./use-reading-data";
import { acknowledgePoint, addReadRange, bookFraction, COMPLETE_FRACTION, deviceLabel, IDLE_MS, pendingPoint, RESUME_HIGHLIGHT_MS, resumeOffset, SAVE_INTERVAL_MS, scrollPosition, sessionSeconds, storePoint, type ReadingPoint } from "@/lib/reading-progress";
import { pendingSessions, storeSessions, writeReading, type ReadingInsert } from "@/lib/reading-writes";

type Book = { id: number; slug: string; capitulos: Array<{ id: number; ordem: number; palavras: number }> };
type LiveSession = { start: number; last: number; first: number; lastChapter: number; focus: boolean; ranges: Map<number, Array<[number, number]>> };
export function useReadingTracker({ book, cap, explicitCap, loaded, scroller, focus }: {
  book: Book; cap: number; explicitCap: boolean; loaded: boolean; scroller: RefObject<HTMLElement | null>; focus: boolean;
}) {
  const auth = useReadingSession();
  const progress = useBookProgress(book.id);
  const navigate = useNavigate();
  const router = useRouter();
  const client = useQueryClient();
  const [highlight, setHighlight] = useState<number | null>(null);
  const [initialized, setInitialized] = useState(false);
  const state = useRef({ point: null as ReadingPoint | null, saved: "", live: null as LiveSession | null,
    queue: [] as ReadingInsert[], completing: false, busy: false, previous: 0 });
  const latest = useRef({ auth, focus, cap });
  latest.current = { auth, focus, cap };
  const resume = useRef<{ chapter: number; position: number } | null>(null);
  const chose = useRef(false);
  const owner = auth.session?.user.id ?? null;

  const flush = useRef<(unload?: boolean) => Promise<void>>(async () => {});
  flush.current = async (unload = false) => {
    const s = state.current;
    const session = latest.current.auth.session;
    if (!session || s.busy) return;
    s.busy = true;
    try {
      const point = s.point;
      const signature = point ? JSON.stringify(point) : "";
      if (point && signature !== s.saved) {
        const ok = await writeReading(session, "progresso", { ...point, livro_id: book.id, user_id: session.user.id }, unload);
        if (ok) {
          s.saved = signature;
          acknowledgePoint(session.user.id, book.id, point);
          client.setQueryData(["private-reading", session.user.id, "point", book.id], point);
          void client.invalidateQueries({ queryKey: ["private-reading", session.user.id, "continue"] });
        }
      }
      while (s.queue.length) {
        const row = s.queue[0];
        if (!row || row.user_id !== session.user.id) break;
        if (!await writeReading(session, "sessoes_leitura", row, unload)) break;
        s.queue.shift();
        storeSessions(session.user.id, book.id, s.queue);
        void client.invalidateQueries({ queryKey: ["private-reading", session.user.id, "time", book.id] });
      }
    } catch { /* Keep the latest point and pending inserts for the next cycle. */ }
    finally { s.busy = false; }
  };
  const finishSession = useRef<(end: number) => void>(() => {});
  finishSession.current = (end) => {
    const s = state.current;
    const live = s.live;
    s.live = null;
    if (!live) return;
    const seconds = sessionSeconds(live.start, Math.min(end, live.last + IDLE_MS));
    const session = latest.current.auth.session;
    if (seconds === null || !session) return;
    let words = 0;
    for (const chapter of book.capitulos) {
      const covered = (live.ranges.get(chapter.id) ?? []).reduce((sum, range) => sum + range[1] - range[0], 0);
      words += chapter.palavras * covered;
    }
    s.queue.push({ user_id: session.user.id, livro_id: book.id, inicio: new Date(live.start).toISOString(),
      fim: new Date(live.start + seconds * 1000).toISOString(), palavras_lidas: Math.round(words),
      capitulo_inicio: live.first, capitulo_fim: live.lastChapter, dispositivo: deviceLabel(window.innerWidth), modo_foco: live.focus });
    storeSessions(session.user.id, book.id, s.queue);
  };
  function startSession(now: number, chapterId: number) {
    state.current.live = { start: now, last: now, first: chapterId, lastChapter: chapterId, focus: latest.current.focus, ranges: new Map() };
  }
  // Pick a saved chapter only once, after the private query has completed on the browser.
  useEffect(() => {
    if (!auth.ready || progress.isPending || chose.current) return;
    chose.current = true;
    state.current.queue = pendingSessions(owner, book.id);
    const point = progress.data;
    const chapter = point && book.capitulos.find(item => item.id === point.capitulo_id);
    if (!explicitCap && point && chapter) {
      resume.current = { chapter: chapter.ordem, position: point.posicao };
      if (chapter.ordem !== cap) {
        void navigate({ to: "/ler/$slug", params: { slug: book.slug }, search: { cap: chapter.ordem }, replace: true });
        return;
      }
    }
    setInitialized(true);
  }, [auth.ready, progress.isPending, progress.data, explicitCap, cap, book, navigate]);
  useEffect(() => {
    const element = scroller.current;
    const chapter = book.capitulos.find(item => item.ordem === cap);
    if (!chose.current || !loaded || !element || !chapter) return;
    const target = resume.current;
    if (target && target.chapter !== cap) return;
    element.scrollTop = target ? resumeOffset(target.position, element.scrollHeight, element.clientHeight) : 0;
    state.current.previous = target?.position ?? 0;
    state.current.point = pendingPoint(owner, book.id);
    if (state.current.live) state.current.live.lastChapter = chapter.id;
    else startSession(Date.now(), chapter.id);
    setInitialized(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (target) {
      const paragraphs = Array.from(element.querySelectorAll<HTMLElement>("[data-reading-paragraph]"));
      const index = paragraphs.findIndex(paragraph => paragraph.getBoundingClientRect().bottom >= element.getBoundingClientRect().top + 100);
      setHighlight(Math.max(0, index));
      timer = setTimeout(() => setHighlight(null), RESUME_HIGHLIGHT_MS);
      resume.current = null;
    }
    return () => { if (timer) clearTimeout(timer); void flush.current(); };
  }, [cap, loaded, auth.ready, progress.isPending, scroller, book.id]);
  useEffect(() => {
    if (state.current.live && focus) state.current.live.focus = true;
  }, [focus]);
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
  }, [initialized, book.slug, router, owner]);

  function activity(scrolled: boolean, end = false) {
    const element = scroller.current;
    const chapter = book.capitulos.find(item => item.ordem === cap);
    const s = state.current;
    if (!initialized || !loaded || !element || !chapter || s.completing || document.visibilityState === "hidden") return;
    const now = Date.now();
    if (s.live && now - s.live.last >= IDLE_MS) finishSession.current(s.live.last + IDLE_MS);
    if (!s.live) startSession(now, chapter.id);
    const live = s.live;
    if (live) { live.last = now; live.lastChapter = chapter.id; live.focus ||= focus; }
    if (!scrolled) return;
    const position = end ? 1 : scrollPosition(element.scrollTop, element.scrollHeight, element.clientHeight);
    if (position === s.previous) return;
    if (live) live.ranges.set(chapter.id, addReadRange(live.ranges.get(chapter.id) ?? [], s.previous, position));
    s.previous = position;
    const fraction = bookFraction(book.capitulos, chapter.id, position);
    s.point = { capitulo_id: chapter.id, posicao: position, pct_livro: fraction, lido_em: new Date(now).toISOString() };
    storePoint(owner, book.id, s.point);
    if (fraction >= COMPLETE_FRACTION) {
      s.completing = true;
      finishSession.current(now);
      void flush.current().finally(() => {
        void navigate({ to: "/livro/$slug/terminado", params: { slug: book.slug } });
      });
    }
  }
  return { highlight, initialized, activity, complete: () => activity(true, true) };
}
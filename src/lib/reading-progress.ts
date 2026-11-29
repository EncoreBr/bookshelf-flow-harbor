import { z } from "zod";

export const SAVE_INTERVAL_MS = 10_000;
export const IDLE_MS = 120_000;
export const MAX_UNFINISHED_FRACTION = 0.98;
export const RESUME_HIGHLIGHT_MS = 3000;
export const pointSchema = z.object({
  capitulo_id: z.number().int().positive(), posicao: z.number().min(0).max(1),
  pct_livro: z.number().min(0).max(1), lido_em: z.string().datetime(),
  // Só o botão "Terminar" grava terminado: true; sem ele o ponto nunca conclui o livro.
  terminado: z.literal(true).optional(),
});
export type ReadingPoint = z.infer<typeof pointSchema>;
export type WeightedChapter = { id: number; palavras: number };
export function bookFraction(chapters: WeightedChapter[], chapterId: number, position: number) {
  const total = chapters.reduce((sum, chapter) => sum + Math.max(0, chapter.palavras), 0);
  const index = chapters.findIndex(chapter => chapter.id === chapterId);
  if (index < 0) return 0;
  const weights = chapters.map(chapter => total ? Math.max(0, chapter.palavras) : 1);
  const before = weights.slice(0, index).reduce((sum, words) => sum + words, 0);
  return (before + (weights[index] ?? 0) * Math.max(0, Math.min(1, position))) / (total || chapters.length);
}
export function paragraphStarts(paragraphs: string[]) {
  let offset = 0;
  return paragraphs.map(text => { const start = offset; offset += text.length + 2; return start; });
}
export function textPosition(paragraphs: string[], index: number) {
  const total = paragraphs.join("\n\n").length;
  return total ? (paragraphStarts(paragraphs)[index] ?? 0) / total : 0;
}
export function paragraphAtPosition(paragraphs: string[], position: number) {
  const character = Math.floor(Math.max(0, Math.min(1, position)) * paragraphs.join("\n\n").length + 0.000001);
  const starts = paragraphStarts(paragraphs);
  let index = 0;
  for (let i = 0; i < starts.length; i++) if ((starts[i] ?? 0) <= character) index = i;
  return index;
}
export function resumeParagraphOffset(paragraphTop: number, viewport: number) {
  return Math.max(0, paragraphTop - viewport * 0.25);
}
export function sessionSeconds(start: number, end: number) {
  const seconds = Math.floor((end - start) / 1000);
  return seconds < 15 ? null : Math.min(21_600, seconds);
}
export function deviceLabel(width: number) { return width < 640 ? "celular" : width < 1024 ? "tablet" : "desktop"; }
export function newestPoint(a: ReadingPoint | null, b: ReadingPoint | null) {
  return !a ? b : !b ? a : Date.parse(a.lido_em) > Date.parse(b.lido_em) ? a : b;
}
// v2: a versão anterior podia gravar pct_livro = 1 por rolagem (conclusão automática).
// As chaves antigas são descartadas sem envio (purgeLegacyReading).
export const POINT_KEY = "bookshelf-v2-point";
export const POINT_PENDING_KEY = "bookshelf-v2-point-pending";
export const SESSIONS_KEY = "bookshelf-v2-sessions";
const LEGACY_PREFIXES = ["bookshelf-point:", "bookshelf-point-pending:", "bookshelf-sessions:"];
export function purgeLegacyReading() {
  try {
    const old: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? "";
      if (LEGACY_PREFIXES.some(prefix => key.startsWith(prefix))) old.push(key);
    }
    old.forEach(key => localStorage.removeItem(key));
  } catch { /* Storage may be unavailable. */ }
}
/** Ponto sem "Terminar" explícito nunca passa de MAX_UNFINISHED_FRACTION. */
export function safePoint(point: ReadingPoint): ReadingPoint {
  if (point.terminado) return point;
  return { ...point, posicao: Math.min(point.posicao, MAX_UNFINISHED_FRACTION), pct_livro: Math.min(point.pct_livro, MAX_UNFINISHED_FRACTION) };
}
/** Linha para a tabela progresso: sem o campo local "terminado". */
export function pointRow(point: ReadingPoint) {
  const { terminado: _terminado, ...row } = safePoint(point);
  return row;
}
export function localPoint(owner: string | null, bookId: number): ReadingPoint | null {
  try {
    const result = pointSchema.safeParse(JSON.parse(localStorage.getItem(`${POINT_KEY}:${owner ?? "guest"}:${bookId}`) ?? "null"));
    return result.success ? result.data : null;
  } catch { return null; }
}
export function storePoint(owner: string | null, bookId: number, point: ReadingPoint) {
  try {
    localStorage.setItem(`${POINT_KEY}:${owner ?? "guest"}:${bookId}`, JSON.stringify(point));
    localStorage.setItem(`${POINT_PENDING_KEY}:${owner ?? "guest"}:${bookId}`, point.lido_em);
  } catch { /* Optional offline storage. */ }
}
export function pendingPoint(owner: string | null, bookId: number) {
  try { return localStorage.getItem(`${POINT_PENDING_KEY}:${owner ?? "guest"}:${bookId}`) ? localPoint(owner, bookId) : null; }
  catch { return null; }
}
export function acknowledgePoint(owner: string, bookId: number, point: ReadingPoint) {
  try {
    const key = `${POINT_PENDING_KEY}:${owner}:${bookId}`;
    if (localStorage.getItem(key) === point.lido_em) localStorage.removeItem(key);
  } catch { /* Optional offline storage. */ }
}

// Merge traversed intervals, so re-reading the same area does not inflate word estimates.
export function addReadRange(ranges: Array<[number, number]>, from: number, to: number) {
  const sorted = [...ranges, [Math.min(from, to), Math.max(from, to)] as [number, number]].sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  return merged;
}
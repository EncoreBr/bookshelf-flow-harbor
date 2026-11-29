import { z } from "zod";

export const SAVE_INTERVAL_MS = 10_000;
export const IDLE_MS = 120_000;
export const MAX_UNFINISHED_FRACTION = 0.98;
export const RESUME_HIGHLIGHT_MS = 3000;
export const pointSchema = z.object({
  capitulo_id: z.number().int().positive(), posicao: z.number().min(0).max(1),
  pct_livro: z.number().min(0).max(1), lido_em: z.string().datetime(),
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
export function localPoint(owner: string | null, bookId: number): ReadingPoint | null {
  try {
    const result = pointSchema.safeParse(JSON.parse(localStorage.getItem(`bookshelf-point:${owner ?? "guest"}:${bookId}`) ?? "null"));
    return result.success ? result.data : null;
  } catch { return null; }
}
export function storePoint(owner: string | null, bookId: number, point: ReadingPoint) {
  try {
    localStorage.setItem(`bookshelf-point:${owner ?? "guest"}:${bookId}`, JSON.stringify(point));
    localStorage.setItem(`bookshelf-point-pending:${owner ?? "guest"}:${bookId}`, point.lido_em);
  } catch { /* Optional offline storage. */ }
}
export function pendingPoint(owner: string | null, bookId: number) {
  try { return localStorage.getItem(`bookshelf-point-pending:${owner ?? "guest"}:${bookId}`) ? localPoint(owner, bookId) : null; }
  catch { return null; }
}
export function acknowledgePoint(owner: string, bookId: number, point: ReadingPoint) {
  try {
    const key = `bookshelf-point-pending:${owner}:${bookId}`;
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
export type VitrineFilters = { leituraCurta?: boolean; maxMinutos?: number; limite?: number };
export type ExploreFilters = { q: string; nivel: 1 | 2 | 3 | null; maxMinutos: number | null; tema: number | null };
export const STARTER_FILTERS = { leituraCurta: true, limite: 1 } satisfies VitrineFilters;
export const SHORT_READS_FILTERS = { leituraCurta: true, maxMinutos: 15, limite: 12 } satisfies VitrineFilters;
export const EXPLORE_PAGE_SIZE = 20;
export function normalizeFilters(filters: VitrineFilters) {
  return {
    leituraCurta: filters.leituraCurta ?? false,
    maxMinutos: filters.maxMinutos ?? null,
    limite: Math.min(100, Math.max(1, Math.trunc(filters.limite ?? 12))),
  };
}
export function normalizeExploreFilters(filters: ExploreFilters): ExploreFilters {
  return { q: filters.q.trim().slice(0, 200), nivel: filters.nivel, maxMinutos: filters.maxMinutos, tema: filters.tema };
}
export function parseExploreSearch(search: Record<string, unknown>): ExploreFilters {
  const numberParam = (value: unknown) => typeof value === "string" || typeof value === "number" ? Number(value) : null;
  const level = numberParam(search["nivel"]);
  const duration = numberParam(search["maxMinutos"]);
  const theme = numberParam(search["tema"]);
  return {
    q: typeof search["q"] === "string" ? search["q"].slice(0, 200) : "",
    nivel: level === 1 || level === 2 || level === 3 ? level : null,
    maxMinutos: duration === 15 || duration === 60 || duration === 180 ? duration : null,
    tema: theme !== null && Number.isInteger(theme) && theme > 0 ? theme : null,
  };
}
export function formatReadingTime(minutes: number) {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `≈ ${total} min`;
  return `≈ ${Math.floor(total / 60)} h ${total % 60} min de leitura`;
}
export function filterMoreFromAuthor<T extends { id: number; colecao_id: number | null }>(
  books: T[], current: { id: number; colecao_id: number | null },
) {
  const excludedCollection = current.colecao_id ?? current.id;
  const seen = new Set<number>();
  return books.filter(book => {
    if (book.id === current.id || book.colecao_id === excludedCollection || seen.has(book.id)) return false;
    seen.add(book.id);
    return true;
  }).slice(0, 6);
}

export type VitrineFilters = { leituraCurta?: boolean; maxMinutos?: number; limite?: number };
export type ExploreFilters = { q: string; nivel: 1 | 2 | 3 | null; maxMinutos: number | null; tema: number | null; tipo?: string | null };
export const STARTER_FILTERS = { leituraCurta: true, limite: 1 } satisfies VitrineFilters;
export const SHORT_READS_FILTERS = { leituraCurta: true, maxMinutos: 15, limite: 60 } satisfies VitrineFilters;
/** Vitrine variada: tira o que já está na estante e alterna autores (no máximo 2 seguidos do mesmo). */
export function diverseShelf<T extends { id: number; autores: string | null }>(books: T[], exclude: Set<number> = new Set(), max = 12): T[] {
  const byAuthor = new Map<string, T[]>();
  for (const book of books) {
    if (exclude.has(book.id)) continue;
    const key = book.autores ?? "";
    byAuthor.set(key, [...(byAuthor.get(key) ?? []), book]);
  }
  const queues = [...byAuthor.values()];
  const result: T[] = [];
  while (result.length < max && queues.some(q => q.length)) {
    for (const queue of queues) {
      for (let i = 0; i < 2 && queue.length && result.length < max; i++) result.push(queue.shift()!);
    }
  }
  return result;
}
export const EXPLORE_PAGE_SIZE = 20;
export function normalizeFilters(filters: VitrineFilters) {
  return {
    leituraCurta: filters.leituraCurta ?? false,
    maxMinutos: filters.maxMinutos ?? null,
    limite: Math.min(100, Math.max(1, Math.trunc(filters.limite ?? 12))),
  };
}
export function normalizeExploreFilters(filters: ExploreFilters): ExploreFilters {
  return { q: filters.q.trim().slice(0, 200), nivel: filters.nivel, maxMinutos: filters.maxMinutos, tema: filters.tema, tipo: filters.tipo ?? null };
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
    tipo: typeof search["tipo"] === "string" ? search["tipo"] : null,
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

export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_MIN_LENGTH = 2;
export const BOOK_TYPES = [
  { label: "Contos", value: "conto" }, { label: "Romances", value: "romance" },
  { label: "Novelas", value: "novela" }, { label: "Poesia", value: "poesia" },
  { label: "Teatro", value: "teatro" },
] as const;
export function isBrowseMode(filters: ExploreFilters) {
  return !filters.q.trim() && filters.nivel === null && filters.maxMinutos === null && filters.tema === null && !filters.tipo;
}
export function sortAuthors<T extends { obras: number; contos: number; nome: string }>(authors: T[]) {
  return [...authors].sort((a, b) => (b.obras + b.contos) - (a.obras + a.contos) || a.nome.localeCompare(b.nome, "pt-BR"));
}
export function topWorkAuthors<T extends { obras: number; nome: string }>(authors: T[]) {
  return [...authors].filter(author => author.obras > 0).sort((a, b) => b.obras - a.obras || a.nome.localeCompare(b.nome, "pt-BR")).slice(0, 4);
}
export function groupAuthorBooks<T extends { colecao_id: number | null; colecao_titulo: string | null; ano_publicacao: number | null; ordem_colecao: number | null; titulo: string }>(books: T[]) {
  const obras = books.filter(book => book.colecao_id === null).sort((a, b) => (a.ano_publicacao ?? Infinity) - (b.ano_publicacao ?? Infinity) || a.titulo.localeCompare(b.titulo, "pt-BR"));
  const groups = new Map<number, { id: number; titulo: string; livros: T[] }>();
  for (const book of books) {
    if (book.colecao_id === null) continue;
    const group = groups.get(book.colecao_id) ?? { id: book.colecao_id, titulo: book.colecao_titulo ?? "Contos", livros: [] };
    group.livros.push(book);
    groups.set(book.colecao_id, group);
  }
  const contos = [...groups.values()].map(group => ({ ...group, livros: group.livros.sort((a, b) => (a.ordem_colecao ?? Infinity) - (b.ordem_colecao ?? Infinity) || a.titulo.localeCompare(b.titulo, "pt-BR")) }));
  return { obras, contos };
}
export function authorInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(word => !["de", "da", "do", "dos", "das", "e"].includes(word.toLowerCase()));
  return [words[0]?.[0], words.length > 1 ? words.at(-1)?.[0] : ""].join("").toUpperCase();
}
export function authorYears(birth: number | null, death: number | null) {
  return birth !== null && death !== null ? `${birth}–${death}` : birth !== null ? `Nasc. ${birth}` : death !== null ? `Fal. ${death}` : "Anos não informados";
}

export function countLabel(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}
export function trailCountLabel(books: ReadonlyArray<{ tipo: string | null }>) {
  const storiesOnly = books.length > 0 && books.every(book => book.tipo === "conto");
  return countLabel(books.length, storiesOnly ? "conto" : "livro", storiesOnly ? "contos" : "livros");
}

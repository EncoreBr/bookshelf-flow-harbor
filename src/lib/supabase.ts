import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getChapterSupport, getReaderBook, getReaderChapter, getAutor, getAutores, getCategorias, getExplorar, getLivro, getTrilhas, getVitrine } from "./catalog.functions";
import { normalizeExploreFilters, normalizeFilters, type ExploreFilters, type VitrineFilters } from "./catalog-rules";

// Share the connected anon client rather than creating a second browser session.
export { supabase } from "@/integrations/supabase/client";
export const vitrineOptions = (filters: VitrineFilters = {}) => queryOptions({
  queryKey: ["vitrine", normalizeFilters(filters)],
  queryFn: () => getVitrine({ data: normalizeFilters(filters) }),
  staleTime: 60_000,
});
export const trilhasOptions = () => queryOptions({
  queryKey: ["trilhas"], queryFn: () => getTrilhas(), staleTime: 60_000,
});
export const explorarOptions = (filters: ExploreFilters) => queryOptions({
  queryKey: ["explorar", normalizeExploreFilters(filters)],
  queryFn: () => getExplorar({ data: normalizeExploreFilters(filters) }),
  staleTime: 60_000,
});
export const categoriasOptions = () => queryOptions({
  queryKey: ["categorias"], queryFn: () => getCategorias(), staleTime: 60_000,
});
export const livroOptions = (slug: string) => queryOptions({
  queryKey: ["livro", slug], queryFn: () => getLivro({ data: { slug } }), staleTime: 60_000,
});
export function useVitrine(filters: VitrineFilters = {}) { return useSuspenseQuery(vitrineOptions(filters)); }
export function useTrilhas() { return useSuspenseQuery(trilhasOptions()); }

export const autoresOptions = () => queryOptions({
  queryKey: ["autores"], queryFn: () => getAutores(), staleTime: 60_000,
});
export const autorOptions = (slug: string) => queryOptions({
  queryKey: ["autor", slug], queryFn: () => getAutor({ data: { slug } }), staleTime: 60_000,
});

export const readerBookOptions = (slug: string) => queryOptions({
  queryKey: ["reader-book", slug], queryFn: () => getReaderBook({ data: { slug } }), staleTime: 60_000,
});
export const readerChapterOptions = (livroId: number, ordem: number) => queryOptions({
  queryKey: ["reader-chapter", livroId, ordem], queryFn: () => getReaderChapter({ data: { livroId, ordem } }), staleTime: 300_000,
});
export const chapterSupportOptions = (capituloId: number) => queryOptions({
  queryKey: ["chapter-support", capituloId], queryFn: () => getChapterSupport({ data: { capituloId } }), staleTime: 600_000,
});

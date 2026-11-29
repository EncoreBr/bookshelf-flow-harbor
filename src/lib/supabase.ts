import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getAutor, getAutores, getCategorias, getExplorar, getLivro, getTrilhas, getVitrine } from "./catalog.functions";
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

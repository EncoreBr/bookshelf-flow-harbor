import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getTrilhas, getVitrine } from "./catalog.functions";
import { normalizeFilters, type VitrineFilters } from "./catalog-rules";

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
export function useVitrine(filters: VitrineFilters = {}) { return useSuspenseQuery(vitrineOptions(filters)); }
export function useTrilhas() { return useSuspenseQuery(trilhasOptions()); }
export type VitrineFilters = { leituraCurta?: boolean; maxMinutos?: number; limite?: number };
export const STARTER_FILTERS = { leituraCurta: true, limite: 1 } satisfies VitrineFilters;
export const SHORT_READS_FILTERS = { leituraCurta: true, maxMinutos: 15, limite: 12 } satisfies VitrineFilters;
export function normalizeFilters(filters: VitrineFilters) {
  return {
    leituraCurta: filters.leituraCurta ?? false,
    maxMinutos: filters.maxMinutos ?? null,
    limite: Math.min(100, Math.max(1, Math.trunc(filters.limite ?? 12))),
  };
}
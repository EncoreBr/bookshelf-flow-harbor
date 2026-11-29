import { queryOptions } from "@tanstack/react-query";
import { getCatalogTitle } from "./detail.functions";
export const catalogTitleOptions = (kind: "livro" | "trilha", slug: string) => queryOptions({
  queryKey: ["catalog-title", kind, slug], queryFn: () => getCatalogTitle({ data: { kind, slug } }), staleTime: 60_000,
});
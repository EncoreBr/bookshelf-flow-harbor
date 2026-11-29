import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogError, CatalogNotFound, HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { catalogTitleOptions } from "@/lib/catalog-detail";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/trilha/$slug")({
  loader: async ({ context, params }) => {
    const title = await context.queryClient.ensureQueryData(catalogTitleOptions("trilha", params.slug));
    if (!title) throw notFound();
    return { title };
  },
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "Trilha indisponível", "Trilhas de leitura de clássicos no BookShelf."),
  pendingComponent: HomeSkeleton, errorComponent: CatalogError, notFoundComponent: CatalogNotFound,
  component: TrailPage,
});
function TrailPage() {
  const { slug } = Route.useParams();
  const { data: title } = useSuspenseQuery(catalogTitleOptions("trilha", slug));
  return <AppShell><h1 className="font-display text-2xl font-semibold">{title}</h1></AppShell>;
}
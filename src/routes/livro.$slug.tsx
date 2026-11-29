import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { CatalogError, CatalogNotFound, HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { catalogTitleOptions } from "@/lib/catalog-detail";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/livro/$slug")({
  loader: async ({ context, params }) => {
    const title = await context.queryClient.ensureQueryData(catalogTitleOptions("livro", params.slug));
    if (!title) throw notFound();
    return { title };
  },
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "Livro indisponível", "Clássicos em domínio público no BookShelf."),
  pendingComponent: HomeSkeleton, errorComponent: CatalogError, notFoundComponent: CatalogNotFound,
  component: BookPage,
});
function BookPage() {
  const { slug } = Route.useParams();
  const { data: title } = useSuspenseQuery(catalogTitleOptions("livro", slug));
  return <AppShell><h1 className="font-display text-2xl font-semibold">{title}</h1></AppShell>;
}
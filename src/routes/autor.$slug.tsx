import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { HomeSkeleton } from "@/components/bookshelf/catalog-states";
import { AuthorIdentity, AuthorMonogram, CatalogBookCard, SectionEmpty, SectionError } from "@/components/bookshelf/catalog-browse";
import { Button } from "@/components/ui/button";
import { autorOptions } from "@/lib/supabase";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/autor/$slug")({
  loader: async ({ context, params }) => {
    const author = await context.queryClient.ensureQueryData(autorOptions(params.slug));
    if (!author) throw notFound();
    return { name: author.nome };
  },
  head: ({ loaderData }) => pageHead(loaderData?.name ?? "Autor indisponível", loaderData ? `Explore obras e contos de ${loaderData.name} em domínio público no BookShelf.` : "Encontre autores de clássicos em domínio público no BookShelf."),
  pendingComponent: () => <HomeSkeleton active="Explorar" />,
  errorComponent: AuthorError,
  notFoundComponent: AuthorUnavailable,
  component: AuthorPage,
});
function AuthorError() {
  const router = useRouter();
  return <AppShell active="Explorar"><SectionError authors retry={() => void router.invalidate()} /></AppShell>;
}
function AuthorUnavailable() {
  return <AppShell active="Explorar"><div className="space-y-5 py-8"><h1 className="font-display text-2xl font-semibold">Este autor não está disponível.</h1><Button variant="secondary" asChild><Link to="/explorar" search={{ q: "", nivel: null, maxMinutos: null, tema: null, tipo: null }}>Voltar ao Explorar</Link></Button></div></AppShell>;
}
function AuthorPage() {
  const { slug } = Route.useParams();
  const { data: author } = useSuspenseQuery(autorOptions(slug));
  if (!author) return <AuthorUnavailable />;
  return <AppShell active="Explorar"><div className="space-y-9">
    <header className="flex items-start gap-5"><AuthorMonogram name={author.nome} large /><div className="flex min-w-0 flex-col gap-2"><h1 className="break-words font-display text-3xl font-semibold leading-tight">{author.nome}</h1><AuthorIdentity author={author} /></div></header>
    <section aria-labelledby="author-works"><h2 id="author-works" className="mb-5 font-display text-xl font-semibold">Obras</h2>
      {author.livros.obras.length ? <ul className="space-y-4">{author.livros.obras.map(book => <li key={book.id}><CatalogBookCard book={book} /></li>)}</ul> : <SectionEmpty>Nenhuma obra disponível no momento.</SectionEmpty>}
    </section>
    <section aria-labelledby="author-stories"><h2 id="author-stories" className="mb-5 font-display text-xl font-semibold">Contos</h2>
      {author.livros.contos.length ? <div className="space-y-6">{author.livros.contos.map(group => <div key={group.id}>
        <h3 className="mb-3 font-display text-lg font-semibold">{group.titulo}</h3>
        <ul className="divide-y divide-line">{group.livros.map(book => <li key={book.id}><Link to="/livro/$slug" params={{ slug: book.slug }} className="ui-control flex min-h-11 text-sm text-ink h-auto min-h-11 w-full justify-between gap-4 whitespace-normal rounded-sm px-1 py-3 text-left no-underline font-semibold hover:bg-brand-subtle"><span className="min-w-0 break-words">{book.titulo}</span><span className="shrink-0 text-[13px] font-normal text-ink-muted">{book.minutos_leitura !== null ? `≈ ${book.minutos_leitura} min` : "Tempo não informado"}</span></Link></li>)}</ul>
      </div>)}</div> : <SectionEmpty>Nenhum conto disponível no momento.</SectionEmpty>}
    </section>
  </div></AppShell>;
}
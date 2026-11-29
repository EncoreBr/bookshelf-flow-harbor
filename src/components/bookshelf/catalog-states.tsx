import { useQueryClient, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AppShell } from "./app-shell";

export function CatalogEmpty() { return <p className="py-5 text-sm leading-relaxed text-ink-muted">O acervo está chegando. Volte em instantes.</p>; }
export function CatalogError({ active = "Início" }: { active?: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const boundary = useQueryErrorResetBoundary();
  return <AppShell active={active}><div role="alert" className="space-y-5 py-8">
    <p>Não conseguimos carregar os livros.</p>
    <Button variant="primary" onClick={() => {
      boundary.reset();
      void client.resetQueries({ queryKey: ["vitrine"] });
      void client.resetQueries({ queryKey: ["trilhas"] });
      void client.resetQueries({ queryKey: ["catalog-title"] });
      void client.resetQueries({ queryKey: ["explorar"] });
      void client.resetQueries({ queryKey: ["categorias"] });
      void client.resetQueries({ queryKey: ["livro"] });
      void router.invalidate();
    }}>Tentar de novo</Button>
  </div></AppShell>;
}
export function CatalogNotFound() { return <AppShell><p className="mb-5">Esta leitura não está disponível.</p><Button asChild><Link to="/">Voltar ao início</Link></Button></AppShell>; }
export function HomeSkeleton({ active = "Início" }: { active?: string }) { return <AppShell active={active}><div role="status" aria-label="Carregando acervo" className="space-y-9">
  <div className="h-7 w-48 rounded-md bg-line motion-safe:animate-pulse" />
  <div className="flex gap-5 rounded-card border border-line bg-surface p-5"><div className="h-[180px] w-[120px] shrink-0 rounded-cover bg-line motion-safe:animate-pulse" /><div className="flex-1 space-y-4 py-3"><div className="h-6 rounded-md bg-line" /><div className="h-4 w-3/4 rounded-md bg-line" /><div className="h-12 rounded-full bg-line" /></div></div>
  <div className="h-6 w-3/4 rounded-md bg-line" /><div className="flex gap-5 overflow-hidden">{[0, 1, 2, 3].map(i => <div key={i} className="h-[150px] w-[108px] shrink-0 rounded-cover bg-line motion-safe:animate-pulse" />)}</div>
</div></AppShell>; }
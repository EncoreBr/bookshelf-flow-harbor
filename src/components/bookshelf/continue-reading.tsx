import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BookCover, ProgressBar } from "./reading-ui";
import { useContinueReading, useReadingSession } from "@/hooks/use-reading-data";
import type { ReactNode } from "react";

export function ContinueReading({ fallback }: { fallback: ReactNode }) {
  const { ready, session } = useReadingSession();
  const reading = useContinueReading();
  if (!ready || !session || reading.isError) return <>{fallback}</>;
  if (reading.isPending) return <section aria-label="Continuar de onde parei"><div role="status" aria-label="Carregando sua leitura" className="h-[300px] rounded-card border border-line bg-surface p-5 motion-safe:animate-pulse"><div className="h-40 w-[108px] rounded-cover bg-line" /></div></section>;
  const first = reading.data?.[0];
  if (!first) return <>{fallback}</>;
  return <section aria-labelledby="continue-heading">
    <h1 id="continue-heading" className="mb-5 font-display text-2xl font-semibold">Continuar de onde parei</h1>
    <article className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-4 sm:gap-6"><BookCover title={first.titulo} author={first.autores ?? ""} variant={first.capa_variante ?? "brand"} className="w-[108px] sm:w-[120px]" /><div className="min-w-0 flex-1 space-y-3">
        <h2 className="break-words font-display text-xl font-semibold leading-snug">{first.titulo}</h2><p className="text-[13px] text-ink-muted">{first.autores}</p>
        <p className="text-[13px] text-ink-muted">{first.capitulo_titulo && first.capitulo_titulo !== first.titulo ? `Cap. ${first.capitulo_ordem ?? 1} · ` : ""}faltam ≈ {first.minutos_restantes ?? "—"} min</p>
        <ProgressBar value={first.pct ?? 0} />
      </div></div>
      <Button variant="primary" className="mt-5 w-full sm:w-auto" asChild><Link to="/ler/$slug" params={{ slug: first.slug }}>Continuar</Link></Button>
    </article>
    {(reading.data?.length ?? 0) > 1 && <div className="mt-5"><h2 className="mb-3 text-sm font-semibold">Também lendo</h2><ul className="flex gap-3">{reading.data?.slice(1, 4).map(book => <li key={book.slug}><Link to="/ler/$slug" params={{ slug: book.slug }} aria-label={`Continuar ${book.titulo}`} className="ui-control block rounded-cover"><BookCover title={book.titulo} author={book.autores ?? ""} variant={book.capa_variante ?? "brand"} size="custom" className="h-[84px] w-[60px]" /></Link></li>)}</ul></div>}
  </section>;
}
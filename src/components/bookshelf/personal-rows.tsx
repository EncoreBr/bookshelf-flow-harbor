import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { useReadingSession } from "@/hooks/use-reading-data";
import { CoverCarousel } from "./catalog-browse";

// Personalização por regras (H15 etapa 1): faixas da view sugestoes_leitora, que já
// devolve só as sugestões da leitora logada e exclui o que está na estante dela.
type Suggestion = {
  faixa: "autor" | "tamanho" | "nivel"; rotulo: string; relevancia: string; ordem_na_faixa: number;
  id: number; slug: string; titulo: string; autores: string | null; capa_variante: "brand" | "deep" | "paper" | null;
  minutos_leitura: number | null; colecao_titulo: string | null;
};
type Row = { key: string; title: string; books: Suggestion[] };

const MAX_AUTORES = 2;

export function groupSuggestions(rows: Suggestion[]): Row[] {
  const groups = new Map<string, Suggestion[]>();
  for (const row of rows) {
    const key = `${row.faixa}:${row.rotulo}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const all = [...groups.entries()].map(([key, books]) => ({ key, books: books.sort((a, b) => a.ordem_na_faixa - b.ordem_na_faixa) }));
  const autores = all.filter(g => g.key.startsWith("autor:"))
    .sort((a, b) => (b.books[0]?.relevancia ?? "").localeCompare(a.books[0]?.relevancia ?? ""))
    .slice(0, MAX_AUTORES)
    .map(g => ({ key: g.key, title: `Continue com ${g.books[0]?.rotulo ?? ""}`, books: g.books }));
  const outras = ["tamanho", "nivel"].flatMap(faixa => all.filter(g => g.key.startsWith(`${faixa}:`))
    .map(g => ({ key: g.key, title: g.books[0]?.rotulo ?? "", books: g.books })));
  return [...autores, ...outras].filter(row => row.books.length >= 2);
}

export function PersonalRows() {
  const { ready, session } = useReadingSession();
  const owner = session?.user.id ?? null;
  const query = useQuery({
    queryKey: ["private-reading", owner, "suggestions"], enabled: ready && !!owner, retry: 1,
    queryFn: async () => {
      // A view é mais nova que os tipos gerados; consulta sem tipagem e valida o formato.
      const db = supabase as unknown as SupabaseClient;
      const { data, error } = await db.from("sugestoes_leitora").select("*");
      if (error) throw error;
      return groupSuggestions((data ?? []) as Suggestion[]);
    },
  });
  if (!query.data?.length) return null;  // sem histórico ainda: a tela segue como antes
  return <>{query.data.map(row => <section key={row.key} aria-label={row.title} className="space-y-4">
    <h2 className="font-display text-xl font-semibold leading-snug">{row.title}</h2>
    <CoverCarousel label={row.title} books={row.books} showAuthor />
  </section>)}</>;
}

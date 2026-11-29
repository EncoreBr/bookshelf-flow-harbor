import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useReadingSession } from "./use-reading-data";

// Estante (H07): dados da leitora, sempre no navegador e com a sessão dela.
export type ShelfState = "quero_ler" | "lendo" | "lido";
export type ShelfBook = {
  livro_id: number; estado: ShelfState; adicionado_em: string; terminado_em: string | null;
  slug: string; titulo: string; autores: string | null; capa_variante: "brand" | "deep" | "paper" | null;
  nivel_linguagem: number | null; minutos_leitura: number | null; colecao_titulo: string | null; pct: number | null;
};

export function useShelf() {
  const { ready, session } = useReadingSession();
  const owner = session?.user.id ?? null;
  return useQuery({
    queryKey: ["private-reading", owner, "shelf"], enabled: ready && !!owner,
    queryFn: async (): Promise<ShelfBook[]> => {
      if (!owner) return [];
      const shelf = await supabase.from("estante").select("livro_id,estado,adicionado_em,terminado_em").eq("user_id", owner);
      if (shelf.error) throw shelf.error;
      const ids = (shelf.data ?? []).map(row => row.livro_id);
      if (!ids.length) return [];
      const [books, progress] = await Promise.all([
        supabase.from("vitrine_livros").select("id,slug,titulo,autores,capa_variante,nivel_linguagem,minutos_leitura,colecao_titulo").in("id", ids),
        supabase.from("progresso").select("livro_id,pct_livro").eq("user_id", owner).in("livro_id", ids),
      ]);
      if (books.error) throw books.error;
      const byId = new Map((books.data ?? []).map(book => [book.id, book]));
      const pct = new Map((progress.data ?? []).map(row => [row.livro_id, Math.round(Number(row.pct_livro) * 100)]));
      return (shelf.data ?? []).flatMap(row => {
        const book = byId.get(row.livro_id);
        if (!book?.slug || !book.titulo) return [];  // livro despublicado: some da estante
        return [{
          livro_id: row.livro_id, estado: row.estado as ShelfState, adicionado_em: row.adicionado_em, terminado_em: row.terminado_em,
          slug: book.slug, titulo: book.titulo, autores: book.autores, capa_variante: book.capa_variante,
          nivel_linguagem: book.nivel_linguagem, minutos_leitura: book.minutos_leitura, colecao_titulo: book.colecao_titulo,
          pct: pct.get(row.livro_id) ?? null,
        }];
      });
    },
    retry: 1,
  });
}

/** Botão "Salvar na estante": quero_ler ↔ fora da estante. Lendo e lido não são removidos por ele. */
export function useShelfToggle(bookId: number) {
  const { session } = useReadingSession();
  const owner = session?.user.id ?? null;
  const client = useQueryClient();
  const shelf = useShelf();
  const entry = shelf.data?.find(row => row.livro_id === bookId) ?? null;
  const mutation = useMutation({
    mutationFn: async (save: boolean) => {
      if (!owner) throw new Error("Sem sessão");
      const result = save
        ? await supabase.from("estante").upsert({ user_id: owner, livro_id: bookId, estado: "quero_ler" }, { onConflict: "user_id,livro_id", ignoreDuplicates: true })
        : await supabase.from("estante").delete().eq("user_id", owner).eq("livro_id", bookId).eq("estado", "quero_ler");
      if (result.error) throw result.error;
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["private-reading", owner, "shelf"] }),
  });
  return { entry, ready: !!owner && !shelf.isPending, pending: mutation.isPending, failed: mutation.isError, toggle: () => mutation.mutate(!entry) };
}

export function finishedThisMonth(books: ShelfBook[], now = new Date()) {
  return books.filter(book => book.estado === "lido" && book.terminado_em
    && new Date(book.terminado_em).getMonth() === now.getMonth() && new Date(book.terminado_em).getFullYear() === now.getFullYear()).length;
}

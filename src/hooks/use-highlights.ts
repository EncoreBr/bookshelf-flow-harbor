import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { useReadingSession } from "@/hooks/use-reading-data";
import type { Highlight } from "@/lib/highlights";

// Marcações da leitora (H08): lidas e gravadas no navegador com a sessão dela (RLS por user_id).
const db = () => supabase as unknown as SupabaseClient;

export function useHighlights(bookId: number, chapterId: number | undefined) {
  const { ready, session } = useReadingSession();
  const owner = session?.user.id ?? null;
  const client = useQueryClient();
  const key = ["private-reading", owner, "highlights", chapterId] as const;
  const list = useQuery({
    queryKey: key, enabled: ready && !!owner && !!chapterId, retry: 1,
    queryFn: async () => {
      const { data, error } = await db().from("marcacoes").select("id,inicio,fim,trecho,nota")
        .eq("user_id", owner).eq("capitulo_id", chapterId).order("inicio");
      if (error) throw error;
      return (data ?? []) as Highlight[];
    },
  });
  const refresh = () => client.invalidateQueries({ queryKey: key });
  const add = useMutation({
    mutationFn: async (input: { inicio: number; fim: number; trecho: string; nota?: string | null }) => {
      if (!owner || !chapterId) throw new Error("Sem sessão de leitura.");
      const { data, error } = await db().from("marcacoes")
        .insert({ user_id: owner, livro_id: bookId, capitulo_id: chapterId, ...input })
        .select("id,inicio,fim,trecho,nota").single();
      if (error) throw error;
      return data as Highlight;
    },
    onSuccess: highlight => { client.setQueryData<Highlight[]>(key, old => [...(old ?? []), highlight].sort((a, b) => a.inicio - b.inicio)); void refresh(); },
  });
  const note = useMutation({
    mutationFn: async ({ id, nota }: { id: number; nota: string | null }) => {
      const { error } = await db().from("marcacoes").update({ nota }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void refresh(),
  });
  const remove = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await db().from("marcacoes").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: id => { client.setQueryData<Highlight[]>(key, old => (old ?? []).filter(h => h.id !== id)); },
    onSettled: () => void refresh(),
  });
  return { highlights: list.data ?? [], available: !!owner && !!chapterId, add, note, remove };
}

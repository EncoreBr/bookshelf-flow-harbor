import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

// Public reads only; no session or elevated key is used during SSR.
const publicClient = createServerOnlyFn(() => {
  const key = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || "sb_publishable_y21aEqGYlp4bDA7nzl5R5A_BPMZxRRm";
  const url = import.meta.env['VITE_SUPABASE_URL'] || "https://nscguoaupggmymnixoon.supabase.co";
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
});

export const getVitrine = createServerFn({ method: "GET" })
  .inputValidator(z.object({ leituraCurta: z.boolean(), maxMinutos: z.number().positive().nullable(), limite: z.number().int().min(1).max(100) }))
  .handler(async ({ data: filters }) => {
    let query = publicClient().from("vitrine_livros")
      .select("id,slug,titulo,autores,capa_variante,nivel_linguagem,minutos_leitura,leitura_curta")
      .order("minutos_leitura", { ascending: true, nullsFirst: false }).order("id", { ascending: true })
      .limit(filters.limite);
    if (filters.leituraCurta) query = query.eq("leitura_curta", true);
    if (filters.maxMinutos !== null) query = query.lte("minutos_leitura", filters.maxMinutos);
    const { data, error } = await query;
    if (error) throw new Error("Não conseguimos carregar os livros.");
    return (data ?? []).flatMap(book => book.id !== null && book.slug && book.titulo
      ? [{ ...book, id: book.id, slug: book.slug, titulo: book.titulo }] : []);
  });

export const getTrilhas = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().from("trilhas")
    .select("id,slug,titulo,descricao,trilhas_livros(ordem,vitrine_livros(id,slug,titulo,autores,capa_variante))")
    .eq("publicada", true).order("ordem", { ascending: true });
  if (error) throw new Error("Não conseguimos carregar os livros.");
  return (data ?? []).map(trail => ({
    id: trail.id, slug: trail.slug, titulo: trail.titulo, descricao: trail.descricao,
    livros: trail.trilhas_livros.sort((a, b) => a.ordem - b.ordem).flatMap(item => {
      const book = item.vitrine_livros;
      return book?.id !== null && book?.id !== undefined && book.slug && book.titulo
        ? [{ id: book.id, slug: book.slug, titulo: book.titulo, autores: book.autores, capa_variante: book.capa_variante }] : [];
    }),
  }));
});
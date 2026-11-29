import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { filterMoreFromAuthor, sortAuthors, groupAuthorBooks, SEARCH_MIN_LENGTH } from "./catalog-rules";

// Public reads only; no session or elevated key is used during SSR.
const publicClient = createServerOnlyFn(() => {
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_y21aEqGYlp4bDA7nzl5R5A_BPMZxRRm";
  const url = import.meta.env["VITE_SUPABASE_URL"] || "https://nscguoaupggmymnixoon.supabase.co";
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

const summaryFields = "id,slug,titulo,autores,capa_variante,nivel_linguagem,minutos_leitura,leitura_curta,colecao_id,colecao_titulo,ordem_colecao";
const detailFields = "id,slug,titulo,subtitulo,tipo,autores,tradutores,ano_publicacao,capa_variante,nivel_linguagem,minutos_leitura,capitulos_qtd,sinopse,colecao_id,colecao_titulo,ordem_colecao";
const levelSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable();

export const getVitrine = createServerFn({ method: "GET" })
  .inputValidator(z.object({ leituraCurta: z.boolean(), maxMinutos: z.number().positive().nullable(), limite: z.number().int().min(1).max(100) }))
  .handler(async ({ data: filters }) => {
    let query = publicClient().from("vitrine_livros")
      .select(summaryFields)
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
    .select("id,slug,titulo,descricao,trilhas_livros(ordem,vitrine_livros(id,slug,titulo,autores,capa_variante,tipo))")
    .eq("publicada", true).order("ordem", { ascending: true });
  if (error) throw new Error("Não conseguimos carregar os livros.");
  return (data ?? []).map(trail => ({
    id: trail.id, slug: trail.slug, titulo: trail.titulo, descricao: trail.descricao,
    livros: trail.trilhas_livros.sort((a, b) => a.ordem - b.ordem).flatMap(item => {
      const book = item.vitrine_livros;
      return book?.id !== null && book?.id !== undefined && book.slug && book.titulo
        ? [{ id: book.id, slug: book.slug, titulo: book.titulo, autores: book.autores, capa_variante: book.capa_variante, tipo: book.tipo }] : [];
    }),
  }));
});

export const getCategorias = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().from("categorias")
    .select("id,nome,slug").order("ordem", { ascending: true }).order("nome", { ascending: true });
  if (error) throw new Error("Não conseguimos carregar os livros.");
  return data ?? [];
});

export const getExplorar = createServerFn({ method: "GET" })
  .inputValidator(z.object({
    q: z.string().max(200), nivel: levelSchema,
    maxMinutos: z.number().int().positive().nullable(),
    tema: z.number().int().positive().nullable(),
    tipo: z.string().nullable().optional(),
  }))
  .handler(async ({ data: filters }) => {
    const client = publicClient();
    let categoryBookIds: number[] | null = null;
    if (filters.tema !== null) {
      const { data: links, error } = await client.from("livros_categorias")
        .select("livro_id").eq("categoria_id", filters.tema);
      if (error) throw new Error("Não conseguimos carregar os livros.");
      categoryBookIds = [...new Set((links ?? []).map(link => link.livro_id))];
      if (!categoryBookIds.length) return [];
    }

    if (filters.q.trim().length >= SEARCH_MIN_LENGTH) {
      const { data, error } = await client.rpc("buscar_livros", {
        q: filters.q.trim(),
        ...(filters.nivel !== null ? { p_nivel: filters.nivel } : {}),
        ...(filters.maxMinutos !== null ? { p_max_minutos: filters.maxMinutos } : {}),
      }).limit(1000);
      if (error) throw new Error("Não conseguimos carregar os livros.");
      return (data ?? []).flatMap(book => {
        if (book.id === null || !book.slug || !book.titulo) return [];
        if (categoryBookIds && !categoryBookIds.includes(book.id)) return [];
        if (filters.tipo && book.tipo !== filters.tipo) return [];
        return [{ ...book, id: book.id, slug: book.slug, titulo: book.titulo }];
      });
    }

    let query = client.from("vitrine_livros").select(detailFields)
      .order("titulo", { ascending: true }).order("id", { ascending: true }).limit(1000);
    if (filters.nivel !== null) query = query.eq("nivel_linguagem", filters.nivel);
    if (filters.maxMinutos !== null) query = query.lte("minutos_leitura", filters.maxMinutos);
    if (categoryBookIds) query = query.in("id", categoryBookIds);
    if (filters.tipo) query = query.eq("tipo", filters.tipo as Database["public"]["Enums"]["tipo_obra"]);
    const { data, error } = await query;
    if (error) throw new Error("Não conseguimos carregar os livros.");
    return (data ?? []).flatMap(book => book.id !== null && book.slug && book.titulo
      ? [{ ...book, id: book.id, slug: book.slug, titulo: book.titulo }] : []);
  });

export const getLivro = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(200) }))
  .handler(async ({ data: input }) => {
    const client = publicClient();
    const { data: book, error } = await client.from("vitrine_livros")
      .select(detailFields).eq("slug", input.slug).maybeSingle();
    if (error) throw new Error("Não conseguimos carregar os livros.");
    if (!book || book.id === null || !book.slug || !book.titulo) return null;
    const current = { ...book, id: book.id, slug: book.slug, titulo: book.titulo };

    const [storiesResult, parentResult, authorsResult] = await Promise.all([
      client.from("vitrine_livros").select(summaryFields)
        .eq("colecao_id", current.id).order("ordem_colecao", { ascending: true, nullsFirst: false })
        .order("titulo", { ascending: true }),
      current.colecao_id !== null
        ? client.from("vitrine_livros").select("id,slug,titulo").eq("id", current.colecao_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      client.from("livros_autores").select("autor_id,ordem,autores(nome,slug)")
        .eq("livro_id", current.id).eq("papel", "autor").order("ordem", { ascending: true }),
    ]);
    if (storiesResult.error || parentResult.error || authorsResult.error) {
      throw new Error("Não conseguimos carregar os livros.");
    }

    const firstAuthor = authorsResult.data?.[0];
    let more: Array<{
      id: number; slug: string; titulo: string; autores: string | null;
      capa_variante: "brand" | "deep" | "paper" | null;
      nivel_linguagem: number | null; minutos_leitura: number | null;
      leitura_curta: boolean | null; colecao_id: number | null;
      colecao_titulo: string | null; ordem_colecao: number | null;
    }> = [];
    if (firstAuthor) {
      const { data, error: moreError } = await client.from("livros_autores")
        .select(`ordem,vitrine_livros(${summaryFields})`)
        .eq("autor_id", firstAuthor.autor_id).eq("papel", "autor")
        .order("ordem", { ascending: true }).limit(100);
      if (moreError) throw new Error("Não conseguimos carregar os livros.");
      const candidates = (data ?? []).flatMap(item => {
        const related = item.vitrine_livros;
        return related?.id !== null && related?.id !== undefined && related.slug && related.titulo
          ? [{ ...related, id: related.id, slug: related.slug, titulo: related.titulo }] : [];
      });
      more = filterMoreFromAuthor(candidates, current);
    }

    return {
      ...current,
      colecao: parentResult.data?.id !== null && parentResult.data?.id !== undefined && parentResult.data.slug && parentResult.data.titulo
        ? { id: parentResult.data.id, slug: parentResult.data.slug, titulo: parentResult.data.titulo } : null,
      contos: (storiesResult.data ?? []).flatMap(story => story.id !== null && story.slug && story.titulo
        ? [{ ...story, id: story.id, slug: story.slug, titulo: story.titulo }] : []),
      autoresLinks: (authorsResult.data ?? []).flatMap(item => item.autores ? [{ nome: item.autores.nome, slug: item.autores.slug }] : []),
      autorPrincipal: firstAuthor?.autores?.nome ?? current.autores?.split(",")[0]?.trim() ?? null,
      maisDoAutor: more,
    };
  });

const authorFields = "id,slug,nome,ano_nascimento,ano_morte,obras,contos,menor_leitura_min";
export const getAutores = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().from("autores_vitrine").select(authorFields);
  if (error) throw new Error("Não conseguimos carregar os autores.");
  return sortAuthors((data ?? []).flatMap(author => author.id !== null && author.slug && author.nome
    ? [{ ...author, id: author.id, slug: author.slug, nome: author.nome, obras: author.obras ?? 0, contos: author.contos ?? 0 }] : []));
});
export const getAutor = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(200) }))
  .handler(async ({ data: input }) => {
    const client = publicClient();
    const { data: author, error } = await client.from("autores_vitrine").select(authorFields).eq("slug", input.slug).maybeSingle();
    if (error) throw new Error("Não conseguimos carregar os autores.");
    if (!author || author.id === null || !author.slug || !author.nome) return null;
    const links = await client.from("livros_autores").select("livro_id").eq("papel", "autor").eq("autor_id", author.id);
    if (links.error) throw new Error("Não conseguimos carregar os livros.");
    const ids = [...new Set((links.data ?? []).map(link => link.livro_id))];
    const result = ids.length ? await client.from("vitrine_livros").select(detailFields).in("id", ids).order("ano_publicacao", { ascending: true, nullsFirst: false }) : { data: [], error: null };
    if (result.error) throw new Error("Não conseguimos carregar os livros.");
    const books = (result.data ?? []).flatMap(book => book.id !== null && book.slug && book.titulo
      ? [{ ...book, id: book.id, slug: book.slug, titulo: book.titulo }] : []);
    return { ...author, id: author.id, slug: author.slug, nome: author.nome, obras: author.obras ?? 0, contos: author.contos ?? 0, livros: groupAuthorBooks(books) };
  });

export const getReaderBook = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(200) }))
  .handler(async ({ data: input }) => {
    const client = publicClient();
    const book = await client.from("vitrine_livros").select("id,slug,titulo,colecao_id,colecao_titulo,ordem_colecao").eq("slug", input.slug).maybeSingle();
    if (book.error) throw new Error("Não conseguimos carregar esta leitura.");
    if (!book.data || book.data.id === null || !book.data.slug || !book.data.titulo) return null;
    // The summary contains no chapter text; only the selected and next chapter fetch bodies.
    const chapters = await client.from("capitulos").select("id,ordem,titulo,minutos_leitura,palavras")
      .eq("livro_id", book.data.id).order("ordem", { ascending: true }).limit(1000);
    if (chapters.error) throw new Error("Não conseguimos carregar o sumário.");
    const [stories, collection] = book.data.colecao_id !== null ? await Promise.all([
      client.from("vitrine_livros").select("id,slug,titulo,minutos_leitura,ordem_colecao")
        .eq("colecao_id", book.data.colecao_id).order("ordem_colecao", { ascending: true, nullsFirst: false }).order("id", { ascending: true }),
      client.from("vitrine_livros").select("slug,titulo").eq("id", book.data.colecao_id).maybeSingle(),
    ]) : [{ data: [], error: null }, { data: null, error: null }];
    if (stories.error || collection.error) throw new Error("Não conseguimos carregar o sumário.");
    return {
      id: book.data.id, slug: book.data.slug, titulo: book.data.titulo,
      colecao_id: book.data.colecao_id, colecao_titulo: book.data.colecao_titulo, ordem_colecao: book.data.ordem_colecao,
      colecao: collection.data?.slug ? { slug: collection.data.slug, titulo: collection.data.titulo } : null,
      contos: (stories.data ?? []).flatMap(story => story.id !== null && story.slug && story.titulo
        ? [{ ...story, id: story.id, slug: story.slug, titulo: story.titulo }] : []),
      capitulos: chapters.data ?? [],
    };
  });
export const getReaderChapter = createServerFn({ method: "GET" })
  .inputValidator(z.object({ livroId: z.number().int().positive(), ordem: z.number().int().min(1).max(32767) }))
  .handler(async ({ data }) => {
    // Existing chapter RLS exposes only published books, even for direct RPC callers.
    const result = await publicClient().from("capitulos")
      .select("id,ordem,titulo,texto_atual,texto_original,palavras,minutos_leitura")
      .eq("livro_id", data.livroId).eq("ordem", data.ordem).maybeSingle();
    if (result.error) throw new Error("Não conseguimos carregar este capítulo.");
    return result.data;
  });

// Apoio de leitura gerado pelo revisor de IA (Sprint 5). Só as colunas liberadas para o app.
export type ChapterSupport = {
  glossario: { termo: string; sentido: string }[];
  dificuldades: { trecho: string; explicacao: string }[];
  contexto: string | null; sintese: string | null; leitura_facilitada: string | null;
};
export const getChapterSupport = createServerFn({ method: "GET" })
  .inputValidator(z.object({ capituloId: z.number().int().positive() }))
  .handler(async ({ data }): Promise<ChapterSupport | null> => {
    const db = publicClient() as unknown as import("@supabase/supabase-js").SupabaseClient;
    const result = await db.from("apoio_leitura").select("glossario,dificuldades,contexto,sintese,leitura_facilitada")
      .eq("capitulo_id", data.capituloId).maybeSingle();
    if (result.error) throw new Error("Não conseguimos carregar o apoio de leitura.");
    return (result.data as ChapterSupport | null) ?? null;
  });

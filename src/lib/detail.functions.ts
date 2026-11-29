import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const getCatalogTitle = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(200), kind: z.enum(["livro", "trilha"]) }))
  .handler(async ({ data }) => {
    const key = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || "sb_publishable_y21aEqGYlp4bDA7nzl5R5A_BPMZxRRm";
    const client = createClient<Database>(import.meta.env['VITE_SUPABASE_URL'] || "https://nscguoaupggmymnixoon.supabase.co", key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const result = data.kind === "livro"
      ? await client.from("vitrine_livros").select("titulo").eq("slug", data.slug).maybeSingle()
      : await client.from("trilhas").select("titulo").eq("publicada", true).eq("slug", data.slug).maybeSingle();
    if (result.error) throw new Error("Não conseguimos carregar os livros.");
    return result.data?.titulo ?? null;
  });
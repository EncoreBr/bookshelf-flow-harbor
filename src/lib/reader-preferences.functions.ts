import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DEFAULT_READER_PREFERENCES, parsePreferences, readerPreferencesSchema } from "./reader-rules";

export const getReaderPreferences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("preferencias_leitor")
      .select("tema,tamanho_fonte,alto_contraste,grafia,modo_foco").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Não conseguimos carregar suas preferências.");
    return data ? parsePreferences(data) : DEFAULT_READER_PREFERENCES;
  });
export const saveReaderPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(readerPreferencesSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("preferencias_leitor")
      .upsert({ ...data, user_id: context.userId }, { onConflict: "user_id" });
    if (error) throw new Error("Não conseguimos salvar suas preferências.");
    return data;
  });
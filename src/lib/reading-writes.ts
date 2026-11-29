import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Database } from "@/integrations/supabase/types";
import type { ReadingPoint } from "./reading-progress";
import { z } from "zod";

export type ReadingInsert = Omit<Database["public"]["Tables"]["sessoes_leitura"]["Insert"], "anonima" | "id">;
const sessionSchema = z.object({
  user_id: z.string(), livro_id: z.number().int().positive(), inicio: z.string().datetime(), fim: z.string().datetime(),
  palavras_lidas: z.number().int().nonnegative(), capitulo_inicio: z.number().int().positive(), capitulo_fim: z.number().int().positive(),
  dispositivo: z.enum(["celular", "tablet", "desktop"]), modo_foco: z.boolean(),
});
export function pendingSessions(owner: string | null, bookId: number): ReadingInsert[] {
  if (!owner) return [];
  try {
    const parsed = sessionSchema.array().safeParse(JSON.parse(localStorage.getItem(`bookshelf-sessions:${owner}:${bookId}`) ?? "[]"));
    return parsed.success ? parsed.data.filter(row => row.user_id === owner && row.livro_id === bookId) : [];
  } catch { return []; }
}
export function storeSessions(owner: string, bookId: number, rows: ReadingInsert[]) {
  try { localStorage.setItem(`bookshelf-sessions:${owner}:${bookId}`, JSON.stringify(rows)); } catch { /* Reading stays available. */ }
}
export async function writeReading(session: Session, table: "progresso" | "sessoes_leitura", row: ReadingPoint & { livro_id: number; user_id: string } | ReadingInsert, keepalive = false) {
  if (row.user_id !== session.user.id) return false;
  if (keepalive) {
    // Browser-only unload transport: use the current user's bearer, never the publishable key as authorization.
    const url = import.meta.env["VITE_SUPABASE_URL"] || "https://nscguoaupggmymnixoon.supabase.co";
    const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_y21aEqGYlp4bDA7nzl5R5A_BPMZxRRm";
    const response = await fetch(`${url}/rest/v1/${table}${table === "progresso" ? "?on_conflict=user_id,livro_id" : ""}`, {
      method: "POST", keepalive: true, cache: "no-store",
      headers: { apikey: key, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", Prefer: table === "progresso" ? "resolution=merge-duplicates,return=minimal" : "return=minimal" },
      body: JSON.stringify(row),
    });
    return response.ok;
  }
  const current = await supabase.auth.getSession();
  if (current.data.session?.user.id !== session.user.id) return false;
  const result = table === "progresso"
    ? await supabase.from("progresso").upsert(row as ReadingPoint & { livro_id: number; user_id: string }, { onConflict: "user_id,livro_id" })
    : await supabase.from("sessoes_leitura").insert(row as ReadingInsert);
  return !result.error;
}
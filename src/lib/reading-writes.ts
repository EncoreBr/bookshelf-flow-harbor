import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Database } from "@/integrations/supabase/types";
import { acknowledgePoint, newestPoint, pendingPoint, pointRow, POINT_KEY, POINT_PENDING_KEY, purgeLegacyReading, safePoint, SESSIONS_KEY, storePoint, type ReadingPoint } from "./reading-progress";
import { z } from "zod";

export type ReadingInsert = Omit<Database["public"]["Tables"]["sessoes_leitura"]["Insert"], "anonima" | "id">;
const sessionSchema = z.object({
  user_id: z.string(), livro_id: z.number().int().positive(), inicio: z.string().datetime(), fim: z.string().datetime(),
  palavras_lidas: z.number().int().nonnegative(), capitulo_inicio: z.number().int().positive(), capitulo_fim: z.number().int().positive(),
  dispositivo: z.enum(["celular", "tablet", "desktop"]), modo_foco: z.boolean(),
});
export function pendingSessions(owner: string | null, bookId: number): ReadingInsert[] {
  try {
    const parsed = sessionSchema.array().safeParse(JSON.parse(localStorage.getItem(`${SESSIONS_KEY}:${owner ?? "guest"}:${bookId}`) ?? "[]"));
    return parsed.success ? parsed.data.filter(row => row.user_id === (owner ?? "guest") && row.livro_id === bookId) : [];
  } catch { return []; }
}
export function storeSessions(owner: string | null, bookId: number, rows: ReadingInsert[]) {
  try { localStorage.setItem(`${SESSIONS_KEY}:${owner ?? "guest"}:${bookId}`, JSON.stringify(rows)); } catch { /* Reading stays available. */ }
}
export function enqueueSession(owner: string | null, bookId: number, row: ReadingInsert) {
  storeSessions(owner, bookId, [...pendingSessions(owner, bookId), row]);
}
function queuedBooks(owner: string | null) {
  const ids = new Set<number>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? "";
      for (const prefix of [`${POINT_PENDING_KEY}:${owner ?? "guest"}:`, `${SESSIONS_KEY}:${owner ?? "guest"}:`]) {
        if (key.startsWith(prefix)) {
          const id = Number(key.slice(prefix.length));
          if (Number.isInteger(id) && id > 0) ids.add(id);
        }
      }
    }
  } catch { /* Storage may be unavailable. */ }
  return [...ids];
}
export function claimGuestReading(owner: string) {
  purgeLegacyReading();
  for (const bookId of queuedBooks(null)) {
    const guest = pendingPoint(null, bookId);
    const newest = newestPoint(pendingPoint(owner, bookId), guest);
    if (newest) storePoint(owner, bookId, safePoint(newest));
    const sessions = pendingSessions(null, bookId).map(row => ({ ...row, user_id: owner }));
    if (sessions.length) storeSessions(owner, bookId, [...pendingSessions(owner, bookId), ...sessions]);
    try {
      localStorage.removeItem(`${POINT_KEY}:guest:${bookId}`);
      localStorage.removeItem(`${POINT_PENDING_KEY}:guest:${bookId}`);
      localStorage.removeItem(`${SESSIONS_KEY}:guest:${bookId}`);
    } catch { /* Reading remains usable. */ }
  }
}
// Serialize drains across the provider and reader to avoid duplicate INSERTs.
let drain: Promise<number[]> | null = null;
export function flushReadingQueue(session: Session, keepalive = false): Promise<number[]> {
  if (drain) return drain.then(() => flushReadingQueue(session, keepalive));
  const run = async () => {
    const owner = session.user.id;
    const current = await supabase.auth.getSession();
    if (current.data.session?.user.id !== owner) return [];
    claimGuestReading(owner);
    const changed: number[] = [];
    for (const bookId of queuedBooks(owner)) {
      const point = pendingPoint(owner, bookId);
      if (point && await writeReading(session, "progresso", { ...pointRow(point), livro_id: bookId, user_id: owner }, keepalive)) {
        acknowledgePoint(owner, bookId, point); changed.push(bookId);
      }
      const rows = pendingSessions(owner, bookId);
      for (const row of rows) {
        if (!await writeReading(session, "sessoes_leitura", row, keepalive)) break;
        const remaining = pendingSessions(owner, bookId);
        const index = remaining.findIndex(item => item.inicio === row.inicio && item.fim === row.fim);
        if (index >= 0) remaining.splice(index, 1);
        storeSessions(owner, bookId, remaining); changed.push(bookId);
      }
    }
    return changed;
  };
  drain = run().catch(() => []).finally(() => { drain = null; });
  return drain;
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
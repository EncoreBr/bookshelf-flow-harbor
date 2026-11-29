import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { localPoint, newestPoint } from "@/lib/reading-progress";
import { claimGuestReading, flushReadingQueue } from "@/lib/reading-writes";

// One browser attempt, shared by StrictMode mounts; never invoked during SSR.
let anonymousSession: Promise<{ session: Session | null; failed: boolean }> | null = null;
function anonymousLogin() {
  if (!anonymousSession) anonymousSession = (async () => {
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      if (!data.session) throw new Error("Login anônimo não retornou uma sessão.");
      return { session: data.session, failed: false };
    } catch (error) {
      const message = error instanceof Error ? error.message : typeof error === "object" && error !== null && "message" in error ? String(error.message) : "Login anônimo indisponível.";
      console.warn("[BookShelf]", message);
      return { session: null, failed: true };
    }
  })();
  return anonymousSession;
}
const ReadingSession = createContext<{ ready: boolean; session: Session | null; failed: boolean; identity: number }>({ ready: false, session: null, failed: false, identity: 0 });
export function ReadingSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ ready: false, session: null as Session | null, failed: false, identity: 0 });
  const previousOwner = useRef<string | null>(null);
  const client = useQueryClient();
  useEffect(() => {
    let alive = true;
    let transitioned = false;
    const publish = (session: Session | null, failed = false) => {
      if (!alive) return;
      if (session) claimGuestReading(session.user.id);
      const changedOwner = previousOwner.current !== null && previousOwner.current !== (session?.user.id ?? null);
      previousOwner.current = session?.user.id ?? null;
      setState(old => ({ ready: true, session, failed, identity: old.identity + (changedOwner ? 1 : 0) }));
    };
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!alive || transitioned) return;
        publish(data.session);
        if (!data.session) {
          const result = await anonymousLogin();
          if (!transitioned) publish(result.session, result.failed);
        }
      } catch { publish(null, true); }
    })();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive || event === "INITIAL_SESSION") return;
      transitioned = true;
      publish(session);
      if (event === "SIGNED_OUT") {
        void client.cancelQueries({ queryKey: ["private-reading"] });
        client.removeQueries({ queryKey: ["private-reading"] });
      }
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, [client]);
  useEffect(() => {
    const session = state.session;
    if (!session) return;
    const send = async () => {
      const books = await flushReadingQueue(session);
      if (books.length) void client.invalidateQueries({ queryKey: ["private-reading", session.user.id] });
    };
    void send();
    const interval = setInterval(() => void send(), 10_000);
    window.addEventListener("online", send);
    return () => { clearInterval(interval); window.removeEventListener("online", send); };
  }, [state.session, client]);
  return <ReadingSession.Provider value={state}>{children}</ReadingSession.Provider>;
}
export const useReadingSession = () => useContext(ReadingSession);
export function useBookProgress(bookId: number) {
  const { ready, session } = useReadingSession();
  const owner = session?.user.id ?? null;
  return useQuery({
    queryKey: ["private-reading", owner, "point", bookId], enabled: ready,
    queryFn: async () => {
      const local = localPoint(owner, bookId);
      if (!owner) return local;
      const result = await supabase.from("progresso").select("capitulo_id,posicao,pct_livro,lido_em").eq("user_id", owner).eq("livro_id", bookId).maybeSingle();
      if (result.error) { if (local) return local; throw result.error; }
      return newestPoint(local, result.data);
    }, staleTime: 0, retry: 1,
  });
}
export function useContinueReading() {
  const { ready, session } = useReadingSession();
  const owner = session?.user.id ?? null;
  return useQuery({
    queryKey: ["private-reading", owner, "continue"], enabled: ready && !!owner,
    queryFn: async () => {
      if (!owner) return [];
      const result = await supabase.from("continuar_lendo").select("slug,titulo,autores,capa_variante,capitulo_ordem,capitulo_titulo,pct,minutos_restantes,lido_em")
        .eq("user_id", owner).order("lido_em", { ascending: false }).limit(4);
      if (result.error) throw result.error;
      return (result.data ?? []).flatMap(row => row.slug && row.titulo ? [{ ...row, slug: row.slug, titulo: row.titulo }] : []);
    }, retry: 1,
  });
}
export function useReadingTime(bookId: number) {
  const { session, ready } = useReadingSession();
  const owner = session?.user.id ?? null;
  return useQuery({
    queryKey: ["private-reading", owner, "time", bookId], enabled: ready && !!owner,
    queryFn: async () => {
      if (!owner) return 0;
      // Paginate instead of silently truncating a long reading history at the API row limit.
      let total = 0;
      for (let offset = 0; ; offset += 1000) {
        const result = await supabase.from("sessoes_leitura").select("segundos,inicio,fim").eq("user_id", owner).eq("livro_id", bookId).order("id").range(offset, offset + 999);
        if (result.error) throw result.error;
        for (const row of result.data ?? []) total += row.segundos ?? Math.max(0, (Date.parse(row.fim) - Date.parse(row.inicio)) / 1000);
        if ((result.data?.length ?? 0) < 1000) break;
      }
      return total;
    }, retry: 1,
  });
}
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/lib/supabase";
import { getReaderPreferences, saveReaderPreferences } from "@/lib/reader-preferences.functions";
import { DEFAULT_READER_PREFERENCES, parsePreferences, READER_STORAGE_KEY, type ReaderPreferences } from "@/lib/reader-rules";

// Invoked after hydration, never during SSR. Deduplicates StrictMode and reader remounts.
let anonymousSession: Promise<string | null> | null = null;
async function readerSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  if (!anonymousSession) anonymousSession = supabase.auth.signInAnonymously()
    .then(result => result.data.user?.id ?? null).catch(() => null)
    .finally(() => { anonymousSession = null; });
  return anonymousSession;
}
function localPreferences() {
  try { return parsePreferences(JSON.parse(localStorage.getItem(READER_STORAGE_KEY) ?? "null")); }
  catch { return DEFAULT_READER_PREFERENCES; }
}
function saveLocal(preferences: ReaderPreferences) {
  try { localStorage.setItem(READER_STORAGE_KEY, JSON.stringify(preferences)); } catch { /* Reading remains usable with blocked storage. */ }
}
export function useReaderPreferences() {
  const [preferences, setPreferences] = useState(DEFAULT_READER_PREFERENCES);
  const current = useRef(preferences);
  const changed = useRef(false);
  const userId = useRef<string | null>(null);
  const load = useServerFn(getReaderPreferences);
  const save = useServerFn(saveReaderPreferences);
  const client = useQueryClient();
  const mutation = useMutation({
    scope: { id: "reader-preferences" },
    mutationFn: async ({ preferences: next, owner }: { preferences: ReaderPreferences; owner: string }) => {
      const session = await supabase.auth.getSession();
      if (session.data.session?.user.id !== owner) return next;
      return save({ data: next });
    },
    onSuccess: (data, vars) => client.setQueryData(["reader-preferences", vars.owner], data),
    onError: () => saveLocal(current.current),
  });
  const persist = useRef(mutation.mutate);
  persist.current = mutation.mutate;
  useEffect(() => {
    let disposed = false;
    const local = localPreferences();
    if (!changed.current) { current.current = local; setPreferences(local); }
    void (async () => {
      try {
        const id = await readerSession();
        if (disposed || !id) return;
        userId.current = id;
        if (changed.current) { persist.current({ preferences: current.current, owner: id }); return; }
        const remote = await client.fetchQuery({ queryKey: ["reader-preferences", id], queryFn: () => load(), staleTime: 60_000 });
        if (disposed || changed.current) return;
        current.current = remote; setPreferences(remote); saveLocal(remote);
      } catch { /* Anonymous login or persistence may be unavailable; local preferences still work. */ }
    })();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") userId.current = null;
      if (event === "SIGNED_IN") userId.current = session?.user.id ?? null;
    });
    return () => { disposed = true; data.subscription.unsubscribe(); };
  }, [client, load]);
  function update(next: Partial<ReaderPreferences>) {
    changed.current = true;
    const value = parsePreferences({ ...current.current, ...next });
    current.current = value; setPreferences(value); saveLocal(value);
    if (userId.current) mutation.mutate({ preferences: value, owner: userId.current });
  }
  return { preferences, update };
}
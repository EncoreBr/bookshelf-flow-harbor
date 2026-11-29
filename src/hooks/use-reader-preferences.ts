import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/lib/supabase";
import { getReaderPreferences, saveReaderPreferences } from "@/lib/reader-preferences.functions";
import { DEFAULT_READER_PREFERENCES, parsePreferences, READER_STORAGE_KEY, type ReaderPreferences } from "@/lib/reader-rules";
import { useReadingSession } from "./use-reading-data";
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
  const { session, ready } = useReadingSession();
  const userId = session?.user.id ?? null;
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
        const id = userId;
        if (disposed || !ready || !id) return;
        if (changed.current) { persist.current({ preferences: current.current, owner: id }); return; }
        const remote = await client.fetchQuery({ queryKey: ["reader-preferences", id], queryFn: () => load(), staleTime: 60_000 });
        if (disposed || changed.current) return;
        current.current = remote; setPreferences(remote); saveLocal(remote);
      } catch { /* Anonymous login or persistence may be unavailable; local preferences still work. */ }
    })();
    return () => { disposed = true; };
  }, [client, load, ready, userId]);
  function update(next: Partial<ReaderPreferences>) {
    changed.current = true;
    const value = parsePreferences({ ...current.current, ...next });
    current.current = value; setPreferences(value); saveLocal(value);
    if (userId) mutation.mutate({ preferences: value, owner: userId });
  }
  return { preferences, update };
}
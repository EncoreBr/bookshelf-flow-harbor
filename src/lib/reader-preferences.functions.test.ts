import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => {
  const upsert = vi.fn(() => Promise.resolve({ error: null }));
  const from = vi.fn(() => ({ upsert }));
  return { from, upsert };
});
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => ({
  middleware() { return this; }, inputValidator() { return this; },
  handler: (fn: (args: unknown) => unknown) => (input: { data: unknown }) => fn({ ...input, context: { supabase: { from: mocks.from }, userId: "reader-owner" } }),
}) }));
import { saveReaderPreferences } from "./reader-preferences.functions";
import { DEFAULT_READER_PREFERENCES } from "./reader-rules";
beforeEach(() => vi.clearAllMocks());
describe("Gravações do leitor parte 1", () => {
  it("grava somente preferências e nunca progresso ou sessões", async () => {
    await saveReaderPreferences({ data: DEFAULT_READER_PREFERENCES });
    expect(mocks.from.mock.calls).toEqual([["preferencias_leitor"]]);
  });
  it("usa a leitora autenticada como proprietária do upsert", async () => {
    await saveReaderPreferences({ data: { ...DEFAULT_READER_PREFERENCES, tema: "sepia", tamanho_fonte: 21 } });
    expect(mocks.upsert).toHaveBeenCalledWith({ ...DEFAULT_READER_PREFERENCES, tema: "sepia", tamanho_fonte: 21, user_id: "reader-owner" }, { onConflict: "user_id" });
  });
});
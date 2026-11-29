import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_READER_PREFERENCES, READER_STORAGE_KEY } from "@/lib/reader-rules";

const mocks = vi.hoisted(() => ({
  session: vi.fn(), anonymous: vi.fn(), load: vi.fn(), save: vi.fn(),
}));
vi.mock("@/lib/supabase", () => ({ supabase: { auth: {
  getSession: mocks.session, signInAnonymously: mocks.anonymous,
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
} } }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/reader-preferences.functions", () => ({ getReaderPreferences: mocks.load, saveReaderPreferences: mocks.save }));
import { useReaderPreferences } from "./use-reader-preferences";
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear();
  mocks.session.mockResolvedValue({ data: { session: null } });
  mocks.anonymous.mockResolvedValue({ data: { user: null }, error: { message: "Anonymous sign-ins disabled" } });
  mocks.load.mockResolvedValue(DEFAULT_READER_PREFERENCES);
  mocks.save.mockImplementation(async (input: { data: unknown }) => input.data);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("Preferências do leitor", () => {
  it("segue funcionando e guarda os ajustes localmente quando o login anônimo falha", async () => {
    const { result } = renderHook(useReaderPreferences, { wrapper });
    await waitFor(() => expect(mocks.anonymous).toHaveBeenCalledOnce());
    act(() => result.current.update({ tema: "sepia", tamanho_fonte: 21 }));
    expect(JSON.parse(localStorage.getItem(READER_STORAGE_KEY) ?? "null")).toEqual({ ...DEFAULT_READER_PREFERENCES, tema: "sepia", tamanho_fonte: 21 });
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("restaura as preferências locais ao abrir sem sessão", async () => {
    localStorage.setItem(READER_STORAGE_KEY, JSON.stringify({ ...DEFAULT_READER_PREFERENCES, grafia: "original" }));
    const { result } = renderHook(useReaderPreferences, { wrapper });
    await waitFor(() => expect(result.current.preferences.grafia).toBe("original"));
  });
  it("mantém tema, fonte, grafia e foco ao trocar de conto, inclusive após remontagem", async () => {
    const first = renderHook(useReaderPreferences, { wrapper });
    await waitFor(() => expect(mocks.anonymous).toHaveBeenCalledOnce());
    const preferences = { ...DEFAULT_READER_PREFERENCES, tema: "sepia" as const, tamanho_fonte: 23, grafia: "original" as const, modo_foco: true, alto_contraste: true };
    act(() => first.result.current.update(preferences));
    first.unmount();
    const second = renderHook(useReaderPreferences, { wrapper });
    await waitFor(() => expect(second.result.current.preferences).toEqual(preferences));
  });
  it("continua funcionando quando o armazenamento local está bloqueado", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    const { result } = renderHook(useReaderPreferences, { wrapper });
    act(() => result.current.update({ tamanho_fonte: 23 }));
    expect(result.current.preferences.tamanho_fonte).toBe(23);
  });
  it("com sessão existente, lê e salva preferências sem criar login anônimo", async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "reader-owner" } } } });
    mocks.load.mockResolvedValue({ ...DEFAULT_READER_PREFERENCES, tema: "escuro" });
    const { result } = renderHook(useReaderPreferences, { wrapper });
    await waitFor(() => expect(result.current.preferences.tema).toBe("escuro"));
    act(() => result.current.update({ tamanho_fonte: 21 }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ data: { ...DEFAULT_READER_PREFERENCES, tema: "escuro", tamanho_fonte: 21 } }));
    expect(mocks.anonymous).not.toHaveBeenCalled();
  });
});
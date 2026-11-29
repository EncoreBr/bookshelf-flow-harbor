import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), from: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(),
  authChange: null as null | ((event: string, session: unknown) => void),
}));
vi.mock("@/lib/supabase", () => ({ supabase: {
  auth: { getSession: mocks.getSession, onAuthStateChange: (callback: (event: string, session: unknown) => void) => {
    mocks.authChange = callback; return { data: { subscription: { unsubscribe: () => {} } } };
  } },
  from: mocks.from,
} }));
import { ReadingSessionProvider, useBookProgress, useReadingSession } from "./use-reading-data";
let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}><ReadingSessionProvider>{children}</ReadingSessionProvider></QueryClientProvider>;
}
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: "reader-a" } } } });
  const query = { select: vi.fn().mockReturnThis(), eq: mocks.eq, maybeSingle: mocks.maybeSingle };
  mocks.eq.mockReturnValue(query); mocks.from.mockReturnValue(query);
  mocks.maybeSingle.mockResolvedValue({ data: { capitulo_id: 1, posicao: 0.5, pct_livro: 0.5, lido_em: "2026-11-29T05:00:00Z" }, error: null });
});
afterEach(cleanup);
describe("Isolamento dos dados pessoais de leitura", () => {
  it("não consulta sessão nem progresso durante SSR", () => {
    function Probe() { useBookProgress(1); return null; }
    renderToString(wrapper({ children: <Probe /> }));
    expect(mocks.getSession).not.toHaveBeenCalled(); expect(mocks.from).not.toHaveBeenCalled();
  });
  it("consulta após hidratação com user_id e cache próprios", async () => {
    const hook = renderHook(() => useBookProgress(25), { wrapper });
    await waitFor(() => expect(hook.result.current.data?.posicao).toBe(0.5));
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "reader-a");
    expect(mocks.eq).toHaveBeenCalledWith("livro_id", 25);
    expect(client.getQueryData(["private-reading", "reader-a", "point", 25])).toBeDefined();
    expect(client.getQueryData(["private-reading", "reader-b", "point", 25])).toBeUndefined();
  });
  it("não consulta o banco sem sessão", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    const hook = renderHook(() => ({ auth: useReadingSession(), point: useBookProgress(25) }), { wrapper });
    await waitFor(() => expect(hook.result.current.auth.ready).toBe(true));
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("limpa o cache privado ao sair da conta", async () => {
    const hook = renderHook(() => useBookProgress(25), { wrapper });
    await waitFor(() => expect(hook.result.current.data?.posicao).toBe(0.5));
    act(() => mocks.authChange?.("SIGNED_OUT", null));
    expect(client.getQueryData(["private-reading", "reader-a", "point", 25])).toBeUndefined();
    await waitFor(() => expect(hook.result.current.data).toBeNull());
  });
});
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({ write: vi.fn(), navigate: vi.fn(), subscribe: vi.fn(() => () => {}), point: null as null | { capitulo_id: number; posicao: number; pct_livro: number; lido_em: string } }));
vi.mock("./use-reading-data", () => ({
  useReadingSession: () => ({ ready: true, session: { user: { id: "owner" }, access_token: "test-only" } }),
  useBookProgress: () => ({ isPending: false, data: mocks.point }),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate, useRouter: () => ({ subscribe: mocks.subscribe }) }));
vi.mock("@/lib/reading-writes", () => ({ writeReading: mocks.write, pendingSessions: () => [], storeSessions: () => {} }));
import { useReadingTracker } from "./use-reading-tracker";
function wrapper({ children }: { children: ReactNode }) { return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>; }
const book = { id: 25, slug: "livro", capitulos: [{ id: 101, ordem: 1, palavras: 100 }, { id: 102, ordem: 2, palavras: 300 }] };
function setup(explicitCap = true) {
  const element = document.createElement("main");
  Object.defineProperties(element, { scrollHeight: { value: 2000 }, clientHeight: { value: 600 } });
  const scroller = { current: element };
  const hook = renderHook(() => useReadingTracker({ book, cap: 1, explicitCap, loaded: true, scroller, focus: true }), { wrapper });
  return { ...hook, element };
}
beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); mocks.point = null; mocks.write.mockResolvedValue(true); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("Retomada e gravação do leitor", () => {
  it("restaura a posição salva ao abrir sem cap explícito", () => {
    mocks.point = { capitulo_id: 101, posicao: 0.5, pct_livro: 0.125, lido_em: "2026-11-29T05:00:00Z" };
    const hook = setup(false);
    expect(hook.element.scrollTop).toBe(700);
    expect(hook.result.current.highlight).toBe(0);
    act(() => vi.advanceTimersByTime(2000));
    expect(hook.result.current.highlight).toBeNull();
  });
  it("respeita capítulo explícito em vez de retomar", () => {
    mocks.point = { capitulo_id: 102, posicao: 0.5, pct_livro: 0.625, lido_em: "2026-11-29T05:00:00Z" };
    const hook = setup(true);
    expect(hook.element.scrollTop).toBe(0); expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("abre o capítulo salvo quando não há cap na URL", () => {
    mocks.point = { capitulo_id: 102, posicao: 0.5, pct_livro: 0.625, lido_em: "2026-11-29T05:00:00Z" };
    setup(false);
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/ler/$slug", params: { slug: "livro" }, search: { cap: 2 }, replace: true });
  });
  it("salva aos 10 segundos, não reenvia sem mudança, e insere sessão sem anonima", async () => {
    const hook = setup();
    hook.element.scrollTop = 700;
    act(() => hook.result.current.activity(true));
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(mocks.write).toHaveBeenCalledWith(expect.anything(), "progresso", expect.objectContaining({ user_id: "owner", livro_id: 25, capitulo_id: 101, posicao: 0.5, pct_livro: 0.125 }), false);
    const count = mocks.write.mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(mocks.write.mock.calls.length).toBe(count);
    hook.unmount();
    await act(async () => { await Promise.resolve(); });
    const call = mocks.write.mock.calls.find(call => call[1] === "sessoes_leitura");
    expect(call?.[2]).toMatchObject({ livro_id: 25, palavras_lidas: 50, modo_foco: true });
    expect(call?.[2]).not.toHaveProperty("anonima");
  });
  it("descarta sessão curta na saída", () => {
    const hook = setup(); act(() => vi.advanceTimersByTime(14_000)); hook.unmount();
    expect(mocks.write.mock.calls.filter(call => call[1] === "sessoes_leitura")).toHaveLength(0);
  });
  it("repete uma gravação que falhou no próximo ciclo", async () => {
    mocks.write.mockResolvedValueOnce(false);
    const hook = setup(); hook.element.scrollTop = 700;
    act(() => hook.result.current.activity(true));
    await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
    expect(mocks.write.mock.calls.filter(call => call[1] === "progresso")).toHaveLength(2);
  });
  it("encerra a sessão após dois minutos sem interação", async () => {
    const hook = setup();
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
    expect(mocks.write.mock.calls.filter(call => call[1] === "sessoes_leitura")).toHaveLength(1);
    hook.unmount();
    expect(mocks.write.mock.calls.filter(call => call[1] === "sessoes_leitura")).toHaveLength(1);
  });
  it("conclui ao alcançar 99,5%, gravando antes de navegar", async () => {
    const element = document.createElement("main");
    Object.defineProperties(element, { scrollHeight: { value: 2000 }, clientHeight: { value: 600 } });
    const single = { id: 31, slug: "conto", capitulos: [{ id: 301, ordem: 1, palavras: 100 }] };
    const hook = renderHook(() => useReadingTracker({ book: single, cap: 1, explicitCap: true, loaded: true, scroller: { current: element }, focus: false }), { wrapper });
    element.scrollTop = 1393;
    await act(async () => { hook.result.current.activity(true); await Promise.resolve(); });
    expect(mocks.write).toHaveBeenCalledWith(expect.anything(), "progresso", expect.objectContaining({ pct_livro: 0.995 }), false);
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/livro/$slug/terminado", params: { slug: "conto" } });
  });
});
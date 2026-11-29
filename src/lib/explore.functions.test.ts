import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const query = {
    select: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(), lte: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    then: (resolve: (value: { data: never[]; error: null }) => unknown) => Promise.resolve(resolve({ data: [], error: null })),
  };
  const rpc = vi.fn(() => query);
  return { query, from: vi.fn(() => query), rpc };
});
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: mocks.from, rpc: mocks.rpc }) }));
vi.mock("@tanstack/react-start", () => ({
  createServerOnlyFn: (fn: () => unknown) => fn,
  createServerFn: () => ({
    inputValidator() { return this; },
    handler: (fn: (args: { data: unknown }) => unknown) => (input: { data: unknown } = { data: undefined }) => fn(input),
  }),
}));
import { getExplorar } from "./catalog.functions";

beforeEach(() => vi.clearAllMocks());
describe("Consultas públicas de Explorar", () => {
  it("usa a RPC de busca com linguagem atenta e até uma hora", async () => {
    await getExplorar({ data: { q: "cidade", nivel: 2, maxMinutos: 60, tema: null } });
    expect(mocks.rpc).toHaveBeenCalledWith("buscar_livros", { q: "cidade", p_nivel: 2, p_max_minutos: 60 });
  });
  it("lista por título quando a busca está vazia e aplica quinze minutos", async () => {
    await getExplorar({ data: { q: "", nivel: null, maxMinutos: 15, tema: null } });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalledWith("vitrine_livros");
    expect(mocks.query.order).toHaveBeenNthCalledWith(1, "titulo", { ascending: true });
    expect(mocks.query.lte).toHaveBeenCalledWith("minutos_leitura", 15);
  });
  it("não lista outras obras quando o tema escolhido não tem livros", async () => {
    const books = await getExplorar({ data: { q: "", nivel: 1, maxMinutos: 180, tema: 7 } });
    expect(mocks.from).toHaveBeenCalledWith("livros_categorias");
    expect(mocks.query.eq).toHaveBeenCalledWith("categoria_id", 7);
    expect(books).toEqual([]);
    expect(mocks.query.in).not.toHaveBeenCalled();
  });
});

describe("Busca por trechos e tipo", () => {
  it("não chama a busca com apenas uma letra", async () => {
    await getExplorar({ data: { q: "m", nivel: null, maxMinutos: null, tema: null } });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("busca com dois caracteres", async () => {
    await getExplorar({ data: { q: "ma", nivel: null, maxMinutos: null, tema: null } });
    expect(mocks.rpc).toHaveBeenCalledWith("buscar_livros", { q: "ma" });
  });
  it.each(["mach", "casmu"])("envia o trecho %s para a RPC sem alterá-lo", async q => {
    await getExplorar({ data: { q, nivel: null, maxMinutos: null, tema: null } });
    expect(mocks.rpc).toHaveBeenCalledWith("buscar_livros", { q });
  });
  it("aplica o tipo conto à vitrine", async () => {
    await getExplorar({ data: { q: "", nivel: null, maxMinutos: null, tema: null, tipo: "conto" } });
    expect(mocks.query.eq).toHaveBeenCalledWith("tipo", "conto");
  });
});

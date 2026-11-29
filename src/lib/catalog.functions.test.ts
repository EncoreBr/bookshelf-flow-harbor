import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const query = {
    select: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(), lte: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
    then: (resolve: (value: { data: never[]; error: null }) => unknown) => Promise.resolve(resolve({ data: [], error: null })),
  };
  return { query, from: vi.fn(() => query) };
});
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: mocks.from }) }));
vi.mock("@tanstack/react-start", () => ({
  createServerOnlyFn: (fn: () => unknown) => fn,
  createServerFn: () => ({
    inputValidator() { return this; },
    handler: (fn: (args: { data: unknown }) => unknown) => (input: { data: unknown } = { data: undefined }) => fn(input),
  }),
}));
import { getTrilhas, getVitrine } from "./catalog.functions";
import { normalizeFilters, SHORT_READS_FILTERS, STARTER_FILTERS } from "./catalog-rules";

beforeEach(() => vi.clearAllMocks());
describe("Consultas públicas do Início", () => {
  it("consulta um livro curto com o menor tempo de leitura primeiro", async () => {
    await getVitrine({ data: normalizeFilters(STARTER_FILTERS) });
    expect(mocks.from).toHaveBeenCalledWith("vitrine_livros");
    expect(mocks.query.eq).toHaveBeenCalledWith("leitura_curta", true);
    expect(mocks.query.order).toHaveBeenNthCalledWith(1, "minutos_leitura", { ascending: true, nullsFirst: false });
    expect(mocks.query.limit).toHaveBeenCalledWith(1);
  });
  it("consulta até 60 livros curtos de no máximo 15 minutos", async () => {
    await getVitrine({ data: normalizeFilters(SHORT_READS_FILTERS) });
    expect(mocks.query.eq).toHaveBeenCalledWith("leitura_curta", true);
    expect(mocks.query.lte).toHaveBeenCalledWith("minutos_leitura", 15);
    expect(mocks.query.limit).toHaveBeenCalledWith(60);
  });
  it("consulta apenas trilhas publicadas", async () => {
    await getTrilhas();
    expect(mocks.from).toHaveBeenCalledWith("trilhas");
    expect(mocks.query.eq).toHaveBeenCalledWith("publicada", true);
  });
});
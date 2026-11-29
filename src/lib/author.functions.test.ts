import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const eq = vi.fn();
  const inIds = vi.fn();
  const author = { id: 2, slug: "machado-de-assis", nome: "Machado de Assis", obras: 5, contos: 18, ano_nascimento: 1839, ano_morte: 1908, menor_leitura_min: 8 };
  const from = vi.fn((table: string) => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: (...args: unknown[]) => { eq(...args); return query; },
      in: (...args: unknown[]) => { inIds(...args); return query; },
      order: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: author, error: null })),
      then: (resolve: (value: { data: unknown[]; error: null }) => unknown) => Promise.resolve(resolve({ data: table === "livros_autores" ? [{ livro_id: 25 }, { livro_id: 57 }] : [], error: null })),
    };
    return query;
  });
  return { eq, inIds, from };
});
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: mocks.from }) }));
vi.mock("@tanstack/react-start", () => ({
  createServerOnlyFn: (fn: () => unknown) => fn,
  createServerFn: () => ({
    inputValidator() { return this; },
    handler: (fn: (args: { data: unknown }) => unknown) => (input: { data: unknown }) => fn(input),
  }),
}));
import { getAutor } from "./catalog.functions";

beforeEach(() => vi.clearAllMocks());
describe("Livros públicos de um autor", () => {
  it("seleciona apenas vínculos com papel autor do id solicitado", async () => {
    await getAutor({ data: { slug: "machado-de-assis" } });
    expect(mocks.eq).toHaveBeenCalledWith("slug", "machado-de-assis");
    expect(mocks.eq).toHaveBeenCalledWith("papel", "autor");
    expect(mocks.eq).toHaveBeenCalledWith("autor_id", 2);
  });
  it("lê apenas os ids vinculados na vitrine publicada", async () => {
    await getAutor({ data: { slug: "machado-de-assis" } });
    expect(mocks.from).toHaveBeenCalledWith("vitrine_livros");
    expect(mocks.inIds).toHaveBeenCalledWith("id", [25, 57]);
  });
});
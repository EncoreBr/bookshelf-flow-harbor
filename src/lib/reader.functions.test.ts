import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => {
  const query = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(() => Promise.resolve({ data: { id: 25, slug: "dom-casmurro-machado-de-assis", titulo: "Dom Casmurro" }, error: null })),
    then: (resolve: (value: { data: never[]; error: null }) => unknown) => Promise.resolve(resolve({ data: [], error: null })),
  };
  return { query, from: vi.fn(() => query) };
});
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: mocks.from }) }));
vi.mock("@tanstack/react-start", () => ({
  createServerOnlyFn: (fn: () => unknown) => fn,
  createServerFn: () => ({ inputValidator() { return this; }, handler: (fn: (args: { data: unknown }) => unknown) => (input: { data: unknown }) => fn(input) }),
}));
import { getReaderBook, getReaderChapter } from "./catalog.functions";
beforeEach(() => vi.clearAllMocks());
describe("Carregamento parcial do leitor", () => {
  it("lê só metadados no sumário, sem texto dos capítulos", async () => {
    await getReaderBook({ data: { slug: "dom-casmurro-machado-de-assis" } });
    expect(mocks.query.select).toHaveBeenNthCalledWith(2, "id,ordem,titulo,minutos_leitura");
  });
  it("lê o corpo apenas do capítulo atual do livro solicitado", async () => {
    await getReaderChapter({ data: { livroId: 25, ordem: 4 } });
    expect(mocks.from).toHaveBeenCalledWith("capitulos");
    expect(mocks.query.eq).toHaveBeenCalledWith("livro_id", 25);
    expect(mocks.query.eq).toHaveBeenCalledWith("ordem", 4);
  });
});
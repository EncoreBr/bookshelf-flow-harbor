import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => {
  const result = vi.fn();
  const query = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve),
  };
  return { query, result, from: vi.fn((_table: string) => query) };
});
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: mocks.from }) }));
vi.mock("@tanstack/react-start", () => ({
  createServerOnlyFn: (fn: () => unknown) => fn,
  createServerFn: () => ({ inputValidator() { return this; }, handler: (fn: (args: { data: unknown }) => unknown) => (input: { data: unknown }) => fn(input) }),
}));
import { getReaderBook, getReaderChapter } from "./catalog.functions";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.result.mockReset().mockReturnValue({ data: [], error: null });
  mocks.query.maybeSingle.mockReset().mockResolvedValue({ data: { id: 25, slug: "dom-casmurro-machado-de-assis", titulo: "Dom Casmurro", colecao_id: null, colecao_titulo: null, ordem_colecao: null }, error: null });
});
describe("Carregamento parcial do leitor", () => {
  it("lê só metadados no sumário, sem texto dos capítulos", async () => {
    await getReaderBook({ data: { slug: "dom-casmurro-machado-de-assis" } });
    expect(mocks.query.select).toHaveBeenNthCalledWith(2, "id,ordem,titulo,minutos_leitura,palavras");
  });
  it("lê o corpo apenas do capítulo atual do livro solicitado", async () => {
    await getReaderChapter({ data: { livroId: 25, ordem: 4 } });
    expect(mocks.from).toHaveBeenCalledWith("capitulos");
    expect(mocks.query.eq).toHaveBeenCalledWith("livro_id", 25);
    expect(mocks.query.eq).toHaveBeenCalledWith("ordem", 4);
  });
  it("livros sem coleção continuam consultando somente livro e capítulos", async () => {
    const book = await getReaderBook({ data: { slug: "dom-casmurro-machado-de-assis" } });
    expect(mocks.from.mock.calls.map(call => call[0])).toEqual(["vitrine_livros", "capitulos"]);
    expect(book?.contos).toEqual([]);
    expect(book?.colecao).toBeNull();
  });
  it("consulta contos da mesma coleção por ordem_colecao sem carregar seus textos", async () => {
    mocks.query.maybeSingle.mockResolvedValueOnce({ data: { id: 31, slug: "conto-a", titulo: "Conto A", colecao_id: 30, colecao_titulo: "Coletânea", ordem_colecao: 1 }, error: null })
      .mockResolvedValueOnce({ data: { slug: "coletanea", titulo: "Coletânea" }, error: null });
    mocks.result.mockReturnValueOnce({ data: [{ id: 301, ordem: 1, titulo: "Conto A", minutos_leitura: 5 }], error: null })
      .mockReturnValueOnce({ data: [{ id: 31, slug: "conto-a", titulo: "Conto A", minutos_leitura: 5, ordem_colecao: 1 }, { id: 32, slug: "conto-b", titulo: "Conto B", minutos_leitura: 8, ordem_colecao: 2 }], error: null });
    const book = await getReaderBook({ data: { slug: "conto-a" } });
    expect(mocks.query.eq).toHaveBeenCalledWith("colecao_id", 30);
    expect(mocks.query.order).toHaveBeenCalledWith("ordem_colecao", { ascending: true, nullsFirst: false });
    expect(mocks.query.select).toHaveBeenNthCalledWith(3, "id,slug,titulo,minutos_leitura,ordem_colecao");
    expect(book?.contos.map(story => story.slug)).toEqual(["conto-a", "conto-b"]);
    expect(book?.colecao?.slug).toBe("coletanea");
    expect(book?.ordem_colecao).toBe(1);
  });
  it("informa falha de leitura do sumário da coletânea", async () => {
    mocks.query.maybeSingle.mockResolvedValueOnce({ data: { id: 31, slug: "conto-a", titulo: "Conto A", colecao_id: 30 }, error: null });
    mocks.result.mockReturnValueOnce({ data: [], error: null }).mockReturnValueOnce({ data: null, error: { message: "Unavailable" } });
    await expect(getReaderBook({ data: { slug: "conto-a" } })).rejects.toThrow("Não conseguimos carregar o sumário.");
  });
});
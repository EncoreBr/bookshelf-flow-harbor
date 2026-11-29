import { describe, expect, it } from "vitest";
import { EXPLORE_PAGE_SIZE, filterMoreFromAuthor, formatReadingTime, normalizeExploreFilters, parseExploreSearch } from "./catalog-rules";

describe("Regras de exploração e detalhes", () => {
  it("mostra somente minutos em leituras com menos de uma hora", () => {
    expect(formatReadingTime(10)).toBe("≈ 10 min");
  });
  it("separa horas e minutos em leituras longas", () => {
    expect(formatReadingTime(345)).toBe("≈ 5 h 45 min de leitura");
  });
  it("mantém os limites públicos de duração e linguagem", () => {
    expect(normalizeExploreFilters({ q: "  Eça  ", nivel: 2, maxMinutos: 60, tema: null }))
      .toEqual({ q: "Eça", nivel: 2, maxMinutos: 60, tema: null });
  });
  it("lê os filtros de três horas e leitura densa da URL", () => {
    expect(parseExploreSearch({ q: "cidade", nivel: "3", maxMinutos: "180", tema: "7" }))
      .toEqual({ q: "cidade", nivel: 3, maxMinutos: 180, tema: 7 });
  });
  it("pagina os resultados de vinte em vinte", () => {
    expect(EXPLORE_PAGE_SIZE).toBe(20);
  });
  it("remove o livro atual e os contos da mesma coletânea", () => {
    const books = [
      { id: 23, colecao_id: null }, { id: 57, colecao_id: 25 },
      { id: 66, colecao_id: 25 }, { id: 17, colecao_id: null },
    ];
    expect(filterMoreFromAuthor(books, { id: 25, colecao_id: null })).toEqual([
      { id: 23, colecao_id: null }, { id: 17, colecao_id: null },
    ]);
  });
  it("limita as sugestões do autor a seis livros sem duplicar", () => {
    const books = Array.from({ length: 8 }, (_, index) => ({ id: index + 1, colecao_id: null }));
    books.push({ id: 1, colecao_id: null });
    expect(filterMoreFromAuthor(books, { id: 99, colecao_id: null }).map(book => book.id)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

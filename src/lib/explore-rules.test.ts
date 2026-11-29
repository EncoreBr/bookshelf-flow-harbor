import { describe, expect, it } from "vitest";
import { EXPLORE_PAGE_SIZE, filterMoreFromAuthor, formatReadingTime, normalizeExploreFilters, parseExploreSearch, isBrowseMode, sortAuthors, topWorkAuthors, groupAuthorBooks, SEARCH_DEBOUNCE_MS } from "./catalog-rules";

describe("Regras de exploração e detalhes", () => {
  it("mostra somente minutos em leituras com menos de uma hora", () => {
    expect(formatReadingTime(10)).toBe("≈ 10 min");
  });
  it("separa horas e minutos em leituras longas", () => {
    expect(formatReadingTime(345)).toBe("≈ 5 h 45 min de leitura");
  });
  it("mantém os limites públicos de duração e linguagem", () => {
    expect(normalizeExploreFilters({ q: "  Eça  ", nivel: 2, maxMinutos: 60, tema: null }))
      .toEqual({ q: "Eça", nivel: 2, maxMinutos: 60, tema: null, tipo: null });
  });
  it("lê os filtros de três horas e leitura densa da URL", () => {
    expect(parseExploreSearch({ q: "cidade", nivel: "3", maxMinutos: "180", tema: "7" }))
      .toEqual({ q: "cidade", nivel: 3, maxMinutos: 180, tema: 7, tipo: null });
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

describe("Explorar v2", () => {
  const empty = { q: "", nivel: null, maxMinutos: null, tema: null, tipo: null };
  it("usa 300ms de espera para publicar a busca", () => expect(SEARCH_DEBOUNCE_MS).toBe(300));
  it("navega apenas sem texto nem filtros", () => expect(isBrowseMode(empty)).toBe(true));
  it.each([{ q: "mach" }, { nivel: 1 as const }, { maxMinutos: 15 }, { tema: 7 }, { tipo: "conto" }])("entra em resultados com %j", filter => expect(isBrowseMode({ ...empty, ...filter })).toBe(false));
  it("preserva o filtro Contos na URL", () => expect(parseExploreSearch({ tipo: "conto" }).tipo).toBe("conto"));
  it("ordena autores pela soma de obras e contos", () => {
    expect(sortAuthors([{ nome: "Eça", obras: 6, contos: 12 }, { nome: "Machado", obras: 5, contos: 18 }]).map(author => author.nome)).toEqual(["Machado", "Eça"]);
  });
  it("seleciona quatro autores por obras, não por contos", () => {
    expect(topWorkAuthors([{ nome: "A", obras: 1 }, { nome: "B", obras: 6 }, { nome: "C", obras: 2 }, { nome: "D", obras: 5 }, { nome: "E", obras: 3 }]).map(author => author.nome)).toEqual(["B", "D", "E", "C"]);
  });
  it("obras excluem contos e seguem ano de publicação", () => {
    const result = groupAuthorBooks([
      { titulo: "Obra de 1900", ano_publicacao: 1900, colecao_id: null, colecao_titulo: null, ordem_colecao: null },
      { titulo: "Conto", ano_publicacao: 1880, colecao_id: 25, colecao_titulo: "Papéis", ordem_colecao: 1 },
      { titulo: "Obra de 1870", ano_publicacao: 1870, colecao_id: null, colecao_titulo: null, ordem_colecao: null },
    ]);
    expect(result.obras.map(book => book.titulo)).toEqual(["Obra de 1870", "Obra de 1900"]);
  });
  it("agrupa contos pela coletânea e respeita sua ordem", () => {
    const result = groupAuthorBooks([
      { titulo: "Segundo", ano_publicacao: 1880, colecao_id: 25, colecao_titulo: "Papéis", ordem_colecao: 2 },
      { titulo: "Outra", ano_publicacao: 1900, colecao_id: 26, colecao_titulo: "Histórias", ordem_colecao: 1 },
      { titulo: "Primeiro", ano_publicacao: 1880, colecao_id: 25, colecao_titulo: "Papéis", ordem_colecao: 1 },
    ]);
    expect(result.contos.map(group => ({ id: group.id, titles: group.livros.map(book => book.titulo) }))).toEqual([{ id: 25, titles: ["Primeiro", "Segundo"] }, { id: 26, titles: ["Outra"] }]);
  });
});

import { describe, expect, it } from "vitest";
import { diverseShelf, normalizeFilters, SHORT_READS_FILTERS, STARTER_FILTERS } from "./catalog-rules";
describe("Regras do acervo no Início", () => {
  it("escolhe um único livro curto como ponto de partida", () => {
    expect(normalizeFilters(STARTER_FILTERS)).toEqual({ leituraCurta: true, maxMinutos: null, limite: 1 });
  });
  it("limita leituras curtas a 15 minutos e busca 60 para variar", () => {
    expect(normalizeFilters(SHORT_READS_FILTERS)).toEqual({ leituraCurta: true, maxMinutos: 15, limite: 60 });
  });
});
describe("Vitrine variada", () => {
  const b = (id: number, autores: string) => ({ id, autores });
  it("alterna autores e tira o que está na estante", () => {
    const lista = [b(1, "A"), b(2, "A"), b(3, "A"), b(4, "A"), b(5, "B"), b(6, "C")];
    expect(diverseShelf(lista, new Set([2])).map(x => x.id)).toEqual([1, 3, 5, 6, 4]);
  });
});

import { describe, expect, it } from "vitest";
import { normalizeFilters, SHORT_READS_FILTERS, STARTER_FILTERS } from "./catalog-rules";
describe("Regras do acervo no Início", () => {
  it("escolhe um único livro curto como ponto de partida", () => {
    expect(normalizeFilters(STARTER_FILTERS)).toEqual({ leituraCurta: true, maxMinutos: null, limite: 1 });
  });
  it("limita leituras curtas a 15 minutos e 12 itens", () => {
    expect(normalizeFilters(SHORT_READS_FILTERS)).toEqual({ leituraCurta: true, maxMinutos: 15, limite: 12 });
  });
});
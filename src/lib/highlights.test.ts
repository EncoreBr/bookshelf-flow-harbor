import { describe, expect, it } from "vitest";
import { paragraphSegments, paragraphStarts, selectionToHighlight, type Highlight } from "./highlights";

const mark = (id: number, inicio: number, fim: number): Highlight => ({ id, inicio, fim, trecho: "", nota: null });

describe("marcações", () => {
  it("conta a posição de cada parágrafo como no texto exibido", () => {
    expect(paragraphStarts(["abc", "de", "f"])).toEqual([0, 5, 9]);
  });
  it("divide o parágrafo em trechos simples e destacados", () => {
    const parts = paragraphSegments("Era uma vez", 10, [mark(1, 14, 17)]);
    expect(parts.map(p => [p.text, p.highlight?.id ?? null])).toEqual([["Era ", null], ["uma", 1], [" vez", null]]);
  });
  it("ignora destaques de outros parágrafos e resolve sobreposições", () => {
    const parts = paragraphSegments("abcdefghij", 0, [mark(1, 2, 6), mark(2, 4, 8), mark(3, 20, 25)]);
    expect(parts.map(p => [p.text, p.highlight?.id ?? null])).toEqual([["ab", null], ["cdef", 1], ["gh", 2], ["ij", null]]);
  });
  it("corta o destaque na borda do parágrafo", () => {
    const parts = paragraphSegments("abc", 5, [mark(1, 0, 7)]);
    expect(parts.map(p => [p.text, p.highlight?.id ?? null])).toEqual([["ab", 1], ["c", null]]);
  });
  it("transforma a seleção em marcação sem espaços nas pontas", () => {
    expect(selectionToHighlight("Era uma vez", 10, 9, 3)).toEqual({ inicio: 14, fim: 17, trecho: "uma" });
    expect(selectionToHighlight("Era uma vez", 0, 3, 4)).toBeNull();
  });
});

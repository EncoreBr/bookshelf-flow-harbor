import { describe, expect, it } from "vitest";
import { countLabel, trailCountLabel } from "./catalog-rules";

describe("Contagens do catálogo", () => {
  it("classifica uma trilha só de contos", () => {
    expect(trailCountLabel(Array.from({ length: 5 }, () => ({ tipo: "conto" })))).toBe("5 contos");
  });
  it("classifica uma trilha mista como livros", () => {
    expect(trailCountLabel([{ tipo: "conto" }, { tipo: "romance" }])).toBe("2 livros");
  });
  it("usa singular para uma trilha de um conto", () => {
    expect(trailCountLabel([{ tipo: "conto" }])).toBe("1 conto");
  });
  it("usa singular para uma trilha de um livro", () => {
    expect(trailCountLabel([{ tipo: "novela" }])).toBe("1 livro");
  });
  it("não classifica uma trilha vazia como contos", () => {
    expect(trailCountLabel([])).toBe("0 livros");
  });
  it("mantém livros quando o tipo não foi informado", () => {
    expect(trailCountLabel([{ tipo: null }])).toBe("1 livro");
  });
  it("usa singular para uma obra do autor", () => {
    expect(countLabel(1, "obra", "obras")).toBe("1 obra");
  });
  it("usa plural para várias obras do autor", () => {
    expect(countLabel(5, "obra", "obras")).toBe("5 obras");
  });
  it("usa singular para um conto do autor", () => {
    expect(countLabel(1, "conto", "contos")).toBe("1 conto");
  });
  it("usa plural para vários contos do autor", () => {
    expect(countLabel(18, "conto", "contos")).toBe("18 contos");
  });
});
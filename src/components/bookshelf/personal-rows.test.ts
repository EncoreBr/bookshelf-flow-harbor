import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/supabase", () => ({ supabase: {} }));
import { groupSuggestions } from "./personal-rows";

const s = (faixa: "autor" | "tamanho" | "nivel", rotulo: string, ordem: number, relevancia = "2026-11-29") => ({
  faixa, rotulo, relevancia, ordem_na_faixa: ordem, id: ordem, slug: `l${ordem}`, titulo: `Livro ${ordem}`,
  autores: rotulo, capa_variante: null, minutos_leitura: 10, colecao_titulo: null,
});

describe("Faixas personalizadas", () => {
  it("mostra no máximo 2 autores, o mais recente primeiro, depois tamanho e nível", () => {
    const rows = groupSuggestions([
      s("autor", "Eça de Queirós", 1, "2026-11-01"), s("autor", "Eça de Queirós", 2, "2026-11-01"),
      s("autor", "Machado de Assis", 1, "2026-11-28"), s("autor", "Machado de Assis", 2, "2026-11-28"),
      s("autor", "Camões", 1, "2026-10-01"), s("autor", "Camões", 2, "2026-10-01"),
      s("nivel", "No seu nível de linguagem", 1), s("nivel", "No seu nível de linguagem", 2),
      s("tamanho", "Do tamanho do que você lê", 2), s("tamanho", "Do tamanho do que você lê", 1),
    ]);
    expect(rows.map(r => r.title)).toEqual(["Continue com Machado de Assis", "Continue com Eça de Queirós", "Do tamanho do que você lê", "No seu nível de linguagem"]);
    expect(rows[2]?.books[0]?.ordem_na_faixa).toBe(1);
  });
  it("esconde faixas com menos de 2 livros", () => {
    expect(groupSuggestions([s("autor", "Machado de Assis", 1)])).toEqual([]);
  });
});

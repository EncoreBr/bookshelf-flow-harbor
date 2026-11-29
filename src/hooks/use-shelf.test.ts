import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/supabase", () => ({ supabase: {} }));
import { finishedThisMonth, type ShelfBook } from "./use-shelf";

const livro = (estado: ShelfBook["estado"], terminado_em: string | null): ShelfBook => ({
  livro_id: 1, estado, adicionado_em: "2026-11-01T00:00:00Z", terminado_em, slug: "x", titulo: "X", autores: null,
  capa_variante: null, nivel_linguagem: null, minutos_leitura: null, colecao_titulo: null, pct: null,
});

describe("Estante", () => {
  it("conta só os livros terminados no mês atual", () => {
    const agora = new Date("2026-11-29T12:00:00");
    const lista = [livro("lido", "2026-11-03T10:00:00"), livro("lido", "2026-10-30T10:00:00"), livro("lendo", null), livro("lido", "2026-11-28T10:00:00")];
    expect(finishedThisMonth(lista, agora)).toBe(2);
  });
});

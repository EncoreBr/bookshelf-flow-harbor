import { describe, expect, it } from "vitest";
import { addReadRange, bookFraction, MAX_UNFINISHED_FRACTION, deviceLabel, IDLE_MS, localPoint, newestPoint, RESUME_HIGHLIGHT_MS, paragraphAtPosition, textPosition, resumeParagraphOffset, SAVE_INTERVAL_MS, sessionSeconds, storePoint, safePoint, pointRow, purgeLegacyReading } from "./reading-progress";

describe("Regras de progresso e sessões", () => {
  it("pesa capítulos pelas palavras: 100 anteriores + metade de 300 = 62,5%", () => {
    expect(bookFraction([{ id: 1, palavras: 100 }, { id: 2, palavras: 300 }], 2, 0.5)).toBe(0.625);
  });
  it("limita a fração rolada entre zero e um", () => {
    expect(bookFraction([{ id: 1, palavras: 100 }], 1, 2)).toBe(1);
    expect(bookFraction([{ id: 1, palavras: 100 }], 1, -1)).toBe(0);
  });
  it("usa peso uniforme quando todos os capítulos estão sem palavras", () => {
    expect(bookFraction([{ id: 1, palavras: 0 }, { id: 2, palavras: 0 }], 2, 0.5)).toBe(0.75);
  });
  it("descarta sessão com menos de 15 segundos", () => expect(sessionSeconds(0, 14_999)).toBeNull());
  it("aceita sessão com 15 segundos", () => expect(sessionSeconds(0, 15_000)).toBe(15));
  it("limita sessões a seis horas", () => expect(sessionSeconds(0, 25_200_000)).toBe(21_600));
  it("retoma o parágrafo a 25% da altura da tela", () => expect(resumeParagraphOffset(850, 600)).toBe(700));
  it("localiza o mesmo parágrafo pelo caractere independentemente da fonte", () => {
    const paragraphs = ["Primeiro parágrafo", "Segundo parágrafo", "Terceiro parágrafo"];
    expect(paragraphAtPosition(paragraphs, textPosition(paragraphs, 1))).toBe(1);
  });
  it("salva em ciclos de 10 segundos", () => expect(SAVE_INTERVAL_MS).toBe(10_000));
  it("encerra após dois minutos de inatividade", () => expect(IDLE_MS).toBe(120_000));
  it("limita progresso não terminado a 98%", () => expect(MAX_UNFINISHED_FRACTION).toBe(0.98));
  it("mostra o rótulo por três segundos", () => expect(RESUME_HIGHLIGHT_MS).toBe(3000));
  it("não conta novamente trechos já rolados", () => expect(addReadRange([[0.1, 0.5]], 0.4, 0.8)).toEqual([[0.1, 0.8]]));
  it("identifica dispositivo pela largura", () => {
    expect(deviceLabel(390)).toBe("celular"); expect(deviceLabel(768)).toBe("tablet"); expect(deviceLabel(1280)).toBe("desktop");
  });
  it("isola o ponto local de cada leitora e de cada conto", () => {
    localStorage.clear();
    const point = { capitulo_id: 1, posicao: 0.4, pct_livro: 0.4, lido_em: "2026-11-29T05:00:00Z" };
    storePoint("a", 1, point);
    expect(localPoint("a", 1)).toEqual(point);
    expect(localPoint("b", 1)).toBeNull(); expect(localPoint("a", 2)).toBeNull(); expect(localPoint(null, 1)).toBeNull();
  });
  it("prefere o ponto mais recente, inclusive de outro aparelho", () => {
    const older = { capitulo_id: 1, posicao: 0.4, pct_livro: 0.4, lido_em: "2026-11-29T05:00:00Z" };
    const newer = { ...older, posicao: 0.8, lido_em: "2026-11-29T05:01:00Z" };
    expect(newestPoint(older, newer)).toEqual(newer);
  });
});
describe("Fila de leitura segura", () => {
  const base = { capitulo_id: 1, posicao: 1, pct_livro: 1, lido_em: "2026-11-29T05:00:00.000Z" };
  it("não conclui o livro sem o botão Terminar", () => {
    expect(safePoint(base).pct_livro).toBe(MAX_UNFINISHED_FRACTION);
    expect(safePoint(base).posicao).toBe(MAX_UNFINISHED_FRACTION);
  });
  it("conclui quando o ponto vem do Terminar e não envia o campo local ao banco", () => {
    const row = pointRow({ ...base, terminado: true });
    expect(row.pct_livro).toBe(1);
    expect("terminado" in row).toBe(false);
  });
  it("descarta as chaves da versão anterior sem enviá-las", () => {
    localStorage.setItem("bookshelf-point:guest:7", JSON.stringify(base));
    localStorage.setItem("bookshelf-sessions:guest:7", "[]");
    localStorage.setItem("bookshelf-v2-point:guest:8", JSON.stringify(base));
    purgeLegacyReading();
    expect(localStorage.getItem("bookshelf-point:guest:7")).toBeNull();
    expect(localStorage.getItem("bookshelf-sessions:guest:7")).toBeNull();
    expect(localStorage.getItem("bookshelf-v2-point:guest:8")).not.toBeNull();
  });
});

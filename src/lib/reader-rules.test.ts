import { describe, expect, it } from "vitest";
import { changeFontSize, chapterNumber, chapterScrollPercent, DEFAULT_READER_PREFERENCES, FOCUS_REVEAL_MS, readerParagraphs } from "./reader-rules";

describe("Regras do leitor", () => {
  it("abre no capítulo 1 sem parâmetro", () => expect(chapterNumber(undefined)).toBe(1));
  it("mantém o capítulo indicado na URL", () => expect(chapterNumber("4")).toBe(4));
  it("usa fonte padrão de 19px", () => expect(DEFAULT_READER_PREFERENCES.tamanho_fonte).toBe(19));
  it("aumenta a fonte em 2px", () => expect(changeFontSize(19, 1)).toBe(21));
  it("diminui a fonte em 2px", () => expect(changeFontSize(19, -1)).toBe(17));
  it("não reduz abaixo de 14px", () => expect(changeFontSize(14, -1)).toBe(14));
  it("não aumenta acima de 38px", () => expect(changeFontSize(38, 1)).toBe(38));
  it("revela as barras por 3 segundos", () => expect(FOCUS_REVEAL_MS).toBe(3000));
  it("separa parágrafos apenas em linhas em branco", () => expect(readerParagraphs("Primeira linha\nsegunda linha.\n\nOutro parágrafo.")).toEqual(["Primeira linha segunda linha.", "Outro parágrafo."]));
  it("normaliza as quebras de linha do Gutenberg em Windows", () => expect(readerParagraphs("Primeira\r\nlinha\r\n \r\nSegunda")).toEqual(["Primeira linha", "Segunda"]));
  it("calcula metade da rolagem como 50%", () => expect(chapterScrollPercent(400, 1200, 400)).toBe(50));
  it("limita a rolagem final a 100%", () => expect(chapterScrollPercent(900, 1200, 400)).toBe(100));
});
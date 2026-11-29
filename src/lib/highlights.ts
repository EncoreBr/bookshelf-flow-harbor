// Marcações (H08). Posições contam no texto como o leitor o mostra na grafia atualizada:
// readerParagraphs(texto_atual).join("\n\n"). Assim o destaque não depende de espaços e
// quebras de linha da fonte, e volta igual em qualquer aparelho.
export type Highlight = { id: number; inicio: number; fim: number; trecho: string; nota: string | null };
export type Segment = { text: string; highlight?: Highlight };
export const HIGHLIGHT_MAX = 2000;
export const PARAGRAPH_GAP = 2;

export function paragraphStarts(paragraphs: string[]) {
  let position = 0;
  return paragraphs.map(paragraph => { const start = position; position += paragraph.length + PARAGRAPH_GAP; return start; });
}

/** Divide um parágrafo em trechos simples e destacados; sobreposições ficam com o destaque que começa antes. */
export function paragraphSegments(paragraph: string, start: number, highlights: Highlight[]): Segment[] {
  const end = start + paragraph.length;
  const inside = highlights.filter(h => h.fim > start && h.inicio < end).sort((a, b) => a.inicio - b.inicio || b.fim - a.fim);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const highlight of inside) {
    const from = Math.max(0, highlight.inicio - start);
    const to = Math.min(paragraph.length, highlight.fim - start);
    if (to <= cursor) continue;
    const begin = Math.max(from, cursor);
    if (begin > cursor) segments.push({ text: paragraph.slice(cursor, begin) });
    segments.push({ text: paragraph.slice(begin, to), highlight });
    cursor = to;
  }
  if (cursor < paragraph.length || !segments.length) segments.push({ text: paragraph.slice(cursor) });
  return segments;
}

/** Converte a seleção dentro de um parágrafo em uma marcação, sem espaços nas pontas. */
export function selectionToHighlight(paragraph: string, paragraphStart: number, from: number, to: number) {
  let a = Math.max(0, Math.min(from, to));
  let b = Math.min(paragraph.length, Math.max(from, to));
  while (a < b && /\s/.test(paragraph[a] ?? "")) a++;
  while (b > a && /\s/.test(paragraph[b - 1] ?? "")) b--;
  if (b - a < 2 || b - a > HIGHLIGHT_MAX) return null;
  return { inicio: paragraphStart + a, fim: paragraphStart + b, trecho: paragraph.slice(a, b) };
}

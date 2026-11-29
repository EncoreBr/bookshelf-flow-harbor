import { z } from "zod";

export const READER_MIN_FONT = 14;
export const READER_MAX_FONT = 38;
export const READER_FONT_STEP = 2;
export const FOCUS_REVEAL_MS = 3000;
export const READER_STORAGE_KEY = "bookshelf-reader-preferences";
export const readerPreferencesSchema = z.object({
  tema: z.enum(["claro", "escuro", "sepia"]),
  tamanho_fonte: z.number().int().min(READER_MIN_FONT).max(READER_MAX_FONT),
  alto_contraste: z.boolean(),
  grafia: z.enum(["atual", "original"]),
  modo_foco: z.boolean(),
});
export type ReaderPreferences = z.infer<typeof readerPreferencesSchema>;
export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  tema: "claro", tamanho_fonte: 19, alto_contraste: false, grafia: "atual", modo_foco: false,
};
export function changeFontSize(size: number, direction: -1 | 1) {
  return Math.max(READER_MIN_FONT, Math.min(READER_MAX_FONT, size + direction * READER_FONT_STEP));
}
export function chapterNumber(value: unknown) {
  const number = typeof value === "number" || typeof value === "string" ? Number(value) : 1;
  return Number.isFinite(number) ? Math.max(1, Math.min(32767, Math.trunc(number))) : 1;
}
export function readerParagraphs(text: string) {
  return text.replace(/\r\n?/g, "\n").trim().split(/\n\s*\n/)
    .map(block => block.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
}
export function chapterScrollPercent(scrollTop: number, scrollHeight: number, clientHeight: number) {
  const distance = scrollHeight - clientHeight;
  return distance <= 0 ? 100 : Math.round(Math.max(0, Math.min(100, scrollTop / distance * 100)));
}
export function parsePreferences(input: unknown): ReaderPreferences {
  const parsed = readerPreferencesSchema.safeParse(input);
  return parsed.success ? parsed.data : DEFAULT_READER_PREFERENCES;
}
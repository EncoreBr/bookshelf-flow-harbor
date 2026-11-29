import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/supabase", () => ({ supabase: { auth: {} } }));
import { authErrorMessage, EMAIL, isAnonymous, markPromptShown, shouldPromptSave } from "./account";

describe("Salve seu lugar", () => {
  it("reconhece sessão anônima", () => {
    expect(isAnonymous(null)).toBe(false);
    expect(isAnonymous({ user: { is_anonymous: true } } as never)).toBe(true);
    expect(isAnonymous({ user: { is_anonymous: false } } as never)).toBe(false);
  });
  it("convida no máximo uma vez por semana", () => {
    localStorage.clear();
    const agora = Date.parse("2026-11-29T06:00:00Z");
    expect(shouldPromptSave(agora)).toBe(true);
    markPromptShown(agora);
    expect(shouldPromptSave(agora + 60_000)).toBe(false);
    expect(shouldPromptSave(agora + 8 * 24 * 3600_000)).toBe(true);
  });
  it("traduz erros do Supabase sem culpar a leitora", () => {
    expect(authErrorMessage(new Error("A user with this email address has already been registered"))).toMatch(/já tem conta/);
    expect(authErrorMessage({ message: "Manual linking is disabled" })).toMatch(/Google/);
    expect(authErrorMessage(new Error("qualquer coisa"))).toMatch(/Tente de novo.*qualquer coisa/);
  });
  it("valida e-mail", () => {
    expect(EMAIL.test("leitora@exemplo.com")).toBe(true);
    expect(EMAIL.test("leitora@")).toBe(false);
  });
});

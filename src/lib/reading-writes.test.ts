import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";
const mocks = vi.hoisted(() => ({ session: vi.fn(), from: vi.fn(), upsert: vi.fn(), insert: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: { auth: { getSession: mocks.session }, from: mocks.from } }));
import { writeReading } from "./reading-writes";
const session = { user: { id: "reader-a" }, access_token: "test-token-only" } as Session;
const point = { user_id: "reader-a", livro_id: 1, capitulo_id: 2, posicao: 0.4, pct_livro: 0.4, lido_em: "2026-11-29T05:00:00Z" };
beforeEach(() => {
  vi.clearAllMocks(); mocks.session.mockResolvedValue({ data: { session } });
  mocks.from.mockReturnValue({ upsert: mocks.upsert, insert: mocks.insert });
  mocks.upsert.mockResolvedValue({ error: null }); mocks.insert.mockResolvedValue({ error: null });
});
describe("Gravações privadas", () => {
  it("não grava ponto de outra leitora", async () => {
    expect(await writeReading(session, "progresso", { ...point, user_id: "reader-b" })).toBe(false);
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("não grava depois que a sessão muda de usuário", async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "reader-b" } } } });
    expect(await writeReading(session, "progresso", point)).toBe(false);
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("faz upsert com a chave composta da leitora e livro", async () => {
    expect(await writeReading(session, "progresso", point)).toBe(true);
    expect(mocks.upsert).toHaveBeenCalledWith(point, { onConflict: "user_id,livro_id" });
  });
  it("usa somente insert nas sessões e não envia anonima", async () => {
    const row = { user_id: "reader-a", livro_id: 1, inicio: "2026-11-29T05:00:00Z", fim: "2026-11-29T05:01:00Z", palavras_lidas: 100 };
    await writeReading(session, "sessoes_leitura", row);
    expect(mocks.insert).toHaveBeenCalledWith(row); expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("usa keepalive com bearer da leitora ao sair", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 201 }));
    expect(await writeReading(session, "progresso", point, true)).toBe(true);
    expect(request).toHaveBeenCalledWith(expect.stringContaining("/rest/v1/progresso?on_conflict=user_id,livro_id"), expect.objectContaining({ keepalive: true, cache: "no-store", headers: expect.objectContaining({ Authorization: "Bearer test-token-only" }) }));
    request.mockRestore();
  });
});
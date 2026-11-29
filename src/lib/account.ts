import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// "Salve seu lugar" (H06): a conta anônima vira permanente sem trocar o user_id,
// então estante, progresso e sessões continuam os mesmos.
export const isAnonymous = (session: Session | null) => !!session && session.user.is_anonymous === true;

const PROMPT_KEY = "bookshelf-v2-salve-lugar";
const PROMPT_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
export function shouldPromptSave(now = Date.now()) {
  try {
    const last = Number(localStorage.getItem(PROMPT_KEY) ?? 0);
    return !last || now - last > PROMPT_INTERVAL_MS;
  } catch { return false; }
}
export function markPromptShown(now = Date.now()) {
  try { localStorage.setItem(PROMPT_KEY, String(now)); } catch { /* Optional. */ }
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function redirectTo() { return `${window.location.origin}/perfil`; }

/** Liga o Google à conta anônima atual (exige "Manual linking" ativo no Supabase). */
export async function saveWithGoogle() {
  const { data } = await supabase.auth.getSession();
  // Com conta anônima: liga o Google a ela (mantém a leitura). Sem sessão: entra/cria pelo Google.
  const { error } = isAnonymous(data.session)
    ? await supabase.auth.linkIdentity({ provider: "google", options: { redirectTo: redirectTo() } })
    : await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
  if (error) throw error;
}
/** Adiciona e-mail à conta anônima; vira permanente quando a leitora confirma pelo link. */
export async function saveWithEmail(email: string) {
  const { data } = await supabase.auth.getSession();
  const { error } = isAnonymous(data.session)
    ? await supabase.auth.updateUser({ email }, { emailRedirectTo: redirectTo() })
    : await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true } });
  if (error) throw error;
}
/** Para quem já tem conta: entra com link mágico, sem senha. */
export async function signInWithEmail(email: string) {
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: false } });
  if (error) throw error;
}
export async function signOut() { await supabase.auth.signOut(); }

export function authErrorMessage(error: unknown) {
  const text = error instanceof Error ? error.message : String((error as { message?: unknown })?.message ?? error);
  const code = String((error as { code?: unknown })?.code ?? "");
  if (/already.*(registered|exists)|email_exists|user_already_exists/i.test(text + code))
    return "Este e-mail já tem conta. Use “Já tenho conta” para entrar com ele.";
  if (/manual linking|identity_already_exists|provider.*not.*enabled|unsupported provider/i.test(text + code))
    return "O login com Google ainda não está disponível. Use o e-mail por enquanto.";
  if (/rate limit|too many/i.test(text)) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (/signups not allowed|otp_disabled|user not found/i.test(text + code))
    return "Não encontramos conta com este e-mail. Use “Salvar com e-mail”.";
  // Mostra o código técnico discretamente: ajuda a diagnosticar sem assustar a leitora.
  const detalhe = (code || text).slice(0, 80);
  console.warn("[BookShelf] login:", text, code);
  return `Não conseguimos concluir agora. Tente de novo em instantes. (${detalhe})`;
}

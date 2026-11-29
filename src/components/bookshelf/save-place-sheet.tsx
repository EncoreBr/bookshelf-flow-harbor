import { useId, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authErrorMessage, EMAIL, saveWithEmail, saveWithGoogle, signInWithEmail } from "@/lib/account";

type Mode = "salvar" | "entrar";
type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; message: string };

/** Folha "Salve seu lugar" (wireframe SalveLugar): Google, e-mail ou agora não. */
export function SavePlaceSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [mode, setMode] = useState<Mode>("salvar");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const inputId = useId();
  const valid = EMAIL.test(email.trim());

  async function google() {
    setStatus({ kind: "sending" });
    try { await saveWithGoogle(); } catch (error) { setStatus({ kind: "error", message: authErrorMessage(error) }); }
  }
  async function byEmail() {
    if (!valid) { setStatus({ kind: "error", message: "Confira o e-mail digitado." }); return; }
    setStatus({ kind: "sending" });
    try {
      if (mode === "salvar") await saveWithEmail(email.trim()); else await signInWithEmail(email.trim());
      setStatus({ kind: "sent", email: email.trim() });
    } catch (error) { setStatus({ kind: "error", message: authErrorMessage(error) }); }
  }
  function change(value: boolean) {
    onOpenChange(value);
    if (!value) { setStatus({ kind: "idle" }); setMode("salvar"); }
  }
  const sending = status.kind === "sending";

  return <Dialog.Root open={open} onOpenChange={change}>
    <Dialog.Portal><Dialog.Overlay className="sheet-scrim fixed inset-0 z-50" />
      <Dialog.Content className="sheet-content fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-sheet border border-line bg-surface px-6 pb-8 pt-5 text-ink outline-none">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line-strong" />
        <div className="mb-2 flex items-start justify-between gap-4">
          <Dialog.Title className="font-display text-2xl font-semibold">{mode === "salvar" ? "Salve seu lugar" : "Entrar na sua conta"}</Dialog.Title>
          <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Fechar"><X /></Button></Dialog.Close>
        </div>
        <Dialog.Description className="mb-6 text-[15px] leading-relaxed text-ink-muted">
          {mode === "salvar"
            ? "Crie sua conta para continuar de onde parou em qualquer aparelho. Sua estante e seu progresso vêm junto."
            : "Enviamos um link para o seu e-mail. É só tocar nele, sem senha."}
        </Dialog.Description>

        {status.kind === "sent" ? <div role="status" className="space-y-4">
          <p className="text-[15px] leading-relaxed">Enviamos um link para <strong>{status.email}</strong>. Abra o e-mail neste aparelho e toque no link para {mode === "salvar" ? "confirmar sua conta" : "entrar"}.</p>
          <p className="text-[13px] text-ink-muted">Não chegou? Veja a caixa de spam ou tente de novo em um minuto.</p>
          <Button variant="primary" className="w-full" onClick={() => change(false)}>Voltar à leitura</Button>
        </div> : <div className="space-y-4">
          {mode === "salvar" && <>
            <Button variant="secondary" className="w-full" loading={sending} disabled={sending} onClick={() => void google()}>Continuar com Google</Button>
            <div className="flex items-center gap-3 text-[13px] text-ink-muted" aria-hidden="true"><span className="h-px flex-1 bg-line" />ou<span className="h-px flex-1 bg-line" /></div>
          </>}
          <div>
            <label htmlFor={inputId} className="mb-2 block text-sm font-semibold">E-mail</label>
            <input id={inputId} type="email" inputMode="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)}
              onKeyDown={event => { if (event.key === "Enter") void byEmail(); }}
              aria-invalid={status.kind === "error" || undefined} aria-describedby={status.kind === "error" ? `${inputId}-erro` : undefined}
              placeholder="voce@exemplo.com"
              className="ui-control min-h-12 w-full rounded-card border border-line-strong bg-surface px-4 text-base text-ink outline-none placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" />
          </div>
          {status.kind === "error" && <p id={`${inputId}-erro`} role="alert" className="text-[13px] text-danger">{status.message}</p>}
          <Button variant="primary" className="w-full" loading={sending} disabled={sending} onClick={() => void byEmail()}>
            <Mail aria-hidden="true" />{mode === "salvar" ? "Salvar com e-mail" : "Receber link de acesso"}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button variant="ghost" className="px-2" onClick={() => { setMode(mode === "salvar" ? "entrar" : "salvar"); setStatus({ kind: "idle" }); }}>
              {mode === "salvar" ? "Já tenho conta" : "Criar conta com este aparelho"}
            </Button>
            <Dialog.Close asChild><Button variant="ghost" className="px-2">Agora não</Button></Dialog.Close>
          </div>
        </div>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Highlight } from "@/lib/highlights";

export type PendingHighlight = { inicio: number; fim: number; trecho: string };

// Barra de marcação do leitor (H08): aparece ao selecionar um trecho ou tocar num destaque.
export function HighlightBar({ pending, active, busy, onSave, onNote, onRemove, onClose }: {
  pending: PendingHighlight | null; active: Highlight | null; busy: boolean;
  onSave: (nota: string | null) => Promise<void>; onNote: (nota: string | null) => Promise<void>;
  onRemove: () => Promise<void>; onClose: () => void;
}) {
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => { setWriting(false); setFailed(false); setDraft(active?.nota ?? ""); }, [pending?.inicio, pending?.fim, active?.id]);
  if (!pending && !active) return null;
  const run = async (action: () => Promise<void>) => { setFailed(false); try { await action(); setWriting(false); } catch { setFailed(true); } };
  const nota = draft.trim() || null;
  return <div role="dialog" aria-label={active ? "Destaque" : "Destacar trecho"} className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 mx-auto w-[calc(100%-32px)] max-w-md rounded-sheet border border-line bg-surface p-3 font-sans text-ink shadow-lg">
    {active && !writing && <p className="mb-2 line-clamp-2 border-l-2 border-brand pl-2 font-display text-[14px] italic">“{active.trecho}”</p>}
    {active?.nota && !writing && <p className="mb-2 text-[14px] text-ink-muted">{active.nota}</p>}
    {writing && <textarea autoFocus value={draft} maxLength={2000} onChange={event => setDraft(event.target.value)} rows={3} aria-label="Sua nota"
      placeholder="Escreva sua nota sobre este trecho" className="mb-2 w-full resize-none rounded-sm border border-line bg-paper p-2 text-[15px] outline-none focus-visible:border-brand" />}
    {failed && <p role="alert" className="mb-2 text-[13px]">Não conseguimos salvar agora. Tente de novo.</p>}
    <div className="flex flex-wrap items-center justify-end gap-2">
      {pending && !writing && <><Button variant="ghost" onClick={() => setWriting(true)} disabled={busy}>Anotar</Button><Button variant="primary" onClick={() => void run(() => onSave(null))} disabled={busy}>Destacar</Button></>}
      {pending && writing && <Button variant="primary" onClick={() => void run(() => onSave(nota))} disabled={busy}>Salvar destaque</Button>}
      {active && !writing && <><Button variant="ghost" onClick={() => void run(onRemove)} disabled={busy}>Remover</Button><Button variant="ghost" onClick={() => setWriting(true)} disabled={busy}>{active.nota ? "Editar nota" : "Anotar"}</Button></>}
      {active && writing && <Button variant="primary" onClick={() => void run(() => onNote(nota))} disabled={busy}>Salvar nota</Button>}
      <Button variant="ghost" onClick={onClose} aria-label="Fechar">Fechar</Button>
    </div>
  </div>;
}

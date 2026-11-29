import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

// Same Radix bottom-sheet pattern as the catalog, with controlled visibility for focus mode.
export function ReaderSheet({ title, subtitle, label, trigger, onVisibilityChange, children }: {
  title: string; subtitle?: string; label?: string; trigger: ReactNode; onVisibilityChange: (open: boolean) => void;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  function change(value: boolean) { setOpen(value); onVisibilityChange(value); }
  return <Dialog.Root open={open} onOpenChange={change}>
    <Dialog.Trigger asChild><Button variant="ghost" aria-label={label} className="h-11 min-h-11 min-w-11 px-2 text-sm text-reader-ink no-underline">{trigger}</Button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="sheet-scrim fixed inset-0 z-50" />
      <Dialog.Content {...(!subtitle ? { "aria-describedby": undefined } : {})} className="sheet-content fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-sheet border border-line bg-surface px-6 pb-8 pt-5 text-ink outline-none">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line-strong" />
        <div className="mb-6 flex items-center justify-between gap-4"><div className="min-w-0"><Dialog.Title className="font-display text-xl font-semibold">{title}</Dialog.Title>{subtitle && <Dialog.Description className="mt-1 text-[13px] text-ink-muted">{subtitle}</Dialog.Description>}</div><Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Fechar"><X /></Button></Dialog.Close></div>
        {children(() => change(false))}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
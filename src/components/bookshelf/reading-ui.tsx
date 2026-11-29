import { useState, type CSSProperties, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, Check, Compass, Home, Library, LoaderCircle, User, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ViewState = { disabled?: boolean; loading?: boolean; className?: string };
export function Chip({ children, selected = false, onSelectedChange, disabled, loading, className }: ViewState & { children: ReactNode; selected?: boolean; onSelectedChange?: (selected: boolean) => void }) {
  return <Button variant="secondary" disabled={disabled} loading={loading ?? false} aria-pressed={selected} onClick={() => onSelectedChange?.(!selected)}
    className={cn("h-11 min-h-11 px-4 font-medium", selected && "border-brand bg-brand text-on-brand hover:bg-brand-pressed active:bg-brand-pressed", className)}>
    {selected && !loading && <Check aria-hidden="true" />}{children}
  </Button>;
}
const levels = { 1: "Leitura fluida", 2: "Leitura atenta", 3: "Leitura densa" } as const;
export function LevelBadge({ level, className, loading, disabled }: ViewState & { level: 1 | 2 | 3 }) {
  return <span aria-busy={loading || undefined} aria-disabled={disabled || undefined} className={cn("inline-flex items-center gap-2 text-[13px] text-ink-muted", disabled && "opacity-50", className)}>
    {loading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <span aria-hidden="true" className="flex h-3 items-end gap-1">{[1,2,3].map(n => <span key={n} className={cn("h-3 w-1 rounded-full", n <= level ? "bg-ink" : "bg-line")} />)}</span>}
    {loading ? "Carregando leitura" : levels[level]}
  </span>;
}
export function normalizeProgress(value: number) { return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0; }
export function ProgressBar({ value, loading, disabled, className }: ViewState & { value: number }) {
  const progress = normalizeProgress(value);
  return <div className={cn("flex items-center gap-3", disabled && "opacity-50", className)} aria-busy={loading || undefined}>
    <div role="progressbar" aria-label="Progresso da leitura" aria-valuemin={0} aria-valuemax={100} aria-valuenow={loading ? undefined : progress} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
      <svg className="block h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 6" aria-hidden="true"><rect width={loading ? 0 : progress} height="6" className="fill-brand" /></svg>
    </div><span className="min-w-10 text-right text-[13px] tabular-nums text-ink-muted">{loading ? "…" : `${Math.round(progress)}%`}</span>
  </div>;
}
/** Nº de letras da palavra mais longa (mínimo 6): dimensiona a letra da capa para não partir palavras. */
export function longestWord(text: string, minimum = 6) {
  return Math.max(minimum, ...text.split(/[\s\-–—]+/).map(word => [...word].length));
}
export function BookCover({ title, author, variant = "brand", size = "medium", className, loading, disabled }: ViewState & { title: string; author: string; variant?: "brand" | "deep" | "paper"; size?: "small" | "medium" | "large" | "custom" }) {
  const fit = { "--longa": longestWord(title), "--longa-autor": longestWord(author, 8) } as CSSProperties;
  return <div role="img" aria-label={`${title}, ${author}`} aria-busy={loading || undefined} style={fit} className={cn("cover relative shrink-0", `cover-${variant}`, size !== "custom" && `cover-${size}`, disabled && "opacity-50", className)}>
    <div className="cover-spine absolute inset-y-0 left-0" />
    <div className="cover-copy absolute inset-0 flex flex-col justify-between">
      <span className="cover-title font-display font-semibold">{loading ? "…" : title}</span>
      <span className="cover-author">{author}</span>
    </div>
  </div>;
}
export function BookCard({ title, author, level, variant, onClick, to, disabled, loading, collection, minutes, coverClassName, footer }: ViewState & { footer?: ReactNode; title: string; author: string; level: 1 | 2 | 3 | null; variant?: "brand" | "deep" | "paper"; onClick?: () => void; to?: string; collection?: string | null; minutes?: number | null; coverClassName?: string }) {
  const card = <article className={cn("rounded-card border border-line bg-surface p-5", disabled && "opacity-50", to && "transition-colors group-hover:border-line-strong")} aria-busy={loading || undefined}>
    <div className="flex gap-5"><BookCover title={title} author={author} size={coverClassName ? "custom" : "medium"} {...(variant ? { variant } : {})} {...(coverClassName ? { className: coverClassName } : {})} loading={loading ?? false} />
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-2">
        <h3 className="break-words text-lg font-semibold leading-snug">{title}</h3><p className="text-[13px] text-ink-muted">{author}</p>
        {collection && <p className="text-[13px] text-ink-muted">de {collection}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {level && <LevelBadge level={level} />}
          {minutes !== null && minutes !== undefined && <span className="text-[13px] text-ink-muted">≈ {minutes} min</span>}
        </div>
        {!to && <Button variant="ghost" className="-ml-4 mt-1 px-4" onClick={onClick} disabled={disabled} loading={loading ?? false}><BookOpen aria-hidden="true" />Ler agora</Button>}
      </div>
    </div>
    {footer && <div className="mt-4">{footer}</div>}
  </article>;
  if (!to) return card;
  return <Link to="/livro/$slug" params={{ slug: to }} aria-disabled={disabled || undefined}
    className={cn("ui-control group block rounded-card no-underline", disabled && "pointer-events-none")}>{card}</Link>;
}
export const tabs = [{ label: "Início", icon: Home }, { label: "Explorar", icon: Compass }, { label: "Estante", icon: Library }, { label: "Perfil", icon: User }] as const;
export function TabBar({ active, onChange, disabled, loading }: ViewState & { active: string; onChange: (tab: string) => void }) {
  return <nav aria-label="Navegação principal" className="grid grid-cols-4 border-t border-line bg-surface px-2 py-2" aria-busy={loading || undefined}>
    {tabs.map(({ label, icon: Icon }) => <Button key={label} variant="ghost" disabled={disabled || loading} aria-current={active === label ? "page" : undefined} onClick={() => onChange(label)}
      className={cn("h-auto min-h-16 flex-col gap-1 rounded-md px-1 py-1 text-[13px] no-underline", active === label ? "font-bold text-ink" : "font-normal text-ink-muted")}>
      <span className={cn("flex h-8 w-14 items-center justify-center rounded-full", active === label && "bg-brand-subtle")}><Icon className="size-5" aria-hidden="true" /></span>{label}
    </Button>)}
  </nav>;
}
export function BottomSheet({ children, title, trigger, dark = false, disabled, loading, triggerVariant = "secondary", triggerClassName }: ViewState & { children: ReactNode; title: string; trigger: ReactNode; dark?: boolean; triggerVariant?: "primary" | "secondary" | "ghost"; triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild><Button variant={triggerVariant} className={triggerClassName} disabled={disabled} loading={loading ?? false}>{trigger}</Button></Dialog.Trigger>
    <Dialog.Portal><div className={dark ? "dark" : undefined}>
      <Dialog.Overlay className="sheet-scrim fixed inset-0 z-50" />
      <Dialog.Content aria-describedby={undefined} className="sheet-content fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-sheet border border-line bg-surface px-6 pb-8 pt-5 text-ink outline-none">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line-strong" />
        <div className="mb-6 flex items-center justify-between gap-4"><Dialog.Title className="font-display text-xl font-semibold">{title}</Dialog.Title>
          <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Fechar"><X /></Button></Dialog.Close></div>{children}
      </Dialog.Content>
    </div></Dialog.Portal>
  </Dialog.Root>;
}

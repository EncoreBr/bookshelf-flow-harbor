import { Chip } from "./reading-ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { changeFontSize, READER_MIN_FONT, READER_MAX_FONT, type ReaderPreferences } from "@/lib/reader-rules";

export function ReaderSettings({ preferences, update }: { preferences: ReaderPreferences; update: (next: Partial<ReaderPreferences>) => void }) {
  return <div className="space-y-6">
    <fieldset><legend className="mb-3 text-sm font-semibold">Tema</legend><div className="flex flex-wrap gap-2">{([{ value: "claro", label: "Claro" }, { value: "escuro", label: "Escuro" }, { value: "sepia", label: "Sépia" }] as const).map(theme => <Chip key={theme.value} selected={preferences.tema === theme.value} onSelectedChange={() => update({ tema: theme.value })}>{theme.label}</Chip>)}</div></fieldset>
    <fieldset><legend className="mb-3 text-sm font-semibold">Tamanho</legend><div className="flex items-center gap-4"><Button variant="secondary" aria-label="Diminuir tamanho da fonte" disabled={preferences.tamanho_fonte <= READER_MIN_FONT} onClick={() => update({ tamanho_fonte: changeFontSize(preferences.tamanho_fonte, -1) })}>A−</Button><output aria-live="polite" className="min-w-14 text-center text-sm">{preferences.tamanho_fonte}px</output><Button variant="secondary" aria-label="Aumentar tamanho da fonte" disabled={preferences.tamanho_fonte >= READER_MAX_FONT} onClick={() => update({ tamanho_fonte: changeFontSize(preferences.tamanho_fonte, 1) })}>A+</Button></div></fieldset>
    <div className="flex min-h-11 items-center justify-between gap-4"><label htmlFor="reader-contrast" className="text-sm font-semibold">Alto contraste</label><Switch id="reader-contrast" className="reader-switch" checked={preferences.alto_contraste} onCheckedChange={checked => update({ alto_contraste: checked })} /></div>
    <fieldset><legend className="mb-3 text-sm font-semibold">Grafia</legend><div className="flex flex-wrap gap-2"><Chip selected={preferences.grafia === "atual"} onSelectedChange={() => update({ grafia: "atual" })}>Atualizada</Chip><Chip selected={preferences.grafia === "original"} onSelectedChange={() => update({ grafia: "original" })}>Original</Chip></div></fieldset>
    <div className="flex min-h-11 items-center justify-between gap-4"><label htmlFor="reader-focus" className="text-sm font-semibold">Modo foco</label><Switch id="reader-focus" className="reader-switch" checked={preferences.modo_foco} onCheckedChange={checked => update({ modo_foco: checked })} /></div>
  </div>;
}
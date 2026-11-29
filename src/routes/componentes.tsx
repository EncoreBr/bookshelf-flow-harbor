import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight, BookOpen, Check, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookCard, BookCover, BottomSheet, Chip, LevelBadge, ProgressBar, TabBar } from "@/components/bookshelf/reading-ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/componentes")({
  head: () => ({ meta: [
    { title: "Componentes — BookShelf" },
    { name: "description", content: "Base visual do BookShelf: componentes de leitura nos temas claro e escuro." },
    { property: "og:title", content: "Componentes — BookShelf" },
    { property: "og:description", content: "Cores, tipografia e componentes do BookShelf para revisão." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ComponentsPage,
});

const colors = ["paper", "surface", "line", "line-strong", "ink", "ink-muted", "brand", "brand-pressed", "brand-subtle", "on-brand", "danger"] as const;
const swatches = { paper: "bg-paper", surface: "bg-surface", line: "bg-line", "line-strong": "bg-line-strong", ink: "bg-ink", "ink-muted": "bg-ink-muted", brand: "bg-brand", "brand-pressed": "bg-brand-pressed", "brand-subtle": "bg-brand-subtle", "on-brand": "bg-on-brand", danger: "bg-danger" };
const stateNames = ["Padrão", "Hover", "Pressionado", "Foco", "Desabilitado", "Carregando"] as const;

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return <section className="border-t border-line py-8"><div className="mb-6 flex items-baseline gap-3"><span className="text-[13px] tabular-nums text-ink-muted">{n}</span><h3 className="font-sans text-[15px] font-semibold">{title}</h3></div>{children}</section>;
}

function ThemePreview({ dark }: { dark: boolean }) {
  const [selected, setSelected] = useState(true);
  const [tab, setTab] = useState("Início");
  const [progress, setProgress] = useState(42);
  const [level, setLevel] = useState<1 | 2 | 3>(2);
  const [feedback, setFeedback] = useState("");
  return <div className={cn(dark && "dark")}><div className="h-full bg-paper px-5 pb-3 text-ink sm:px-8 lg:px-10">
    <div className="flex items-center justify-between py-7"><div className="flex items-center gap-3">{dark ? <Moon className="size-5" /> : <Sun className="size-5" />}<h2 className="font-sans text-base font-semibold">Tema {dark ? "escuro" : "claro"}</h2></div><span className="text-[13px] text-ink-muted">{dark ? "02" : "01"}</span></div>

    <Section n="01" title="Cores"><div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-6">{colors.map(color => <div key={color}><div className={cn("mb-2 h-10 rounded-cover border border-line-strong", swatches[color])} /><span className="break-words text-[13px] text-ink-muted">{color}</span></div>)}</div></Section>

    <Section n="02" title="Tipografia"><p className="mb-2 text-[13px] text-ink-muted">Literata · títulos e leitura</p><p className="font-display text-3xl font-semibold leading-tight">Um capítulo de cada vez.</p><p className="mt-5 font-display text-base leading-8">“Ao vencedor, as batatas.”</p><p className="text-[13px] text-ink-muted">Machado de Assis · Quincas Borba</p><div className="mt-6 border-t border-line pt-5"><p className="mb-2 text-[13px] text-ink-muted">Inter · interface</p><p className="text-sm font-semibold">Sua próxima leitura</p><p className="mt-1 text-[13px] text-ink-muted">Clássicos para ler no seu ritmo.</p></div></Section>

    <Section n="03" title="Botões"><div className="space-y-6">{(["primary", "secondary", "ghost"] as const).map(variant => <div key={variant}><p className="mb-3 text-[13px] text-ink-muted">{variant === "primary" ? "Primário" : variant === "secondary" ? "Secundário" : "Ghost"} · 48px</p><div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">{stateNames.map((state, i) => <div key={state} className="min-w-0"><Button variant={variant} disabled={i === 4} loading={i === 5} onClick={() => setFeedback("Botão acionado.")} className={cn("w-full px-3", i === 3 && "demo-focus", (i === 1 || i === 2) && (variant === "primary" ? "bg-brand-pressed" : "bg-brand-subtle"))}>{variant === "ghost" ? "Ver livro" : "Continuar"}</Button><p className="mt-2 text-[13px] text-ink-muted">{state}</p></div>)}</div></div>)}</div><p role="status" className="mt-4 min-h-5 text-[13px] text-ink-muted">{feedback}</p></Section>

    <Section n="04" title="Chips"><div className="flex flex-wrap gap-3"><Chip selected={selected} onSelectedChange={setSelected}>Romance</Chip><Chip>Contos</Chip><Chip className="bg-brand-subtle">Hover</Chip><Chip selected className="border-brand-pressed bg-brand-pressed">Pressionado</Chip><Chip className="demo-focus">Foco</Chip><Chip disabled>Indisponível</Chip><Chip loading>Carregando</Chip></div><p className="mt-4 text-[13px] text-ink-muted">44px · seleção com check</p></Section>

    <Section n="05" title="Níveis de leitura"><div className="flex flex-col gap-5"><LevelBadge level={1} /><LevelBadge level={2} /><LevelBadge level={3} /><div className="flex flex-wrap gap-5"><LevelBadge level={2} disabled /><LevelBadge level={2} loading /></div></div></Section>

    <Section n="06" title="Progresso"><div className="space-y-6"><ProgressBar value={0} /><ProgressBar value={progress} /><ProgressBar value={100} /><ProgressBar value={42} disabled /><ProgressBar value={42} loading /></div><label className="mt-5 flex min-h-11 items-center gap-3 text-[13px] text-ink-muted">Leitura<input aria-label={`Progresso no tema ${dark ? "escuro" : "claro"}`} type="range" min={0} max={100} value={progress} onChange={e => setProgress(Number(e.target.value))} className="ui-control min-h-11 min-w-0 flex-1 accent-brand" /></label></Section>

    <Section n="07" title="Capas"><div className="flex flex-wrap items-start gap-5"><div><BookCover title="Dom Casmurro" author="Machado de Assis" /><p className="mt-3 text-[13px] text-ink-muted">Brand</p></div><div><BookCover title="O Cortiço" author="Aluísio Azevedo" variant="deep" /><p className="mt-3 text-[13px] text-ink-muted">Deep</p></div><div><BookCover title="Os Lusíadas" author="Luís de Camões" variant="paper" /><p className="mt-3 text-[13px] text-ink-muted">Paper</p></div></div><div className="mt-6 flex items-center gap-5"><BookCover title="Dom Casmurro" author="Machado de Assis" size="small" /><p className="text-[13px] text-ink-muted">72px · sem texto<br />Faixa lateral · 22%</p></div></Section>

    <Section n="08" title="Cards de livros"><BookCard title="Dom Casmurro" author="Machado de Assis" level={2} onClick={() => setFeedback("Livro selecionado para revisão.")} /><div className="mt-4"><BookCard title="O Cortiço" author="Aluísio Azevedo" level={3} variant="paper" disabled /></div><div className="mt-4"><BookCard title="Os Lusíadas" author="Luís de Camões" level={3} variant="deep" loading /></div></Section>

    <Section n="09" title="Navegação inferior"><TabBar active={tab} onChange={setTab} /><p role="status" className="mt-4 text-[13px] text-ink-muted">Aba selecionada: {tab}</p><div className="mt-5"><TabBar active="Estante" onChange={setTab} disabled /></div><div className="mt-5"><TabBar active="Início" onChange={setTab} loading /></div></Section>

    <Section n="10" title="Folha inferior"><BottomSheet dark={dark} title="Seu ritmo de leitura" trigger={<><ArrowUpRight aria-hidden="true" />Abrir folha</>}><div className="space-y-4">{([1,2,3] as const).map(n => <div key={n}><Chip selected={level === n} onSelectedChange={() => setLevel(n)}><LevelBadge level={n} className={level === n ? "text-on-brand [&_span.bg-ink]:bg-on-brand" : ""} /></Chip></div>)}<Button className="mt-3 w-full" onClick={() => setFeedback("Preferência de leitura confirmada.")}><Check />Confirmar</Button><p role="status" className="min-h-5 text-[13px] text-ink-muted">{feedback === "Preferência de leitura confirmada." ? feedback : ""}</p></div></BottomSheet><div className="mt-4 flex flex-wrap gap-3"><BottomSheet title="Seu ritmo de leitura" trigger="Indisponível" disabled><p>Leitura</p></BottomSheet><BottomSheet title="Seu ritmo de leitura" trigger="Carregando" loading><p>Leitura</p></BottomSheet></div></Section>
  </div></div>;
}

function ComponentsPage() {
  const [view, setView] = useState<"both" | "light" | "dark">("both");
  return <div className="min-h-screen bg-paper text-ink">
    <header className="border-b border-line"><div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-5 sm:px-10"><a href="/componentes" className="ui-control flex min-h-11 items-center gap-3 rounded-cover"><BookOpen className="size-6 text-brand" /><span className="font-display text-2xl font-semibold">BookShelf</span></a><span className="text-[13px] text-ink-muted">Base visual <span className="ml-2 hidden sm:inline">/ 01</span></span></div></header>
    <main className="mx-auto max-w-[1440px] px-5 sm:px-10"><div className="flex flex-wrap items-end justify-between gap-6 py-10 sm:py-12"><div><p className="mb-3 text-[13px] font-medium uppercase tracking-normal text-ink-muted">Biblioteca de componentes</p><h1 className="text-4xl font-semibold sm:text-5xl">A leitura começa aqui.</h1><p className="mt-4 text-sm text-ink-muted">Cores, formas e estados do BookShelf.</p></div><div className="flex flex-wrap gap-2" role="group" aria-label="Temas em revisão"><Button variant="secondary" aria-pressed={view === "both"} onClick={() => setView("both")} className={view === "both" ? "bg-brand-subtle" : ""}>Os dois temas</Button><Button variant="secondary" size="icon" aria-label="Somente tema claro" title="Somente tema claro" aria-pressed={view === "light"} onClick={() => setView("light")} className={view === "light" ? "bg-brand-subtle" : ""}><Sun /></Button><Button variant="secondary" size="icon" aria-label="Somente tema escuro" title="Somente tema escuro" aria-pressed={view === "dark"} onClick={() => setView("dark")} className={view === "dark" ? "bg-brand-subtle" : ""}><Moon /></Button></div></div>
      <div className={cn("grid overflow-hidden rounded-card border border-line", view === "both" && "lg:grid-cols-2")}>
        {view !== "dark" && <ThemePreview dark={false} />}{view !== "light" && <ThemePreview dark />}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 py-8 text-[13px] text-ink-muted"><span>BookShelf · Clássicos em domínio público</span><a href="#top" className="ui-control inline-flex min-h-11 items-center gap-2 rounded-cover" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }}>Voltar ao topo<ArrowDown className="size-4 rotate-180" /></a></footer>
    </main>
  </div>;
}
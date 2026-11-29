import type { ChapterSupport } from "@/lib/catalog.functions";

// Conteúdo da folha "Apoio" do leitor (H09, H10): síntese, contexto, glossário, trechos
// difíceis e, nos livros densos, a leitura facilitada. Gerado por IA e sinalizado como tal.
export function ChapterSupportContent({ support }: { support: ChapterSupport }) {
  return <div className="space-y-7 text-[15px] leading-relaxed text-ink">
    {support.sintese && <section><h3 className="mb-2 font-display text-base font-semibold">Em poucas palavras</h3><p>{support.sintese}</p></section>}
    {support.contexto && <section><h3 className="mb-2 font-display text-base font-semibold">Contexto</h3><p>{support.contexto}</p></section>}
    {support.glossario.length > 0 && <section><h3 className="mb-2 font-display text-base font-semibold">Glossário</h3>
      <dl className="divide-y divide-line">{support.glossario.map(item => <div key={item.termo} className="py-2"><dt className="font-semibold">{item.termo}</dt><dd className="text-ink-muted">{item.sentido}</dd></div>)}</dl></section>}
    {support.dificuldades.length > 0 && <section><h3 className="mb-2 font-display text-base font-semibold">Trechos difíceis</h3>
      <ul className="space-y-4">{support.dificuldades.map(item => <li key={item.trecho}><p className="border-l-2 border-brand pl-3 font-display italic">“{item.trecho}”</p><p className="mt-1 text-ink-muted">{item.explicacao}</p></li>)}</ul></section>}
    {support.leitura_facilitada && <details className="rounded-sm border border-line p-3"><summary className="ui-control min-h-11 cursor-pointer font-semibold">Leitura facilitada deste capítulo</summary>
      <div className="mt-3 space-y-3">{support.leitura_facilitada.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div></details>}
    <p className="text-[13px] text-ink-muted">Apoio gerado por IA a partir do texto do capítulo. Pode conter imprecisões; o texto do autor vale sempre.</p>
  </div>;
}

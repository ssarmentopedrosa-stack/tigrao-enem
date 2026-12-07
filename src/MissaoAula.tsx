import { useMemo, useState } from "react";
import { ArrowLeft, Clipboard, Link2 } from "lucide-react";
import { MATERIA, QUESTIONS, TOPICS, type Question } from "./data";
import { ANO_TREINO, criarLinkAula, ROTEIRO_ONDAS, roteiroOndas, VIDEO_VIOLAO } from "./aula";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const origem = (q: Question) => `ENEM ${q.year} · caderno ${q.booklet} · questão ${q.number}`;
const primaria = "rounded-2xl bg-azul px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50";

export function MissaoAulaIntro({ questoes, retomada, onStart }: { questoes: Question[]; retomada: boolean; onStart: () => void }) {
  return (
    <section className="mb-4 rounded-3xl bg-azul-claro p-4 text-titulo ring-1 ring-borda" aria-label="Missão da aula recebida">
      <h2 className="font-titulo text-2xl font-extrabold">Missão da aula</h2>
      <p className="mt-1 text-sm">{MATERIA.nome} · {questoes.length} questões escolhidas. Sem cadastro.</p>
      {roteiroOndas(questoes) && (
        <div className="mt-3 rounded-2xl bg-papel p-3 text-sm">
          <strong>Ondulatória: do violão ao ENEM</strong>
          <p className="mt-1">Antes de começar, faça sua previsão: se o trecho vibrante de uma corda ficar menor, o som fica mais grave ou mais agudo?</p>
          <a className="mt-2 inline-block font-bold text-azul-texto underline" href={VIDEO_VIOLAO} target="_blank" rel="noopener noreferrer">Ver a Maçã Arretada com o violão</a>
        </div>
      )}
      <button type="button" className={`mt-3 ${primaria}`} onClick={onStart} data-testid="iniciar-aula">{retomada ? "Retomar missão da aula" : "Começar missão da aula"}</button>
    </section>
  );
}

export default function MissaoAula({ onBack }: { onBack: () => void }) {
  const [busca, setBusca] = useState("");
  const [ano, setAno] = useState(String(ANO_TREINO));
  const [tema, setTema] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [copiado, setCopiado] = useState<"sim" | "manual" | null>(null);
  const [limite, setLimite] = useState(20);
  const selecionadas = ids.map((id) => QUESTIONS.find((q) => q.id === id)!);
  const temRoteiro = MATERIA.id === "fisica" && ROTEIRO_ONDAS.every((id) => QUESTIONS.some((q) => q.id === id));
  const anos = [...new Set(QUESTIONS.map((q) => q.year))].sort((a,b) => b-a);
  const filtro = normalize(busca.trim());
  const encontradas = useMemo(() => QUESTIONS.filter((q) => (!ano || q.year === Number(ano))
    && (!tema || q.area === tema)
    && (!filtro || normalize(`${origem(q)} ${q.area} ${q.explanation?.keyConcept ?? ""} ${q.statement}`).includes(filtro))), [ano, tema, filtro]);
  const link = ids.length >= 3 ? criarLinkAula(MATERIA.id, ids) : "";
  const alternar = (id: string) => { setCopiado(null); setIds((velhos) => velhos.includes(id) ? velhos.filter((x) => x !== id) : velhos.length < 5 ? [...velhos, id] : velhos); };
  const copiar = async () => { try { await navigator.clipboard.writeText(link); setCopiado("sim"); } catch { setCopiado("manual"); } };
  return (
    <div className="space-y-3" data-testid="montar-missao">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack} className="rounded-full bg-papel p-2 ring-1 ring-borda" aria-label="Voltar"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="font-titulo text-2xl font-extrabold text-titulo">Missão da aula</h1>
      </div>
      <section className="rounded-3xl bg-papel p-4 ring-1 ring-borda">
        <p className="text-sm">Selecione de 3 a 5 questões de {MATERIA.nome}. O link contém apenas as questões, sem nomes ou notas. O jogo não envia os resultados ao professor.</p>
        {temRoteiro && <button type="button" onClick={() => { setCopiado(null); setIds([...ROTEIRO_ONDAS]); }} className="mt-3 rounded-xl bg-teal-claro px-3 py-2 text-sm font-bold text-teal-texto" data-testid="roteiro-ondas">Usar roteiro de Ondulatória</button>}
        <div className="mt-3 text-sm font-bold" aria-live="polite" data-testid="aula-total">{ids.length} de 5 selecionadas</div>
        {selecionadas.length > 0 && <ol className="mt-2 list-inside list-decimal space-y-1 text-sm">
          {selecionadas.map((q) => <li key={q.id}>{origem(q)} <button type="button" className="font-bold text-vermelho-texto underline" onClick={() => alternar(q.id)} aria-label={`Remover ${origem(q)}`}>Remover</button></li>)}
        </ol>}
        {link && <div className="mt-3 space-y-2">
          <label className="block text-sm font-bold" htmlFor="url-da-missao">Link da missão</label>
          <input id="url-da-missao" readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-xl bg-fundo p-2 text-sm ring-1 ring-borda" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copiar} className={`inline-flex items-center gap-2 ${primaria}`}><Clipboard className="h-4 w-4" /> Copiar link</button>
            <a className="inline-flex items-center gap-2 rounded-2xl bg-ceu px-4 py-3 text-sm font-bold text-azul-texto" href={link} target="_blank" rel="noopener noreferrer"><Link2 className="h-4 w-4" /> Abrir missão</a>
          </div>
          {copiado && <p role="status" className="text-sm">{copiado === "sim" ? "Link copiado." : "Selecione e copie o link no campo acima."}</p>}
        </div>}
      </section>
      <section className="rounded-3xl bg-papel p-4 ring-1 ring-borda">
        <h2 className="font-titulo text-xl font-extrabold text-titulo">Escolher questões</h2>
        <label className="mt-2 block text-sm font-bold" htmlFor="buscar-questoes">Buscar por número, tema ou palavra</label>
        <input id="buscar-questoes" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(20); }} placeholder="Ex.: questão 104 ou violão" className="mt-1 w-full rounded-xl bg-fundo p-2 ring-1 ring-borda" />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="min-w-0 text-sm font-bold">Ano<select className="mt-1 block w-full rounded-xl bg-fundo p-2 ring-1 ring-borda" value={ano} onChange={(e) => { setAno(e.target.value); setLimite(20); }}><option value="">Todos</option>{anos.map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="min-w-0 text-sm font-bold">Tema<select className="mt-1 block w-full rounded-xl bg-fundo p-2 ring-1 ring-borda" value={tema} onChange={(e) => { setTema(e.target.value); setLimite(20); }}><option value="">Todos</option>{TOPICS.map((t) => <option key={t.name}>{t.name}</option>)}</select></label>
        </div>
        <p className="mt-3 text-xs text-tinta/75">{encontradas.length} questões encontradas.</p>
        <ul className="mt-2 space-y-2">
          {encontradas.slice(0, limite).map((q) => <li key={q.id}>
            <label className="flex items-start gap-2 rounded-xl bg-fundo p-2 text-sm">
              <input type="checkbox" checked={ids.includes(q.id)} disabled={ids.length >= 5 && !ids.includes(q.id)} onChange={() => alternar(q.id)} className="mt-1 shrink-0" />
              <span className="min-w-0"><strong>{origem(q)}</strong><span className="block text-xs text-tinta/80">{q.area}{q.explanation?.keyConcept ? ` · ${q.explanation.keyConcept}` : ""}</span></span>
            </label>
            <details className="mt-1 rounded-xl bg-ceu p-2 text-sm">
              <summary className="cursor-pointer font-bold text-azul-texto">Ver enunciado</summary>
              <p className="mt-2 whitespace-pre-line break-words">{q.statement.replace(/\[\[FIG \d+\]\]/g, "")}</p>
              {q.figures.map((f) => <img key={f.src} loading="lazy" src={f.src} alt={f.label} className="mt-2 block h-auto max-w-full rounded bg-white" />)}
              {!!q.options?.length && <ol className="mt-2 space-y-1">{q.options.map((o) => <li key={o.letter}>{o.letter}) {o.text}{o.img && <img loading="lazy" src={o.img.src} alt={`Alternativa ${o.letter}`} className="block max-w-full rounded bg-white" />}</li>)}</ol>}
            </details>
          </li>)}
        </ul>
        {limite < encontradas.length && <button className="mt-2 rounded-xl bg-ceu px-4 py-2 text-sm font-bold" type="button" onClick={() => setLimite((n) => n+20)}>Mostrar mais</button>}
      </section>
    </div>
  );
}

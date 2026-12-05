import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import CacaResultado from "./CacaResultado";
import CacaRevanche from "./CacaRevanche";
import { agendarRevanche, listarRevanches, type Revanche } from "./caca-revanche";
import { escolherAplicacao } from "./caca-aplicacao";
import { categoriaCaca, DISCIPLINAS_CACA, type DisciplinaCaca } from "./caca-banco";
import { codigoCaca, diaCaca, gerarTreinoCaca, identificarCaca, linhaCaca, montarGradeCaca, type DesafioCaca } from "./caca-grade";
import "./caca.css";

type Recorde = { segundos: number; dicas: number };
const CATEGORIAS: DisciplinaCaca[] = ["redacao", "natureza", ...DISCIPLINAS_CACA.filter((d) => d !== "redacao")];
const TECLADO: Record<string, [linha: number, coluna: number]> = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
};
const visualTempo = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const plural = (n: number, termo: string) => `${n} ${termo}${n === 1 ? "" : "s"}`;

function recordeLocal(dia: string): Recorde | null {
  try {
    const obj = JSON.parse(localStorage.getItem("tigrao-enem:caca:v1:" + dia) ?? "null");
    return obj && Number.isFinite(obj.segundos) && Number.isFinite(obj.dicas) ? obj : null;
  } catch { return null; }
}

function salvarRecorde(dia: string, resultado: Recorde) {
  const anterior = recordeLocal(dia);
  if (anterior && (anterior.dicas < resultado.dicas || anterior.dicas === resultado.dicas && anterior.segundos <= resultado.segundos)) return;
  try { localStorage.setItem("tigrao-enem:caca:v1:" + dia, JSON.stringify(resultado)); } catch { /* O desafio continua disponível sem armazenamento. */ }
}

export default function CacaPalavras({ inicial, onBack }: { inicial: DesafioCaca | null; onBack: () => void }) {
  const [desafio, setDesafio] = useState<DesafioCaca | null>(inicial);
  const [rodada, setRodada] = useState(0);
  const [revanche, setRevanche] = useState<Revanche[] | null>(null);
  const hoje = diaCaca();
  const recorde = !desafio && !revanche ? recordeLocal(hoje) : null;
  const itens = !desafio && !revanche ? listarRevanches() : [];
  const pendentes = itens.filter((item) => item.etapa < 2 && item.disponivel <= hoje);
  const marcas = itens.filter((item) => item.etapa === 2).length;
  const futura = itens.find((item) => item.etapa < 2 && item.disponivel > hoje);
  function abrirRevanche(termo?: string) {
    const fila = listarRevanches().filter((item) => item.etapa < 2 && item.disponivel <= diaCaca());
    if (!fila.length) return;
    const prioridade = fila.findIndex((item) => item.termo === termo);
    if (prioridade > 0) fila.unshift(...fila.splice(prioridade, 1));
    abrir(null);
    setRevanche(fila);
  }
  function abrir(proximo: DesafioCaca | null) {
    setDesafio(proximo);
    setRodada((r) => r + 1);
    window.scrollTo(0, 0);
  }
  return (
    <main className="caca">
      <header className="caca-cabecalho">
        <button type="button" className="caca-secundario" onClick={onBack}>← Voltar ao Tigrão ENEM</button>
        <div className="caca-apresentacao">
          <div>
            <h1>Caça-palavras do Tigrão</h1>
            {!desafio && !revanche && <p>Fareje seis palavras escondidas e descubra como cada uma pode ajudar na prova.</p>}
          </div>
          <img src="./tigrao/acena.webp" width={104} height={104} alt="" />
        </div>
      </header>
      {revanche ? (
        <CacaRevanche itens={revanche} onBack={() => { setRevanche(null); window.scrollTo(0, 0); }} />
      ) : desafio ? (
        <Partida key={rodada} desafio={desafio} onBack={() => abrir(null)} onRepetir={() => abrir(desafio)} onRevanche={abrirRevanche} />
      ) : (
        <>
          <section className="caca-diario" aria-labelledby="caca-hoje">
            <div>
              <h2 id="caca-hoje">Desafio do dia</h2>
              <p>O mesmo tabuleiro para todo mundo, com cinco disciplinas e uma referência para redação.</p>
              {recorde && <p className="caca-recorde">Seu melhor resultado hoje · {visualTempo(recorde.segundos)} · {plural(recorde.dicas, "pista")}</p>}
            </div>
            <button type="button" className="caca-acao" onClick={() => abrir({ formato: "diario", dia: hoje })}>Jogar desafio do dia</button>
          </section>
          <section className="caca-diario caca-revanche-menu" aria-labelledby="caca-revanche-menu">
            <div>
              <h2 id="caca-revanche-menu">Revanche do Tigrão</h2>
              <p>{pendentes.length
                ? `${plural(pendentes.length, "conceito")} para recuperar em rodadas de até três perguntas.`
                : futura ? `Sua próxima revisão fica disponível em ${futura.disponivel.split("-").slice(1).reverse().join("/")}.`
                : "Errou a questão de aplicação? Tente recuperar o conceito em uma rodada curta."}</p>
              {!!marcas && <p className="caca-recorde">🏅 {marcas} {marcas === 1 ? "marca" : "marcas"} de domínio</p>}
            </div>
            {!!pendentes.length && <button type="button" className="caca-acao" onClick={() => abrirRevanche()}>Jogar revanche</button>}
          </section>
          <section aria-labelledby="caca-escolher">
            <h2 id="caca-escolher">Escolha um tema</h2>
            <div className="caca-categorias">
              {CATEGORIAS.map((d) => {
                const tema = categoriaCaca(d);
                return <button type="button" key={d} onClick={() => abrir(gerarTreinoCaca(d))}>
                  <span aria-hidden="true">{tema.emoji}</span>{tema.nome}
                </button>;
              })}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

function Partida({ desafio, onBack, onRepetir, onRevanche }: { desafio: DesafioCaca; onBack: () => void; onRepetir: () => void; onRevanche: (termo: string) => void }) {
  const grade = useMemo(() => montarGradeCaca(desafio), [desafio]);
  const [encontradas, setEncontradas] = useState<Record<number, number[]>>({});
  const [ancora, setAncora] = useState<number | null>(null);
  const [fim, setFim] = useState<number | null>(null);
  const [foco, setFoco] = useState(0);
  const [dica, setDica] = useState<number | null>(null);
  const [dicas, setDicas] = useState(0);
  const [aviso, setAviso] = useState("");
  const [respostaAplicacao, setRespostaAplicacao] = useState<string | null>(null);
  const [revancheAgendada, setRevancheAgendada] = useState<Revanche | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [terminou, setTerminou] = useState(false);
  const inicioTempo = useRef(Date.now());
  const celulas = useRef<Array<HTMLButtonElement | null>>([]);
  const arraste = useRef<{ id: number; inicio: number; x: number; y: number; mexeu: boolean } | null>(null);
  const final = useRef<HTMLHeadingElement>(null);
  const qtd = Object.keys(encontradas).length;
  const titulo = desafio.formato === "diario" ? "Desafio do dia" : categoriaCaca(desafio.disciplina).nome;
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set("caca", codigoCaca(desafio));
  const aplicacao = terminou ? escolherAplicacao(desafio, grade) : null;
  const previa = ancora !== null && fim !== null ? linhaCaca(ancora, fim, grade.tamanho) : [];
  const cores = new Map<number, number>();
  for (const [i, caminho] of Object.entries(encontradas)) {
    for (const pos of caminho) if (!cores.has(pos)) cores.set(pos, Number(i) % 3);
  }

  useEffect(() => {
    if (terminou) return;
    const t = window.setInterval(() => setSegundos(Math.max(0, Math.floor((Date.now() - inicioTempo.current) / 1000))), 500);
    return () => window.clearInterval(t);
  }, [terminou]);

  useEffect(() => { if (terminou) final.current?.focus(); }, [terminou]);

  function responderAplicacao(alternativa: string) {
    if (!aplicacao || respostaAplicacao !== null) return;
    setRespostaAplicacao(alternativa);
    if (alternativa !== aplicacao.certa) setRevancheAgendada(agendarRevanche(aplicacao.termo, aplicacao.materia));
  }

  function conferir(primeira: number, ultima: number) {
    if (terminou) return;
    const caminho = linhaCaca(primeira, ultima, grade.tamanho);
    const i = identificarCaca(grade, caminho);
    setAncora(null);
    setFim(null);
    if (i < 0) { setAviso("Essa trilha não forma uma palavra da lista. Tente outra direção!"); return; }
    if (encontradas[i]) { setAviso(`${grade.termos[i].termo} já foi encontrada.`); return; }
    setEncontradas({ ...encontradas, [i]: caminho });
    if (dica === i) setDica(null);
    setAviso([`Tigrão farejou ${grade.termos[i].termo}!`, `Boa! Você encontrou ${grade.termos[i].termo}.`][qtd % 2]);
    if (qtd + 1 === grade.termos.length) {
      const tempo = Math.max(0, Math.floor((Date.now() - inicioTempo.current) / 1000));
      setSegundos(tempo);
      setTerminou(true);
      if (desafio.formato === "diario") salvarRecorde(desafio.dia, { segundos: tempo, dicas });
    }
  }

  function selecionar(i: number) {
    if (terminou) return;
    if (ancora !== null && ancora !== i) { conferir(ancora, i); return; }
    setAncora(ancora === i ? null : i);
    setFim(i);
    setAviso("");
  }

  function posicao(elemento: Element | null) {
    const celula = elemento?.closest<HTMLButtonElement>("button[data-letra-caca]");
    if (!celula || celula !== celulas.current[Number(celula.dataset.letraCaca)]) return null;
    return Number(celula.dataset.letraCaca);
  }

  function pressionar(e: PointerEvent<HTMLDivElement>) {
    const i = posicao(e.target as Element);
    if (i === null || terminou || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    celulas.current[i]?.focus({ preventScroll: true });
    arraste.current = { id: e.pointerId, inicio: i, x: e.clientX, y: e.clientY, mexeu: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    const atual = arraste.current;
    if (!atual || atual.id !== e.pointerId) return;
    const i = posicao(document.elementFromPoint(e.clientX, e.clientY));
    if (Math.hypot(e.clientX - atual.x, e.clientY - atual.y) >= 6 && i !== atual.inicio) atual.mexeu = true;
    if (atual.mexeu) { setAncora(atual.inicio); setFim(i); }
  }

  function soltar(e: PointerEvent<HTMLDivElement>) {
    const atual = arraste.current;
    if (!atual || atual.id !== e.pointerId) return;
    arraste.current = null;
    if (!atual.mexeu) { selecionar(atual.inicio); return; }
    const ultima = posicao(document.elementFromPoint(e.clientX, e.clientY));
    if (ultima === null) { setAncora(null); setFim(null); return; }
    conferir(atual.inicio, ultima);
  }

  function teclado(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") { setAncora(null); setFim(null); return; }
    const direcao = TECLADO[e.key];
    if (!direcao) return;
    e.preventDefault();
    const l = Math.floor(foco / grade.tamanho) + direcao[0];
    const c = foco % grade.tamanho + direcao[1];
    if (l < 0 || c < 0 || l >= grade.tamanho || c >= grade.tamanho) return;
    const i = l * grade.tamanho + c;
    celulas.current[i]?.focus({ preventScroll: true });
    if (ancora !== null) setFim(i);
  }

  function darDica() {
    if (dica !== null || dicas >= 3 || terminou) return;
    const i = grade.termos.findIndex((_, pos) => !encontradas[pos]);
    if (i < 0) return;
    setDica(i);
    setDicas((n) => n + 1);
    const termo = grade.termos[i];
    const celula = termo.caminho[0];
    setAviso(`Pista do Tigrão: ${termo.termo} começa na linha ${Math.floor(celula / grade.tamanho) + 1}, coluna ${celula % grade.tamanho + 1}.`);
  }

  return (
    <section className="caca-partida" aria-labelledby="caca-rodada">
      <div className="caca-barra">
        <button type="button" className="caca-secundario" onClick={onBack}>← Escolher outro tema</button>
        <p className="caca-contador" aria-label={`${qtd} de ${grade.termos.length} palavras encontradas`}>🐾 {qtd}/{grade.termos.length} <span aria-hidden="true">·</span> {visualTempo(segundos)}</p>
      </div>
      <h2 id="caca-rodada">{titulo}{desafio.formato === "diario" && <span className="caca-data"> {desafio.dia.split("-").slice(1).reverse().join("/")}</span>}</h2>
      {terminou && (
        <section className="caca-final" aria-labelledby="caca-vitoria">
          <h3 id="caca-vitoria" tabIndex={-1} ref={final}>Faro perfeito! 🐾</h3>
          <p>Você encontrou as {grade.termos.length} palavras em {visualTempo(segundos)}, com {plural(dicas, "pista")}.</p>
          {aplicacao && (
            <section className="caca-aplicacao" aria-labelledby="caca-aplicacao-titulo">
              <h4 id="caca-aplicacao-titulo">Questão de aplicação</h4>
              <p className="caca-aplicacao-materia">{aplicacao.materia}</p>
              <p>{aplicacao.enunciado}</p>
              <div className="caca-aplicacao-opcoes" role="group" aria-label="Alternativas da questão de aplicação">
                {aplicacao.alternativas.map((alternativa) => {
                  const certa = respostaAplicacao !== null && alternativa === aplicacao.certa;
                  const escolhida = alternativa === respostaAplicacao;
                  return (
                    <button type="button" key={alternativa} className="caca-secundario"
                      aria-disabled={respostaAplicacao !== null} data-avaliacao={certa ? "certa" : escolhida ? "incorreta" : undefined}
                      onClick={() => responderAplicacao(alternativa)}>
                      {alternativa}{certa && <small>✓ Resposta correta</small>}{escolhida && !certa && <small>Sua resposta</small>}
                    </button>
                  );
                })}
              </div>
              {respostaAplicacao !== null && <div className="caca-aplicacao-feedback" role="status">
                <strong>{respostaAplicacao === aplicacao.certa ? "Você acertou!" : "Veja como aplicar o conceito"}</strong>
                <p>{aplicacao.explicacao}</p>
                <p><small>Palavra da rodada · {aplicacao.termo}</small></p>
              </div>}
              {revancheAgendada && revancheAgendada.etapa < 2 && revancheAgendada.disponivel <= diaCaca() && (
                <button type="button" className="caca-secundario caca-rejogar" onClick={() => onRevanche(revancheAgendada.termo)}>Jogar revanche agora</button>
              )}
            </section>
          )}
          <CacaResultado titulo={titulo} tempo={visualTempo(segundos)} dicas={dicas} palavras={grade.termos.length} link={url.href} />
          <button type="button" className="caca-secundario caca-rejogar" onClick={onRepetir}>Rejogar tabuleiro</button>
        </section>
      )}
      <p id="caca-comandos" className="caca-instrucoes">Arraste entre a primeira e a última letra ou toque nas duas. No teclado, use as setas e Enter. Vale horizontal, vertical, diagonal e de trás para frente.</p>
      <div className="caca-grade" role="group" aria-label="Tabuleiro de letras" aria-describedby="caca-comandos"
        style={{ gridTemplateColumns: `repeat(${grade.tamanho}, minmax(0, 1fr))` }}
        onPointerDown={pressionar} onPointerMove={mover} onPointerUp={soltar} onKeyDown={teclado}
        onPointerCancel={() => { arraste.current = null; setAncora(null); setFim(null); }}>
        {grade.letras.map((letra, i) => (
          <button type="button" key={i} ref={(el) => { celulas.current[i] = el; }} tabIndex={terminou ? -1 : foco === i ? 0 : -1}
            aria-label={`${letra}, linha ${Math.floor(i / grade.tamanho) + 1}, coluna ${i % grade.tamanho + 1}`}
            data-letra-caca={i} data-cor={cores.get(i)}
            data-selecao={ancora === i || previa.includes(i) ? "true" : undefined}
            data-dica={dica !== null && grade.termos[dica].caminho[0] === i ? "true" : undefined}
            onFocus={() => setFoco(i)} onClick={(e) => { if (e.detail === 0) selecionar(i); }}>{letra}</button>
        ))}
      </div>
      <div className="caca-barra">
        <p role="status" className="caca-aviso">{aviso}</p>
        {!terminou && <button type="button" className="caca-secundario" onClick={darDica} disabled={dicas >= 3 || dica !== null}>Pista do Tigrão · {3 - dicas} restantes</button>}
      </div>
      <ul className="caca-palavras" aria-label="Palavras da rodada">
        {grade.termos.map((t, i) => (
          <li key={t.termo} data-achada={!!encontradas[i]}>
            <div><strong>{encontradas[i] ? "✓ " : ""}{t.termo}</strong>{desafio.formato === "diario" && <small>{t.materia}</small>}</div>
            {encontradas[i] && <p>{t.pista}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

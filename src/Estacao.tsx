import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CENA, desenharEstacao, pontoNoPiso } from "./estacao-cena";
import { CAMPANHAS, limitarPonto, passoNaEstacao, pertoDoTerminal, setorDaEtapa, type Fase, type Ponto } from "./estacao-dados";
import "./estacao.css";
import { registrarAtividade } from "./turmas-cliente";

const FASE_ATUAL = "tigrao-enem:estacao-aurora:fase";
const POUSO_LIBERADO = "tigrao-enem:estacao-aurora:pouso";
const RECURSOS_MARTE = ["Água", "Oxigênio", "Alimento"];
const DIRECOES: Record<string, Ponto> = {
  arrowup: { x: -1, y: -1 }, arrowdown: { x: 1, y: 1 },
  arrowleft: { x: -1, y: 1 }, arrowright: { x: 1, y: -1 },
  w: { x: -1, y: -1 }, s: { x: 1, y: 1 }, a: { x: -1, y: 1 }, d: { x: 1, y: -1 },
};

function lerSalvo(chave: string) {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function salvar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); } catch { /* O jogo continua sem armazenamento. */ }
}

function lerProgresso(fase: Fase) {
  const campanha = CAMPANHAS[fase];
  const valor = Number(lerSalvo(campanha.chave));
  return Number.isInteger(valor) && valor >= 0 && valor <= campanha.setores.length * 2 ? valor : 0;
}

export default function Estacao({ onBack }: { onBack: () => void }) {
  const [marteLiberado, setMarteLiberado] = useState(() =>
    lerSalvo(POUSO_LIBERADO) === "1" || setorDaEtapa(lerProgresso("estacao")) === CAMPANHAS.estacao.setores.length);
  const [fase, setFase] = useState<Fase>(() => marteLiberado && lerSalvo(FASE_ATUAL) === "marte" ? "marte" : "estacao");
  useEffect(() => {
    if (marteLiberado) salvar(POUSO_LIBERADO, "1");
  }, [marteLiberado]);

  function trocarFase(proxima: Fase) {
    if (proxima === "marte" && !marteLiberado) return;
    salvar(FASE_ATUAL, proxima);
    setFase(proxima);
    window.scrollTo(0, 0);
  }
  function liberarPouso() {
    setMarteLiberado(true);
  }

  return <Campanha key={fase} fase={fase} onBack={onBack} onTrocar={trocarFase} marteLiberado={marteLiberado} onLiberarPouso={liberarPouso} />;
}

function Campanha({ fase, onBack, onTrocar, marteLiberado, onLiberarPouso }: {
  fase: Fase; onBack: () => void; onTrocar: (fase: Fase) => void; marteLiberado: boolean; onLiberarPouso: () => void;
}) {
  const { setores, partida, chave } = CAMPANHAS[fase];
  const emMarte = fase === "marte";
  const [acertos, setAcertos] = useState(() => lerProgresso(fase));
  const etapa = setorDaEtapa(acertos);
  const setor = setores[etapa];
  const desafio = setor?.desafios[acertos % 2];
  const [terminalAberto, setTerminalAberto] = useState(false);
  const [resposta, setResposta] = useState<number | null>(null);
  const [noticia, setNoticia] = useState("");
  const [perto, setPerto] = useState(() => acertos % 2 === 1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const tituloFase = useRef<HTMLHeadingElement>(null);
  const tituloTerminal = useRef<HTMLHeadingElement>(null);
  const botaoContinuar = useRef<HTMLButtonElement>(null);
  const posicao = useRef<Ponto>(acertos ? setores[setorDaEtapa(acertos - 1)] : partida);
  const destino = useRef<Ponto | null>(null);
  const sentido = useRef(-1);
  const teclas = useRef(new Set<string>());

  useEffect(() => { tituloFase.current?.focus({ preventScroll: true }); }, []);

  useEffect(() => {
    salvar(chave, String(acertos));
  }, [acertos, chave]);

  useEffect(() => {
    const mover = canvas.current;
    const contexto = mover?.getContext("2d");
    if (!mover || !contexto) return;
    const pausaAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)");
    const escala = Math.min(window.devicePixelRatio || 1, 2);
    mover.width = Math.round(CENA.largura * escala);
    mover.height = Math.round(CENA.altura * escala);
    contexto.scale(escala, escala);
    let quadroId = 0;
    let anterior = performance.now();
    let ultimaPintura = -1;
    let pertoAnterior = !!setor && pertoDoTerminal(posicao.current, setor);
    setPerto(pertoAnterior);
    function atualizar(tempo: number) {
      const delta = Math.max(0, Math.min(.05, (tempo - anterior) / 1000));
      anterior = tempo;
      const entrada = { x: 0, y: 0 };
      if (!terminalAberto && setor) for (const tecla of teclas.current) {
        const direcao = DIRECOES[tecla];
        entrada.x += direcao.x;
        entrada.y += direcao.y;
      }
      const alvo = terminalAberto || !setor ? null : destino.current;
      const direcao = alvo ? { x: alvo.x - posicao.current.x, y: alvo.y - posicao.current.y } : entrada;
      const andando = Boolean(direcao.x || direcao.y);
      if (andando) {
        posicao.current = passoNaEstacao(posicao.current, direcao, delta * 5);
        if (direcao.y) sentido.current = Math.sign(-direcao.y);
        if (alvo && Math.hypot(alvo.x - posicao.current.x, alvo.y - posicao.current.y) < .025) destino.current = null;
      }
      const agoraPerto = !!setor && pertoDoTerminal(posicao.current, setor);
      if (agoraPerto !== pertoAnterior) {
        pertoAnterior = agoraPerto;
        setPerto(agoraPerto);
      }
      if (contexto && (tempo - ultimaPintura >= 32 || ultimaPintura < 0)) {
        desenharEstacao(contexto, fase, posicao.current, acertos, sentido.current, andando && !pausaAnimacao.matches, pausaAnimacao.matches ? 0 : tempo);
        ultimaPintura = tempo;
      }
      quadroId = requestAnimationFrame(atualizar);
    }
    quadroId = requestAnimationFrame(atualizar);
    const limparTeclas = () => teclas.current.clear();
    window.addEventListener("blur", limparTeclas);
    return () => {
      cancelAnimationFrame(quadroId);
      window.removeEventListener("blur", limparTeclas);
    };
  }, [acertos, fase, setor, terminalAberto]);

  useEffect(() => {
    if (terminalAberto) tituloTerminal.current?.focus();
  }, [terminalAberto, acertos]);

  useEffect(() => {
    if (resposta !== null) botaoContinuar.current?.focus();
  }, [resposta]);

  function abrirTerminal() {
    if (!setor || !pertoDoTerminal(posicao.current, setor)) return;
    teclas.current.clear();
    destino.current = null;
    setTerminalAberto(true);
    setResposta(null);
  }

  function voltarAoMapa() {
    setTerminalAberto(false);
    setResposta(null);
    requestAnimationFrame(() => quadro.current?.focus());
  }

  function continuar() {
    if (!setor || !desafio || resposta === null) return;
    setResposta(null);
    if (resposta !== desafio.certa) {
      requestAnimationFrame(() => tituloTerminal.current?.focus());
      return;
    }
    const seguinte = acertos + 1;
    setAcertos(seguinte);
    registrarAtividade({ tipo: "rpg", fase, etapa: seguinte });
    if (!emMarte && setorDaEtapa(seguinte) === setores.length) onLiberarPouso();
    if (setorDaEtapa(seguinte) !== etapa) {
      setNoticia(setor.concluido);
      voltarAoMapa();
    }
  }

  function aoPressionar(e: KeyboardEvent<HTMLDivElement>) {
    const tecla = e.key.toLowerCase();
    if (tecla === "e" && !e.repeat) {
      abrirTerminal();
      return;
    }
    if (!DIRECOES[tecla]) return;
    e.preventDefault();
    destino.current = null;
    teclas.current.add(tecla);
  }

  function moverPorToque(tecla: string) {
    const p = posicao.current;
    const d = DIRECOES[tecla];
    destino.current = limitarPonto({ x: p.x + d.x * .9, y: p.y + d.y * .9 });
  }

  function reiniciar() {
    destino.current = null;
    posicao.current = partida;
    sentido.current = -1;
    setNoticia("");
    setAcertos(0);
    requestAnimationFrame(() => quadro.current?.focus());
  }

  return (
    <main className="estacao" data-fase={fase}>
      <header className="estacao-cabecalho">
        <div className="estacao-navegacao">
          <button type="button" className="estacao-secundario" onClick={onBack}>← Voltar ao RPG</button>
          {emMarte && <button type="button" className="estacao-secundario" onClick={() => onTrocar("estacao")}>Ver estação</button>}
        </div>
        <p className="estacao-orbita">{emMarte ? "FASE 2 · SUPERFÍCIE DE MARTE" : "FASE 1 · ÓRBITA DE MARTE"}</p>
        <h1 ref={tituloFase} tabIndex={-1}>{emMarte ? "Sobreviver em Marte" : "Estação Aurora"}</h1>
        <p>{emMarte
          ? "Tigrão pousou perto de um abrigo de pesquisa. Explore a planície e garanta água, oxigênio e alimento."
          : "Uma pane derrubou os sistemas da estação. Ajude o Tigrão a recuperar o ar, a água e a energia."}</p>
      </header>

      <div className="estacao-palco" ref={quadro} tabIndex={0} aria-label={emMarte ? "Mapa 3D da superfície de Marte" : "Mapa 3D da Estação Aurora"}
        aria-describedby={setor && !terminalAberto ? "estacao-instrucoes" : undefined} onKeyDown={aoPressionar} onKeyUp={(e) => teclas.current.delete(e.key.toLowerCase())}
        onBlur={() => teclas.current.clear()}>
        <canvas ref={canvas} width={CENA.largura} height={CENA.altura}
          aria-hidden="true" onPointerDown={(e) => {
            if (!setor || terminalAberto) return;
            const area = e.currentTarget.getBoundingClientRect();
            if (!area.width || !area.height) return;
            teclas.current.clear();
            destino.current = limitarPonto(pontoNoPiso({
              x: (e.clientX - area.left) / area.width * CENA.largura,
              y: (e.clientY - area.top) / area.height * CENA.altura,
            }));
            quadro.current?.focus({ preventScroll: true });
          }} />
      </div>
      <ol className="estacao-sistemas" aria-label={emMarte ? "Recursos de sobrevivência" : "Sistemas da estação"}>
        {setores.map((s, i) => (
          <li key={s.nome} data-status={i < etapa ? "online" : i === etapa ? "atual" : "bloqueado"}>
            <strong>{emMarte ? RECURSOS_MARTE[i] : s.nome}</strong>
            <span>{i < etapa ? emMarte ? "Disponível" : "Restaurado" : i === etapa ? `${acertos % 2}/2 desafios` : "Bloqueado"}</span>
          </li>
        ))}
      </ol>
      {noticia && <p className="estacao-noticia" role="status">{noticia}</p>}
      {!setor ? (
        <section className="estacao-cartao">
          <h2>{emMarte ? "Abrigo operacional" : "Estação recuperada"}</h2>
          <p>{emMarte
            ? "Tigrão tem água líquida, reserva de oxigênio e uma estufa pronta para produzir alimento. A missão de sobrevivência foi concluída."
            : "O ar, a água e a energia voltaram. Tigrão já pode descer a Marte para preparar o abrigo de pesquisa."}</p>
          {!emMarte && (
            <button className="estacao-acao" type="button" onClick={() => onTrocar("marte")}>
              {lerProgresso("marte") > 0 ? "Voltar a Marte" : "Descer a Marte"}
            </button>
          )}
          <button className={emMarte ? "estacao-acao" : "estacao-secundario"} type="button" onClick={reiniciar}>
            {emMarte ? "Rejogar fase de Marte" : "Rejogar estação"}
          </button>
        </section>
      ) : terminalAberto && desafio ? (
        <section className="estacao-cartao" aria-labelledby="estacao-terminal">
          <button type="button" className="estacao-secundario" onClick={voltarAoMapa}>← Voltar à exploração</button>
          <p className="estacao-orbita">{setor.materia} · {emMarte ? "Desafio" : "Diagnóstico"} {acertos % 2 + 1}/2</p>
          <h2 id="estacao-terminal" tabIndex={-1} ref={tituloTerminal}>{setor.nome}</h2>
          <p>{desafio.pergunta}</p>
          <div className="estacao-opcoes">
            {desafio.opcoes.map((opcao, i) => (
              <button key={opcao} type="button" disabled={resposta !== null} aria-pressed={resposta === i} onClick={() => setResposta(i)}>{opcao}</button>
            ))}
          </div>
          {resposta !== null && (
            <div className="estacao-resposta" data-acerto={resposta === desafio.certa}>
              <strong>{resposta === desafio.certa ? emMarte ? "Solução correta!" : "Diagnóstico correto!" : "Tigrão encontrou uma pista"}</strong>
              <p>{desafio.explicacao}</p>
              <button type="button" className="estacao-acao" ref={botaoContinuar} onClick={continuar}>
                {resposta !== desafio.certa ? "Tentar novamente" :
                  emMarte ? acertos % 2 ? "Confirmar recurso" : "Próximo desafio" :
                  acertos % 2 ? "Restaurar sistema" : "Próximo diagnóstico"}
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="estacao-cartao" aria-labelledby="estacao-objetivo">
          <h2 id="estacao-objetivo">{setor.nome}</h2>
          <p>{setor.objetivo}</p>
          <p id="estacao-instrucoes" className="estacao-instrucoes">No mapa, use as setas ou WASD. Você também pode tocar no piso ou nos controles abaixo.</p>
          <div className="estacao-controles">
            {([["arrowup", "↑", "Mover para cima"], ["arrowleft", "←", "Mover para a esquerda"], ["arrowdown", "↓", "Mover para baixo"], ["arrowright", "→", "Mover para a direita"]] as const).map(([tecla, simbolo, rotulo]) => (
              <button className="estacao-secundario" type="button" key={tecla} aria-label={rotulo} onClick={() => moverPorToque(tecla)}>{simbolo}</button>
            ))}
          </div>
          {perto ? (
            <button className="estacao-acao" type="button" onClick={abrirTerminal}>{emMarte ? "Examinar local" : "Acessar terminal"}</button>
          ) : (
            <button className="estacao-acao" type="button" onClick={() => { destino.current = { x: setor.x, y: setor.y + 1 }; }}>{emMarte ? "Ir até o local" : "Ir ao terminal"}</button>
          )}
          {!emMarte && marteLiberado && <button className="estacao-secundario" type="button" onClick={() => onTrocar("marte")}>Ir à fase de Marte</button>}
        </section>
      )}
    </main>
  );
}

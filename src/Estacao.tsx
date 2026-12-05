import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CENA, desenharEstacao, pontoNoPiso } from "./estacao-cena";
import { limitarPonto, PARTIDA, passoNaEstacao, pertoDoTerminal, SETORES, setorDaEtapa, type Ponto } from "./estacao-dados";
import "./estacao.css";

const SALVO = "tigrao-enem:estacao-aurora:v1";
const TOTAL = SETORES.length * 2;
const DIRECOES: Record<string, Ponto> = {
  arrowup: { x: -1, y: -1 }, arrowdown: { x: 1, y: 1 },
  arrowleft: { x: -1, y: 1 }, arrowright: { x: 1, y: -1 },
  w: { x: -1, y: -1 }, s: { x: 1, y: 1 }, a: { x: -1, y: 1 }, d: { x: 1, y: -1 },
};

function lerProgresso() {
  try {
    const valor = Number(localStorage.getItem(SALVO));
    return Number.isInteger(valor) && valor >= 0 && valor <= TOTAL ? valor : 0;
  } catch {
    return 0;
  }
}

export default function Estacao({ onBack }: { onBack: () => void }) {
  const [acertos, setAcertos] = useState(lerProgresso);
  const etapa = setorDaEtapa(acertos);
  const setor = SETORES[etapa];
  const desafio = setor?.desafios[acertos % 2];
  const [terminalAberto, setTerminalAberto] = useState(false);
  const [resposta, setResposta] = useState<number | null>(null);
  const [noticia, setNoticia] = useState("");
  const [perto, setPerto] = useState(() => lerProgresso() % 2 === 1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const tituloTerminal = useRef<HTMLHeadingElement>(null);
  const botaoContinuar = useRef<HTMLButtonElement>(null);
  const posicao = useRef<Ponto>(acertos ? SETORES[Math.floor((acertos - 1) / 2)] : PARTIDA);
  const destino = useRef<Ponto | null>(null);
  const sentido = useRef(-1);
  const teclas = useRef(new Set<string>());

  useEffect(() => {
    try { localStorage.setItem(SALVO, String(acertos)); } catch { /* O jogo continua sem armazenamento. */ }
  }, [acertos]);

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
        desenharEstacao(contexto, posicao.current, acertos, sentido.current, andando && !pausaAnimacao.matches, pausaAnimacao.matches ? 0 : tempo);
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
  }, [acertos, setor, terminalAberto]);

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
    posicao.current = PARTIDA;
    sentido.current = -1;
    setNoticia("");
    setAcertos(0);
    requestAnimationFrame(() => quadro.current?.focus());
  }

  return (
    <main className="estacao">
      <header className="estacao-cabecalho">
        <button type="button" className="estacao-secundario" onClick={onBack}>← Voltar ao RPG</button>
        <p className="estacao-orbita">ÓRBITA DE MARTE</p>
        <h1>Estação Aurora</h1>
        <p>Uma pane derrubou os sistemas da estação. Ajude o Tigrão a recuperar o ar, a água e a energia.</p>
      </header>

      <div className="estacao-palco" ref={quadro} tabIndex={0} aria-label="Mapa 3D da Estação Aurora"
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
      <ol className="estacao-sistemas" aria-label="Sistemas da estação">
        {SETORES.map((s, i) => (
          <li key={s.nome} data-status={i < etapa ? "online" : i === etapa ? "atual" : "bloqueado"}>
            <strong>{s.nome}</strong>
            <span>{i < etapa ? "Restaurado" : i === etapa ? `${acertos % 2}/2 diagnósticos` : "Bloqueado"}</span>
          </li>
        ))}
      </ol>
      {noticia && <p className="estacao-noticia" role="status">{noticia}</p>}
      {!setor ? (
        <section className="estacao-cartao">
          <h2>Estação recuperada</h2>
          <p>Você usou Biologia, Química e Física para religar os três sistemas essenciais. Boa, cadete!</p>
          <button className="estacao-acao" type="button" onClick={reiniciar}>Jogar novamente</button>
        </section>
      ) : terminalAberto && desafio ? (
        <section className="estacao-cartao" aria-labelledby="estacao-terminal">
          <button type="button" className="estacao-secundario" onClick={voltarAoMapa}>← Voltar à exploração</button>
          <p className="estacao-orbita">{setor.materia} · Diagnóstico {acertos % 2 + 1}/2</p>
          <h2 id="estacao-terminal" tabIndex={-1} ref={tituloTerminal}>{setor.nome}</h2>
          <p>{desafio.pergunta}</p>
          <div className="estacao-opcoes">
            {desafio.opcoes.map((opcao, i) => (
              <button key={opcao} type="button" disabled={resposta !== null} aria-pressed={resposta === i} onClick={() => setResposta(i)}>{opcao}</button>
            ))}
          </div>
          {resposta !== null && (
            <div className="estacao-resposta" data-acerto={resposta === desafio.certa}>
              <strong>{resposta === desafio.certa ? "Diagnóstico correto!" : "Tigrão encontrou uma pista"}</strong>
              <p>{desafio.explicacao}</p>
              <button type="button" className="estacao-acao" ref={botaoContinuar} onClick={continuar}>
                {resposta !== desafio.certa ? "Tentar novamente" : acertos % 2 ? "Restaurar sistema" : "Próximo diagnóstico"}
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
            <button className="estacao-acao" type="button" onClick={abrirTerminal}>Acessar terminal</button>
          ) : (
            <button className="estacao-acao" type="button" onClick={() => { destino.current = { x: setor.x, y: setor.y + 1 }; }}>Ir ao terminal</button>
          )}
        </section>
      )}
    </main>
  );
}

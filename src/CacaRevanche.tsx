import { useEffect, useRef, useState } from "react";
import { perguntaRevanche } from "./caca-aplicacao";
import { LIMITE_REVANCHE, salvarRevanche, type Revanche } from "./caca-revanche";

const dataCurta = (dia: string) => dia.split("-").slice(1).reverse().join("/");

export default function CacaRevanche({ itens, onBack }: { itens: Revanche[]; onBack: () => void }) {
  const [indice, setIndice] = useState(0);
  const [aberta, setAberta] = useState(false);
  const [resposta, setResposta] = useState("");
  const [proximoEstado, setProximoEstado] = useState<Revanche | null>(null);
  const [acertos, setAcertos] = useState(0);
  const [marcas, setMarcas] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const enunciado = useRef<HTMLParagraphElement>(null);
  const primeiraAlternativa = useRef<HTMLButtonElement>(null);
  const fila = itens.slice(0, LIMITE_REVANCHE);
  const item = fila[indice];
  const pergunta = item ? perguntaRevanche(item.termo, item.etapa === 1, item.disponivel) : null;

  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (aberta) primeiraAlternativa.current?.focus({ preventScroll: true }); }, [aberta]);
  useEffect(() => {
    if (indice === fila.length) titulo.current?.focus();
    else if (indice > 0) enunciado.current?.focus();
  }, [indice, fila.length]);

  function responder(alternativa: string) {
    if (!pergunta || !item || resposta) return;
    const acertou = alternativa === pergunta.certa;
    const novo = salvarRevanche(item, acertou);
    setResposta(alternativa);
    setProximoEstado(novo);
    if (acertou) setAcertos((n) => n + 1);
    if (novo?.etapa === 2) setMarcas((n) => n + 1);
  }

  function avancar() {
    setIndice((i) => i + 1);
    setAberta(false);
    setResposta("");
    setProximoEstado(null);
  }

  return (
    <section className="caca-final" aria-labelledby="caca-revanche-titulo">
      <button type="button" className="caca-secundario caca-rejogar" onClick={onBack}>← Voltar ao caça-palavras</button>
      <h2 id="caca-revanche-titulo" ref={titulo} tabIndex={-1}>Revanche do Tigrão</h2>
      {!item ? (
        <div className="caca-aplicacao">
          <h3>Revanche concluída!</h3>
          <p>Você acertou {acertos} de {fila.length} {fila.length === 1 ? "desafio" : "desafios"} desta rodada.</p>
          {!!marcas && <p>🏅 {marcas === 1 ? "Você ganhou uma marca de domínio." : `Você ganhou ${marcas} marcas de domínio.`}</p>}
          <button className="caca-acao" type="button" onClick={onBack}>Escolher um desafio</button>
        </div>
      ) : pergunta ? (
        <div className="caca-aplicacao">
          <p className="caca-aplicacao-materia">{item.materia} · {indice + 1}/{fila.length}</p>
          <p ref={enunciado} tabIndex={-1}>{pergunta.enunciado}</p>
          {!aberta ? (
            <>
              <p className="caca-instrucoes">Pense na resposta antes de abrir as alternativas.</p>
              <button type="button" className="caca-acao" onClick={() => setAberta(true)}>Ver alternativas</button>
            </>
          ) : (
            <div className="caca-aplicacao-opcoes" role="group" aria-label="Alternativas da revanche">
              {pergunta.alternativas.map((alternativa, posicao) => {
                const certa = resposta && alternativa === pergunta.certa;
                const escolhida = alternativa === resposta;
                return (
                  <button type="button" key={alternativa} className="caca-secundario" ref={posicao === 0 ? primeiraAlternativa : undefined}
                    aria-disabled={!!resposta} data-avaliacao={certa ? "certa" : escolhida ? "incorreta" : undefined}
                    onClick={() => responder(alternativa)}>
                    {alternativa}{certa && <small>✓ Resposta correta</small>}{escolhida && !certa && <small>Sua resposta</small>}
                  </button>
                );
              })}
            </div>
          )}
          {!!resposta && (
            <>
              <div className="caca-aplicacao-feedback" role="status">
                <strong>{resposta === pergunta.certa ? "Você recuperou este conceito!" : "Veja como resolver"}</strong>
                <p>{pergunta.explicacao}</p>
                {proximoEstado?.etapa === 2 ? <p>🏅 Marca de domínio conquistada.</p>
                  : proximoEstado && <p>Próxima revisão a partir de {dataCurta(proximoEstado.disponivel)}.</p>}
              </div>
              <button type="button" className="caca-acao" onClick={avancar}>{indice + 1 === fila.length ? "Ver resultado da revanche" : "Próximo conceito"}</button>
            </>
          )}
        </div>
      ) : <button className="caca-acao" type="button" onClick={avancar}>Avançar</button>}
    </section>
  );
}

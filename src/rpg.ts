import { byTopic, QUESTIONS, type Question } from "./data";
import { practiceSet, type State } from "./game";

export const NOME_RPG = "Expedição ENEM";
export const TURNOS_RPG = 6;

export const SALAS_RPG = [
  { nome: "Hangar", descricao: "Abra a passagem para o laboratório.", x: 0, y: 1, icone: "🚀", grade: "col-start-1 row-start-3" },
  { nome: "Laboratório", descricao: "Recolha energia para voltar à nave.", x: 1, y: 1, icone: "🔬", grade: "col-start-3 row-start-3" },
  { nome: "Reator", descricao: "Enfrente a Sentinela e religue o núcleo.", x: 1, y: 0, icone: "⚡", grade: "col-start-3 row-start-1" },
] as const;

export function salaRpg(turno: number, total: number) {
  return Math.min(SALAS_RPG.length - 1, Math.floor(turno * SALAS_RPG.length / Math.max(SALAS_RPG.length, total)));
}

export function etapaRpg(turno: number, total: number) {
  return SALAS_RPG[salaRpg(turno, total)];
}

export function podeMoverRpg(origem: number, destino: number, liberada: number) {
  const de = SALAS_RPG[origem];
  const para = SALAS_RPG[destino];
  return !!de && !!para && destino <= liberada && Math.abs(de.x - para.x) + Math.abs(de.y - para.y) === 1;
}

export function moverPorSetaRpg(origem: number, tecla: string, liberada: number) {
  const de = SALAS_RPG[origem];
  if (!de) return origem;
  const dx = tecla === "ArrowLeft" ? -1 : tecla === "ArrowRight" ? 1 : 0;
  const dy = tecla === "ArrowUp" ? -1 : tecla === "ArrowDown" ? 1 : 0;
  const destino = SALAS_RPG.findIndex((sala) => sala.x === de.x + dx && sala.y === de.y + dy);
  return podeMoverRpg(origem, destino, liberada) ? destino : origem;
}

export function energiaRpg(acertos: boolean[]) {
  let cargas = 0;
  let pares = 0;
  let sequencia = 0;
  for (const certo of acertos) {
    sequencia = certo ? sequencia + 1 : 0;
    if (!certo) continue;
    cargas += 1;
    if (sequencia % 2 === 0) {
      pares += 1;
      cargas += 1;
    }
  }
  return { cargas, pares, sequencia };
}

export const metaRpg = (turnos: number) => Math.ceil(turnos * 4 / TURNOS_RPG);

const primeiroTurnoSentinela = (total: number) => total >= SALAS_RPG.length ? Math.ceil(total * 2 / 3) : total;

export function sentinelaRpg(acertos: boolean[], total: number) {
  const inicio = primeiroTurnoSentinela(total);
  const totalEscudos = total - inicio;
  const desativados = acertos.slice(inicio, total).filter(Boolean).length;
  return { totalEscudos, escudos: totalEscudos - desativados };
}

function dificuldadeEstimada(questao: Question, resposta: State["answers"][string] | undefined) {
  const historico = resposta?.hist ?? [];
  const erros = historico.filter((certo) => !certo).length;
  const dificuldadePessoal = historico.length ? 5 * erros / historico.length : 0;
  const figuras = questao.figures.filter((figura) => figura.kind !== "alternativas").length;
  // Sem parâmetro de dificuldade do Inep no banco, estima pela leitura e pelas figuras do enunciado.
  return dificuldadePessoal + Math.min(questao.statement.length / 230, 4) + Math.min(figuras, 2);
}

export function perguntasRpg(state: State, tema: string | null) {
  const banco = tema ? byTopic(tema) : QUESTIONS;
  const total = Math.min(TURNOS_RPG, banco.length);
  const desafios = total - primeiroTurnoSentinela(total);
  if (desafios === 0) return practiceSet(state, tema, total);

  const recentes = new Set(state.recent);
  const candidatas = practiceSet(state, tema, banco.length)
    .map((questao) => ({
      questao,
      dificuldade: dificuldadeEstimada(questao, state.answers[questao.id]),
      recente: recentes.has(questao.id),
    }))
    .sort((a, b) => b.dificuldade - a.dificuldade);
  // Entre as candidatas mais difíceis, prefere variar questões vistas recentemente.
  const faixaFinal = candidatas.slice(0, desafios * 2);
  const finais = [...faixaFinal]
    .sort((a, b) => Number(a.recente) - Number(b.recente))
    .slice(0, desafios)
    .map(({ questao }) => questao);
  const demaisTurnos = total - desafios;
  const reservadas = banco.length - faixaFinal.length >= demaisTurnos ? faixaFinal.map(({ questao }) => questao) : finais;
  const idsReservados = new Set(reservadas.map(({ id }) => id));
  return [...practiceSet(state, tema, demaisTurnos, idsReservados), ...finais];
}

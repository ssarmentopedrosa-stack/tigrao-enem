export const NOME_RPG = "Expedição ENEM";
export const TURNOS_RPG = 6;

export const SALAS_RPG = [
  { nome: "Hangar", descricao: "Abra a passagem para o laboratório.", x: 0, y: 1, icone: "🚀", grade: "col-start-1 row-start-3" },
  { nome: "Laboratório", descricao: "Recolha energia para voltar à nave.", x: 1, y: 1, icone: "🔬", grade: "col-start-3 row-start-3" },
  { nome: "Reator", descricao: "Carregue o núcleo e conclua a rota.", x: 1, y: 0, icone: "⚡", grade: "col-start-3 row-start-1" },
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

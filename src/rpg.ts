export const NOME_RPG = "Expedição ENEM";
export const TURNOS_RPG = 6;

const ETAPAS_RPG = [
  { nome: "Hangar", descricao: "Abra a passagem para o laboratório." },
  { nome: "Laboratório", descricao: "Recolha energia para voltar à nave." },
  { nome: "Reator", descricao: "Carregue o núcleo e conclua a rota." },
];

export function etapaRpg(turno: number, total: number) {
  return ETAPAS_RPG[Math.min(ETAPAS_RPG.length - 1, Math.floor(turno * ETAPAS_RPG.length / Math.max(1, total)))];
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

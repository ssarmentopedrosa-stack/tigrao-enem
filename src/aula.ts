import { MATERIAS, type MateriaId, type Question } from "./data";

export const ANO_TREINO = 2026;
export const SLOT_2026 = "enem-2026";
export const ROTEIRO_ONDAS = [
  "ENEM-CN-2026-REG-D2-C7-Q104",
  "ENEM-CN-2026-REG-D2-C7-Q113",
  "ENEM-CN-2014-REG-D1-C1-Q46",
];
export const VIDEO_VIOLAO = "https://www.youtube.com/shorts/L62dVq-U1JI";
export type LinkAula = { materia: MateriaId; ids: string[] };
const ID = /^[A-Z0-9][A-Z0-9_-]{7,90}$/i;

export function lerLinkAula(hash: string): LinkAula | null | undefined {
  if (!/^#aula(?:=|&|$)/.test(hash)) return undefined;
  if (hash.length > 650) return null;
  const p = new URLSearchParams(hash.slice(1));
  const m = MATERIAS.find((x) => x.id === p.get("materia"));
  const ids = p.getAll("q");
  if (p.get("aula") !== "1" || !m || ids.length < 3 || ids.length > 5 || new Set(ids).size !== ids.length || ids.some((id) => !ID.test(id))) return null;
  return { materia: m.id, ids };
}

export function criarLinkAula(materia: MateriaId, ids: string[], origem = window.location.href): string {
  const hash = new URLSearchParams({ aula: "1", materia });
  for (const id of ids) hash.append("q", id);
  const url = new URL(origem);
  url.search = "";
  url.hash = hash.toString();
  return url.href;
}

export function slotDaAula(ids: string[]) {
  return "aula:" + ids.join(",");
}

export function roteiroOndas(questoes: Question[]) {
  return questoes.map((q) => q.id).join() === ROTEIRO_ONDAS.join();
}

function embaralhar<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
}

export function sortear2026(qs: Question[], respondidas: Record<string, unknown>, limite = 10): Question[] {
  const desteAno = qs.filter((q) => q.year === ANO_TREINO);
  return [...embaralhar(desteAno.filter((q) => !respondidas[q.id])), ...embaralhar(desteAno.filter((q) => !!respondidas[q.id]))].slice(0, limite);
}

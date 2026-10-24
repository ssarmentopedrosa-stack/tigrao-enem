/* Engajamento saudável: recordes pessoais, Missão de hoje, erros superados e armário do Tigrão.
 * Tudo numa chave própria (vale para todas as matérias). Na 1ª vez é montada a partir do que já existe; nada é apagado. */
import { useSyncExternalStore } from "react";
import { MATERIAS } from "./data";

export const EXTRAS_KEY = "tigrao-enem-extras-v1";
export type Extras = {
  v: 1;
  recordes: { combo: number; dia: number; diaData: string | null };
  /** data (AAAA-MM-DD) da última Missão de hoje concluída */ missaoHoje: string | null;
  missoesFeitas: number;
  superados: number;
  equipado: string | null;
  /** recorde do dia já comemorado nesta data */ avisoDia: string | null;
  /** acessórios já liberados (ficam para sempre) */ liberados: string[];
};
const hoje = () => new Date().toLocaleDateString("sv-SE");
const vazio = (): Extras => ({ v: 1, recordes: { combo: 0, dia: 0, diaData: null }, missaoHoje: null, missoesFeitas: 0, superados: 0, equipado: null, avisoDia: null, liberados: [] });
function ler(k: string): Record<string, unknown> | null {
  try { const o = JSON.parse(localStorage.getItem(k) ?? "null"); return o && typeof o === "object" ? o : null; } catch { return null; }
}
/** Migração: melhor dia a partir do histórico de cada matéria; erros já recuperados contam como superados. */
export function migrarExtras(lerChave = ler): Extras {
  const e = vazio();
  const porDia: Record<string, number> = {};
  for (const m of MATERIAS) {
    const o = lerChave(m.key) as { log?: { t?: string }[]; review?: Record<string, { box?: number }>; superados?: string[] } | null;
    if (!o) continue;
    for (const l of o.log ?? []) if (l?.t) { const d = new Date(l.t).toLocaleDateString("sv-SE"); porDia[d] = (porDia[d] ?? 0) + 1; }
    e.superados += Array.isArray(o.superados) ? o.superados.length : Object.values(o.review ?? {}).filter((r) => (r?.box ?? 0) >= 1).length;
  }
  for (const [d, n] of Object.entries(porDia)) if (n > e.recordes.dia) e.recordes = { ...e.recordes, dia: n, diaData: d };
  return e;
}
let E: Extras | null = null;
const ouvintes = new Set<() => void>();
export function extras(): Extras {
  if (E) return E;
  const o = ler(EXTRAS_KEY) as Extras | null;
  E = o && o.v === 1 && o.recordes ? { ...vazio(), ...o, recordes: { ...vazio().recordes, ...o.recordes }, liberados: Array.isArray(o.liberados) ? o.liberados : [] } : migrarExtras();
  if (!o) gravar(E);
  return E;
}
function gravar(e: Extras) {
  E = e;
  try { localStorage.setItem(EXTRAS_KEY, JSON.stringify(e)); } catch { /* sem armazenamento */ }
  ouvintes.forEach((f) => f());
}
export function useExtras(): Extras {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, extras, extras);
}
/** Recarrega do armazenamento (troca de matéria, importação). */
export const recarregarExtras = () => { E = null; ouvintes.forEach((f) => f()); };

/* ---------- combos ---------- */
export const MARCOS_COMBO = [3, 5, 10];
export function marcoCombo(n: number): { n: number; texto: string; nivel: 1 | 2 | 3 } | null {
  if (n === 3) return { n, texto: "3 seguidas! 🔥", nivel: 1 };
  if (n === 5) return { n, texto: "5 seguidas! ⚡", nivel: 2 };
  if (n === 10 || (n > 10 && n % 5 === 0)) return { n, texto: `${n} seguidas! 🚀`, nivel: 3 };
  return null;
}

export type Recorde = { tipo: "combo" | "dia"; valor: number };
/** Atualiza recordes depois de uma resposta. Comemora só quando supera um recorde que já existia (combo ≥ 3; dia ≥ 5), 1x por dia no caso do dia. */
export function registrarRecordes(combo: number, contagemDia: number): Recorde[] {
  const e = extras(), r = { ...e.recordes }, novos: Recorde[] = [];
  let avisoDia = e.avisoDia;
  if (combo > r.combo) { if (r.combo >= 3) novos.push({ tipo: "combo", valor: combo }); r.combo = combo; }
  if (contagemDia > r.dia) {
    if (r.dia >= 5 && r.diaData !== hoje() && avisoDia !== hoje()) { novos.push({ tipo: "dia", valor: contagemDia }); avisoDia = hoje(); }
    r.dia = contagemDia; r.diaData = hoje();
  }
  if (r.combo !== e.recordes.combo || r.dia !== e.recordes.dia || avisoDia !== e.avisoDia) gravar({ ...e, recordes: r, avisoDia });
  return novos;
}

/* ---------- Missão de hoje ---------- */
export const missaoFeitaHoje = () => extras().missaoHoje === hoje();
export function concluirMissao(): boolean {
  const e = extras();
  if (e.missaoHoje === hoje()) return false;
  gravar({ ...e, missaoHoje: hoje(), missoesFeitas: e.missoesFeitas + 1 });
  return true;
}

/* ---------- Erro superado ---------- */
export const NIVEIS_SUPERADO = [
  { min: 1, nome: "Primeiro erro superado", emoji: "💪" },
  { min: 10, nome: "Virada de jogo", emoji: "🔄" },
  { min: 25, nome: "Aprende com tudo", emoji: "🧠" },
  { min: 50, nome: "Inquebrável", emoji: "🛡️" },
  { min: 100, nome: "Lenda da revisão", emoji: "🏆" },
];
/** Conta +1 erro superado; devolve o nível alcançado agora (se houver). */
export function registrarSuperado(): (typeof NIVEIS_SUPERADO)[number] | null {
  const e = extras(), n = e.superados + 1;
  gravar({ ...e, superados: n });
  return NIVEIS_SUPERADO.find((t) => t.min === n) ?? null;
}

/* ---------- Armário do Tigrão (só visual) ---------- */
export type Ctx = { xp: number; nivel: number; streakBest: number; superados: number; combo: number; missoes: number; medalhas: number };
export type Acessorio = { id: string; nome: string; emoji: string; pos: "cabeca" | "olhos" | "pescoco" | "peito" | "mao"; req: string; ok: (c: Ctx) => boolean };
export const ACESSORIOS: Acessorio[] = [
  { id: "oculos", nome: "Óculos escuros", emoji: "🕶️", pos: "olhos", req: "Junte 100 XP", ok: (c) => c.xp >= 100 },
  { id: "cachecol", nome: "Cachecol", emoji: "🧣", pos: "pescoco", req: "Estude 3 dias seguidos", ok: (c) => c.streakBest >= 3 },
  { id: "bone", nome: "Boné", emoji: "🧢", pos: "cabeca", req: "Cumpra 1 Missão de hoje", ok: (c) => c.missoes >= 1 },
  { id: "medalha", nome: "Medalha", emoji: "🏅", pos: "peito", req: "Supere 10 erros", ok: (c) => c.superados >= 10 },
  { id: "capacete", nome: "Capacete de obra", emoji: "⛑️", pos: "cabeca", req: "Chegue ao nível 3", ok: (c) => c.nivel >= 2 },
  { id: "estrela", nome: "Estrela", emoji: "⭐", pos: "mao", req: "Faça 10 seguidas", ok: (c) => c.combo >= 10 },
  { id: "coroa", nome: "Coroa", emoji: "👑", pos: "cabeca", req: "Chegue ao nível 5", ok: (c) => c.nivel >= 4 },
  { id: "foguete", nome: "Foguete", emoji: "🚀", pos: "mao", req: "Ganhe 5 medalhas", ok: (c) => c.medalhas >= 5 },
];
export const desbloqueados = (c: Ctx) => ACESSORIOS.filter((a) => a.ok(c)).map((a) => a.id);
/** Libera (para sempre) o que o aluno já alcançou; devolve os acessórios novos. */
export function liberar(c: Ctx): Acessorio[] {
  const e = extras(), novos = ACESSORIOS.filter((a) => !e.liberados.includes(a.id) && a.ok(c));
  if (novos.length) gravar({ ...e, liberados: [...e.liberados, ...novos.map((a) => a.id)] });
  return novos;
}
export function equipar(id: string | null) { gravar({ ...extras(), equipado: id }); }
export const POS_CLASSE: Record<Acessorio["pos"], string> = {
  cabeca: "left-1/2 top-[-6%] -translate-x-1/2 text-[2.2em]",
  olhos: "left-1/2 top-[26%] -translate-x-1/2 text-[1.9em]",
  pescoco: "left-1/2 bottom-[6%] -translate-x-1/2 text-[1.8em]",
  peito: "right-[8%] bottom-[8%] text-[1.6em]",
  mao: "left-[2%] bottom-[4%] text-[1.6em]",
};
export { hoje as hojeExtras };
// helper de migração usado nos testes
export const _resetExtrasCache = () => { E = null; };

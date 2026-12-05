export type Vinculo = { id: string; turma: string; nomeTurma: string; apelido: string };
export type Contagem = { total: number; acertos: number };
export type Cadastro = { id: string; identificador: string; apelido: string };
export type Aluno = Cadastro & {
  materias: Record<string, Contagem>; temas: Record<string, Contagem>;
  semanas: Record<string, Record<string, Contagem>>; missoes: string[];
  rpg: { estacao: number; marte: number }; ultima: string | null;
};
export type Turma = { codigo: string; nome: string; alunos: Aluno[] };
export type TurmaResumo = { codigo: string; nome: string; total: number };
type Atividade =
  | { tipo: "resposta"; materia: string; tema: string; acerto: boolean }
  | { tipo: "missao" }
  | { tipo: "rpg"; fase: "estacao" | "marte"; etapa: number };
type Evento = Atividade & { id: string; em: string };

export class ErroTurma extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}

export async function chamarTurmas<T>(acao: string, dados: object = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/turmas", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...dados, acao }), keepalive: acao === "sincronizar",
    });
  } catch {
    throw new ErroTurma(0, "Sem conexão com o painel. Tente novamente quando estiver online.");
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) throw new ErroTurma(response.status, json?.erro ?? "O acompanhamento de turmas está indisponível neste endereço.");
  return json as T;
}

const CHAVE = "tigrao-enem:turma:vinculo";
const prefixo = (id: string) => `tigrao-enem:turma:evento:${id}:`;
let memoria: Vinculo | null = null;
const eventosMemoria = new Map<string, Evento>();
let ocupada = false;
let timer = 0;

export function vinculoLocal(): Vinculo | null {
  try { return JSON.parse(localStorage.getItem(CHAVE) ?? "null") as Vinculo | null; } catch { return memoria; }
}

export function salvarVinculo(aluno: Vinculo | null) {
  memoria = aluno;
  try {
    if (aluno) localStorage.setItem(CHAVE, JSON.stringify(aluno));
    else localStorage.removeItem(CHAVE);
  } catch { /* Mantém o vínculo durante a sessão quando o armazenamento está bloqueado. */ }
  if (aluno) agendar(500);
}

function agendar(delay: number) {
  if (!timer) timer = window.setTimeout(() => { timer = 0; void sincronizar(); }, delay);
}

export function registrarAtividade(atividade: Atividade) {
  const aluno = vinculoLocal();
  if (!aluno) return;
  const evento: Evento = { ...atividade, id: crypto.randomUUID(), em: new Date().toISOString() };
  const chave = prefixo(aluno.id) + evento.id;
  try { localStorage.setItem(chave, JSON.stringify(evento)); }
  catch { eventosMemoria.set(chave, evento); }
  agendar(2400);
}

function filaDoAluno(aluno: Vinculo) {
  const inicio = prefixo(aluno.id);
  const fila = [...eventosMemoria].filter(([chave]) => chave.startsWith(inicio));
  try {
    for (let i = 0; i < localStorage.length && fila.length < 25; i++) {
      const chave = localStorage.key(i);
      if (!chave?.startsWith(inicio)) continue;
      const valor = localStorage.getItem(chave);
      if (valor) fila.push([chave, JSON.parse(valor) as Evento]);
    }
  } catch { /* Eventos em memória permanecem disponíveis. */ }
  return fila.slice(0, 25);
}

export async function sincronizar() {
  const aluno = vinculoLocal();
  if (!aluno || ocupada) return;
  const fila = filaDoAluno(aluno);
  if (!fila.length) return;
  ocupada = true;
  try {
    await chamarTurmas("sincronizar", { vinculo: aluno.id, eventos: fila.map(([, evento]) => evento) });
    for (const [chave] of fila) {
      eventosMemoria.delete(chave);
      try { localStorage.removeItem(chave); } catch { /* Sem armazenamento local. */ }
    }
    if (filaDoAluno(aluno).length) agendar(250);
  } catch (e) {
    if (e instanceof ErroTurma && (e.status === 0 || e.status >= 409)) agendar(30_000);
  } finally { ocupada = false; }
}

export function instalarSincronizacao() {
  const sincronizarAoVoltar = () => { void sincronizar(); };
  window.addEventListener("online", sincronizarAoVoltar);
  window.addEventListener("storage", sincronizarAoVoltar);
  document.addEventListener("visibilitychange", sincronizarAoVoltar);
  sincronizarAoVoltar();
  return () => {
    window.removeEventListener("online", sincronizarAoVoltar);
    window.removeEventListener("storage", sincronizarAoVoltar);
    document.removeEventListener("visibilitychange", sincronizarAoVoltar);
  };
}

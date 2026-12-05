import { diaCaca } from "./caca-grade";

export type Revanche = {
  termo: string;
  materia: string;
  etapa: 0 | 1 | 2;
  disponivel: string;
};

export const LIMITE_REVANCHE = 3;
const CHAVE = "tigrao-enem:caca:revanche:v1:";
const dataValida = /^\d{4}-\d{2}-\d{2}$/;
const chaveTermo = (termo: string) => CHAVE + encodeURIComponent(termo);

function adicionarDias(dia: string, dias: number) {
  const data = new Date(dia + "T12:00:00Z");
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export function iniciarRevanche(termo: string, materia: string, hoje: string): Revanche {
  return { termo, materia, etapa: 0, disponivel: hoje };
}

export function concluirRevanche(item: Revanche, acertou: boolean, hoje: string): Revanche {
  if (item.etapa === 2 || item.disponivel > hoje) return item;
  if (!acertou) return { ...item, disponivel: adicionarDias(hoje, 1) };
  if (item.etapa === 0) return { ...item, etapa: 1, disponivel: adicionarDias(hoje, 3) };
  return { ...item, etapa: 2, disponivel: hoje };
}

function lerUm(termo: string): Revanche | null {
  try {
    const dado = JSON.parse(localStorage.getItem(chaveTermo(termo)) ?? "null");
    return dado && dado.termo === termo && typeof dado.materia === "string"
      && [0, 1, 2].includes(dado.etapa) && dataValida.test(dado.disponivel)
      ? dado as Revanche : null;
  } catch {
    return null;
  }
}

export function listarRevanches(): Revanche[] {
  const itens: Revanche[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i);
      if (!chave?.startsWith(CHAVE)) continue;
      const item = lerUm(decodeURIComponent(chave.slice(CHAVE.length)));
      if (item) itens.push(item);
    }
  } catch { /* A lista permanece disponível com o que foi lido. */ }
  return itens.sort((a, b) => a.disponivel.localeCompare(b.disponivel) || a.termo.localeCompare(b.termo, "pt-BR"));
}

export function agendarRevanche(termo: string, materia: string) {
  const atual = lerUm(termo);
  if (atual) return atual;
  const novo = iniciarRevanche(termo, materia, diaCaca());
  try {
    localStorage.setItem(chaveTermo(termo), JSON.stringify(novo));
    return novo;
  } catch {
    return null;
  }
}

export function salvarRevanche(item: Revanche, acertou: boolean) {
  const atual = lerUm(item.termo);
  if (!atual || atual.etapa !== item.etapa || atual.disponivel !== item.disponivel) return null;
  const novo = concluirRevanche(atual, acertou, diaCaca());
  if (novo === atual) return null;
  try {
    localStorage.setItem(chaveTermo(item.termo), JSON.stringify(novo));
    return novo;
  } catch {
    return null;
  }
}

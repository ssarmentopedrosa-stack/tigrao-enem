import { categoriaCaca, DISCIPLINAS_CACA, type DisciplinaCaca } from "./caca-banco";

export type DesafioCaca =
  | { formato: "diario"; dia: string }
  | { formato: "treino"; disciplina: DisciplinaCaca; codigo: string };
export type TermoCaca = { termo: string; letras: string; pista: string; materia: string; caminho: number[] };
export type GradeCaca = { tamanho: number; letras: string[]; termos: TermoCaca[] };
const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIRECOES = [[0,1], [0,-1], [1,0], [-1,0], [1,1], [-1,-1], [1,-1], [-1,1]] as const;
const FORMATADOR = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Fortaleza", dateStyle: "short" });

export const diaCaca = (data = new Date()) => FORMATADOR.format(data);
export const apenasLetrasCaca = (termo: string) => termo.normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase();

export function codigoCaca(desafio: DesafioCaca) {
  return desafio.formato === "diario" ? `d-${desafio.dia}` : `t-${desafio.disciplina}-${desafio.codigo}`;
}

export function lerCodigoCaca(valor: string | null): DesafioCaca | null {
  if (!valor) return null;
  const diario = /^d-(\d{4}-\d{2}-\d{2})$/.exec(valor);
  if (diario) {
    const [, dia] = diario;
    const data = new Date(dia + "T12:00:00Z");
    if (Number.isFinite(+data) && data.toISOString().slice(0, 10) === dia) return { formato: "diario", dia };
  }
  const treino = /^t-([a-z_]+)-([0-9a-f]{8})$/.exec(valor);
  if (!treino) return null;
  const disciplina = treino[1] as DisciplinaCaca;
  return disciplina === "natureza" || DISCIPLINAS_CACA.some((d) => d === disciplina)
    ? { formato: "treino", disciplina, codigo: treino[2] } : null;
}

export function gerarTreinoCaca(disciplina: DisciplinaCaca): DesafioCaca {
  const numero = crypto.getRandomValues(new Uint32Array(1))[0];
  return { formato: "treino", disciplina, codigo: numero.toString(16).padStart(8, "0") };
}

function sorteioPorCodigo(codigo: string) {
  let estado = 2166136261;
  for (const c of codigo) estado = Math.imul(estado ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

function embaralhar<T>(itens: readonly T[], sorteio: () => number): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function repertorio(desafio: DesafioCaca, sorteio: () => number) {
  function pegar(disciplina: DisciplinaCaca, quantidade: number) {
    const tema = categoriaCaca(disciplina);
    return embaralhar(tema.palavras, sorteio).slice(0, quantidade).map(([termo, pista]) => ({
      termo, letras: apenasLetrasCaca(termo), materia: tema.nome, pista,
    }));
  }
  if (desafio.formato === "treino") {
    if (desafio.disciplina === "natureza") return embaralhar([
      ...pegar("fisica", 2), ...pegar("biologia", 2), ...pegar("quimica", 2),
    ], sorteio);
    return pegar(desafio.disciplina, 6);
  }
  const outras = DISCIPLINAS_CACA.filter((d) => d !== "redacao");
  const dia = Math.floor(Date.parse(desafio.dia + "T00:00:00Z") / 86400000);
  // Blocos sobrepostos de cinco matérias percorrem todas as disciplinas ao longo dos dias.
  const inicio = ((dia * 5 % outras.length) + outras.length) % outras.length;
  const selecao = Array.from({ length: 5 }, (_, i) => outras[(inicio + i) % outras.length]);
  return embaralhar([...selecao.flatMap((d) => pegar(d, 1)), ...pegar("redacao", 1)], sorteio);
}

export function linhaCaca(inicio: number, fim: number, tamanho: number): number[] {
  if (!Number.isInteger(inicio) || !Number.isInteger(fim) || inicio < 0 || fim < 0 || inicio >= tamanho ** 2 || fim >= tamanho ** 2) return [];
  const l = Math.floor(inicio / tamanho);
  const c = inicio % tamanho;
  const dl = Math.floor(fim / tamanho) - l;
  const dc = fim % tamanho - c;
  if (dl !== 0 && dc !== 0 && Math.abs(dl) !== Math.abs(dc)) return [];
  return Array.from({ length: Math.max(Math.abs(dl), Math.abs(dc)) + 1 }, (_, i) =>
    (l + Math.sign(dl) * i) * tamanho + c + Math.sign(dc) * i);
}

export function montarGradeCaca(desafio: DesafioCaca): GradeCaca {
  const sorteio = sorteioPorCodigo(codigoCaca(desafio));
  const palavras = repertorio(desafio, sorteio);
  const tamanho = Math.max(12, ...palavras.map((p) => p.letras.length));
  const letras: string[] = Array(tamanho ** 2).fill("");
  const termos: TermoCaca[] = [];
  const porComprimento = [...palavras].sort((a, b) => b.letras.length - a.letras.length);
  for (const palavra of porComprimento) {
    const espacos: number[][] = [];
    for (let i = 0; i < letras.length; i++) {
      const l = Math.floor(i / tamanho);
      const c = i % tamanho;
      for (const [dl, dc] of DIRECOES) {
        const lf = l + dl * (palavra.letras.length - 1);
        const cf = c + dc * (palavra.letras.length - 1);
        if (lf < 0 || cf < 0 || lf >= tamanho || cf >= tamanho) continue;
        const linha = linhaCaca(i, lf * tamanho + cf, tamanho);
        if (linha.every((pos, j) => !letras[pos] || letras[pos] === palavra.letras[j])) espacos.push(linha);
      }
    }
    // A alternativa em linhas reserva uma linha inteira para cada palavra.
    if (!espacos.length) {
      letras.fill("");
      termos.length = 0;
      for (const [i, p] of porComprimento.entries()) {
        const caminho = [...p.letras].map((_, j) => i * tamanho + j);
        caminho.forEach((pos, j) => { letras[pos] = p.letras[j]; });
        termos.push({ ...p, caminho });
      }
      break;
    }
    const caminho = espacos[Math.floor(sorteio() * espacos.length)];
    caminho.forEach((pos, j) => { letras[pos] = palavra.letras[j]; });
    termos.push({ ...palavra, caminho });
  }
  for (let i = 0; i < letras.length; i++) if (!letras[i]) letras[i] = ALFABETO[Math.floor(sorteio() * ALFABETO.length)];
  return { tamanho, letras, termos: palavras.map((p) => termos.find((t) => t.termo === p.termo)!) };
}

export function identificarCaca(grade: GradeCaca, caminho: number[]) {
  const selecionado = caminho.map((i) => grade.letras[i]).join("");
  const invertido = [...selecionado].reverse().join("");
  return grade.termos.findIndex((t) => t.letras === selecionado || t.letras === invertido);
}

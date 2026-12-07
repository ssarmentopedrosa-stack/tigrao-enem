import fisicaRaw from "./questoes.json";

export type Option = { letter: string; text: string; img?: { src: string; width: number; height: number } };
export type Figure = { src: string; kind: string; label: string; width: number; height: number };
export type Explanation = { markdown: string; keyConcept: string; commonMistake: string; lowConfidence: boolean; author: string; reviewed?: boolean };
export type Question = {
  id: string;
  year: number;
  area: string;
  content: string | null;
  demand: string | null;
  statement: string; // pode conter marcadores [[FIG n]] (figura n no meio do enunciado)
  options: Option[] | null; // null → alternativas só na figura
  figures: Figure[];
  number: number;
  booklet: number;
  answer: string;
  explanation: Explanation | null;
  textoDoPdf?: boolean;
};

export type Raw = { meta: { total: number; porAno: Record<string, number>; [k: string]: unknown }; questions: Question[] };
export type TopicInfo = { name: string; emoji: string; badge: string; cor: string; corClara: string; texto: string };
export type MateriaId = "fisica" | "biologia" | "quimica" | "geografia" | "matematica" | "historia" | "filosofia" | "sociologia" | "portugues" | "arte" | "educacao_fisica" | "ingles" | "espanhol" | "natureza";
export type MateriaInfo = {
  id: MateriaId;
  nome: string;
  emoji: string;
  /** chave do progresso no localStorage. A de Física é a MESMA da versão só-Física (ninguém perde progresso). */
  key: string;
  subtitulo: string;
  area: string;
  topicos: TopicInfo[];
  /** pesos fixos do simulado (senão: proporcional ao banco) */
  peso?: { mini: Record<string, number>; completo: Record<string, number> };
  fraseAcerto: string;
  fraseOtimo: string;
  nivel3: string;
};

const C = {
  azul: { cor: "bg-azul", corClara: "bg-azul-claro", texto: "text-azul-texto" },
  laranja: { cor: "bg-laranja", corClara: "bg-laranja-claro", texto: "text-laranja-texto" },
  teal: { cor: "bg-teal", corClara: "bg-teal-claro", texto: "text-teal-texto" },
  vermelho: { cor: "bg-vermelho", corClara: "bg-vermelho-claro", texto: "text-vermelho-texto" },
  roxo: { cor: "bg-roxo", corClara: "bg-roxo-claro", texto: "text-roxo-texto" },
  noite: { cor: "bg-noite", corClara: "bg-ceu", texto: "text-titulo" },
};
const t = (name: string, emoji: string, badge: string, c: keyof typeof C): TopicInfo => ({ name, emoji, badge, ...C[c] });

export const MATERIAS: MateriaInfo[] = [
  {
    id: "fisica", nome: "Física", emoji: "🚀", key: "tigrao-enem-fisica-v1", subtitulo: "Física, questões oficiais", area: "Ciências da Natureza",
    topicos: [
      t("Mecânica", "🚀", "Mestre de Newton", "azul"),
      t("Eletricidade e Magnetismo", "⚡", "Fera dos Circuitos", "laranja"),
      t("Ondulatória", "🌊", "Surfista de Ondas", "teal"),
      t("Termologia", "🔥", "Senhor do Calor", "vermelho"),
      t("Óptica", "🔭", "Olhar de Lente", "roxo"),
      t("Física Moderna", "⚛️", "Amigo de Einstein", "noite"),
    ],
    peso: {
      mini: { "Mecânica": 4, "Eletricidade e Magnetismo": 3, "Ondulatória": 3, "Termologia": 3, "Óptica": 1, "Física Moderna": 1 },
      completo: { "Mecânica": 13, "Eletricidade e Magnetismo": 10, "Ondulatória": 8, "Termologia": 8, "Óptica": 4, "Física Moderna": 2 },
    },
    fraseAcerto: "Isso! Física de quem vai passar!", fraseOtimo: "Mandou muito bem! Física de quem vai longe no ENEM! 🚀", nivel3: "Cientista da Natureza",
  },
  {
    id: "biologia", nome: "Biologia", emoji: "🧬", key: "tigrao-enem-biologia-v1", subtitulo: "Biologia, questões oficiais", area: "Ciências da Natureza",
    topicos: [
      t("Ecologia e Meio Ambiente", "🌳", "Guardião dos Biomas", "teal"),
      t("Genética e Biotecnologia", "🧬", "Decifrador do DNA", "roxo"),
      t("Citologia e Bioquímica", "🔬", "Olho de Microscópio", "azul"),
      t("Corpo Humano e Saúde", "🫀", "Doutor do Corpo", "vermelho"),
      t("Botânica e Zoologia", "🐸", "Amigo dos Seres Vivos", "laranja"),
      t("Evolução", "🦖", "Neto de Darwin", "noite"),
    ],
    fraseAcerto: "Isso! Biologia de quem vai passar!", fraseOtimo: "Mandou muito bem! Biologia afiada pro ENEM! 🧬", nivel3: "Cientista da Natureza",
  },
  {
    id: "quimica", nome: "Química", emoji: "⚗️", key: "tigrao-enem-quimica-v1", subtitulo: "Química, questões oficiais", area: "Ciências da Natureza",
    topicos: [
      t("Química Geral e Ambiental", "🧪", "Alquimista do Lab", "teal"),
      t("Química Orgânica", "🛢️", "Rei do Carbono", "noite"),
      t("Equilíbrio Químico e pH", "⚖️", "Mestre do pH", "roxo"),
      t("Estequiometria e Cálculos", "🧮", "Contador de Mols", "azul"),
      t("Soluções e Concentração", "💧", "Fera das Soluções", "laranja"),
      t("Eletroquímica", "🔋", "Senhor das Pilhas", "vermelho"),
      t("Termoquímica e Cinética", "🔥", "Domador da Reação", "vermelho"),
    ],
    fraseAcerto: "Isso! Química de quem vai passar!", fraseOtimo: "Mandou muito bem! Reação perfeita rumo ao ENEM! ⚗️", nivel3: "Cientista da Natureza",
  },
  {
    id: "geografia", nome: "Geografia", emoji: "🌎", key: "tigrao-enem-geografia-v1", subtitulo: "Geografia, questões oficiais", area: "Ciências Humanas",
    topicos: [
      t("Indústria, Economia e Globalização", "🏭", "Fera da Globalização", "azul"),
      t("Urbanização e População", "🏙️", "Mestre das Cidades", "laranja"),
      t("Espaço Agrário", "🌾", "Raiz do Campo", "teal"),
      t("Clima e Hidrografia", "⛈️", "Senhor do Tempo", "azul"),
      t("Relevo, Solos e Geologia", "⛰️", "Desbravador do Relevo", "vermelho"),
      t("Meio Ambiente e Recursos", "🌳", "Guardião do Planeta", "teal"),
      t("Geopolítica e Conflitos", "🌐", "Estrategista Global", "roxo"),
      t("Cartografia e Geotecnologias", "🗺️", "Olho de Satélite", "noite"),
    ],
    fraseAcerto: "Isso! Geografia de quem vai passar!", fraseOtimo: "Mandou muito bem! Você tá no mapa do ENEM! 🌎", nivel3: "Explorador do Mundo",
  },
  {
    id: "matematica", nome: "Matemática", emoji: "📐", key: "tigrao-enem-matematica-v1", subtitulo: "Matemática, questões oficiais", area: "Matemática e suas Tecnologias",
    topicos: [
      t("Razão, Proporção e Grandezas", "⚖️", "Mestre da Proporção", "azul"),
      t("Porcentagem e Matemática Financeira", "💰", "Fera dos Juros", "laranja"),
      t("Estatística e Probabilidade", "🎲", "Senhor das Chances", "teal"),
      t("Álgebra e Funções", "📈", "Domador de Funções", "roxo"),
      t("Geometria Plana", "📐", "Arquiteto do Plano", "vermelho"),
      t("Geometria Espacial", "🧊", "Construtor de Sólidos", "noite"),
    ],
    fraseAcerto: "Isso! Matemática de quem vai passar!", fraseOtimo: "Mandou muito bem! Conta certa rumo ao ENEM! 📐", nivel3: "Gênio dos Números",
  },
  {
    id: "historia", nome: "História", emoji: "🏛️", key: "tigrao-enem-historia-v1", subtitulo: "História, questões oficiais", area: "Ciências Humanas",
    topicos: [
      t("Antiguidade e Idade Média", "🏛️", "Sábio da Antiguidade", "roxo"),
      t("Idade Moderna, Iluminismo e Revoluções", "⚔️", "Filho das Luzes", "azul"),
      t("Mundo Contemporâneo: Guerras e Guerra Fria", "🌍", "Analista do Século XX", "noite"),
      t("África, América e Povos Originários", "🪶", "Guardião das Raízes", "laranja"),
      t("Brasil Colônia", "⛵", "Desbravador Colonial", "teal"),
      t("Brasil Império", "👑", "Conselheiro do Império", "vermelho"),
      t("Brasil República: da República Velha à Era Vargas", "🗳️", "Cidadão da República", "azul"),
      t("Brasil: Ditadura e Redemocratização", "✊", "Defensor da Democracia", "vermelho"),
      t("Cultura, Memória e Cidadania", "🎭", "Guardião da Memória", "teal"),
    ],
    fraseAcerto: "Isso! História de quem vai passar!", fraseOtimo: "Mandou muito bem! Você tá fazendo história no ENEM! 🏛️", nivel3: "Mestre do Tempo",
  },
  {
    id: "filosofia", nome: "Filosofia", emoji: "🦉", key: "tigrao-enem-filosofia-v1", subtitulo: "Filosofia, questões oficiais", area: "Ciências Humanas",
    topicos: [
      t("Filosofia Antiga", "🏺", "Discípulo de Sócrates", "roxo"),
      t("Filosofia Medieval", "📜", "Escolástico", "noite"),
      t("Filosofia Moderna: Razão e Conhecimento", "💡", "Pensador Racional", "azul"),
      t("Ética e Moral", "⚖️", "Guardião da Ética", "teal"),
      t("Filosofia Política", "🏛️", "Cidadão da Pólis", "vermelho"),
      t("Filosofia Contemporânea", "🧠", "Pensador Contemporâneo", "laranja"),
    ],
    fraseAcerto: "Isso! Filosofia de quem vai passar!", fraseOtimo: "Mandou muito bem! Sócrates aprovaria! 🦉", nivel3: "Filósofo do ENEM",
  },
  {
    id: "sociologia", nome: "Sociologia", emoji: "👥", key: "tigrao-enem-sociologia-v1", subtitulo: "Sociologia, questões oficiais", area: "Ciências Humanas",
    topicos: [
      t("Cultura, Identidade e Diversidade", "🎭", "Mestre da Diversidade", "roxo"),
      t("Trabalho e Sociedade", "🏭", "Analista do Trabalho", "laranja"),
      t("Política, Estado e Cidadania", "🗳️", "Cidadão Ativo", "azul"),
      t("Movimentos Sociais e Desigualdades", "✊", "Voz Coletiva", "vermelho"),
      t("Globalização, Mídia e Tecnologia", "📱", "Leitor da Rede", "teal"),
    ],
    fraseAcerto: "Isso! Sociologia de quem vai passar!", fraseOtimo: "Mandou muito bem! Você entende a sociedade! 👥", nivel3: "Sociólogo do ENEM",
  },
  {
    id: "portugues", nome: "Português e Literatura", emoji: "📚", key: "tigrao-enem-portugues-v1", subtitulo: "Português e Literatura, questões oficiais", area: "Linguagens e Códigos",
    topicos: [
      t("Interpretação e Gêneros Textuais", "📖", "Leitor de Elite", "azul"),
      t("Literatura", "🖋️", "Alma de Poeta", "roxo"),
      t("Variação Linguística", "🗣️", "Voz do Brasil", "laranja"),
      t("Linguagem, Mídia e Tecnologia", "📱", "Fera da Mídia", "teal"),
      t("Funções da Linguagem e Figuras", "🎭", "Mestre das Figuras", "vermelho"),
      t("Gramática e Norma-Padrão", "✏️", "Guardião da Norma", "noite"),
    ],
    fraseAcerto: "Isso! Português de quem vai passar!", fraseOtimo: "Mandou muito bem! Leitura afiada rumo ao ENEM! 📚", nivel3: "Mestre das Letras",
  },
  {
    id: "arte", nome: "Arte", emoji: "🎨", key: "tigrao-enem-arte-v1", subtitulo: "Arte, questões oficiais", area: "Linguagens e Códigos",
    topicos: [
      t("Artes Visuais", "🖼️", "Olhar de Artista", "roxo"),
      t("Música", "🎵", "Ouvido Absoluto", "laranja"),
      t("Teatro e Dança", "🎭", "Estrela da Cena", "vermelho"),
    ],
    fraseAcerto: "Isso! Arte de quem vai passar!", fraseOtimo: "Mandou muito bem! Uma obra-prima rumo ao ENEM! 🎨", nivel3: "Mestre das Artes",
  },
  {
    id: "educacao_fisica", nome: "Educação Física", emoji: "🏃", key: "tigrao-enem-educacao_fisica-v1", subtitulo: "Educação Física, questões oficiais", area: "Linguagens e Códigos",
    topicos: [
      t("Esporte e Sociedade", "⚽", "Craque da Sociedade", "azul"),
      t("Saúde e Qualidade de Vida", "💪", "Corpo em Dia", "teal"),
      t("Danças, Lutas, Jogos e Brincadeiras", "🥋", "Mestre do Movimento", "laranja"),
      t("Corpo, Mídia e Padrões de Beleza", "🪞", "Olhar Crítico", "roxo"),
    ],
    fraseAcerto: "Isso! Educação Física de quem vai passar!", fraseOtimo: "Mandou muito bem! Fôlego de campeão rumo ao ENEM! 🏃", nivel3: "Atleta do ENEM",
  },
  {
    id: "ingles", nome: "Inglês", emoji: "🇬🇧", key: "tigrao-enem-ingles-v1", subtitulo: "Inglês, questões oficiais", area: "Linguagens e Códigos",
    topicos: [
      t("Interpretação e Gêneros Textuais", "📰", "Reader Pro", "azul"),
      t("Literatura e Canção", "🎤", "Poet Mode", "roxo"),
      t("Cultura e Sociedade", "🌍", "Global Citizen", "teal"),
      t("Vocabulário e Expressões", "🔤", "Word Hunter", "laranja"),
    ],
    fraseAcerto: "Nice! Inglês de quem vai passar!", fraseOtimo: "Awesome! Mandou muito bem rumo ao ENEM! 🇬🇧", nivel3: "Fluent Tiger",
  },
  {
    id: "espanhol", nome: "Espanhol", emoji: "🇪🇸", key: "tigrao-enem-espanhol-v1", subtitulo: "Espanhol, questões oficiais", area: "Linguagens e Códigos",
    topicos: [
      t("Interpretação e Gêneros Textuais", "📰", "Lector Experto", "azul"),
      t("Literatura e Canção", "🎸", "Alma Poética", "roxo"),
      t("Cultura e Sociedade", "🌎", "Ciudadano del Mundo", "teal"),
      t("Vocabulário e Expressões", "🔤", "Cazador de Palabras", "laranja"),
    ],
    fraseAcerto: "¡Eso! Espanhol de quem vai passar!", fraseOtimo: "¡Muy bien! Mandou muito bem rumo ao ENEM! 🇪🇸", nivel3: "Tigre Bilingüe",
  },
  {
    id: "natureza", nome: "Ciências da Natureza", emoji: "🔬", key: "tigrao-enem-natureza-v1", subtitulo: "Física + Biologia + Química, questões oficiais",
    area: "Ciências da Natureza",
    topicos: [t("Física", "🚀", "Físico de Plantão", "azul"), t("Biologia", "🧬", "Biólogo de Plantão", "teal"), t("Química", "⚗️", "Químico de Plantão", "laranja")],
    peso: { mini: { "Física": 5, "Biologia": 5, "Química": 5 }, completo: { "Física": 15, "Biologia": 15, "Química": 15 } },
    fraseAcerto: "Isso! Ciências da Natureza de quem vai passar!", fraseOtimo: "Mandou muito bem! Prova de Natureza dominada! 🔬", nivel3: "Cientista da Natureza",
  },
];
export const materiaInfo = (id: string) => MATERIAS.find((m) => m.id === id) ?? MATERIAS[0];

/* ---------- matéria ativa (ligações "vivas": quem importa vê o valor atual) ---------- */
export let MATERIA: MateriaInfo = MATERIAS[0];
export let META: Raw["meta"] = (fisicaRaw as unknown as Raw).meta;
export let QUESTIONS: Question[] = (fisicaRaw as unknown as Raw).questions;
export let TOPICS: TopicInfo[] = [];
export let YEARS: number[] = [];
export const LETTERS = ["A", "B", "C", "D", "E"];
export const FISICA_RAW = fisicaRaw as unknown as Raw;

export function setMateria(id: MateriaId, raw: Raw) {
  MATERIA = materiaInfo(id);
  META = raw.meta;
  QUESTIONS = raw.questions;
  TOPICS = MATERIA.topicos.filter((tp) => QUESTIONS.some((q) => q.area === tp.name));
  YEARS = [...new Set(QUESTIONS.map((q) => q.year))].sort((a, b) => a - b);
}
setMateria("fisica", FISICA_RAW);

/** Junta Física + Biologia + Química (tema = matéria; subtema = tema original). */
export function juntarNatureza(partes: { nome: string; raw: Raw }[]): Raw {
  const vistos = new Set<string>();
  const questions: Question[] = [];
  for (const { nome, raw } of partes) {
    for (const q of raw.questions) {
      if (vistos.has(q.id)) continue;
      vistos.add(q.id);
      questions.push({ ...q, area: nome, content: q.area });
    }
  }
  const porAno: Record<string, number> = {};
  questions.forEach((q) => (porAno[q.year] = (porAno[q.year] ?? 0) + 1));
  return { meta: { total: questions.length, porAno }, questions };
}

export const topicInfo = (name: string) => TOPICS.find((tp) => tp.name === name) ?? TOPICS[0];
export const byTopic = (name: string) => QUESTIONS.filter((q) => q.area === name);

/** "1 medalha" / "2 medalhas" */
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export const optionText = (q: Question, letter: string | null) => {
  if (!letter) return "sem resposta";
  const o = q.options?.find((x) => x.letter === letter);
  return o ? o.text : "alternativa na figura";
};

/** Subtemas (campo "content" do banco) com nome legível. */
const SUBTEMAS: Record<string, string> = {
  CINEMATICA: "Cinemática", DINAMICA: "Dinâmica", ENERGIA: "Energia", ESTATICA: "Estática", HIDROSTATICA: "Hidrostática",
  GRAVITACAO: "Gravitação", IMPULSO_QUANTIDADE_MOVIMENTO: "Impulso e quantidade de movimento", OSCILACOES: "Oscilações",
  CIRCUITOS: "Circuitos", ENERGIA_ELETRICA: "Energia elétrica", INDUCAO_ELETROMAGNETICA: "Indução eletromagnética",
  ELETROSTATICA: "Eletrostática", CARGA_ELETRICA: "Carga elétrica", MAGNETISMO: "Magnetismo",
  SOM: "Som", FENOMENOS_ONDULATORIOS: "Fenômenos ondulatórios", ONDAS_ELETROMAGNETICAS: "Ondas eletromagnéticas",
  ESPECTRO_ELETROMAGNETICO: "Espectro eletromagnético", CARACTERISTICAS_ONDAS: "Características das ondas",
  CALORIMETRIA: "Calorimetria", MAQUINAS_TERMICAS: "Máquinas térmicas", TRANSFERENCIA_CALOR: "Transferência de calor",
  MUDANCA_DE_FASE: "Mudança de fase", GASES: "Gases", DILATACAO_TERMICA: "Dilatação térmica",
  REFRACAO: "Refração", ESPELHOS: "Espelhos", REFLEXAO: "Reflexão", NATUREZA_DA_LUZ: "Natureza da luz", PROPAGACAO_RETILINEA: "Propagação retilínea",
  RADIOATIVIDADE: "Radioatividade", QUANTIZACAO: "Quantização",
};
export const subtemaNome = (c: string | null) =>
  c ? SUBTEMAS[c] ?? (/[a-zà-ú]/.test(c) ? c : c.charAt(0) + c.slice(1).toLowerCase().replace(/_/g, " ")) : "Geral";

/** Texto alternativo das figuras (descreve de onde é a imagem; o enunciado vem logo acima). */
export const figuraAlt = (q: Question, f: Figure, i: number) =>
  f.kind === "alternativas"
    ? `Imagem com as alternativas A a E da questão ${q.number} do ENEM ${q.year}`
    : `Figura ${i + 1} do enunciado da questão ${q.number} do ENEM ${q.year} (${q.area}${q.content ? ", " + subtemaNome(q.content) : ""}). O texto do enunciado está acima.`;

/** Dicas do Tigrão: só trechos da resolução existente (conceito-chave e ideia central). Sem resolução, sem dica. */
export function dicas(q: Question): string[] {
  const ex = q.explanation;
  if (!ex) return [];
  const out: string[] = [];
  if (ex.keyConcept) out.push(`Conceito-chave: ${ex.keyConcept}.`);
  const m = ex.markdown.match(/\*\*Ideia central:\*\*\s*([^\n]+)/);
  if (m) out.push(m[1].trim());
  return out;
}
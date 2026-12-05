export const SETORES = [
  {
    nome: "Suporte de vida", materia: "Biologia", x: 2, y: 2, cor: "#64efba",
    objetivo: "O filtro de CO₂ parou. A estufa pode ajudar a recuperar o ar da estação.",
    concluido: "O CO₂ voltou aos níveis seguros. O suporte de vida está funcionando.",
    desafios: [
      { pergunta: "O CO₂ está se acumulando. Que processo das algas da estufa consome esse gás e libera oxigênio quando há luz?", opcoes: ["Fermentação", "Fotossíntese", "Respiração celular"], certa: 1, explicacao: "Na fotossíntese, as algas usam luz para converter água e CO₂ em matéria orgânica, liberando oxigênio." },
      { pergunta: "Durante a pane, as luzes da estufa se apagam. O que as algas continuam fazendo no escuro?", opcoes: ["Liberando oxigênio pela fotossíntese", "Deixando de trocar gases", "Consumindo oxigênio na respiração celular"], certa: 2, explicacao: "A respiração celular continua no escuro. Sem luz, a fotossíntese para, por isso a estufa precisa de eletricidade para ajudar a renovar o ar." },
    ],
  },
  {
    nome: "Reciclagem de água", materia: "Química", x: 9, y: 2, cor: "#6adfff",
    objetivo: "O reservatório tem poeira em suspensão e sais dissolvidos. Recupere a água do circuito.",
    concluido: "A água está circulando novamente pelo sistema de reciclagem.",
    desafios: [
      { pergunta: "Qual processo deve vir primeiro para retirar partículas sólidas em suspensão da água?", opcoes: ["Filtração", "Diluição", "Adição de sal"], certa: 0, explicacao: "O filtro retém partículas sólidas maiores que seus poros. Os sais dissolvidos ainda passam com a água." },
      { pergunta: "Depois de retirar a poeira, como recuperar a água e deixar os sais dissolvidos para trás?", opcoes: ["Passando a solução por outro filtro de papel", "Aquecendo a solução e condensando o vapor", "Agitando até os sais evaporarem"], certa: 1, explicacao: "Na destilação simples, a água evapora e depois é recolhida por condensação. Os sais ficam no recipiente original." },
    ],
  },
  {
    nome: "Reator", materia: "Física", x: 9, y: 6, cor: "#ffb56d",
    objetivo: "A Sentinela isolou o circuito auxiliar. Resolva os dois diagnósticos para recuperar a energia.",
    concluido: "Sentinela desativada. Reator online e estação recuperada!",
    desafios: [
      { pergunta: "O circuito auxiliar recebe 24 V e conduz 2 A. Qual é a potência elétrica que ele está recebendo?", opcoes: ["12 W", "26 W", "48 W"], certa: 2, explicacao: "A potência é tensão vezes corrente. Com 24 V × 2 A, o circuito recebe 48 W." },
      { pergunta: "O circuito deve receber 2 A de uma fonte de 24 V. Qual deve ser sua resistência equivalente?", opcoes: ["12 Ω", "22 Ω", "48 Ω"], certa: 0, explicacao: "Pela lei de Ohm, a resistência é a tensão dividida pela corrente. Portanto, 24 V ÷ 2 A = 12 Ω." },
    ],
  },
] as const;

export type Ponto = { x: number; y: number };
export const PARTIDA: Ponto = { x: 2, y: 6 };
export const LARGURA = 11;
export const PROFUNDIDADE = 8;

export function limitarPonto({ x, y }: Ponto): Ponto {
  return { x: Math.max(.5, Math.min(LARGURA - .5, x)), y: Math.max(.5, Math.min(PROFUNDIDADE - .5, y)) };
}

export function setorDaEtapa(acertos: number) {
  return Math.floor(acertos / 2);
}

export function pertoDoTerminal(posicao: Ponto, setor: Ponto) {
  return Math.hypot(posicao.x - setor.x, posicao.y - setor.y) <= 1.45;
}

export function passoNaEstacao(posicao: Ponto, direcao: Ponto, distancia: number): Ponto {
  const comprimento = Math.hypot(direcao.x, direcao.y);
  if (!comprimento) return posicao;
  const passo = Math.min(comprimento, distancia) / comprimento;
  return limitarPonto({ x: posicao.x + direcao.x * passo, y: posicao.y + direcao.y * passo });
}

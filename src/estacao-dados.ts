export const SETORES_ESTACAO = [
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

const SETORES_MARTE = [
  {
    nome: "Depósito de gelo", materia: "Física", x: 3, y: 2, cor: "#93dfff",
    objetivo: "Leve o Tigrão até o depósito de gelo. O reservatório do abrigo precisa de água líquida.",
    concluido: "Água disponível. O abrigo já pode abastecer o gerador de oxigênio.",
    desafios: [
      { pergunta: "Para derreter 200 g de gelo que já está a 0 °C dentro do abrigo pressurizado, o equipamento fornece 334 J por grama. Quanto calor é necessário, desprezando perdas?", opcoes: ["33,4 kJ", "66,8 kJ", "668 kJ"], certa: 1, explicacao: "Multiplique a massa pelo calor latente de fusão. São 200 g × 334 J/g = 66.800 J, ou 66,8 kJ." },
      { pergunta: "O aquecedor do reservatório foi desligado. Qual revestimento ajuda a reduzir a perda de calor por condução?", opcoes: ["Uma chapa de cobre em contato com o tanque", "Uma camada de alumínio em contato com o tanque", "Uma espuma isolante com ar preso em pequenas células"], certa: 2, explicacao: "A espuma com ar aprisionado tem baixa condutividade térmica. O cobre e o alumínio conduzem calor com mais facilidade." },
    ],
  },
  {
    nome: "Gerador de oxigênio", materia: "Química", x: 9, y: 2, cor: "#83f1cb",
    objetivo: "Conecte a água recuperada ao gerador do abrigo e prepare uma reserva de oxigênio.",
    concluido: "Reserva de oxigênio disponível. A estufa pode operar com o abrigo abastecido.",
    desafios: [
      { pergunta: "O gerador usa eletricidade para decompor a água em hidrogênio e oxigênio. Como se chama esse processo?", opcoes: ["Eletrólise", "Destilação", "Neutralização"], certa: 0, explicacao: "A eletrólise usa corrente elétrica para provocar uma reação química. Neste caso, ela decompõe a água em hidrogênio e oxigênio." },
      { pergunta: "A equação balanceada é 2 H₂O → 2 H₂ + O₂. Se o gerador produzir 12 mol de hidrogênio, quantos mol de oxigênio também serão produzidos?", opcoes: ["24 mol", "12 mol", "6 mol"], certa: 2, explicacao: "A equação indica 1 mol de O₂ para cada 2 mol de H₂. Para 12 mol de H₂, são formados 6 mol de O₂." },
    ],
  },
  {
    nome: "Estufa do abrigo", materia: "Biologia", x: 7.5, y: 6.1, cor: "#ffe095",
    objetivo: "As sementes chegaram intactas. Ajuste a estufa para começar a produzir alimento.",
    concluido: "Estufa em funcionamento. Água, oxigênio e alimento assegurados para a missão.",
    desafios: [
      { pergunta: "A maioria das sementes testadas germina melhor com umidade e oxigênio. Qual bandeja oferece essas condições sem encharcar o substrato?", opcoes: ["Bandeja seca ao ar livre no abrigo", "Bandeja úmida com substrato poroso", "Bandeja totalmente submersa"], certa: 1, explicacao: "A água inicia a germinação e os poros mantêm o acesso ao oxigênio, usado na respiração celular da semente." },
      { pergunta: "As plantas têm luz, água e CO₂ suficientes, mas as folhas mais velhas ficam amareladas. A análise mostra pouco nitrato. Por que repor esse nutriente ajuda?", opcoes: ["Ele permite crescer sem luz", "Ele substitui o oxigênio na respiração", "Ele fornece nitrogênio para formar aminoácidos e clorofila"], certa: 2, explicacao: "O nitrogênio absorvido como nitrato participa da produção de aminoácidos e de clorofila. Sua falta pode causar amarelecimento das folhas." },
    ],
  },
] as const;

export type Ponto = { x: number; y: number };
export type Fase = "estacao" | "marte";
export const CAMPANHAS = {
  estacao: { setores: SETORES_ESTACAO, partida: { x: 2, y: 6 }, chave: "tigrao-enem:estacao-aurora:v1" },
  marte: { setores: SETORES_MARTE, partida: { x: 1.5, y: 6.2 }, chave: "tigrao-enem:estacao-aurora:marte:v1" },
} as const;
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

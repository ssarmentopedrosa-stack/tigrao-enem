import { CAMPANHAS, LARGURA, PROFUNDIDADE, setorDaEtapa, type Fase, type Ponto } from "./estacao-dados";

export const CENA = { largura: 720, altura: 432 };
const origem = { x: 307, y: 141 };
const escala = { x: 29, y: 12, z: 29 };

function projetar(x: number, y: number, z = 0): Ponto {
  return { x: origem.x + (x - y) * escala.x, y: origem.y + (x + y) * escala.y - z * escala.z };
}

export function pontoNoPiso(ponto: Ponto): Ponto {
  const horizontal = (ponto.x - origem.x) / escala.x;
  const vertical = (ponto.y - origem.y) / escala.y;
  return { x: (vertical + horizontal) / 2, y: (vertical - horizontal) / 2 };
}

type Vertice = [number, number, number];
type Cores = [topo: string, frente: string, lado: string];
const metal: Cores = ["#29415b", "#121e32", "#1a2e46"];
const preto: Cores = ["#344960", "#122039", "#223752"];
const pelagem: Cores = ["#f0a05a", "#a85530", "#cd733f"];
const traje: Cores = ["#e1f6ff", "#597c9d", "#94b8cd"];
const visor: Cores = ["#87e7fa", "#234356", "#416d88"];
const botas: Cores = ["#a8bdd3", "#2d4156", "#526f8a"];

function poligono(ctx: CanvasRenderingContext2D, vertices: Vertice[], cor: string) {
  ctx.beginPath();
  for (const [i, [x, y, z]] of vertices.entries()) {
    const p = projetar(x, y, z);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
}

function caixa(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, largura: number, profundidade: number, altura: number, cores: Cores) {
  const l = x + largura;
  const p = y + profundidade;
  const h = z + altura;
  poligono(ctx, [[x, p, z], [l, p, z], [l, p, h], [x, p, h]], cores[1]);
  poligono(ctx, [[l, y, z], [l, p, z], [l, p, h], [l, y, h]], cores[2]);
  poligono(ctx, [[x, y, h], [l, y, h], [l, p, h], [x, p, h]], cores[0]);
}

function fundo(ctx: CanvasRenderingContext2D, tempo: number, concluida: boolean) {
  const gradiente = ctx.createLinearGradient(0, 0, 0, CENA.altura);
  gradiente.addColorStop(0, "#101c37");
  gradiente.addColorStop(.55, "#090e20");
  gradiente.addColorStop(1, "#080f1e");
  ctx.fillStyle = gradiente;
  ctx.fillRect(0, 0, CENA.largura, CENA.altura);
  for (let i = 1; i <= 77; i++) {
    ctx.globalAlpha = .23 + ((i * 31) % 55) / 100;
    ctx.fillStyle = i % 9 ? "#b5caff" : "#ffca91";
    const tamanho = i % 11 === 0 ? 2 : 1;
    ctx.fillRect(i * 133 % 719, i * i * 13 % 405, tamanho, tamanho);
  }
  ctx.globalAlpha = 1;
  const marte = ctx.createRadialGradient(581, 70, 12, 615, 102, 61);
  marte.addColorStop(0, "#ffb77c");
  marte.addColorStop(.63, "#bf5d49");
  marte.addColorStop(1, "#542135");
  ctx.beginPath();
  ctx.arc(610, 94, 55, 0, Math.PI * 2);
  ctx.fillStyle = marte;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = .28;
  for (let faixa = 0; faixa < 5; faixa++) {
    ctx.beginPath();
    ctx.ellipse(610, 57 + faixa * 18, 65, 11 + faixa, -.24, 0, Math.PI * 2);
    ctx.strokeStyle = faixa % 2 ? "#5f2632" : "#f6a26a";
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = concluida ? "#77efbf" : Math.sin(tempo * .004) > 0 ? "#ff9870" : "#ffbf9e";
  ctx.fillRect(25, 26, 7, 7);
  ctx.font = "bold 12px system-ui";
  ctx.fillText(concluida ? "SISTEMAS NOMINAIS" : "ENERGIA AUXILIAR", 42, 33);
}

function piso(ctx: CanvasRenderingContext2D) {
  caixa(ctx, 0, 0, -.58, LARGURA, PROFUNDIDADE, .55, metal);
  for (let x = 0; x < LARGURA; x++) {
    for (let y = 0; y < PROFUNDIDADE; y++) {
      const corredor = x >= 5 && x < 7 || y >= 4 && y < 6;
      poligono(ctx, [[x+.027,y+.027,0], [x+.973,y+.027,0], [x+.973,y+.973,0], [x+.027,y+.973,0]],
        corredor ? (x + y) % 2 ? "#2f485d" : "#294257" : (x + y) % 2 ? "#23354d" : "#203147");
    }
  }
  for (let x = 0; x < LARGURA; x++) {
    caixa(ctx, x+.07, .01, 0, .88, .27, x === 5 || x === 6 ? .33 : .65, metal);
  }
  for (let y = 1; y < PROFUNDIDADE; y++) {
    caixa(ctx, .01, y+.04, 0, .26, .89, y === 4 || y === 5 ? .33 : .65, metal);
  }
  for (let x = 1; x < LARGURA; x += 2) {
    caixa(ctx, x, PROFUNDIDADE-.11, 0, .58, .08, .03, ["#7bbfd8", "#315669", "#50778c"]);
  }
}

function fundoMarte(ctx: CanvasRenderingContext2D, concluida: boolean) {
  const ceu = ctx.createLinearGradient(0, 0, 0, CENA.altura);
  ceu.addColorStop(0, "#251c2e");
  ceu.addColorStop(.48, "#9b4e48");
  ceu.addColorStop(1, "#3c232d");
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, CENA.largura, CENA.altura);
  const sol = ctx.createRadialGradient(555, 70, 7, 555, 70, 75);
  sol.addColorStop(0, "#ffd6a5");
  sol.addColorStop(.18, "#ffc18f");
  sol.addColorStop(.2, "#eea27a88");
  sol.addColorStop(1, "#eea27a00");
  ctx.fillStyle = sol;
  ctx.fillRect(480, 0, 150, 147);
  for (let camada = 0; camada < 3; camada++) {
    ctx.beginPath();
    ctx.moveTo(0, CENA.altura);
    for (let x = 0; x <= CENA.largura; x += 24) {
      const y = 117 + camada * 24 + Math.sin(x * .018 + camada) * 17 + (x * 13 % 29) * .85;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(CENA.largura, CENA.altura);
    ctx.closePath();
    ctx.fillStyle = ["#6c3e49", "#603744", "#492a38"][camada];
    ctx.fill();
  }
  ctx.fillStyle = concluida ? "#96f0c9" : "#ffdbad";
  ctx.fillRect(25, 26, 7, 7);
  ctx.font = "bold 12px system-ui";
  ctx.fillText(concluida ? "ABRIGO OPERACIONAL" : "PLANÍCIE DE ATERRISSAGEM", 42, 33);
}

function terrenoMarte(ctx: CanvasRenderingContext2D) {
  caixa(ctx, 0, 0, -.63, LARGURA, PROFUNDIDADE, .63, ["#aa603f", "#64363d", "#82443c"]);
  const rochas = ["#ad6446", "#b5704d", "#b06748", "#a66048", "#bc7651"];
  for (let x = 0; x < LARGURA; x++) {
    for (let y = 0; y < PROFUNDIDADE; y++) {
      const meio: Vertice = [x + .4 + (x % 3) * .12, y + .55, 0];
      const cor = (x * 43 + y * 17) % rochas.length;
      poligono(ctx, [[x,y,0], [x+1,y,0], [x+1,y+1,0], meio, [x,y+1,0]], rochas[cor]);
      poligono(ctx, [[x,y+1,0], meio, [x+1,y+1,0]], rochas[(cor + 2) % rochas.length]);
    }
  }
  for (let i = 0; i < 36; i++) {
    const x = .18 + (i * 73 % 103) / 10;
    const y = .17 + (i * i * 17 % 73) / 10;
    const ponto = projetar(x, y);
    ctx.fillStyle = i % 3 ? "#7f473e" : "#d59665";
    ctx.fillRect(ponto.x, ponto.y, 2 + i % 4, 1 + i % 2);
  }
}

function marcoMarte(ctx: CanvasRenderingContext2D, indice: number, { x, y }: Ponto) {
  if (indice === 0) {
    const gelo: Cores = ["#b8e5ed", "#759bb1", "#98c4cf"];
    caixa(ctx, x-.81, y-.49, 0, .66, .58, .18, gelo);
    caixa(ctx, x-.64, y-.36, .18, .31, .28, .32, gelo);
    caixa(ctx, x+.38, y-.33, 0, .52, .34, .29, gelo);
  } else if (indice === 1) {
    caixa(ctx, x-.63, y-.75, 0, 1.31, .53, .27, metal);
    caixa(ctx, x-.57, y-.73, .27, 1.18, .48, .16, visor);
    caixa(ctx, x+.39, y-.32, 0, .26, .62, .63, traje);
  } else {
    caixa(ctx, x-.78, y-.67, 0, 1.53, .75, .45, ["#94baa0", "#48786a", "#5e9983"]);
    caixa(ctx, x-.65, y-.56, .45, 1.27, .56, .32, ["#b8dfaf", "#598674", "#81b59a"]);
  }
}

function terminal(ctx: CanvasRenderingContext2D, fase: Fase, indice: number, acertos: number, tempo: number) {
  const setor = CAMPANHAS[fase].setores[indice];
  const { x, y } = setor;
  const etapa = setorDaEtapa(acertos);
  const ativo = indice === etapa;
  const cor = indice <= etapa ? setor.cor : "#667a97";
  if (fase === "marte") marcoMarte(ctx, indice, setor);
  caixa(ctx, x-.63, y-.58, 0, 1.26, 1.16, .13, [cor, "#22344b", "#3b5775"]);
  caixa(ctx, x-.37, y-.36, .13, .74, .72, .61, metal);
  caixa(ctx, x-.26, y-.26, .74, .52, .52, indice === 2 ? .65 : .39, [cor, "#36556a", "#658594"]);
  if (ativo) {
    const p = projetar(x, y, (indice === 2 ? 1.65 : 1.34) + Math.sin(tempo / 240) * .1);
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 8);
    ctx.lineTo(p.x + 6, p.y - 8);
    ctx.lineTo(p.x, p.y);
    ctx.fill();
  }
}

function tigrao(ctx: CanvasRenderingContext2D, { x, y }: Ponto, sentido: number, andando: boolean, tempo: number) {
  const flutua = andando ? Math.abs(Math.sin(tempo * .022)) * .11 : 0;
  const p = projetar(x, y);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 23, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#080e21a8";
  ctx.fill();
  const frente = sentido < 0 ? y + .31 : y - .68;
  const tras = sentido < 0 ? y - .67 : y + .44;
  caixa(ctx, x-.09, tras, .32 + flutua, .2, .42, .2, pelagem);
  for (const dx of [-.33, .12]) {
    for (const dy of [-.35, .23]) {
      const passo = andando ? Math.sin(tempo * .022) * (dx * dy > 0 ? .11 : -.11) : 0;
      caixa(ctx, x+dx, y+dy+passo, 0, .21, .26, .33+flutua, botas);
    }
  }
  caixa(ctx, x-.37, y-.45, .23 + flutua, .77, .97, .45, traje);
  caixa(ctx, x-.23, y-.32, .68 + flutua, .48, .59, .14, ["#edab63", "#aa5233", "#ce7844"]);
  caixa(ctx, x-.39, frente, .53 + flutua, .8, .68, .57, visor);
  caixa(ctx, x-.31, frente+.15, .59 + flutua, .63, .57, .43, pelagem);
  caixa(ctx, x-.38, frente+.18, .88 + flutua, .16, .3, .22, pelagem);
  caixa(ctx, x+.25, frente+.16, .88 + flutua, .16, .31, .22, pelagem);
  caixa(ctx, x-.12, frente+.65, .65 + flutua, .28, .2, .16, ["#f7d2a2", "#99603b", "#dba779"]);
  caixa(ctx, x-.055, frente+.79, .74 + flutua, .15, .1, .085, preto);
  caixa(ctx, x+.24, frente+.56, .83 + flutua, .065, .095, .08, preto);
}

export function desenharEstacao(ctx: CanvasRenderingContext2D, fase: Fase, posicao: Ponto, acertos: number, sentido: number, andando: boolean, tempo: number) {
  const setores = CAMPANHAS[fase].setores;
  const concluida = acertos >= setores.length * 2;
  if (fase === "marte") {
    fundoMarte(ctx, concluida);
    terrenoMarte(ctx);
  } else {
    fundo(ctx, tempo, concluida);
    piso(ctx);
  }
  const objetos = setores.map((setor, i) => ({ ordem: setor.x + setor.y, desenhar: () => terminal(ctx, fase, i, acertos, tempo) }));
  objetos.push({ ordem: posicao.x + posicao.y, desenhar: () => tigrao(ctx, posicao, sentido, andando, tempo) });
  objetos.sort((a, b) => a.ordem - b.ordem).forEach((objeto) => objeto.desenhar());
}

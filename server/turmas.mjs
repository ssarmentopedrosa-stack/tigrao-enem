import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const turmaValida = /^[A-F0-9]{8}$/;
const alunoValido = /^[A-F0-9]{20}$/;
const eventoValido = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const materias = new Set(["Física", "Biologia", "Química", "Geografia", "Matemática", "História", "Filosofia", "Sociologia", "Português e Literatura", "Arte", "Educação Física", "Inglês", "Espanhol", "Ciências da Natureza"]);
const diaMs = 86_400_000;
const maxIdade = 14 * diaMs;
const segundosProfessor = 12 * 60 * 60;
const segundosAluno = 90 * 86400;
const fuso = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Fortaleza", dateStyle: "short" });

const erro = (status, mensagem) => Object.assign(new Error(mensagem), { status });
const limparCodigo = (valor) => typeof valor === "string" ? valor.trim().toUpperCase() : "";
const codigo = (bytes) => randomBytes(bytes).toString("hex").toUpperCase();

function rotulo(valor, campo, tamanho) {
  if (typeof valor !== "string" || !valor.trim() || valor.trim().length > tamanho || /[\u0000-\u001f]/.test(valor)) {
    throw erro(400, `Preencha ${campo} com até ${tamanho} caracteres.`);
  }
  return valor.trim();
}

function autenticarSegredo(segredo, candidato) {
  if (typeof candidato !== "string" || candidato.length > 256) return false;
  const comparar = (valor) => createHmac("sha256", segredo).update("login:" + valor).digest();
  return timingSafeEqual(comparar(candidato), comparar(segredo));
}

function assinar(segredo, payload) {
  return createHmac("sha256", segredo).update("sessao:" + payload).digest("base64url");
}

function lerSessao(request, segredo, chave) {
  const cookie = request.headers.get("cookie")?.split(/;\s*/).find((item) => item.startsWith(chave + "="));
  if (!cookie) return null;
  const [valor, assinatura] = cookie.slice(chave.length + 1).split(".");
  if (!valor || !assinatura || valor.length > 1000) return null;
  const oficial = Buffer.from(assinar(segredo, valor));
  const recebido = Buffer.from(assinatura);
  if (oficial.length !== recebido.length || !timingSafeEqual(oficial, recebido)) return null;
  try {
    const dados = JSON.parse(Buffer.from(valor, "base64url").toString("utf8"));
    return dados.expira > Date.now() ? dados : null;
  } catch { return null; }
}

function cookieSessao(segredo, nome, valor, duracao, secure) {
  const payload = valor ? Buffer.from(JSON.stringify({ ...valor, expira: Date.now() + duracao * 1000 })).toString("base64url") : "";
  const token = payload ? payload + "." + assinar(segredo, payload) : "";
  return `${nome}=${token}; Path=/api/turmas; HttpOnly; SameSite=Strict; Max-Age=${duracao}${secure ? "; Secure" : ""}`;
}

function semanaDe(dia) {
  const d = new Date(dia + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}

function validarEvento(item, agora) {
  if (!item || !eventoValido.test(item.id ?? "") || typeof item.em !== "string" || item.em.length !== 24) throw erro(400, "Atividade inválida.");
  const momento = Date.parse(item.em);
  if (!Number.isFinite(momento) || momento > agora + 5 * 60_000) throw erro(400, "Data de atividade inválida.");
  if (momento < agora - maxIdade) return null;
  if (item.tipo === "resposta") {
    if (!materias.has(item.materia) || typeof item.acerto !== "boolean") throw erro(400, "Resposta inválida.");
    return { ...item, tema: rotulo(item.tema, "o tema", 100), momento };
  }
  if (item.tipo === "missao") return { ...item, momento };
  if (item.tipo === "rpg" && ["estacao", "marte"].includes(item.fase) && Number.isInteger(item.etapa) && item.etapa >= 1 && item.etapa <= 6) return { ...item, momento };
  throw erro(400, "Atividade inválida.");
}

function somar(obj, chave, certo) {
  const registro = Object.hasOwn(obj, chave) ? obj[chave] : { total: 0, acertos: 0 };
  Object.defineProperty(obj, chave, { value: { total: registro.total + 1, acertos: registro.acertos + Number(certo) }, enumerable: true, configurable: true, writable: true });
}

export function progressoVazio() {
  return { materias: {}, temas: {}, semanas: {}, missoes: [], rpg: { estacao: 0, marte: 0 }, ultima: null, recibos: {} };
}

export function aplicarEventos(progresso, eventos, agora = Date.now()) {
  const validos = eventos.map((e) => validarEvento(e, agora)).filter(Boolean);
  const novo = structuredClone(progresso);
  let alterado = false;
  for (const item of validos) {
    if (Object.hasOwn(novo.recibos, item.id)) continue;
    alterado = true;
    const dia = fuso.format(new Date(item.momento));
    const semana = semanaDe(dia);
    novo.recibos[item.id] = item.momento;
    if (!novo.ultima || dia > novo.ultima) novo.ultima = dia;
    if (item.tipo === "resposta") {
      somar(novo.materias, item.materia, item.acerto);
      somar(novo.temas, item.materia + " · " + item.tema, item.acerto);
      novo.semanas[semana] ??= {};
      somar(novo.semanas[semana], item.materia, item.acerto);
    } else if (item.tipo === "missao") {
      if (!novo.missoes.includes(dia)) novo.missoes.push(dia);
    } else {
      novo.rpg[item.fase] = Math.max(novo.rpg[item.fase], item.etapa);
      if (item.fase === "marte") novo.rpg.estacao = 6;
    }
  }
  for (const [id, momento] of Object.entries(novo.recibos)) if (momento < agora - maxIdade) delete novo.recibos[id];
  return alterado ? novo : progresso;
}

export function criarApi(armazenamento, segredo, { secure = true } = {}) {
  const documento = (turma) => "tigrao-turmas/v1/turmas/" + turma + ".json";
  const atividades = (turma, aluno) => `tigrao-turmas/v1/atividades/${turma}/${aluno}.json`;
  const responder = (dados, status = 200, cookie) => Response.json(dados, {
    status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ...(cookie ? { "Set-Cookie": cookie } : {}) },
  });

  async function alterar(caminho, atualizar) {
    for (let i = 0; i < 6; i++) {
      const atual = await armazenamento.ler(caminho);
      const novo = atualizar(atual?.dados);
      if (novo === atual?.dados || await armazenamento.gravar(caminho, novo, atual?.etag)) return novo;
      await new Promise((r) => setTimeout(r, 20 * (i + 1) + Math.random() * 25));
    }
    throw erro(409, "Há uma atualização em andamento. Tente novamente.");
  }

  async function buscarTurma(cod) {
    if (!turmaValida.test(cod)) throw erro(400, "Confira o código da turma.");
    const turma = (await armazenamento.ler(documento(cod)))?.dados;
    if (!turma) throw erro(404, "Turma não encontrada.");
    return turma;
  }

  return async (request) => {
    if (!armazenamento || !segredo || segredo.length < 32) return responder({ erro: "O acompanhamento de turmas ainda não está ativado neste endereço." }, 503);
    if (request.method !== "POST") return responder({ erro: "Método indisponível." }, 405);
    if (request.headers.get("origin") !== new URL(request.url).origin) return responder({ erro: "Origem inválida." }, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return responder({ erro: "Formato inválido." }, 415);
    try {
      const texto = await request.text();
      if (texto.length > 16_000) throw erro(413, "Atividades demais para um envio.");
      let entrada;
      try { entrada = JSON.parse(texto); } catch { throw erro(400, "Dados inválidos."); }
      if (!entrada || typeof entrada !== "object") throw erro(400, "Dados inválidos.");
      const { acao } = entrada;
      const cod = limparCodigo(entrada.turma);
      const professor = lerSessao(request, segredo, "tigrao_professor");
      const aluno = lerSessao(request, segredo, "tigrao_aluno");
      switch (acao) {
        case "status":
          await armazenamento.verificar?.();
          return responder({ professor: professor?.papel === "professor", aluno: aluno?.papel === "aluno" ? aluno.vinculo : null });
        case "entrar-professor":
          if (!autenticarSegredo(segredo, entrada.chave)) throw erro(401, "Chave do professor inválida.");
          return responder({ ok: true }, 200, cookieSessao(segredo, "tigrao_professor", { papel: "professor" }, segundosProfessor, secure));
        case "sair-professor":
          return responder({ ok: true }, 200, cookieSessao(segredo, "tigrao_professor", null, 0, secure));
        case "sair-aluno":
          return responder({ ok: true }, 200, cookieSessao(segredo, "tigrao_aluno", null, 0, secure));
        case "entrar-aluno": {
          const id = limparCodigo(entrada.identificador);
          if (!turmaValida.test(cod) || !alunoValido.test(id)) throw erro(401, "Confira o código da turma e o identificador individual.");
          const turma = (await armazenamento.ler(documento(cod)))?.dados;
          const cadastro = turma?.alunos.find((a) => a.identificador === id);
          if (!cadastro) throw erro(401, "Confira o código da turma e o identificador individual.");
          const vinculo = { id: cadastro.id, turma: turma.codigo, nomeTurma: turma.nome, apelido: cadastro.apelido };
          return responder({ aluno: vinculo }, 200, cookieSessao(segredo, "tigrao_aluno", { papel: "aluno", vinculo }, segundosAluno, secure));
        }
        case "sincronizar": {
          const vinculo = aluno?.papel === "aluno" && aluno.vinculo;
          if (!vinculo) throw erro(401, "Entre novamente para sincronizar o progresso.");
          if (vinculo.id !== entrada.vinculo) throw erro(403, "As atividades pertencem a outro aluno.");
          const eventos = entrada.eventos;
          if (!Array.isArray(eventos) || !eventos.length || eventos.length > 25) throw erro(400, "Envie de 1 a 25 atividades.");
          await alterar(atividades(vinculo.turma, vinculo.id), (atual) => {
            const base = atual ?? progressoVazio();
            const novo = aplicarEventos(base, eventos);
            return novo === base ? atual : novo;
          });
          return responder({ ok: true });
        }
      }
      if (professor?.papel !== "professor") throw erro(401, "Entre como professor para acessar as turmas.");
      switch (acao) {
        case "listar": {
          const turmas = await armazenamento.listar("tigrao-turmas/v1/turmas/");
          return responder({ turmas: turmas.map(({ codigo, nome, alunos }) => ({ codigo, nome, total: alunos.length })) });
        }
        case "criar": {
          const nome = rotulo(entrada.nome, "o nome da turma", 60);
          for (let i = 0; i < 4; i++) {
            const novo = { codigo: codigo(4), nome, alunos: [] };
            if (await armazenamento.gravar(documento(novo.codigo), novo)) return responder({ turma: novo }, 201);
          }
          throw erro(409, "Tente criar a turma novamente.");
        }
        case "adicionar": {
          const apelido = rotulo(entrada.apelido, "o nome curto ou apelido", 48);
          if (!turmaValida.test(cod)) throw erro(400, "Código de turma inválido.");
          const cadastro = { id: codigo(10), identificador: codigo(10), apelido };
          await alterar(documento(cod), (atual) => {
            if (!atual) throw erro(404, "Turma não encontrada.");
            if (atual.alunos.length >= 120) throw erro(400, "Esta turma já tem 120 alunos cadastrados.");
            return { ...atual, alunos: [...atual.alunos, cadastro] };
          });
          return responder({ aluno: cadastro }, 201);
        }
        case "relatorio": {
          const turma = await buscarTurma(cod);
          const progresso = [];
          for (let i = 0; i < turma.alunos.length; i += 12) {
            progresso.push(...await Promise.all(turma.alunos.slice(i, i + 12).map(async (cadastro) => {
              const { recibos: _recibos, ...dados } = (await armazenamento.ler(atividades(cod, cadastro.id)))?.dados ?? progressoVazio();
              return { ...cadastro, ...dados };
            })));
          }
          return responder({ turma: { codigo: turma.codigo, nome: turma.nome, alunos: progresso } });
        }
        default:
          throw erro(400, "Ação desconhecida.");
      }
    } catch (e) {
      return responder({ erro: e.status ? e.message : "O painel está temporariamente indisponível. Tente novamente." }, e.status || 503);
    }
  };
}

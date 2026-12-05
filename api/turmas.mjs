import { BlobPreconditionFailedError, get, list, put } from "@vercel/blob";
import { criarApi } from "../server/turmas.mjs";

const configurado = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const armazenamento = configurado ? {
  async ler(caminho) {
    const item = await get(caminho, { access: "private", useCache: false });
    if (!item?.stream) return null;
    return { dados: await new Response(item.stream).json(), etag: item.blob.etag };
  },
  async gravar(caminho, dados, etag) {
    try {
      await put(caminho, JSON.stringify(dados), {
        access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: Boolean(etag),
        cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : {}),
      });
      return true;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || !etag && /already exists/i.test(e.message)) return false;
      throw e;
    }
  },
  async listar(prefix) {
    const resultados = [];
    let cursor;
    do {
      const pagina = await list({ prefix, cursor, limit: 50 });
      for (let i = 0; i < pagina.blobs.length; i += 10) {
        const itens = await Promise.all(pagina.blobs.slice(i, i + 10).map((item) => this.ler(item.pathname)));
        for (const item of itens) if (item) resultados.push(item.dados);
      }
      cursor = pagina.hasMore ? pagina.cursor : undefined;
    } while (cursor);
    return resultados.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  },
} : null;

let verificacaoPrivada;
let validarAte = 0;
if (armazenamento) {
  armazenamento.verificar = async () => {
    if (Date.now() < validarAte) return;
    verificacaoPrivada ??= list({ prefix: "tigrao-turmas/v1/", limit: 1 })
      .then(() => { validarAte = Date.now() + 60_000; })
      .finally(() => { verificacaoPrivada = undefined; });
    await verificacaoPrivada;
  };
}

const chaveProfessor = process.env.PAINEL_PROFESSOR_CHAVE || process.env.Chave_Tigrao;
const api = criarApi(armazenamento, chaveProfessor);
export default { fetch: api };

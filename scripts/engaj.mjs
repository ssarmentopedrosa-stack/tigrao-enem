// Testa o lote de engajamento: migração de extras, combos, recordes, Missão de hoje, erro superado, domínio, armário e som.
import { chromium } from "playwright-core";
import { preview } from "vite";
import { readFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const BANCO = JSON.parse(readFileSync(root + "src/questoes.json", "utf8"));
const QS = Array.isArray(BANCO) ? BANCO : BANCO.questions;
const GAB = new Map(QS.map((q) => [q.id, q.answer]));
const PORT = 4196;
const server = await preview({ root, preview: { port: PORT, host: "127.0.0.1" } });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pt-BR" });
await ctx.addInitScript(() => {
  window.__toasts = [];
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { const t = n.getAttribute?.("data-testid"); if (t?.startsWith("toast-")) window.__toasts.push(t + ":" + n.textContent); } })
    .observe(document, { childList: true, subtree: true });
});
const page = await ctx.newPage();
const erros = []; page.on("pageerror", (e) => erros.push(String(e)));
const wait = (ms) => page.waitForTimeout(ms);
const check = (c, m) => { console.log((c ? "OK   " : "FALHA") + " " + m); if (!c) process.exitCode = 1; };
const URL0 = `http://127.0.0.1:${PORT}/`;
const ex = () => page.evaluate(() => JSON.parse(localStorage.getItem("tigrao-enem-extras-v1") ?? "null"));

// seed: Física com 1 erro já recuperado (box 1), 1 erro vencendo hoje, 6 acertos em Mecânica no histórico
const mec = QS.filter((q) => q.area === "Mecânica").slice(0, 6);
const rev = QS.find((q) => q.answer === "A" && !mec.includes(q));
const antigo = QS.find((q) => q !== rev && !mec.includes(q));
await page.goto(URL0); await wait(400);
await page.evaluate(({ mec, rev, antigo }) => {
  localStorage.clear();
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toLocaleDateString("sv-SE"); };
  const ontem = new Date(Date.now() - 864e5).toISOString();
  const ans = { [rev.id]: { correct: false, attempts: 1, everCorrect: false, lastAt: ontem, hist: [false] } };
  const log = mec.map((q) => ({ id: q.id, area: q.area, content: q.content, ok: true, t: ontem }));
  for (const q of mec) ans[q.id] = { correct: true, attempts: 1, everCorrect: true, lastAt: ontem, hist: [true] };
  localStorage.setItem("tigrao-enem-fisica-v1", JSON.stringify({ xp: 40, answers: ans, log, streak: { count: 1, best: 1, lastDate: d(1) }, daily: { date: d(1), count: 6, goalPaid: false }, badges: [], simulados: [], recent: [],
    review: { [rev.id]: { box: 0, due: d(0) }, [antigo.id]: { box: 1, due: d(-3) } } }));
  localStorage.setItem("tigrao-enem-materia", "fisica");
  // domínio visto antes: tudo Iniciante
  localStorage.setItem("tigrao-enem-fisica-dominio-visto", JSON.stringify({ [mec[0].area]: 0 }));
}, { mec, rev, antigo });
await page.goto(URL0); await wait(1200);
let e = await ex();
check(e && e.v === 1 && e.superados === 1, "extras migrados: 1 erro já superado (" + JSON.stringify(e?.superados) + ")");
check(e && e.recordes.dia === 6, "melhor dia migrado do histórico = 6");
check(await page.evaluate(() => JSON.parse(localStorage.getItem("tigrao-enem-fisica-v1")).xp) === 40, "progresso de Física preservado");
check((await page.getByTestId("contador-superados").innerText()).includes("1"), "home mostra 1 erro superado");
check((await page.getByTestId("missao-hoje").getAttribute("data-feita")) === "nao", "Missão de hoje pendente");

// domínio: Mecânica subiu de Iniciante → celebração
await page.getByRole("button", { name: "Meu domínio por tema" }).click(); await wait(800);
check(await page.getByTestId("dominio-celebra").isVisible(), "domínio: celebração de subida de nível");
check((await page.getByTestId("dominio-celebra").innerText()).includes("Mecânica"), "celebração cita Mecânica");
await page.screenshot({ path: "/tmp/prints/engaj_dominio.png" }).catch(() => {});
await page.getByRole("button", { name: "Bora!" }).click(); await wait(300);
await page.goto(URL0); await wait(900);
await page.getByRole("button", { name: "Meu domínio por tema" }).click(); await wait(800);
check(await page.getByTestId("dominio-celebra").count() === 0, "domínio: sem celebração repetida");
await page.goto(URL0); await wait(900);

// recorde de combo anterior = 2 (pra celebrar ao bater)
await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("tigrao-enem-extras-v1")); e.recordes.combo = 2; localStorage.setItem("tigrao-enem-extras-v1", JSON.stringify(e)); });
await page.goto(URL0); await wait(900);

// Missão de hoje
await page.getByTestId("missao-hoje").click(); await wait(900);
const total = +((await page.getByTestId("contador").innerText()).split("/")[1]);
check(total === 10, "Missão de hoje tem 10 questões (" + total + ")");
let ids = null;
for (let i = 0; i < total; i++) {
  const letra = ids ? GAB.get(ids[i]) ?? "A" : "A";
  await page.getByRole("button", { name: "Alternativa " + letra, exact: true }).click(); await wait(350);
  if (i === 2) await page.screenshot({ path: "/tmp/prints/engaj_combo.png" }).catch(() => {});
  await page.getByText(/Próxima questão|Ver resultado/).click(); await wait(300);
  if (!ids) ids = await page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.endsWith("-quiz-v1")); return k ? JSON.parse(localStorage.getItem(k)).ids : null; });
}
await wait(600);
const toasts = await page.evaluate(() => window.__toasts);
check(ids && ids.includes(rev.id), "missão inclui o erro que venceu hoje");
check(toasts.some((t) => t.startsWith("toast-combo:3 seguidas")), "toast de combo aos 3 acertos");
check(toasts.some((t) => t.startsWith("toast-recorde")), "Novo recorde celebrado");
check(toasts.some((t) => t.startsWith("toast-superado")), "toast de erro superado");
check(await page.getByTestId("missao-concluida").isVisible(), "celebração de Missão concluída");
await page.screenshot({ path: "/tmp/prints/engaj_missao.png" }).catch(() => {});
e = await ex();
check(e.superados === 2, "contador de superados = 2 (" + e.superados + ")");
check(e.recordes.combo >= 9, "recorde de combo atualizado (" + e.recordes.combo + ")");
check(e.missoesFeitas === 1 && e.liberados.includes("bone"), "missão conta e libera o boné");
await page.getByRole("button", { name: "Início" }).click(); await wait(600);
check((await page.getByTestId("missao-hoje").getAttribute("data-feita")) === "sim", "home: Missão de hoje feita");
check((await page.getByTestId("contador-superados").innerText()).includes("2"), "home mostra 2 superados");
const st = await page.evaluate((id) => JSON.parse(localStorage.getItem("tigrao-enem-fisica-v1")).review[id], rev.id);
check(st && st.box === 1, "erro superado reagenda para 1 dia (box 1)");

// armário
await page.getByTestId("abrir-armario").click(); await wait(500);
check(await page.getByTestId("acess-coroa").isDisabled(), "coroa ainda bloqueada");
await page.getByTestId("acess-bone").click(); await wait(200);
check((await page.getByTestId("acess-bone").getAttribute("aria-pressed")) === "true", "boné equipado");
await page.screenshot({ path: "/tmp/prints/engaj_armario.png" }).catch(() => {});
await page.getByRole("button", { name: /Voltar|Início/ }).first().click(); await wait(500);
check((await page.getByTestId("acessorio").first().innerText()).includes("🧢"), "mascote da home usa o boné");
await page.reload(); await wait(900);
check((await page.getByTestId("acessorio").first().innerText()).includes("🧢"), "boné persiste após recarregar");

// conquistas: faixas de erros superados
await page.getByText(/Conquistas/).first().click(); await wait(500);
check((await page.getByTestId("erros-superados").innerText()).includes("Erros superados: 2"), "Conquistas mostra erros superados");

// som continua alternando
await page.goto(URL0); await wait(800);
const b = page.getByTestId("botao-som").first(); const a0 = await b.getAttribute("aria-pressed");
await b.click(); await wait(200);
check((await b.getAttribute("aria-pressed")) !== a0, "botão de som alterna");
check(erros.length === 0, "sem erros de página " + erros.join(" | "));
await browser.close(); server.httpServer.close();

// Testa ajustes da avaliação: progresso global, erro fantasma, sair/pausar simulado, letras visíveis, selo da figura.
import { chromium } from "playwright-core";
import { preview } from "vite";
const PORT = 4195;
const server = await preview({ root: new URL("..", import.meta.url).pathname, preview: { port: PORT, host: "127.0.0.1" } });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pt-BR" });
const page = await ctx.newPage();
const erros = []; page.on("pageerror", (e) => erros.push(String(e)));
const wait = (ms) => page.waitForTimeout(ms);
const check = (c, m) => { console.log((c ? "OK   " : "FALHA") + " " + m); if (!c) process.exitCode = 1; };
const URL0 = `http://127.0.0.1:${PORT}/`;
const num = async (id) => +((await page.getByTestId(id).first().innerText()).match(/\d+/)?.[0] ?? -1);
const trocar = async (m) => { await page.getByTestId("trocar-materia").click(); await wait(400); await page.getByTestId("materia-" + m).click(); await wait(1200); };
const sairQuiz = async () => { await page.getByRole("button", { name: "Sair" }).click(); await wait(200); const d = page.getByRole("dialog"); if (await d.count()) await d.getByRole("button", { name: /^(Sair|Desistir)$/ }).click(); await wait(400); if (await page.getByRole("button", { name: "Início" }).count()) await page.getByRole("button", { name: "Início" }).click(); await wait(300); };

// 1) migração: Física 100 XP streak 4 hoje; Biologia 50 XP streak antigo
await page.goto(URL0); await wait(400);
await page.evaluate(() => {
  localStorage.clear();
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toLocaleDateString("sv-SE"); };
  const base = (xp, c, ld, cnt) => ({ xp, answers: {}, streak: { count: c, best: c, lastDate: ld }, daily: { date: d(0), count: cnt, goalPaid: false }, badges: [], simulados: [], review: {}, recent: [] });
  localStorage.setItem("tigrao-enem-fisica-v1", JSON.stringify(base(100, 4, d(0), 3)));
  localStorage.setItem("tigrao-enem-biologia-v1", JSON.stringify(base(50, 1, d(2), 2)));
  localStorage.setItem("tigrao-enem-materia", "fisica");
});
await page.goto(URL0); await wait(1200);
check(await num("xp-total") === 150, "XP total migrado = soma das matérias (150)");
check(await num("streak") === 4, "sequência global migrada = 4");
const g = await page.evaluate(() => JSON.parse(localStorage.getItem("tigrao-enem-global-v1")));
check(g && g.xp === 150 && g.streak.count === 4 && g.daily.count === 5, "registro global criado (xp 150, streak 4, meta do dia 5)");
check(await page.evaluate(() => JSON.parse(localStorage.getItem("tigrao-enem-fisica-v1")).xp) === 100, "progresso de Física preservado");
await trocar("biologia");
check(await num("xp-total") === 150 && await num("streak") === 4, "Biologia mostra XP total 150 e sequência 4 (globais)");
check((await page.getByTestId("xp-materia").innerText()).includes("50"), "XP da matéria rotulado (50 em Biologia)");

// 2) responde em Química e volta: total sobe, sequência mantida
await trocar("quimica");
await page.getByText(/Mistão/).first().click(); await wait(600);
await page.getByRole("button", { name: "Alternativa A", exact: true }).click(); await wait(300);
const txt = await page.getByRole("button", { name: "Alternativa A", exact: true }).innerText().catch(() => "");
const letrasOk = await page.evaluate(() => ["A","B","C","D","E"].every((l) => [...document.querySelectorAll("button")].some((b) => b.getAttribute("aria-label")?.startsWith("Alternativa " + l) && b.innerText.trim().startsWith(l))));
check(letrasOk, "letras A–E continuam visíveis após responder " + JSON.stringify(txt.slice(0, 3)));
check((await page.getByTestId("marca-certa").count()) === 1, "marca ✓ na alternativa certa");
await page.getByText(/Próxima questão|Ver resultado/).click(); await wait(300);
await sairQuiz();
const tot = await num("xp-total");
await trocar("fisica");
check(await num("xp-total") === tot && tot >= 150, `XP total igual ao trocar de matéria (${tot})`);
check(await num("streak") === 4, "sequência continua 4 em Física");

// 3) erro fantasma: storage limpo, erra em Física e Natureza, Biologia sem erros
await page.evaluate(() => { localStorage.clear(); localStorage.setItem("tigrao-enem-materia", "fisica"); });
await page.goto(URL0); await wait(1000);
for (const m of ["fisica", "natureza"]) {
  if (m !== "fisica") await trocar(m);
  await page.getByText(/Mistão/).first().click(); await wait(600);
  for (let k = 0; k < 3; k++) { await page.getByRole("button", { name: "Alternativa A", exact: true }).click(); await wait(200); await page.getByText(/Próxima questão|Ver resultado/).click(); await wait(300); }
  await sairQuiz();
}
await trocar("biologia");
check((await page.getByText(/pra revisar\. O Treino/).count()) === 0, "Biologia não mostra erros fantasmas");

// 4) simulado: X pede confirmação e permite pausar/retomar
const sim = page.getByText(/^Simulado (ENEM|Ciências da Natureza)$/).first();
await sim.click(); await wait(1200);
await page.getByRole("button", { name: "Alternativa B", exact: true }).click(); await wait(200);
await page.getByRole("button", { name: "Sair" }).click(); await wait(300);
const dlg = page.getByRole("dialog");
check((await dlg.innerText()).includes("Sair do simulado?"), "X no simulado abre confirmação");
await page.screenshot({ path: "/tmp/prints/ajustes_sair_simulado.png" });
await dlg.getByRole("button", { name: "Continuar prova" }).click(); await wait(200);
check(await page.getByTestId("contador").isVisible(), "Continuar prova mantém o simulado");
await page.getByRole("button", { name: "Sair" }).click(); await wait(300);
await page.getByTestId("confirmar-extra").click(); await wait(600);
check(await page.getByTestId("retomar-quiz").isVisible(), "Pausar → home oferece retomar");
await page.getByRole("button", { name: "Retomar" }).click(); await wait(800);
check((await page.getByTestId("contador").innerText()).startsWith("1/") || (await page.getByTestId("contador").innerText()).startsWith("2/"), "simulado retomado (" + await page.getByTestId("contador").innerText() + ")");

// 5) selo "toque pra ampliar" não sobrepõe a imagem (Matemática, primeiras figuras)
await page.goto(URL0); await wait(800);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem("tigrao-enem-materia", "matematica"); }); await page.goto(URL0); await wait(1000);
await page.getByText(/Mistão/).first().click(); await wait(600);
let vistos = 0;
for (let k = 0; k < 15 && vistos < 4; k++) {
  for (const f of await page.getByTestId("figura").all()) {
    const [a, b] = [await f.locator("img").boundingBox(), await f.getByTestId("selo-ampliar").boundingBox()];
    if (a && b) { vistos++; check(b.y >= a.y + a.height - 1, "selo abaixo da figura, sem sobrepor"); }
  }
  await page.getByRole("button", { name: "Alternativa A", exact: true }).click(); await wait(150);
  await page.getByText(/Próxima questão|Ver resultado/).click(); await wait(300);
}
check(vistos > 0, `figuras verificadas: ${vistos}`);
check(erros.length === 0, "sem erros de página " + erros.join(" | "));
await browser.close(); server.httpServer.close();

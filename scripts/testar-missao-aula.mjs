import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = process.env.TIGRAO_TEST_URL || "http://127.0.0.1:8175/";
const browser = await chromium.launch({ executablePath: process.env.TIGRAO_CHROMIUM, args: ["--no-sandbox"] });
const q104 = "ENEM-CN-2026-REG-D2-C7-Q104";
const q113 = "ENEM-CN-2026-REG-D2-C7-Q113";
const q46 = "ENEM-CN-2014-REG-D1-C1-Q46";
const ant = "tigrao-enem-fisica-quiz-v1";
const errors = [];
try {
  const prof = await browser.newPage({ viewport: { width: 360, height: 820 } });
  prof.on("pageerror", (e) => errors.push(e.message));
  await prof.goto(url);
  await prof.getByTestId("materia-fisica").click();
  await prof.evaluate(({ ant, q46, q104 }) => {
    localStorage.setItem(ant, JSON.stringify({ v: 1, materia: "fisica", mode: "pratica", topic: null, ids: [q46, q104], revisao: [], respostas: ["A"], nDicas: 0, xp: 10, inicio: Date.now(), salvo: Date.now() }));
  }, { ant, q46, q104 });
  const saved = await prof.evaluate((key) => localStorage.getItem(key), ant);
  await prof.reload();
  const ano = prof.getByTestId("treino-enem-2026");
  assert.match(await ano.innerText(), /0 de 16 respondidas/);
  await ano.click();
  assert.match(await prof.getByTestId("fonte-questao").innerText(), /2026/);
  assert.equal(await prof.getByTestId("contador").innerText(), "1/10");
  await prof.getByRole("button", { name: "Alternativa A", exact: true }).click();
  await prof.getByRole("button", { name: "Sair", exact: true }).click();
  await prof.getByRole("button", { name: "Pausar e retomar depois", exact: true }).click();
  assert.match(await ano.innerText(), /Retomar ENEM 2026.*1 de 16 respondidas/s);
  await ano.click();
  assert.equal(await prof.getByTestId("contador").innerText(), "2/10");
  assert.match(await prof.getByTestId("fonte-questao").innerText(), /2026/);
  await prof.getByRole("button", { name: "Sair", exact: true }).click();
  await prof.getByRole("button", { name: "Pausar e retomar depois", exact: true }).click();
  assert.equal(await prof.evaluate((key) => localStorage.getItem(key), ant), saved);

  await prof.getByTestId("abrir-missao-aula").click();
  assert.equal(await prof.getByLabel("Link da missão").count(), 0);
  await prof.getByRole("textbox", { name: "Buscar por número, tema ou palavra" }).fill("questão 104");
  await prof.getByRole("checkbox", { name: /questão 104/ }).check();
  assert.match(await prof.getByTestId("aula-total").innerText(), /1 de 5/);
  assert.equal(await prof.getByLabel("Link da missão").count(), 0);
  await prof.getByTestId("roteiro-ondas").click();
  const href = await prof.getByLabel("Link da missão").inputValue();
  const params = new URLSearchParams(new URL(href).hash.slice(1));
  assert.deepEqual(params.getAll("q"), [q104, q113, q46]);
  assert.equal(params.get("materia"), "fisica");
  await prof.getByRole("textbox", { name: "Buscar por número, tema ou palavra" }).fill("");
  const boxes = prof.getByRole("checkbox").filter({ hasNotText: "NÃO EXISTE" });
  const list = await boxes.all();
  let n = 3;
  for (const box of list) {
    if (n >= 5) break;
    if (!await box.isChecked()) { await box.check(); n++; }
  }
  assert.match(await prof.getByTestId("aula-total").innerText(), /5 de 5/);
  assert(await prof.locator('input[type="checkbox"]:not(:checked)').first().isDisabled());

  const aluno = await browser.newPage({ viewport: { width: 360, height: 820 } });
  aluno.on("pageerror", (e) => errors.push(e.message));
  await aluno.goto(href);
  assert.equal(await aluno.getByRole("link", { name: /Maçã Arretada/ }).getAttribute("href"), "https://www.youtube.com/shorts/L62dVq-U1JI");
  await aluno.getByTestId("iniciar-aula").click();
  assert.match(await aluno.getByTestId("fonte-questao").innerText(), /questão 104/);
  await aluno.getByRole("button", { name: /Pedir uma Dica do Tigrão/ }).click();
  assert.match(await aluno.getByTestId("dicas").innerText(), /trecho que vibra ficou menor/);
  assert.doesNotMatch(await aluno.getByTestId("dicas").innerText(), /880/);
  await aluno.getByRole("button", { name: "Alternativa D", exact: true }).click();
  await aluno.getByTestId("marca-certa").waitFor();
  await aluno.getByRole("button", { name: "Sair", exact: true }).click();
  await aluno.getByRole("button", { name: "Pausar e retomar depois", exact: true }).click();
  await aluno.reload();
  assert.equal(await aluno.getByTestId("iniciar-aula").innerText(), "Retomar missão da aula");
  await aluno.getByTestId("iniciar-aula").click();
  assert.match(await aluno.getByTestId("fonte-questao").innerText(), /questão 113/);
  const bad = new URL(href); bad.hash = "#aula=1&materia=fisica&q=AAAAAAAA&q=BBBBBBBB&q=CCCCCCCC";
  await aluno.goto(bad.href);
  assert.match(await aluno.getByRole("alert").innerText(), /não está disponível/);
  assert.equal(await aluno.getByTestId("iniciar-aula").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASSOU: filtro 2026, progresso, pausa isolada, 3–5 questões, link em outra sessão, dicas e rejeição de IDs inválidos.");
} finally {
  await browser.close();
}

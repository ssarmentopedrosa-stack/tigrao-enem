import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = process.env.TIGRAO_TEST_URL || "http://127.0.0.1:8175/";
const browser = await chromium.launch({ executablePath: process.env.TIGRAO_CHROMIUM, args: ["--no-sandbox"] });
const hash = "#aula=1&materia=fisica&q=ENEM-CN-2026-REG-D2-C7-Q104&q=ENEM-CN-2026-REG-D2-C7-Q113&q=ENEM-CN-2014-REG-D1-C1-Q46";
const errors = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 790 }, reducedMotion: "reduce", colorScheme: "dark" });
  p.on("pageerror", e => errors.push(e.message));
  await p.goto(url + hash);
  await p.getByTestId("iniciar-aula").click();
  const guia = p.getByTestId("guia-tigrao");
  const conselho = guia.getByRole("button");
  assert.equal(await conselho.getAttribute("aria-expanded"), "false");
  await conselho.press("Enter");
  assert.equal(await conselho.getAttribute("aria-expanded"), "true");
  assert.match(await guia.innerText(), /Começa pela última pergunta|Primeiro, acha/);
  assert.equal(await guia.locator("img").evaluate(img => getComputedStyle(img).animationName), "none");
  assert.ok(await guia.locator("img").evaluate(img => img.complete && img.naturalWidth > 0));
  assert.equal(await p.getByTestId("dicas").getByRole("button").count(), 1);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth === window.innerWidth));
  if (process.env.TIGRAO_PREVIA) await guia.screenshot({ path: process.env.TIGRAO_PREVIA });
  await button(p, "Alternativa A").click();
  await p.getByTestId("marca-errada").waitFor();
  assert.match(await p.getByTestId("fala-tigrao").innerText(), /Tigrão:/);
  await button(p, "Rever comigo").click();
  assert.equal(await p.locator(":focus").getAttribute("aria-label"), "Resolução da questão");
  await button(p, "Próxima questão").click();
  assert.equal(await conselho.getAttribute("aria-expanded"), "false");
  await button(p, "Alternativa A").click();
  await button(p, "Próxima questão").click();
  await button(p, "Alternativa A").click();
  await button(p, "Ver resultado").click();
  await p.getByTestId("tigrao-missao-final").waitFor();
  await p.getByTestId("tigrao-revisar-primeira").click();
  assert.equal(await p.locator(":focus").getAttribute("aria-expanded"), "true");
  assert.match(await p.locator(":focus").innerText(), /Q104/);

  const sim = await browser.newPage();
  sim.on("pageerror", e => errors.push(e.message));
  await sim.goto(url);
  await sim.getByTestId("materia-fisica").click();
  await sim.getByRole("button", { name: /Mini-simulado/ }).click();
  assert.equal(await sim.getByTestId("guia-tigrao").count(), 0);
  await button(sim, "Alternativa A").click();
  assert.equal(await sim.getByTestId("reacao-tigrao").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASSOU: ajuda por teclado em 320 px, redução de movimento, erro, revisão com foco, missão completa e simulado sem ajuda.");
} finally {
  await browser.close();
}

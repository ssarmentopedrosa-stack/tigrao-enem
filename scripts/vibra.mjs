// Testa o lembrete diário da web (.ics para o calendário) e respostas táteis (acerto/combos/comemorações; nada no erro; respeita a chave).
import { chromium } from "playwright-core";
import { preview, createServer } from "vite";
import { readFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const check = (c, m) => { console.log((c ? "OK   " : "FALHA") + " " + m); if (!c) process.exitCode = 1; };

// ---------- 1) arquivo .ics do lembrete (função pura) ----------
const vs = await createServer({ root, server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
const C = await vs.ssrLoadModule("/src/calendario.ts");
check(C.LEMBRETE_PADRAO.ligado === false && C.LEMBRETE_PADRAO.hora === "19:00", "padrão: desligado, 19:00");
let ics = C.gerarIcs("19:00", new Date(2026, 9, 24, 9, 0));
check(ics.includes("DTSTART:20261024T190000") && ics.includes("RRULE:FREQ=DAILY"), "evento diário começando hoje às 19:00");
check(ics.includes("BEGIN:VALARM") && ics.includes("TRIGGER:PT0M"), "com alerta na hora");
check(ics.split("\r\n").length > 10 && ics.startsWith("BEGIN:VCALENDAR") && ics.trimEnd().endsWith("END:VCALENDAR"), "formato iCalendar (CRLF)");
ics = C.gerarIcs("07:30", new Date(2026, 9, 31, 22, 0));
check(ics.includes("DTSTART:20261101T073000") && ics.includes("DTEND:20261101T074500"), "hora já passou: começa amanhã (vira o mês)");
check(!/perd|decepcion|vergonha|culpa/i.test(ics), "texto sem culpa");
await vs.close();

// ---------- 2) navegador ----------
const BANCO = JSON.parse(readFileSync(root + "src/questoes.json", "utf8"));
const GAB = new Map((Array.isArray(BANCO) ? BANCO : BANCO.questions).map((q) => [q.id, q.answer]));
const PORT = 4197;
const server = await preview({ root, preview: { port: PORT, host: "127.0.0.1" } });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "pt-BR" });
await ctx.addInitScript(() => { window.__vib = []; Object.defineProperty(navigator, "vibrate", { value: (x) => { window.__vib.push(x); return true; }, configurable: true }); });
const page = await ctx.newPage();
const erros = []; page.on("pageerror", (e) => erros.push(String(e)));
const wait = (ms) => page.waitForTimeout(ms);
const URL0 = `http://127.0.0.1:${PORT}/`;
await page.goto(URL0); await wait(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem("tigrao-enem-materia", "fisica"); });
await page.goto(URL0); await wait(1000);

await page.getByRole("button", { name: "Ajustes" }).first().click(); await wait(500);
check(await page.getByTestId("ajustes-som").isVisible(), "Ajustes abre");
check(await page.getByTestId("ajustes-lembrete").isVisible(), "Ajustes mostra Lembrete diário");
check((await page.getByTestId("chave-lembrete").getAttribute("aria-checked")) === "false" && await page.getByTestId("baixar-ics").count() === 0, "lembrete desligado por padrão");
await page.getByTestId("chave-lembrete").click(); await wait(200);
await page.getByTestId("hora-lembrete").fill("20:15"); await wait(100);
const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("baixar-ics").click()]);
const txt = readFileSync(await dl.path(), "utf8");
check(dl.suggestedFilename() === "lembrete-tigrao-enem.ics" && /DTSTART:\d{8}T201500/.test(txt), "baixa .ics diário às 20:15");
await page.reload(); await wait(800);
check(await page.evaluate(() => JSON.parse(localStorage.getItem("tigrao-enem-lembrete")).hora) === "20:15", "horário salvo no aparelho");
await page.getByRole("button", { name: "Ajustes" }).first().click(); await wait(400);
check((await page.getByTestId("chave-vibrar").getAttribute("aria-checked")) === "true", "vibração ligada por padrão");
await page.goto(URL0); await wait(900);

// Missão: erra a 1ª, acerta o resto → acerto, combo (3), comboForte (5), celebra (missão); nada no erro
await page.getByTestId("missao-hoje").click(); await wait(900);
const total = +((await page.getByTestId("contador").innerText()).split("/")[1]);
let ids = null;
for (let i = 0; i < total; i++) {
  const letra = ids ? GAB.get(ids[i]) ?? "A" : "A";
  await page.getByRole("button", { name: "Alternativa " + letra, exact: true }).click(); await wait(300);
  if (!ids) {
    ids = await page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.endsWith("-quiz-v1")); return k ? JSON.parse(localStorage.getItem(k)).ids : null; });
    const h = (await page.evaluate(() => window.__tigraoHap)) ?? [];
    if (GAB.get(ids?.[0]) !== "A") check(h.length === 0, "erro: nenhuma vibração"); else check(h[0] === "acerto", "1ª certa: toque leve");
  }
  await page.getByText(/Próxima questão|Ver resultado/).click(); await wait(250);
}
await wait(500);
const hap = (await page.evaluate(() => window.__tigraoHap)) ?? [];
check(hap.includes("acerto"), "acerto: toque leve");
check(hap.includes("combo"), "3 seguidas: padrão de combo");
check(hap.includes("comboForte") || hap.filter((h) => h === "celebra").length > 1, "5 seguidas: padrão forte (ou comemoração de domínio no mesmo acerto) " + hap.join(","));
check(hap.at(-1) === "celebra", "Missão concluída: comemoração tátil");
check(!hap.includes("erro"), "nunca vibra no erro");
check((await page.evaluate(() => window.__vib)).length === hap.filter((h) => h !== "erro").length, "web usa navigator.vibrate");

// desligar a chave → silêncio tátil
await page.getByRole("button", { name: "Início" }).click(); await wait(500);
await page.getByRole("button", { name: "Ajustes" }).first().click(); await wait(400);
await page.getByTestId("chave-vibrar").click(); await wait(200);
const antes = (await page.evaluate(() => window.__vib)).length;
await page.goto(URL0); await wait(900);
await page.getByTestId("missao-hoje").click(); await wait(900);
for (let i = 0; i < 3; i++) {
  const id = await page.evaluate((i) => { const k = Object.keys(localStorage).find((k) => k.endsWith("-quiz-v1")); return k ? JSON.parse(localStorage.getItem(k)).ids[i] : null; }, i);
  await page.getByRole("button", { name: "Alternativa " + (GAB.get(id) ?? "A"), exact: true }).click(); await wait(250);
  await page.getByText(/Próxima questão|Ver resultado/).click(); await wait(200);
}
check(((await page.evaluate(() => window.__tigraoHap)) ?? []).length === 0 && (await page.evaluate(() => window.__vib)).length === 0 && antes >= 0, "chave desligada: sem vibração");
check(erros.length === 0, "sem erros de JS " + erros.join(" | "));
await browser.close(); server.httpServer.close();

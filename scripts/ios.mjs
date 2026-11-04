// Teste "cara de iPhone": viewport 390x844, UA do Safari no iPhone. Prints em prints/ios/.
import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
const PORT = 4193;
const OUT = new URL("../prints/ios/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const UA_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const UA_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const server = await preview({ root: new URL("..", import.meta.url).pathname, preview: { port: PORT, host: "127.0.0.1" } });
const url = `http://127.0.0.1:${PORT}/`;
let falhas = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALHA ") + m); if (!c) falhas++; };
const motor = process.argv.includes("--webkit") ? "webkit" : "chrome";
const browser = motor === "webkit" ? await webkit.launch() : await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = (ua, extra = {}) => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: motor !== "webkit" ? true : undefined, hasTouch: true, userAgent: ua, ...extra });
const sufixo = motor === "webkit" ? "-webkit" : "";
{
  const c = await ctx(UA_SAFARI); const p = await c.newPage(); const erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(url); await p.waitForSelector('[data-testid="materia-fisica"]');
  ok(await p.getByTestId("dica-iphone").isVisible(), "iPhone Safari: dica de instalação aparece");
  await p.screenshot({ path: OUT + `01-dica-instalacao${sufixo}.png` });
  const man = await p.evaluate(async () => { const l = document.querySelector('link[rel="manifest"]'); return l ? (await fetch(l.href)).json() : null; });
  ok(man && man.display === "standalone" && man.start_url === "./" && man.icons.some((i) => i.purpose === "maskable"), "manifest completo");
  ok(await p.evaluate(async () => (await fetch(document.querySelector('link[rel="apple-touch-icon"]').href)).ok), "apple-touch-icon carrega");
  await p.getByTestId("dica-fechar").click();
  ok(!(await p.getByTestId("dica-iphone").count()), "dica some ao dispensar");
  await p.reload(); await p.waitForSelector('[data-testid="materia-fisica"]');
  ok(!(await p.getByTestId("dica-iphone").count()), "dica não volta depois de dispensada");
  await p.screenshot({ path: OUT + `02-tela-inicial${sufixo}.png` });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390), "sem rolagem horizontal");
  await p.getByTestId("materia-fisica").click();
  await p.waitForSelector('[data-testid="trocar-materia"]');
  await p.screenshot({ path: OUT + `03-home-materia${sufixo}.png` });
  await p.getByTestId("treino-rapido").click().catch(() => {});
  await p.waitForSelector('[data-testid="alternativas"]', { timeout: 10000 }).catch(() => {});
  ok(await p.getByTestId("alternativas").count() > 0, "abre uma questão");
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + `04-questao${sufixo}.png` });
  if (motor === "chrome") {
    const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
    ok(sw, "service worker ativo");
    await p.waitForTimeout(1500);
    await c.setOffline(true); await p.reload(); 
    ok(await p.locator("#root *").count() > 0 && await p.getByTestId("trocar-materia").isVisible().catch(() => false), "abre offline (precache)");
    await c.setOffline(false);
  }
  ok(!erros.length, "sem erros de página " + erros.join(" | "));
  await c.close();
}
for (const [nome, ua, extra] of [["Android", UA_ANDROID], ["desktop", undefined, { isMobile: false, hasTouch: false, viewport: { width: 1280, height: 800 } }]]) {
  const c = await ctx(ua, extra ?? {}); const p = await c.newPage();
  await p.goto(url); await p.waitForSelector('[data-testid="materia-fisica"]');
  ok(!(await p.getByTestId("dica-iphone").count()), `${nome}: sem dica`);
  await c.close();
}
{ // app já instalado (standalone)
  const c = await ctx(UA_SAFARI); await c.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
  const p = await c.newPage(); await p.goto(url); await p.waitForSelector('[data-testid="materia-fisica"]');
  ok(!(await p.getByTestId("dica-iphone").count()), "app instalado (standalone): sem dica");
  await c.close();
}
{ // Chrome do iPhone (não instala por Compartilhar do Safari)
  const c = await ctx(UA_SAFARI.replace("Version/18.0", "CriOS/130.0")); const p = await c.newPage(); await p.goto(url); await p.waitForSelector('[data-testid="materia-fisica"]');
  ok(!(await p.getByTestId("dica-iphone").count()), "Chrome no iPhone: sem dica de Safari");
  await c.close();
}
await browser.close(); server.httpServer.close();
console.log(falhas ? `${falhas} falha(s)` : "tudo certo"); process.exit(falhas ? 1 : 0);

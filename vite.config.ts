import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

/** Gera dist/sw.js com a lista de arquivos do build (precache offline). Vídeos, figuras das questões e .woff (há .woff2) ficam de fora: entram no cache quando abertos. */
function serviceWorker(): Plugin {
  return {
    name: "tigrao-sw",
    apply: "build",
    closeBundle() {
      const dist = join(process.cwd(), "dist");
      const arquivos: string[] = [];
      const andar = (d: string) => {
        for (const f of readdirSync(d)) {
          const p = join(d, f);
          if (statSync(p).isDirectory()) andar(p);
          else arquivos.push(relative(dist, p).split("\\").join("/"));
        }
      };
      andar(dist);
      const lista = arquivos.filter((f) => f !== "sw.js" && !/\.(mp4|webm|map|woff)$/.test(f) && !f.startsWith("figuras/") && f !== "privacidade.html");
      const h = createHash("sha256");
      for (const f of lista.sort()) h.update(f).update(readFileSync(join(dist, f)));
      const versao = h.digest("hex").slice(0, 12);
      const modelo = readFileSync(join(process.cwd(), "src/sw-modelo.js"), "utf8");
      writeFileSync(join(dist, "sw.js"), modelo.replace("__VERSAO__", versao).replace("__ARQUIVOS__", JSON.stringify(["./", ...lista.map((f) => "./" + f)])));
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), serviceWorker()],
});

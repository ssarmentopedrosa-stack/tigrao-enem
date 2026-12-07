import { useSyncExternalStore } from "react";

export type Tema = "claro" | "escuro" | "sistema";
const chave = "tigrao-enem-tema-v1";
const sistema = window.matchMedia("(prefers-color-scheme: dark)");
const ouvintes = new Set<() => void>();

function validar(valor: string | null): Tema {
  return valor === "escuro" || valor === "claro" ? valor : "sistema";
}

let tema: Tema = "sistema";
try { tema = validar(localStorage.getItem(chave)); } catch { /* armazenamento indisponível */ }

function aplicar() {
  const escuro = tema === "escuro" || (tema === "sistema" && sistema.matches);
  document.documentElement.dataset.tema = escuro ? "escuro" : "claro";
}

function avisar() {
  aplicar();
  ouvintes.forEach((fn) => fn());
}

export function definirTema(valor: Tema) {
  tema = valor;
  try { localStorage.setItem(chave, valor); } catch { /* mantém a preferência nesta página */ }
  avisar();
}

function assinar(fn: () => void) {
  ouvintes.add(fn);
  return () => { ouvintes.delete(fn); };
}

export function useTema(): Tema {
  return useSyncExternalStore(assinar, () => tema);
}

aplicar();
sistema.addEventListener("change", aplicar);
window.addEventListener("storage", (e) => {
  if (e.key === chave || e.key === null) {
    tema = validar(e.key === chave ? e.newValue : null);
    avisar();
  }
});

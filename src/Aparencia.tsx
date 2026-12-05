import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const CHAVE = "tigrao-enem:tema";
const EVENTO = "tigrao-enem:tema-alterado";

function temaEscuro() {
  return document.documentElement.dataset.tema === "escuro";
}

function aplicarTema(escuro: boolean) {
  document.documentElement.dataset.tema = escuro ? "escuro" : "claro";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", escuro ? "#101725" : "#13294b");
}

function mudarTema(escuro: boolean) {
  aplicarTema(escuro);
  try { localStorage.setItem(CHAVE, escuro ? "escuro" : "claro"); } catch { /* Funciona na sessão sem armazenamento. */ }
  window.dispatchEvent(new Event(EVENTO));
}

export function acompanharTema() {
  function sincronizar(evento: StorageEvent) {
    if (evento.storageArea !== localStorage || evento.key !== CHAVE && evento.key !== null) return;
    aplicarTema(evento.newValue === "escuro");
    window.dispatchEvent(new Event(EVENTO));
  }
  window.addEventListener("storage", sincronizar);
  return () => window.removeEventListener("storage", sincronizar);
}

function acompanharEscolha(notificar: () => void) {
  window.addEventListener(EVENTO, notificar);
  return () => window.removeEventListener(EVENTO, notificar);
}

export default function Aparencia({ compacto = false }: { compacto?: boolean }) {
  const escuro = useSyncExternalStore(acompanharEscolha, temaEscuro);
  const Icone = escuro ? Moon : Sun;
  return (
    <section aria-label="Aparência" className={`flex items-center gap-3 bg-papel shadow-sm ring-1 ring-borda ${compacto ? "mt-3 rounded-2xl px-3 py-1" : "rounded-3xl p-4"}`}>
      <Icone aria-hidden="true" className="h-5 w-5 shrink-0 text-azul" />
      <div className="min-w-0 flex-1">
        {!compacto && <h2 className="font-titulo text-lg font-extrabold text-noite">Aparência</h2>}
        <p className="text-sm font-bold">Tema escuro</p>
      </div>
      <button type="button" role="switch" aria-checked={escuro} aria-label="Tema escuro"
        className="grid min-h-11 shrink-0 place-items-center rounded-xl px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
        onClick={() => mudarTema(!escuro)}>
        <span aria-hidden="true" className={`relative block h-7 w-12 rounded-full ring-1 ring-inset ${escuro ? "bg-azul ring-azul" : "bg-desligado ring-borda"}`}>
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow motion-safe:transition-[left] ${escuro ? "left-[1.375rem]" : "left-0.5"}`} />
        </span>
      </button>
    </section>
  );
}

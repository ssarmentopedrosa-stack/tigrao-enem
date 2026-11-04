import { useState } from "react";

const CHAVE = "tigrao-enem-dica-iphone";

/** iPhone/iPad no Safari, fora do app instalado. Não mostra em Android, desktop nem no modo standalone. */
export function deveMostrarDica(nav: Navigator = navigator, win: Window = window): boolean {
  try {
    if (localStorage.getItem(CHAVE)) return false;
  } catch { return false; }
  const ua = nav.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  if (!ios) return false;
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV|Line\//.test(ua);
  const standalone = (nav as Navigator & { standalone?: boolean }).standalone === true || win.matchMedia?.("(display-mode: standalone)").matches;
  return safari && !standalone;
}

export function DicaInstalar() {
  const [ver, setVer] = useState(() => deveMostrarDica());
  if (!ver) return null;
  const fechar = () => {
    try { localStorage.setItem(CHAVE, "1"); } catch { /* ok */ }
    setVer(false);
  };
  return (
    <div data-testid="dica-iphone" role="note"
      className="fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex w-[calc(100%-1.5rem)] max-w-md items-start gap-3 rounded-2xl bg-papel p-3 text-sm text-tinta shadow-xl ring-1 ring-borda">
      <img src="./tigrao/icon-192.png" alt="" className="h-10 w-10 shrink-0 rounded-xl" />
      <p className="flex-1 leading-5">
        <b>Para instalar:</b> toque em <b>Compartilhar</b>{" "}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="inline h-4 w-4 align-[-2px] text-azul" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>{" "}
        e depois em <b>Adicionar à Tela de Início</b>.
      </p>
      <button onClick={fechar} aria-label="Dispensar dica" data-testid="dica-fechar" className="-m-1 rounded-full px-2 py-1 text-lg font-bold text-tinta/60">×</button>
    </div>
  );
}

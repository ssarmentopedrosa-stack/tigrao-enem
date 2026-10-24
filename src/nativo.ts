// Integração com o app Android (Capacitor). Na web não faz nada.
import { Capacitor } from "@capacitor/core";

/** Botão voltar do Android: fecha janelas abertas e volta de tela em vez de sair do app. */
export function voltarAndroid(): "fechou" | "voltou" | "sair" {
  const q = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
  const dlg = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].pop();
  if (dlg) {
    const b = q<HTMLButtonElement>('[aria-label="Fechar"], [data-voltar], button', dlg);
    b?.click();
    return "fechou";
  }
  const btn = q<HTMLButtonElement>('button[aria-label="Voltar"]') ?? q<HTMLButtonElement>('button[aria-label="Sair"]')
    ?? [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === "Início") ?? null;
  if (btn) { btn.click(); return "voltou"; }
  const trocar = q<HTMLButtonElement>('[data-testid="trocar-materia"]');
  if (trocar) { trocar.click(); return "voltou"; }
  return "sair";
}

export async function instalarNativo() {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add("nativo");
  const [{ App }, { StatusBar, Style }, { SplashScreen }] = await Promise.all([import("@capacitor/app"), import("@capacitor/status-bar"), import("@capacitor/splash-screen")]);
  try { await StatusBar.setOverlaysWebView({ overlay: false }); await StatusBar.setBackgroundColor({ color: "#13294b" }); await StatusBar.setStyle({ style: Style.Dark }); } catch { /* ok */ }
  App.addListener("backButton", () => { if (voltarAndroid() === "sair") App.minimizeApp(); });
  setTimeout(() => SplashScreen.hide(), 300);
}

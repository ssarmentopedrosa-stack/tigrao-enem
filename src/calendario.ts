/**
 * Lembrete diário na web: sem servidor de push, o navegador não consegue disparar notificação todo dia com o site fechado.
 * Então geramos um evento .ics que se repete todo dia, com alarme, para a pessoa adicionar ao calendário do celular.
 * Nada sai do aparelho: o arquivo é criado aqui mesmo.
 */
import { useSyncExternalStore } from "react";

export type LembreteWeb = { ligado: boolean; hora: string };
export const LEMBRETE_KEY = "tigrao-enem-lembrete";
export const LEMBRETE_PADRAO: LembreteWeb = { ligado: false, hora: "19:00" };
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function ler(): LembreteWeb {
  try {
    const o = JSON.parse(localStorage.getItem(LEMBRETE_KEY) ?? "null");
    return { ligado: o?.ligado === true, hora: typeof o?.hora === "string" && HORA.test(o.hora) ? o.hora : LEMBRETE_PADRAO.hora };
  } catch { return { ...LEMBRETE_PADRAO }; }
}
let prefs: LembreteWeb = typeof window === "undefined" ? { ...LEMBRETE_PADRAO } : ler();
const ouvintes = new Set<() => void>();
export function setLembrete(p: Partial<LembreteWeb>) {
  if (p.hora !== undefined && !HORA.test(p.hora)) return;
  prefs = { ...prefs, ...p };
  try { localStorage.setItem(LEMBRETE_KEY, JSON.stringify(prefs)); } catch { /* ok */ }
  ouvintes.forEach((f) => f());
}
export const useLembreteWeb = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => prefs, () => prefs);

const dois = (n: number) => String(n).padStart(2, "0");
/** Evento diário (RRULE:FREQ=DAILY) na hora local escolhida, 15 min, com alarme na hora. Puro e testável. */
export function gerarIcs(hora: string, agora = new Date(), url = "https://tigrao-enem.vercel.app/") {
  const [h, m] = (HORA.test(hora) ? hora : LEMBRETE_PADRAO.hora).split(":").map(Number);
  const ini = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), h, m);
  if (ini.getTime() <= agora.getTime()) ini.setDate(ini.getDate() + 1);
  const fim = new Date(ini.getTime() + 15 * 60_000);
  const loc = (d: Date) => `${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}T${dois(d.getHours())}${dois(d.getMinutes())}00`;
  const utc = agora.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tigrao ENEM//Lembrete//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:tigrao-enem-lembrete-${utc}@tigrao-enem.vercel.app`, `DTSTAMP:${utc}`,
    `DTSTART:${loc(ini)}`, `DTEND:${loc(fim)}`, "RRULE:FREQ=DAILY",
    "SUMMARY:🐯 Tigrão ENEM: bora manter a sequência?",
    "DESCRIPTION:10 questões e pronto! Abra o Tigrão: " + url,
    `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Bora manter a sequência? 10 questões e pronto 🐯", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

export function baixarIcs(hora: string) {
  const blob = new Blob([gerarIcs(hora, new Date(), location.origin + "/")], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "lembrete-tigrao-enem.ics";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

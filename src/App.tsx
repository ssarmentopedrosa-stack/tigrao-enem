import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, BookOpen, Brain, CalendarCheck, Check, ChevronRight, Clock, Download, ExternalLink, Flame, Gauge, Lightbulb, RotateCcw,
  ArrowDown, Bell, CalendarPlus, Pause, Play, Settings, Sparkles, Target, Timer, Trophy, Upload, Vibrate, Volume1, Volume2, VolumeX, X, Zap, ZoomIn,
} from "lucide-react";
import { baixarIcs, setLembrete, useLembreteWeb } from "./calendario";
import { SOM_PADRAO, setModoProva, setSomPrefs, haptico, tocar, useSom, vibracaoSuportada, vibrar, type Som } from "./som";
import { LETTERS, MATERIA, QUESTIONS, TOPICS, dicas, figuraAlt, plural, topicInfo, type Option, type Question } from "./data";
import {
  ALL_BADGES, CHANCE_SURPRESA, DOMINIO, LEVELS, META_DIARIA, NIVEIS_DOMINIO, SIMULADOS, XP, badgeLabel, dominioSub, dominioTema, dueReviews, folgaDisponivel,
  levelOf, xpTotal, load, missoes, nivelDominio, practiceSet, proximoPasso, registerAnswer, registerPomodoro, registerSimulado, POMO_LIMITES, type PomoCfg, reviewSet, save, scheduledReviews, simuladoDisponivel,
  simuladoSet, smartSet, missaoSet, subtemas, temaMaisFraco, topicStats, type Gain, type SimKind, type State,
} from "./game";
import { definirTema, useTema, type Tema } from "./tema";
import MissaoAula, { MissaoAulaIntro } from "./MissaoAula";
import { ANO_TREINO, SLOT_2026, slotDaAula, sortear2026, type LinkAula } from "./aula";
import { dicaFisica2026 } from "./dicas2026";
import { estruturar } from "./resolucao";
import { lerRetomada, limparRetomada, questoesDe, salvarRetomada, type Retomada } from "./retomar";
import { avancar, continuar, iniciarFoco, lerPomo, mmss, pausar, restante, salvarPomo, type Pomo } from "./pomodoro";
import { baixarArquivo, exportCode, importCode } from "./backup";
import {
  ACESSORIOS, NIVEIS_SUPERADO, POS_CLASSE, concluirMissao, equipar, extras, liberar, marcoCombo, registrarRecordes, registrarSuperado, useExtras, type Ctx,
} from "./engaj";

type Mode = "pratica" | "inteligente" | "rapido" | "missao" | "revisao" | "enem2026" | "aula" | SimKind;
const isSim = (m: Mode): m is SimKind => m === "mini" || m === "completo";
type Quiz = { mode: Mode; topic: string | null; questions: Question[]; revisao: string[]; extra?: string; retomada?: Retomada };
type Screen =
  | { name: "home" }
  | { name: "temas" }
  | { name: "montar-aula" }
  | { name: "dominio" }
  | { name: "conquistas" }
  | { name: "ajustes" }
  | { name: "armario" }
  | { name: "descanso" }
  | ({ name: "quiz" } & Quiz)
  | { name: "resultado"; mode: Mode; topic: string | null; sessao?: Quiz; items: Item[]; xp: number; badges: string[]; levelUp: string | null; missoes: string[]; seconds: number; dominioUps: string[]; missaoOk?: boolean };
type Item = { q: Question; chosen: string | null };

const T = "./tigrao/";
const INEP = "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos";
const AVISO = "Questões oficiais do ENEM (Inep). App independente, sem vínculo com o Inep/MEC.";
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const frasesAcerto = () => ["Au-au! Acertou em cheio! 🎉", MATERIA.fraseAcerto, "Tá em órbita, hein? 🚀", "Gabaritou essa! Bora pra próxima!"];
const FRASES_ERRO = ["Opa! Essa pegou… bora entender?", "Errar aqui é treino. Lê a resolução comigo!", "Pegadinha clássica do ENEM. Na prova você acerta!", "Calma! Vou farejar onde foi o deslize."];
const FONTES = ["100%", "112.5%", "125%"];

export default function App({ onTrocar, convite }: { onTrocar?: () => void; convite?: LinkAula }) {
  const [state, setState] = useState<State>(() => load());
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [pendente, setPendente] = useState<Retomada | null>(() => lerRetomada((m) => SIMULADOS[m as SimKind]?.segundos ?? 0));
  useEffect(() => {
    save(state);
  }, [state]);
  useEffect(() => {
    // desktop (≥1024px): letra 15% maior para leitura confortável; celular fica igual
    const mq = window.matchMedia?.("(min-width: 1024px)");
    const aplicar = () => { document.documentElement.style.fontSize = `${parseFloat(FONTES[state.prefs.fonte] ?? "100%") * (mq?.matches ? 1.15 : 1)}%`; };
    aplicar();
    mq?.addEventListener?.("change", aplicar);
    return () => mq?.removeEventListener?.("change", aplicar);
  }, [state.prefs.fonte]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen.name, screen.name === "quiz" ? screen.questions : null]);

  // ---------- Pomodoro (relógio por carimbo de tempo, salvo no aparelho) ----------
  const [pomo, setPomo] = useState<Pomo | null>(() => lerPomo());
  const [agora, setAgora] = useState(() => Date.now());
  const [pomoGanho, setPomoGanho] = useState<Gain | null>(null);
  const pomoRef = useRef(pomo); pomoRef.current = pomo;
  const stateRef = useRef(state); stateRef.current = state;
  useEffect(() => { salvarPomo(pomo); document.body.classList.toggle("com-pomo", !!pomo); }, [pomo]);
  useEffect(() => {
    if (!pomo) return;
    const tick = () => {
      const t = Date.now();
      setAgora(t);
      const cur = pomoRef.current;
      if (!cur) return;
      const r = avancar(cur, t, stateRef.current.prefs.pomo);
      if (!r.mudou) return;
      pomoRef.current = r.p;
      setPomo(r.p);
      if (r.focosConcluidos) {
        const [ns, g] = registerPomodoro(stateRef.current);
        stateRef.current = ns;
        setState(ns); setPomoGanho(g);
        setScreen({ name: "descanso" });
        tocar("meta"); haptico("celebra");
      } else { tocar("simInicio"); vibrar(60); }
    };
    tick();
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [pomo === null]); // eslint-disable-line react-hooks/exhaustive-deps
  // recarregou no meio da pausa: volta para a tela de descanso
  useEffect(() => { if (pomo && pomo.fase !== "foco") setScreen({ name: "descanso" }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (q: Quiz) => {
    if (!q.retomada) limparRetomada(q.extra);
    if (!q.extra) setPendente(null);
    setScreen({ name: "quiz", ...q });
  };
  const retomar = (r: Retomada, extra?: string) => go({ mode: r.mode as Mode, topic: r.topic, questions: questoesDe(r.ids), revisao: r.revisao, extra, retomada: r });
  const qtd2026 = QUESTIONS.filter((q) => q.year === ANO_TREINO).length;
  const respondidas2026 = QUESTIONS.filter((q) => q.year === ANO_TREINO && state.answers[q.id]).length;
  const retAno = screen.name === "home" ? lerRetomada(undefined, SLOT_2026) : null;
  const questoesAula = convite?.ids.map((id) => QUESTIONS.find((q) => q.id === id));
  const aula = questoesAula?.every((q) => q !== undefined) ? questoesAula : null;
  const slotAula = aula ? slotDaAula(aula.map((q) => q.id)) : undefined;
  const retAula = screen.name === "home" && slotAula ? lerRetomada(undefined, slotAula) : null;
  const startAno = () => {
    const r = lerRetomada(undefined, SLOT_2026);
    if (r) return retomar(r, SLOT_2026);
    const questions = sortear2026(QUESTIONS, state.answers);
    if (questions.length) go({ mode: "enem2026", topic: null, questions, revisao: [], extra: SLOT_2026 });
  };
  const startAula = () => {
    if (!aula || !slotAula) return;
    if (retAula) return retomar(retAula, slotAula);
    go({ mode: "aula", topic: null, questions: aula, revisao: [], extra: slotAula });
  };
  const descartar = () => { limparRetomada(); setPendente(null); };
  const startPratica = (topic: string | null) => go({ mode: "pratica", topic, questions: practiceSet(state, topic, 10), revisao: [] });
  const startSimulado = (kind: SimKind) => go({ mode: kind, topic: null, questions: simuladoSet(state, kind), revisao: [] });
  const startRevisao = () => {
    const qs = reviewSet(state);
    go({ mode: "revisao", topic: null, questions: qs, revisao: qs.map((q) => q.id) });
  };
  const startInteligente = () => {
    const r = smartSet(state);
    go({ mode: "inteligente", topic: r.foco, questions: r.questions, revisao: [...r.revisao] });
  };
  const startMissao = () => {
    const r = missaoSet(state);
    go({ mode: "missao", topic: r.foco, questions: r.questions, revisao: [...r.revisao] });
  };
  const startRapido = () => {
    const r = smartSet(state, 5);
    go({ mode: "rapido", topic: r.foco, questions: r.questions, revisao: [...r.revisao] });
  };
  const home = () => { setPendente(lerRetomada((m) => SIMULADOS[m as SimKind]?.segundos ?? 0)); setScreen({ name: "home" }); };
  /** Começa um foco: retoma o quiz interrompido, se houver; senão abre 10 questões da matéria escolhida. */
  const comecarFoco = () => {
    const cur = pomoRef.current;
    if (!cur || cur.fase !== "foco") { const np = iniciarFoco(state.prefs.pomo, Date.now(), cur?.ciclos ?? 0); pomoRef.current = np; setPomo(np); }
    setPomoGanho(null);
    const r = lerRetomada((m) => SIMULADOS[m as SimKind]?.segundos ?? 0);
    if (r && !isSim(r.mode as Mode)) retomar(r); else startPratica(null);
  };
  const pararPomo = () => { pomoRef.current = null; setPomo(null); setPomoGanho(null); if (screen.name === "descanso") home(); };

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 pb-10 pt-3 md:max-w-[760px] md:px-6 md:pt-6">
      {screen.name === "home" && aula && <MissaoAulaIntro questoes={aula} retomada={!!retAula} onStart={startAula} />}
      {screen.name === "home" && convite && !aula && <p role="alert" className="mb-3 rounded-2xl bg-vermelho-claro p-3 text-vermelho-texto">Alguma questão deste link não está disponível na matéria indicada. Peça um novo link.</p>}
      {screen.name === "home" && pendente && (
        <div className="mb-3 rounded-3xl bg-ouro-claro p-3 ring-1 ring-laranja/40" data-testid="retomar-quiz" role="region" aria-label="Quiz em andamento">
          <div className="text-[0.8125rem] font-bold text-titulo">Você tem um quiz em andamento: questão {pendente.respostas.length + 1} de {pendente.ids.length}.</div>
          <div className="mt-2 flex gap-2">
            <button onClick={() => retomar(pendente)} className="rounded-full bg-azul px-4 py-2 text-[0.8125rem] font-bold text-white">Retomar</button>
            <button onClick={descartar} className="rounded-full bg-papel px-4 py-2 text-[0.8125rem] font-bold text-titulo ring-1 ring-borda">Descartar</button>
          </div>
        </div>
      )}
      {screen.name === "home" && (
        <Home state={state} onTemas={() => setScreen({ name: "temas" })} onSimulado={startSimulado} onRevisao={startRevisao} onMix={() => startPratica(null)}
          onInteligente={startInteligente} onRapido={startRapido} setState={setState} onConquistas={() => setScreen({ name: "conquistas" })} onDominio={() => setScreen({ name: "dominio" })}
          onAula={() => setScreen({ name: "montar-aula" })} onAno={startAno} qtd2026={qtd2026} respondidas2026={respondidas2026} retAno={!!retAno}
          onAjustes={() => setScreen({ name: "ajustes" })} onTrocar={onTrocar} onPomodoro={comecarFoco} onMissao={startMissao} onArmario={() => setScreen({ name: "armario" })} />
      )}
      {screen.name === "montar-aula" && <MissaoAula onBack={home} />}
      {screen.name === "temas" && <Temas state={state} onBack={home} onPick={startPratica} />}
      {screen.name === "dominio" && <Dominio state={state} onBack={home} onPick={startPratica} onRevisao={startRevisao} onSimulado={() => startSimulado("mini")} />}
      {screen.name === "conquistas" && <Conquistas state={state} onBack={home} />}
      {screen.name === "ajustes" && <Ajustes state={state} setState={setState} onBack={home} />}
      {screen.name === "quiz" && (
        <QuizView key={screen.questions.map((q) => q.id).join()} {...screen} state={state} setState={setState} onExit={(manter?: boolean) => { if (!manter) limparRetomada(screen.extra); home(); }}
          onFinish={(r) => { limparRetomada(screen.extra); setScreen({ name: "resultado", mode: screen.mode, topic: screen.topic, sessao: screen.extra ? screen : undefined, ...r }); }} />
      )}
      {screen.name === "resultado" && (
        <Resultado {...screen} state={state} onHome={home}
          onAgain={() => (isSim(screen.mode) ? startSimulado(screen.mode) : screen.mode === "revisao" ? startRevisao() : screen.mode === "inteligente" ? startInteligente() : screen.mode === "rapido" ? startRapido() : screen.mode === "missao" ? startMissao() : screen.mode === "enem2026" ? startAno() : screen.sessao ? go({ ...screen.sessao, retomada: undefined }) : startPratica(screen.topic))} />
      )}
      {screen.name === "armario" && <Armario state={state} onBack={home} />}
      {screen.name === "descanso" && pomo && <Descanso pomo={pomo} agora={agora} ganho={pomoGanho} cfg={state.prefs.pomo} onFoco={comecarFoco} onParar={pararPomo} />}
      {pomo && <PomoBarra pomo={pomo} agora={agora} emQuiz={screen.name === "quiz"} emDescanso={screen.name === "descanso"}
        onPausar={() => setPomo(pausar(pomo, Date.now()))} onContinuar={() => setPomo(continuar(pomo, Date.now()))} onParar={pararPomo}
        onQuestoes={comecarFoco} onDescanso={() => setScreen({ name: "descanso" })} />}
      <p className={`mt-6 px-2 text-center text-[0.6875rem] leading-4 text-tinta/70 ${pomo ? "pb-16" : ""}`} data-testid="aviso">{AVISO}</p>
    </div>
  );
}

/* ---------- Tigrão animado (clipes curtos, mudos, em loop; imagem estática como pôster/fallback) ---------- */
type Clip = "anim_abertura" | "anim_acerto" | "anim_erro";
function useReducedMotion() {
  const q = "(prefers-reduced-motion: reduce)";
  const [r, setR] = useState(() => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(q).matches);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(q);
    const h = () => setR(m.matches);
    m.addEventListener?.("change", h);
    return () => m.removeEventListener?.("change", h);
  }, []);
  return r;
}
/** Acessório equipado no Tigrão (só visual), por cima do mascote. */
function Vestido({ children, className = "", fonte = "1rem" }: { children: React.ReactNode; className?: string; fonte?: string }) {
  const e = useExtras();
  const a = ACESSORIOS.find((x) => x.id === e.equipado && e.liberados.includes(x.id));
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ fontSize: fonte }}>
      {children}
      {a && <span aria-hidden="true" data-testid="acessorio" data-acessorio={a.id} className={`pointer-events-none absolute leading-none drop-shadow ${POS_CLASSE[a.pos]}`}>{a.emoji}</span>}
    </span>
  );
}
function TigraoAnimado({ clip, poster, alt, className, imgClassName = "" }: { clip: Clip; poster: string; alt: string; className: string; imgClassName?: string }) {
  const reduced = useReducedMotion();
  const [falhou, setFalhou] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // iOS só faz autoplay com muted
    v.play().catch(() => { /* autoplay bloqueado: fica o pôster */ });
  }, [clip, reduced, falhou]);
  if (reduced || falhou) return <img src={T + poster} alt={alt} className={className + " " + imgClassName} />;
  return (
    <video ref={ref} key={clip} className={className + " bg-[#c9cacc]"} poster={T + poster} aria-label={alt} role="img" data-clip={clip}
      autoPlay muted loop playsInline preload="auto" disablePictureInPicture onError={() => setFalhou(true)}>
      <source src={T + clip + ".mp4"} type="video/mp4" />
      <source src={T + clip + ".webm"} type="video/webm" onError={() => setFalhou(true)} />
    </video>
  );
}

/* ---------- engajamento: avisos, armário ---------- */
const ctxEngaj = (s: State): Ctx => {
  const e = extras();
  return { xp: xpTotal(s), nivel: levelOf(xpTotal(s)).index, streakBest: s.streak.best, superados: e.superados, combo: e.recordes.combo, missoes: e.missoesFeitas, medalhas: s.badges.length };
};
const COR_TOAST: Record<string, string> = {
  combo1: "bg-laranja-claro text-laranja-texto ring-laranja", combo2: "bg-laranja text-white ring-ouro-claro", combo3: "bg-noite text-ouro-destaque ring-laranja text-base",
  recorde: "bg-ouro-claro text-titulo ring-laranja", superado: "bg-teal-claro text-titulo ring-teal", dominio: "bg-ouro-claro text-titulo ring-laranja", acessorio: "bg-azul-claro text-titulo ring-azul",
};
function Toasts({ lista }: { lista: { id: number; txt: string; tipo: string }[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite" data-testid="toasts">
      {lista.map((x) => (
        <div key={x.id} data-testid={"toast-" + x.tipo.replace(/\d$/, "")} className={`anim-pop max-w-sm rounded-full px-4 py-2 text-center text-sm font-extrabold shadow-lg ring-2 ${COR_TOAST[x.tipo] ?? "bg-papel text-titulo ring-borda"}`}>{x.txt}</div>
      ))}
    </div>
  );
}
function Armario({ state, onBack }: { state: State; onBack: () => void }) {
  const e = useExtras();
  useEffect(() => { liberar(ctxEngaj(state)); }, [state]);
  return (
    <div className="space-y-4">
      <Header title="Armário do Tigrão" onBack={onBack} />
      <div className="flex items-center gap-4 rounded-3xl bg-noite p-4 text-white shadow-md">
        <Vestido fonte="1.1rem"><img src={T + "acena.webp"} alt="Tigrão com o acessório escolhido" className="block h-32 w-32 rounded-3xl object-cover ring-4 ring-white/70" /></Vestido>
        <div className="text-[0.8125rem] font-semibold leading-5">Libere acessórios estudando. É só visual: escolha um e o Tigrão usa em todo lugar. 🐾</div>
      </div>
      <ul className="grid grid-cols-2 gap-3" data-testid="armario">
        {ACESSORIOS.map((a) => {
          const livre = e.liberados.includes(a.id), usando = e.equipado === a.id;
          return (
            <li key={a.id}>
              <button disabled={!livre} onClick={() => equipar(usando ? null : a.id)} data-testid={"acess-" + a.id} aria-pressed={usando}
                className={`flex h-full w-full flex-col items-center gap-1 rounded-3xl p-3 text-center shadow-sm ring-2 ${usando ? "bg-azul-claro ring-azul" : livre ? "bg-papel ring-borda" : "bg-desligado ring-transparent"}`}>
                <span className={`text-4xl ${livre ? "" : "opacity-40 grayscale"}`} aria-hidden>{a.emoji}</span>
                <span className="font-titulo text-sm font-extrabold text-titulo">{a.nome}</span>
                <span className="text-[0.6875rem] font-semibold text-tinta/80">{usando ? "✅ Usando · toque pra tirar" : livre ? "Toque pra usar" : `🔒 ${a.req}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- peças visuais ---------- */
function TopBar({ state }: { state: State }) {
  const total = xpTotal(state);
  const lv = levelOf(total);
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-papel p-3 shadow-sm ring-1 ring-borda">
      <img src={T + "avatar.webp"} alt="Tigrão" className="h-12 w-12 rounded-full object-cover ring-2 ring-laranja" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between text-xs font-bold text-titulo">
          <span className="truncate">{lv.cur.emoji} {lv.cur.title}</span>
          <span data-testid="xp-total" title="XP total, somando todas as matérias">{total} XP</span>
        </div>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ceu">
          <div className="h-full rounded-full bg-gradient-to-r from-azul to-laranja transition-all" style={{ width: `${lv.pct}%` }} />
        </div>
        <div className="mt-0.5 text-[0.6875rem] text-tinta/70">{lv.next ? `Faltam ${lv.next.min - total} XP para ${lv.next.title}` : "Nível máximo: Mestre do ENEM! 🏆"} · <span data-testid="xp-materia">{state.xp} XP em {MATERIA.nome}</span></div>
      </div>
      <div className="flex flex-col items-center rounded-2xl bg-laranja-claro px-2.5 py-1 text-laranja-texto" title={plural(state.streak.count, "dia seguido", "dias seguidos") + " (todas as matérias)"} data-testid="streak">
        <Flame className="h-5 w-5" fill="currentColor" />
        <span className="text-sm font-black leading-none">{state.streak.count}</span>
      </div>
      <BotaoSom />
    </div>
  );
}

function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <button onClick={onBack} className="rounded-full bg-papel p-2 shadow-sm ring-1 ring-borda" aria-label="Voltar"><ArrowLeft className="h-5 w-5" /></button>
      <h1 className="flex-1 font-titulo text-2xl font-extrabold text-titulo">{title}</h1>
      {right}
    </div>
  );
}

/** Botão rápido de som (liga/desliga), no topo da home e do quiz. */
function BotaoSom({ className = "" }: { className?: string }) {
  const som = useSom();
  const ligado = som.ligado && som.volume > 0;
  return (
    <button data-testid="botao-som" data-som="off" aria-pressed={!ligado} aria-label={ligado ? "Desligar som" : "Ligar som"} title={ligado ? "Som ligado" : "Som desligado"}
      onClick={() => { setSomPrefs(ligado ? { ligado: false } : { ligado: true, volume: som.volume > 0 ? som.volume : SOM_PADRAO.volume }); if (!ligado) setTimeout(() => tocar("toque"), 0); }}
      className={`grid shrink-0 place-items-center rounded-full bg-papel p-2 text-titulo shadow-sm ring-1 ring-borda ${className}`}>
      {ligado ? (som.volume < 0.5 ? <Volume1 className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />) : <VolumeX className="h-5 w-5 text-vermelho-texto" />}
    </button>
  );
}

function Balao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={"balao rounded-2xl bg-papel px-3 py-2 text-sm font-semibold text-tinta shadow-sm " + className}>{children}</div>;
}

function Barra({ pct, cor = "bg-azul", fundo = "bg-ceu" }: { pct: number; cor?: string; fundo?: string }) {
  return <div className={`h-2 overflow-hidden rounded-full ${fundo}`}><div className={`h-full rounded-full ${cor} transition-all`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;
}

const dataCurta = (iso: string) => { const [, m, d] = iso.split("-"); return `${d}/${m}`; };
/** Faixas de acerto com significado: abaixo de 40% vermelho, 40–69% âmbar, 70% ou mais verde. */
const faixaPct = (pct: number) =>
  pct < 40 ? { id: "vermelho", barra: "bg-vermelho", chip: "bg-vermelho-claro text-vermelho-texto" }
    : pct < 70 ? { id: "ambar", barra: "bg-ambar", chip: "bg-ambar-claro text-titulo" }
      : { id: "verde", barra: "bg-teal", chip: "bg-teal-claro text-teal-texto" };
const COR_NIVEL = [
  { barra: "bg-vermelho", chip: "bg-vermelho-claro text-vermelho-texto" },
  { barra: "bg-ambar", chip: "bg-ambar-claro text-titulo" },
  { barra: "bg-teal", chip: "bg-teal-claro text-teal-texto" },
];
function LegendaFaixas() {
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] font-bold text-tinta/85" data-testid="legenda-faixas">
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-vermelho" /> abaixo de 40%</span>
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-ambar" /> 40% a 69%</span>
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-teal" /> 70% ou mais</span>
    </div>
  );
}

/* ---------- HOME ---------- */
function falaHome(state: State, due: number) {
  const respondidas = Object.keys(state.answers).length;
  const feitoHoje = state.daily.count;
  const hoje = new Date().toLocaleDateString("sv-SE");
  const simHoje = state.simulados.some((r) => new Date(r.date).toLocaleDateString("sv-SE") === hoje);
  if (respondidas === 0) return `Au-au! Eu sou o Tigrão, cão astronauta do lab. Bora treinar ${MATERIA.nome} do ENEM com questões oficiais?`;
  if (feitoHoje >= META_DIARIA) {
    if (due > 0) return `Meta do dia batida! 🎯 Tem ${plural(due, "erro", "erros")} esperando revisão. Bora?`;
    if (!simHoje) return "Meta do dia batida! 🎯 Que tal um mini-simulado pra fechar com chave de ouro?";
    return "Meta batida e simulado feito. Hoje você foi longe! Descansa que amanhã tem mais. 🌙";
  }
  if (feitoHoje === 0 && state.streak.count > 0) return `Seu foguinho tá em ${plural(state.streak.count, "dia", "dias")}! Uma questão hoje já mantém aceso. Bora no treino rápido? 🔥`;
  if (due > 0) return `Tem ${plural(due, "erro", "erros")} pra revisar. O Treino inteligente já mistura com seu ponto fraco!`;
  return `Bora! Faltam ${plural(META_DIARIA - feitoHoje, "questão", "questões")} pra meta de hoje.`;
}

function Home(p: {
  state: State; onTemas: () => void; onSimulado: (k: SimKind) => void; onRevisao: () => void; onMix: () => void; onInteligente: () => void;
  onAno: () => void; onAula: () => void; qtd2026: number; respondidas2026: number; retAno: boolean;
  onRapido: () => void; setState: (s: State) => void; onConquistas: () => void; onDominio: () => void; onAjustes: () => void; onTrocar?: () => void; onPomodoro: () => void; onMissao: () => void; onArmario: () => void;
}) {
  const { state } = p;
  const ex = useExtras();
  const missaoOk = ex.missaoHoje === new Date().toLocaleDateString("sv-SE");
  const [avisoFolga] = useState(state.folga.avisar ? state.folga.usadaEm : null);
  useEffect(() => {
    if (state.folga.avisar) p.setState({ ...state, folga: { ...state.folga, avisar: false } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const respondidas = Object.keys(state.answers).length;
  const due = dueReviews(state).length;
  const agendadas = scheduledReviews(state).length;
  const metaPct = Math.min(100, Math.round((state.daily.count / META_DIARIA) * 100));
  const metaOk = state.daily.count >= META_DIARIA;
  const fraco = temaMaisFraco(state);
  const temDominio = TOPICS.some((t) => dominioTema(state, t.name).pct !== null);
  return (
    <div className="space-y-4">
      <TopBar state={state} />
      <div className="relative overflow-hidden rounded-[28px] bg-noite p-4 text-white shadow-md">
        <div className="estrelas absolute inset-0" />
        <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-laranja/30" />
        <div className="relative flex items-end gap-3">
          <Vestido><TigraoAnimado clip="anim_abertura" poster="acena.webp" alt="Tigrão, o cão astronauta, acenando" className="block h-36 w-36 shrink-0 rounded-3xl object-cover ring-4 ring-white/70" imgClassName="anim-float" /></Vestido>
          <div className="pb-1">
            <div className="font-titulo text-[1.625rem] font-extrabold leading-7">Tigrão ENEM</div>
            <div className="text-xs font-semibold text-white/85">{MATERIA.emoji} {MATERIA.subtitulo}</div>
            {p.onTrocar && (
              <button onClick={p.onTrocar} data-testid="trocar-materia" className="mt-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[0.6875rem] font-bold text-white ring-1 ring-white/40 active:scale-95">
                🔄 Trocar matéria
              </button>
            )}
            <Balao className="mt-2">{falaHome(state, due)}</Balao>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2" aria-label="Novos modos de treino">
        {p.qtd2026 > 0 && <button type="button" onClick={p.onAno} className="rounded-3xl bg-azul-claro p-4 text-left text-titulo ring-1 ring-borda" data-testid="treino-enem-2026">
          <span className="block font-titulo text-lg font-extrabold">{p.retAno ? "Retomar ENEM 2026" : "Treinar ENEM 2026"}</span>
          <span className="block text-xs">{p.respondidas2026} de {p.qtd2026} respondidas</span>
        </button>}
        <button type="button" onClick={p.onAula} className="rounded-3xl bg-teal-claro p-4 text-left text-titulo ring-1 ring-borda" data-testid="abrir-missao-aula">
          <span className="block font-titulo text-lg font-extrabold">Missão da aula</span>
          <span className="block text-xs">Escolha 3 a 5 questões e compartilhe</span>
        </button>
      </div>

      <button onClick={p.onMissao} data-testid="missao-hoje" data-feita={missaoOk ? "sim" : "nao"}
        className={`relative flex w-full items-center gap-3 overflow-hidden rounded-[28px] p-4 text-left shadow-lg active:scale-[.98] ${missaoOk ? "bg-teal-claro text-titulo ring-2 ring-teal" : "bg-gradient-to-r from-roxo to-azul text-white ring-4 ring-azul/30"}`}>
        <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-3xl ${missaoOk ? "bg-white" : "bg-white/25"}`} aria-hidden>{missaoOk ? "✅" : "🎯"}</span>
        <span className="flex-1">
          <span className="block font-titulo text-2xl font-extrabold leading-7">Missão de hoje</span>
          {missaoOk ? (
            <span className="text-[0.8125rem] font-bold">Cumprida! Quer mais 10? Bora de novo.</span>
          ) : (
            <>
              <span className="text-[0.8125rem] font-bold">10 questões · fecha a meta do dia</span>
              <span className={`block text-[0.6875rem] font-semibold ${missaoOk ? "" : "text-white/90"}`}>{due ? `${Math.min(due, 4)} de revisão + ` : ""}ponto fraco ({fraco}) + inéditas</span>
            </>
          )}
        </span>
        <ChevronRight className="h-7 w-7" />
      </button>

      <div className="flex flex-wrap gap-1.5 text-[0.6875rem] font-bold text-titulo" data-testid="recordes">
        <span className="rounded-full bg-papel px-2.5 py-1 ring-1 ring-borda" data-testid="contador-superados">💪 {plural(ex.superados, "erro superado", "erros superados")}</span>
        <span className="rounded-full bg-papel px-2.5 py-1 ring-1 ring-borda">🏆 Recorde: {ex.recordes.combo} seguidas</span>
        <span className="rounded-full bg-papel px-2.5 py-1 ring-1 ring-borda">📅 Melhor dia: {plural(ex.recordes.dia, "questão", "questões")}</span>
      </div>

      <button onClick={p.onRapido} data-testid="treino-rapido"
        className="relative flex w-full items-center gap-3 overflow-hidden rounded-[28px] bg-gradient-to-r from-laranja to-laranja-escuro p-4 text-left text-white shadow-lg ring-4 ring-laranja/30 active:scale-[.98]">
        <span className="rounded-2xl bg-white/25 p-3"><Zap className="h-8 w-8" fill="currentColor" /></span>
        <span className="flex-1">
          <span className="block font-titulo text-2xl font-extrabold leading-7">Treino rápido de 5</span>
          <span className="text-[0.8125rem] font-bold text-white">5 questões · uns 5 minutos</span>
          <span className="block text-[0.6875rem] font-semibold text-white/90">{due ? "revisão + " : ""}seu ponto fraco ({fraco}) + inédita</span>
        </span>
        <ChevronRight className="h-7 w-7" />
      </button>

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="card-sequencia">
        {avisoFolga && (
          <div className="anim-pop mb-3 rounded-2xl bg-azul-claro px-3 py-2 text-[0.8125rem] font-bold text-titulo ring-1 ring-azul/40" data-testid="aviso-folga">
            🛌 Usei seu dia de folga em {dataCurta(avisoFolga)}: sua sequência de {plural(state.streak.count, "dia", "dias")} tá salva!
          </div>
        )}
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-laranja-claro text-laranja-texto"><Flame className="h-7 w-7" fill="currentColor" /></span>
          <div className="min-w-0 flex-1">
            <div className="font-titulo text-lg font-extrabold leading-6 text-titulo">{plural(state.streak.count, "dia seguido", "dias seguidos")}</div>
            <div className="text-[0.75rem] font-semibold text-tinta/80">{state.daily.count > 0 ? "✅ Hoje já conta! " : "Responda 1 questão hoje pra contar o dia. "}Recorde: {plural(state.streak.best, "dia", "dias")}.</div>
          </div>
        </div>
        <div className={`mt-2 rounded-2xl px-3 py-2 text-[0.75rem] font-bold ${folgaDisponivel(state) ? "bg-teal-claro text-titulo" : "bg-desligado text-tinta"}`} data-testid="folga">
          🛌 Dia de folga: {folgaDisponivel(state) ? "disponível esta semana" : `usado em ${dataCurta(state.folga.usadaEm!)} (volta na segunda)`}
          <span className="block text-[0.6875rem] font-semibold text-tinta/80">Se você ficar 1 dia sem estudar, ele é usado sozinho e a sequência não zera. 1 por semana.</span>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm font-bold">
          <span className="flex items-center gap-1.5 text-titulo"><Target className="h-4 w-4" /> Meta do dia</span>
          <span className="text-tinta/80">{Math.min(state.daily.count, META_DIARIA)}/{META_DIARIA} questões {metaOk && "✅"}</span>
        </div>
        <div className="mt-2"><Barra pct={metaPct} cor={metaOk ? "bg-teal" : "bg-laranja"} /></div>
        <div className="mt-1 text-[0.6875rem] text-tinta/75">{metaOk ? `Meta batida hoje! +${XP.metaDiaria} XP garantidos.` : `Bata a meta de ${META_DIARIA} e ganhe +${XP.metaDiaria} XP de bônus.`}</div>
      </div>

      <button onClick={p.onInteligente} className="flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-azul to-roxo p-3.5 text-left text-white shadow-md active:scale-[.98]">
        <span className="rounded-2xl bg-white/20 p-2"><Brain className="h-6 w-6" /></span>
        <span className="flex-1">
          <span className="block font-titulo text-lg font-extrabold leading-5">Treino inteligente</span>
          <span className="text-[0.6875rem] font-semibold text-white/90">10 questões: {due ? `${Math.min(due, 3)} de revisão + ` : ""}seu ponto fraco ({fraco}) + inéditas</span>
        </span>
        <ChevronRight className="h-6 w-6" />
      </button>

      <div className="grid grid-cols-2 gap-3">
        <BigButton onClick={p.onTemas} cor="bg-azul" icon={<BookOpen className="h-6 w-6" />} titulo="Praticar por tema" sub={plural(TOPICS.length, "tema", "temas")} />
        <BigButton onClick={p.onMix} cor="bg-teal" icon={<Sparkles className="h-6 w-6" />} titulo="Mistão do dia" sub="10 de todos os temas" />
        <BigButton onClick={() => p.onSimulado("mini")} cor="bg-vermelho" icon={<Timer className="h-6 w-6" />} titulo="Mini-simulado" sub={`${SIMULADOS.mini.n} questões · ${SIMULADOS.mini.segundos / 60} min`} />
        <BigButton onClick={() => p.onSimulado("completo")} cor="bg-noite" icon={<Clock className="h-6 w-6" />} titulo="Simulado ENEM"
          sub={`${SIMULADOS.completo.n} questões · 2h30`} disabled={!simuladoDisponivel("completo")} />
      </div>
      <div className="mt-3" data-testid="home-pomodoro">
        <BigButton wide onClick={p.onPomodoro} cor="bg-laranja-escuro" icon={<span className="text-2xl" aria-hidden>🍅</span>} titulo="Modo Pomodoro"
          sub={`${p.state.prefs.pomo.foco} min de questões · pausa de ${p.state.prefs.pomo.pausa} min · hoje: ${plural(p.state.pomodoro.hoje, "ciclo", "ciclos")}`} />
      </div>
      <BigButton wide onClick={p.onRevisao} cor="bg-laranja-escuro" icon={<RotateCcw className="h-6 w-6" />} titulo="Revisar erros"
        sub={due ? `${plural(due, "erro", "erros")} pra hoje · +${XP.revisao} XP extra por erro recuperado` : agendadas ? `${plural(agendadas, "revisão agendada", "revisões agendadas")} para os próximos dias` : "Nenhum erro ainda"} disabled={!due} />

      <button onClick={p.onDominio} className="w-full rounded-3xl bg-papel p-4 text-left shadow-sm ring-1 ring-borda" aria-label="Meu domínio por tema">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-titulo text-lg font-extrabold text-titulo"><Gauge className="h-5 w-5" /> Meu domínio</span>
          <ChevronRight className="h-5 w-5 text-tinta/60" />
        </div>
        {temDominio ? (
          <div className="mt-2 space-y-1.5">
            {TOPICS.map((t) => {
              const d = dominioTema(state, t.name);
              const nv = NIVEIS_DOMINIO[nivelDominio(d)];
              return (
                <div key={t.name} className="flex items-center gap-2 text-[0.75rem]">
                  <span className="w-32 truncate font-bold">{t.emoji} {t.name}</span>
                  <span className="flex-1"><Barra pct={d.pct ?? 0} cor={COR_NIVEL[nivelDominio(d)].barra} /></span>
                  <span className={`w-24 shrink-0 rounded-full px-1.5 py-0.5 text-center text-[0.625rem] font-black ${d.pct === null ? "bg-desligado text-tinta/80" : COR_NIVEL[nivelDominio(d)].chip}`}>{d.pct === null ? "sem dados" : `${nv.emoji} ${nv.nome}`}</span>
                </div>
              );
            })}
            <div className="pt-1 text-[0.75rem] font-bold text-titulo">👉 Próximo passo: <span className="font-semibold">{proximoPasso(state).texto}</span></div>
          </div>
        ) : (
          <div className="mt-1 text-[0.75rem] text-tinta/75">Responda pelo menos {DOMINIO.minTema} questões de um tema para ver seu domínio. Ele usa suas últimas respostas, não o volume.</div>
        )}
      </button>

      <Missoes state={state} />

      <div className="grid grid-cols-2 gap-3">
        <button onClick={p.onConquistas} className="flex items-center gap-2 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda">
          <Trophy className="h-7 w-7 shrink-0 text-laranja" />
          <span><span className="block font-titulo text-base font-extrabold leading-5 text-titulo">Conquistas</span>
            <span className="text-[0.6875rem] text-tinta/75">{plural(state.badges.length, "medalha", "medalhas")} · {respondidas}/{QUESTIONS.length}</span></span>
        </button>
        <button onClick={p.onAjustes} className="flex items-center gap-2 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda">
          <Settings className="h-7 w-7 shrink-0 text-azul-texto" />
          <span><span className="block font-titulo text-base font-extrabold leading-5 text-titulo">Ajustes</span>
            <span className="text-[0.6875rem] text-tinta/75">fonte · backup · sobre</span></span>
        </button>
      </div>
      <button onClick={p.onArmario} data-testid="abrir-armario" className="flex w-full items-center gap-2 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda">
        <span className="text-2xl" aria-hidden>🧥</span>
        <span className="flex-1"><span className="block font-titulo text-base font-extrabold leading-5 text-titulo">Armário do Tigrão</span>
          <span className="text-[0.6875rem] text-tinta/75">{ex.liberados.length}/{ACESSORIOS.length} acessórios liberados</span></span>
        <ChevronRight className="h-5 w-5 text-tinta/60" />
      </button>
      <p className="px-2 text-center text-[0.6875rem] leading-4 text-tinta/70">
        {notaResolucoes()}
      </p>
    </div>
  );
}

function Missoes({ state }: { state: State }) {
  const ms = missoes(state.week);
  return (
    <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-titulo text-lg font-extrabold text-titulo"><CalendarCheck className="h-5 w-5" /> Missões da semana</span>
        <span className="text-[0.6875rem] font-bold text-tinta/70">{state.week.paid.length}/{ms.length}</span>
      </div>
      <div className="space-y-2">
        {ms.map((m) => {
          const v = Math.min(m.val, m.meta);
          const ok = state.week.paid.includes(m.id);
          return (
            <div key={m.id} className="flex items-center gap-2.5">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-base ${ok ? "bg-teal text-white" : "bg-ceu"}`}>{ok ? <Check className="h-4 w-4" /> : m.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-[0.8125rem] font-bold"><span className={ok ? "text-teal-texto line-through decoration-2" : "text-tinta"}>{m.titulo}</span><span className="shrink-0 text-tinta/70">{v}/{m.meta}</span></div>
                <div className="mt-1"><Barra pct={(v / m.meta) * 100} cor={ok ? "bg-teal" : "bg-azul"} /></div>
              </div>
              <span className="w-12 text-right text-[0.6875rem] font-black text-laranja-texto">+{m.xp} XP</span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 text-[0.6875rem] text-tinta/70">Foco da semana escolhido pelo seu ponto fraco. Renovam toda segunda-feira.</div>
    </div>
  );
}

function BigButton(p: { onClick: () => void; cor: string; icon: React.ReactNode; titulo: string; sub: string; disabled?: boolean; wide?: boolean }) {
  return (
    <button onClick={p.onClick} disabled={p.disabled}
      className={`${p.disabled ? "bg-desligado text-tinta ring-1 ring-borda" : p.cor + " text-white shadow-md active:scale-95"} flex ${p.wide ? "w-full items-center gap-3" : "min-h-28 flex-col justify-between"} rounded-3xl p-3.5 text-left transition`}>
      <span className={`w-fit rounded-2xl p-2 ${p.disabled ? "bg-white/70" : "bg-white/20"}`}>{p.icon}</span>
      <span>
        <span className="block font-titulo text-lg font-extrabold leading-5">{p.titulo}</span>
        <span className={`text-[0.6875rem] font-semibold ${p.disabled ? "text-tinta/80" : "text-white/90"}`}>{p.sub}</span>
      </span>
    </button>
  );
}

/* ---------- TEMAS ---------- */
function Temas({ state, onBack, onPick }: { state: State; onBack: () => void; onPick: (t: string) => void }) {
  return (
    <div>
      <Header title="Praticar por tema" onBack={onBack} />
      <div className="mb-3 flex items-center gap-3">
        <img src={T + "avatar.webp"} className="h-16 w-16 rounded-2xl object-cover" alt="" />
        <Balao>Escolhe um tema! Acertando 5 questões dele (ou todas, se o tema tiver menos) você ganha a medalha. 🏅</Balao>
      </div>
      <div className="space-y-2.5">
        {TOPICS.map((t) => {
          const st = topicStats(state, t.name);
          const d = dominioTema(state, t.name);
          const temBadge = state.badges.includes("tema:" + t.name);
          return (
            <button key={t.name} onClick={() => onPick(t.name)} className="flex w-full items-center gap-3 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda active:scale-[.98]">
              <span className={`${t.corClara} grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl`}>{t.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-bold text-tinta"><span className="truncate">{t.name}</span> {temBadge && <span title={t.badge}>🏅</span>}</span>
                <span className="block text-[0.6875rem] text-tinta/75">
                  {plural(st.total, "questão", "questões")} · {st.vistas} {st.vistas === 1 ? "vista" : "vistas"} · domínio {d.pct === null ? "—" : `${d.pct}%`}
                </span>
                <span className="mt-1 block"><Barra pct={(st.vistas / st.total) * 100} cor={t.cor} /></span>
              </span>
              <ChevronRight className="h-5 w-5 text-tinta/50" />
            </button>
          );
        })}
      </div>
      <p className="mt-3 px-2 text-[0.6875rem] text-tinta/70">Barra = quanto do tema você já viu. Domínio = acertos nas suas últimas {DOMINIO.janelaTema} questões diferentes do tema.</p>
    </div>
  );
}

/* ---------- DOMÍNIO ---------- */
function Dominio({ state, onBack, onPick, onRevisao, onSimulado }: { state: State; onBack: () => void; onPick: (t: string) => void; onRevisao: () => void; onSimulado: () => void }) {
  const fraco = temaMaisFraco(state);
  const [aberto, setAberto] = useState<string | null>(null);
  const passo = proximoPasso(state);
  const acao = () => (passo.acao === "revisao" ? onRevisao() : passo.acao === "simulado" ? onSimulado() : onPick(passo.tema ?? fraco));
  const [subidas, setSubidas] = useState<{ tema: string; nivel: string; emoji: string }[]>([]);
  useEffect(() => {
    const k = `tigrao-enem-${MATERIA.id}-dominio-visto`;
    let visto: Record<string, number> | null = null;
    try { visto = JSON.parse(localStorage.getItem(k) ?? "null"); } catch { /* ignora */ }
    const agora = Object.fromEntries(TOPICS.map((t) => { const d = dominioTema(state, t.name); return [t.name, d.pct === null ? -1 : nivelDominio(d)]; }));
    if (visto) setSubidas(TOPICS.filter((t) => agora[t.name] > (visto![t.name] ?? -1) && agora[t.name] > 0).map((t) => ({ tema: t.name, nivel: NIVEIS_DOMINIO[agora[t.name]].nome, emoji: NIVEIS_DOMINIO[agora[t.name]].emoji })));
    try { localStorage.setItem(k, JSON.stringify(agora)); } catch { /* sem armazenamento */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (subidas.length) { tocar("nivel"); haptico("celebra"); } }, [subidas]);
  return (
    <div className="space-y-3">
      <Header title="Meu domínio" onBack={onBack} />
      {subidas.length > 0 && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-noite/60 p-6" role="dialog" aria-modal="true" aria-labelledby="dom-titulo" data-testid="dominio-celebra">
          <div className="anim-pop relative w-full max-w-sm overflow-hidden rounded-3xl bg-papel p-5 text-center shadow-xl">
            <Confete n={22} />
            <div id="dom-titulo" className="relative font-titulo text-2xl font-extrabold text-titulo">Subiu de nível! 🏅</div>
            <ul className="relative mt-2 space-y-1 text-sm font-bold text-tinta">
              {subidas.map((s) => <li key={s.tema}>{s.emoji} {s.tema}: agora você está em <b>{s.nivel}</b></li>)}
            </ul>
            <button autoFocus onClick={() => setSubidas([])} className="relative mt-4 rounded-full bg-azul px-5 py-2 font-extrabold text-white">Bora!</button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-3 rounded-3xl bg-noite p-3 text-white shadow-md" data-testid="proximo-passo">
        <img src={T + "busto.webp"} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-2 ring-white/60" />
        <div className="min-w-0 flex-1">
          <div className="text-[0.6875rem] font-black uppercase tracking-wide text-laranja-destaque">👉 Próximo passo</div>
          <div className="text-[0.8125rem] font-semibold leading-5">{passo.texto}</div>
          <button onClick={acao} className="mt-1.5 rounded-full bg-laranja px-3 py-1.5 text-[0.75rem] font-extrabold text-white">
            {passo.acao === "revisao" ? "Revisar agora" : passo.acao === "simulado" ? "Fazer mini-simulado" : `Treinar ${passo.tema}`}
          </button>
        </div>
      </div>
      <div className="rounded-3xl bg-papel p-3 text-[0.75rem] leading-4 text-tinta shadow-sm ring-1 ring-borda" data-testid="regras-nivel">
        <div className="mb-1.5 font-extrabold text-titulo">Como o nível de cada tema é calculado</div>
        <p className="mb-2">Conta só as suas <b>últimas {DOMINIO.janelaTema} questões diferentes</b> de cada tema: responder mais não sobe o nível, acertar sim.</p>
        <ul className="space-y-1">
          {NIVEIS_DOMINIO.map((nv, k) => (
            <li key={nv.id} className="flex items-start gap-2">
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-black ${COR_NIVEL[k].chip}`}>{nv.emoji} {nv.nome}</span>
              <span className="pt-0.5">{nv.regra}</span>
            </li>
          ))}
        </ul>
      </div>
      {TOPICS.map((t) => {
        const d = dominioTema(state, t.name);
        const st = topicStats(state, t.name);
        const k = nivelDominio(d);
        const nv = NIVEIS_DOMINIO[k];
        const open = aberto === t.name;
        return (
          <div key={t.name} className="rounded-3xl bg-papel p-3 shadow-sm ring-1 ring-borda">
            <button className="flex w-full items-center gap-2 text-left" onClick={() => setAberto(open ? null : t.name)} aria-expanded={open}>
              <span className={`${t.corClara} grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl`}>{t.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 text-[0.875rem] font-bold">
                  <span className="truncate">{t.name}</span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span data-testid={"nivel-" + t.name} className={`rounded-full px-2 py-0.5 text-[0.625rem] font-black ${d.pct === null ? "bg-desligado text-tinta/80" : COR_NIVEL[k].chip}`}>{d.pct === null ? "sem dados" : `${nv.emoji} ${nv.nome}`}</span>
                    <span data-testid={"dom-" + t.name}>{d.pct === null ? "—" : `${d.pct}%`}</span>
                  </span>
                </span>
                <span className="mt-1 block"><Barra pct={d.pct ?? 0} cor={COR_NIVEL[k].barra} /></span>
                <span className="text-[0.6875rem] text-tinta/80">
                  {d.pct === null ? `responda ${DOMINIO.minTema - d.n} ${DOMINIO.minTema - d.n === 1 ? "questão" : "questões"} pra medir` : `base: ${d.n === 1 ? "1 questão" : `últimas ${d.n} questões`}`} · {st.vistas}/{st.total} vistas
                </span>
              </span>
              <ChevronRight className={`h-4 w-4 shrink-0 transition ${open ? "rotate-90" : ""}`} />
            </button>
            {open && (
              <div className="mt-2 space-y-1.5 border-t border-borda pt-2">
                {subtemas(t.name).map((sub) => {
                  const ds = dominioSub(state, t.name, sub.content);
                  return (
                    <div key={sub.nome} className="flex items-center gap-2 text-[0.75rem]">
                      <span className="w-40 truncate">{sub.nome} <span className="text-tinta/60">({sub.total})</span></span>
                      <span className="flex-1"><Barra pct={ds.pct ?? 0} cor={ds.pct === null ? "bg-ceu" : faixaPct(ds.pct).barra} /></span>
                      <span className="w-9 text-right font-bold">{ds.pct === null ? "—" : `${ds.pct}%`}</span>
                    </div>
                  );
                })}
                <button onClick={() => onPick(t.name)} className="mt-1 w-full rounded-full bg-ceu py-2 text-[0.75rem] font-bold text-titulo">Praticar {t.name}</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- QUIZ ---------- */
function fmt(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

function notaResolucoes() {
  return MATERIA.id === "fisica"
    ? "Gabarito oficial do Inep em todas as questões. As resoluções foram escritas por IA (Chico) e aguardam revisão do professor Silas."
    : MATERIA.id === "natureza"
      ? "Gabarito oficial do Inep em todas as questões. As resoluções comentadas foram escritas por IA e ainda não foram revisadas pelo professor Silas."
      : "Gabarito oficial do Inep em todas as questões. As resoluções comentadas desta matéria foram geradas por IA e ainda não foram revisadas pelo professor Silas.";
}

/** Enunciado com **negrito** e figuras no lugar certo ([[FIG n]] = n-ésima figura). As que não aparecem no texto vão no fim. */
function Enunciado({ q, className }: { q: Question; className: string }) {
  const partes = q.statement.split(/\[\[FIG (\d+)\]\]/g);
  const usadas = new Set<number>();
  const nodes: React.ReactNode[] = [];
  partes.forEach((parte, k) => {
    if (k % 2 === 1) {
      const n = Number(parte);
      usadas.add(n);
      nodes.push(<Figuras key={"f" + k} q={q} indices={[n]} />);
    } else if (parte.trim()) {
      nodes.push(<p key={"t" + k} className={"whitespace-pre-line [overflow-wrap:anywhere] " + className + (k ? " mt-3" : "")}>{inline(parte.replace(/^\n+|\n+$/g, ""))}</p>);
    }
  });
  return (
    <>
      {nodes}
      <Figuras q={q} only="enunciado" pular={usadas} />
    </>
  );
}

function Figuras({ q, only, indices, pular }: { q: Question; only?: "alternativas" | "enunciado"; indices?: number[]; pular?: Set<number> }) {
  const [zoom, setZoom] = useState<{ src: string; alt: string; w: number } | null>(null);
  const [grande, setGrande] = useState(false);
  const list = q.figures.map((f, i) => ({ f, i, alt: figuraAlt(q, f, i) }))
    .filter(({ i }) => (indices ? indices.includes(i) : !pular?.has(i)))
    .filter(({ f }) => (only === "alternativas" ? f.kind === "alternativas" : only === "enunciado" ? f.kind !== "alternativas" : true));
  useEffect(() => {
    if (!zoom) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && setZoom(null);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [zoom]);
  if (!list.length) return null;
  return (
    <div className="-mx-2 mt-3 space-y-2">
      {list.map(({ f, alt }) => (
        <button key={f.src} onClick={() => { setGrande(false); setZoom({ src: f.src, alt, w: f.width }); }} className="relative block w-full overflow-hidden rounded-xl bg-white ring-1 ring-borda" aria-label={"Ampliar: " + alt} data-testid="figura">
          <img src={f.src} alt={alt} width={f.width} height={f.height} loading="lazy" className="mx-auto block h-auto max-h-[75vh] w-full object-contain" />
          <span className="flex items-center justify-end gap-1 border-t border-borda bg-ceu/60 px-2 py-0.5 text-[0.625rem] font-bold text-titulo" data-testid="selo-ampliar"><ZoomIn className="h-3 w-3" /> toque pra ampliar</span>
        </button>
      ))}
      {zoom && (
        <div className="fixed inset-0 z-50 flex flex-col bg-noite/95" role="dialog" aria-label="Figura ampliada" data-testid="zoom">
          <div className="flex items-center justify-between gap-2 p-2 text-[0.75rem] font-bold text-white">
            <span>{grande ? "Arraste pra ver o resto · toque pra reduzir" : "Toque na figura pra ampliar mais"}</span>
            <button onClick={() => setZoom(null)} className="rounded-full bg-papel p-2 text-titulo" aria-label="Fechar"><X className="h-5 w-5" /></button>
          </div>
          <div className="flex-1 overflow-auto p-2" style={{ touchAction: "pan-x pan-y pinch-zoom" }}>
            <img src={zoom.src} alt={zoom.alt} onClick={() => setGrande(!grande)}
              className={`mx-auto rounded-lg bg-white ${grande ? "max-w-none" : "max-h-full w-full object-contain"}`}
              style={grande ? { width: `${Math.max(zoom.w, 900)}px` } : undefined} />
          </div>
        </div>
      )}
    </div>
  );
}

function Confirmar(p: { titulo: string; texto: string; ok: string; cancelar?: string; onOk: () => void; onCancel: () => void; extra?: { label: string; onClick: () => void } }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-noite/60 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="anim-pop w-full max-w-sm rounded-3xl bg-papel p-5 shadow-xl">
        <div className="flex items-center gap-3">
          <img src={T + "busto.webp"} alt="" className="h-16 w-16 rounded-2xl object-cover" />
          <div className="font-titulo text-xl font-extrabold leading-6 text-titulo">{p.titulo}</div>
        </div>
        <p className="mt-3 text-sm text-tinta">{p.texto}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={p.onCancel} className="rounded-full bg-azul py-3 font-bold text-white">{p.cancelar ?? "Continuar"}</button>
          <button onClick={p.onOk} className="rounded-full bg-desligado py-3 font-bold text-tinta ring-1 ring-borda" data-testid="confirmar-ok">{p.ok}</button>
        </div>
        {p.extra && <button onClick={p.extra.onClick} className="mt-2 w-full rounded-full bg-laranja-claro py-3 font-bold text-laranja-texto ring-1 ring-laranja/40" data-testid="confirmar-extra">{p.extra.label}</button>}
      </div>
    </div>
  );
}

const fonteQuestao = (q: Question) => `Fonte: ENEM ${q.year} (Inep) · caderno ${q.booklet} · questão ${q.number}${q.textoDoPdf ? " · texto transcrito da prova oficial" : ""}`;

function QuizView(p: Quiz & {
  state: State; setState: (s: State) => void; onExit: (manterRetomada?: boolean) => void;
  onFinish: (r: { items: Item[]; xp: number; badges: string[]; levelUp: string | null; missoes: string[]; seconds: number; dominioUps: string[]; missaoOk?: boolean }) => void;
}) {
  const { questions, mode } = p;
  const sim = isSim(mode);
  const total = sim ? SIMULADOS[mode].segundos : 0;
  const ret = p.retomada;
  const [i, setI] = useState(ret ? ret.respostas.length : 0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [items, setItems] = useState<Item[]>(() => (ret ? ret.respostas.map((c, k) => ({ q: questions[k], chosen: c })) : []));
  const [gain, setGain] = useState<Gain | null>(null);
  const [nDicas, setNDicas] = useState(0);
  const [sair, setSair] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; txt: string; tipo: string }[]>([]);
  const [marco, setMarco] = useState<ReturnType<typeof marcoCombo>>(null);
  const avisar = (txt: string, tipo: string) => {
    const id = Date.now() + Math.random();
    setToasts((l) => [...l.slice(-2), { id, txt, tipo }]);
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 3200);
  };
  const acc = useRef({ xp: ret?.xp ?? 0, badges: [] as string[], levelUp: null as string | null, missoes: [] as string[], dominioUps: [] as string[], state: p.state, combo: 0 });
  const altsRef = useRef<HTMLDivElement>(null);
  const [altsVisiveis, setAltsVisiveis] = useState(true);
  const start = useRef(ret?.inicio ?? Date.now());
  const [left, setLeft] = useState(() => total - Math.round((Date.now() - start.current) / 1000));
  const finished = useRef(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const resolucaoRef = useRef<HTMLDivElement>(null);
  const frase = useMemo(() => ({ ok: pick(frasesAcerto()), erro: pick(FRASES_ERRO), sorte: Math.random() }), [i]);
  const q = questions[i];
  const ultima = i === questions.length - 1;
  const emAndamento = items.length > 0 || chosen !== null;
  const ehRevisao = (id: string) => p.revisao.includes(id);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const links = ["anim_acerto", "anim_erro"].map((c) => {
      const l = document.createElement("link");
      l.rel = "prefetch"; l.href = T + c + ".mp4"; l.as = "video";
      document.head.appendChild(l);
      return l;
    });
    return () => links.forEach((l) => l.remove());
  }, []);

  // simulado: só som de largada e de fim; nada de som/vibração por questão (não entrega o gabarito)
  useEffect(() => {
    if (!sim) return;
    setModoProva(true);
    tocar("simInicio");
    return () => setModoProva(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!emAndamento) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [emAndamento]);

  useEffect(() => {
    if (finished.current) return;
    const respostas = items.map((it) => it.chosen);
    if (revealed || (sim && chosen)) respostas.push(chosen); // prática: já contou no progresso; simulado: marcada
    if (respostas.length >= questions.length && !sim) return limparRetomada(p.extra);
    if (!respostas.length && !ret) return;
    salvarRetomada({ mode, topic: p.topic, ids: questions.map((qq) => qq.id), revisao: p.revisao, respostas: respostas.slice(0, questions.length - 1), nDicas: 0, xp: acc.current.xp, inicio: start.current }, p.extra);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, revealed, chosen]);

  useEffect(() => {
    if (revealed) setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }, [revealed]);

  const absorb = (g: Gain) => {
    acc.current.xp += g.xp; acc.current.badges.push(...g.newBadges); acc.current.missoes.push(...g.missoes);
    if (g.levelUp) acc.current.levelUp = g.levelUp;
    if (g.dominioUp) acc.current.dominioUps.push(`${g.dominioUp.tema}: ${g.dominioUp.nivel}`);
  };

  const finish = (all: Item[]) => {
    if (finished.current) return;
    finished.current = true;
    const seconds = Math.round((Date.now() - start.current) / 1000);
    if (sim) {
      let s = acc.current.state;
      for (const it of all) {
        if (!it.chosen) continue;
        const [ns, g] = registerAnswer(s, it.q, it.chosen === it.q.answer, "simulado");
        s = ns; absorb(g);
      }
      const score = all.filter((it) => it.chosen === it.q.answer).length;
      const [ns, g] = registerSimulado(s, mode, score, all.length, seconds);
      s = ns; absorb(g);
      p.setState(s);
      setModoProva(false);
      tocar("simFim");
    }
    const missaoOk = mode === "missao" && all.length === questions.length && concluirMissao();
    if (missaoOk) { liberar(ctxEngaj(acc.current.state)); tocar("meta"); haptico("celebra"); }
    p.onFinish({ items: all, xp: acc.current.xp, badges: acc.current.badges, levelUp: acc.current.levelUp, missoes: acc.current.missoes, seconds, dominioUps: acc.current.dominioUps, missaoOk });
  };

  useEffect(() => {
    if (!sim) return;
    const t = setInterval(() => {
      const l = total - Math.round((Date.now() - start.current) / 1000);
      setLeft(l);
      if (l <= 0) { clearInterval(t); finish([...items, ...questions.slice(items.length).map((qq, k) => ({ q: qq, chosen: k === 0 ? chosen : null }))]); }
    }, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, chosen]);

  const longa = !!q && (q.statement.length > 650 || q.figures.length > 0);
  useEffect(() => {
    const el = altsRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setAltsVisiveis(e.isIntersecting || e.boundingClientRect.top < 0), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [i, q?.id]);
  const irParaAlternativas = () => altsRef.current?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });

  if (!q) {
    return (
      <div className="pt-10 text-center">
        <img src={T + "acena.webp"} className="mx-auto h-40 w-40 rounded-3xl object-cover" alt="" />
        <p className="mt-4 font-bold">Nada pra revisar hoje. Bora praticar!</p>
        <button onClick={() => p.onExit()} className="mt-4 rounded-full bg-azul px-6 py-3 font-bold text-white">Voltar</button>
      </div>
    );
  }

  const choose = (letter: string) => {
    if (revealed) return;
    setChosen(letter);
    if (!sim) {
      const origem = mode === "revisao" || ehRevisao(q.id) ? "revisao" : "pratica";
      const [ns, g] = registerAnswer(acc.current.state, q, letter === q.answer, origem, nDicas);
      acc.current.state = ns; absorb(g);
      p.setState(ns);
      setGain(g);
      setRevealed(true);
      const ok = letter === q.answer;
      acc.current.combo = ok ? acc.current.combo + 1 : 0;
      const somDe: Record<Reacao, Som> = { acerto: "acerto", erro: "erro", sequencia: "combo", recuperou: "recuperou", meta: "meta", surpresa: "surpresa" };
      let s1 = somDe[tipoReacao(ok, g)];
      if (s1 === "acerto" && acc.current.combo >= 3 && acc.current.combo % 3 === 0) s1 = "combo"; // 3, 6, 9 acertos seguidos na sessão
      tocar(s1);
      const mc = ok ? marcoCombo(acc.current.combo) : null;
      setMarco(mc);
      if (mc) { avisar(mc.texto, "combo" + mc.nivel); if (mc.nivel === 3) setTimeout(() => tocar("nivel"), 450); }
      const recs = registrarRecordes(acc.current.combo, ns.daily.count);
      for (const r of recs) avisar(r.tipo === "combo" ? `Novo recorde! 🏆 ${r.valor} seguidas` : `Novo recorde! 📅 ${r.valor} questões num dia`, "recorde");
      if (recs.length) setTimeout(() => tocar("meta"), 700);
      if (g.superado) {
        const nv = registrarSuperado();
        avisar(nv ? `${nv.emoji} ${nv.nome}!` : "💪 Erro superado!", "superado");
      }
      if (g.dominioUp) avisar(`🏅 ${g.dominioUp.tema}: agora você está em ${g.dominioUp.nivel}!`, "dominio");
      for (const a of liberar(ctxEngaj(ns))) avisar(`${a.emoji} Novo acessório: ${a.nome}! Veja no Armário.`, "acessorio");
      if (g.dominioUp || g.levelUp) setTimeout(() => tocar("nivel"), s1 === "meta" ? 900 : 520);
      if (ok) haptico(g.dominioUp ? "celebra" : mc ? (mc.nivel >= 2 ? "comboForte" : "combo") : "acerto");
    }
  };
  const avancar = (resp: string | null) => {
    const all = [...items, { q, chosen: resp }];
    setItems(all);
    if (ultima) return finish(all);
    setI(i + 1); setChosen(null); setRevealed(false); setGain(null); setNDicas(0); setMarco(null);
    window.scrollTo(0, 0);
  };
  const tentarSair = () => (emAndamento || sim || p.extra ? setSair(true) : p.onExit());
  /** Simulado: sai guardando a tentativa para retomar depois (o relógio do simulado continua contando). */
  const pausarSimulado = () => {
    const respostas = [...items.map((it) => it.chosen), ...(chosen ? [chosen] : [])];
    salvarRetomada({ mode, topic: p.topic, ids: questions.map((qq) => qq.id), revisao: p.revisao, respostas: respostas.slice(0, questions.length - 1), nDicas: 0, xp: acc.current.xp, inicio: start.current }, p.extra);
    finished.current = true;
    p.onExit(true);
  };
  const sairAgora = () => {
    if (!sim && (items.length || revealed)) {
      const all = revealed ? [...items, { q, chosen }] : items;
      return finish(all);
    }
    p.onExit();
  };
  const correct = chosen === q.answer;
  const t = topicInfo(q.area);
  const titulo = sim ? SIMULADOS[mode].nome : mode === "revisao" ? "Revisão de erros" : mode === "inteligente" ? "Treino inteligente" : mode === "rapido" ? "Treino rápido de 5" : mode === "missao" ? "Missão de hoje" : mode === "enem2026" ? "Treino ENEM 2026" : mode === "aula" ? "Missão da aula" : p.topic ?? "Mistão do dia";
  const letras: Option[] = q.options ?? LETTERS.map((l) => ({ letter: l, text: "" }));
  const dica2026 = dicaFisica2026(q.id);
  const ds = sim ? [] : dica2026 ? [dica2026] : dicas(q);

  return (
    <div>
      <Toasts lista={toasts} />
      {sair && (
        <Confirmar titulo={sim ? "Sair do simulado?" : "Sair agora?"} ok={sim ? "Desistir" : "Sair"} cancelar={sim ? "Continuar prova" : undefined}
          texto={sim ? "Você pode pausar e retomar depois pela tela inicial (o relógio do simulado continua contando). Se desistir, este simulado não conta e as respostas dele são descartadas." : p.extra ? "Pause para voltar a esta sessão depois ou encerre para ver o resultado parcial. As outras partidas não serão alteradas." : "Suas respostas até aqui já estão salvas. Você vai ver o resumo da sessão."}
          extra={sim || (p.extra && (!ultima || !revealed)) ? { label: "Pausar e retomar depois", onClick: () => { setSair(false); pausarSimulado(); } } : undefined}
          onCancel={() => setSair(false)} onOk={() => { setSair(false); sairAgora(); }} />
      )}
      <div className="mb-3 flex items-center gap-2">
        <button onClick={tentarSair} className="rounded-full bg-papel p-2 shadow-sm ring-1 ring-borda" aria-label="Sair"><X className="h-5 w-5" /></button>
        <div className="flex-1">
          <div className="flex justify-between text-xs font-bold text-titulo"><span className="truncate">{titulo}</span><span data-testid="contador">{i + 1}/{questions.length}</span></div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ceu">
            <div className="h-full rounded-full bg-azul transition-all" style={{ width: `${((i + (revealed ? 1 : 0)) / questions.length) * 100}%` }} />
          </div>
        </div>
        <BotaoSom />
        {sim && (
          <div data-testid="cronometro" className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-black ${left < 300 ? "bg-vermelho text-white" : "bg-papel text-vermelho-texto ring-1 ring-borda"}`}>
            <Clock className="h-4 w-4" /> {fmt(Math.max(0, left))}
          </div>
        )}
      </div>

      <div className="anim-pop rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="mb-2 flex flex-wrap gap-1.5 text-[0.6875rem] font-bold">
          <span className={`${t.corClara} rounded-full px-2 py-0.5 text-tinta`}>{t.emoji} {q.area}</span>
          <span className="rounded-full bg-ceu px-2 py-0.5 text-tinta/85">ENEM {q.year} · Q{q.number}</span>
          {(mode === "revisao" || ehRevisao(q.id)) && <span className="rounded-full bg-laranja-claro px-2 py-0.5 text-laranja-texto">🔁 revisão</span>}
        </div>
        <Enunciado q={q} className="text-[0.9375rem] leading-6" />
        <div className="mt-2 text-[0.6875rem] text-tinta/70" data-testid="fonte-questao">{fonteQuestao(q)}</div>
      </div>

      {!q.options && (
        <div className="mt-3 rounded-3xl bg-papel p-3 shadow-sm ring-1 ring-borda">
          <div className="text-[0.75rem] font-bold text-titulo">Alternativas (na figura da prova):</div>
          <Figuras q={q} only="alternativas" />
        </div>
      )}

      {!revealed && !sim && ds.length === 0 && (
        <div className="mt-3 rounded-3xl bg-ceu p-3 text-[0.75rem] leading-4 text-tinta/80" data-testid="sem-dica">
          <Lightbulb className="mr-1 inline h-4 w-4 align-[-3px]" /> Sem Dica do Tigrão nesta questão: a resolução ainda não foi escrita. Depois de responder, o gabarito oficial aparece normalmente.
        </div>
      )}
      {!revealed && ds.length > 0 && (
        <div className="mt-3 rounded-3xl bg-ouro-claro p-3 ring-1 ring-laranja/40" data-testid="dicas">
          {nDicas === 0 ? (
            <button onClick={() => setNDicas(1)} className="flex w-full items-center gap-2 text-left text-[0.8125rem] font-bold text-laranja-texto">
              <Lightbulb className="h-5 w-5 shrink-0" /> Pedir uma Dica do Tigrão <span className="ml-auto text-[0.6875rem] font-semibold text-tinta/70">acerto vale {XP.acertoComDica[1]} XP</span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[0.8125rem] font-extrabold text-laranja-texto"><Lightbulb className="h-5 w-5" /> Dica do Tigrão</div>
              {ds.slice(0, nDicas).map((d, k) => <p key={k} className="text-[0.8125rem] leading-5">{inline(d)}</p>)}
              {nDicas < ds.length && (
                <button onClick={() => setNDicas(nDicas + 1)} className="rounded-full bg-papel px-3 py-1.5 text-[0.75rem] font-bold text-laranja-texto ring-1 ring-laranja/40">
                  Mais uma dica (acerto vale {XP.acertoComDica[Math.min(nDicas + 1, 2)]} XP)
                </button>
              )}
              <p className="text-[0.625rem] leading-3 text-tinta/70">{dica2026 ? "Dica elaborada com IA, aguardando revisão do professor." : q.explanation?.author === "IA" ? "Trecho da resolução gerada por IA, ainda não revisada pelo professor." : "Trecho da resolução escrita por IA (Chico), aguardando revisão do professor."}</p>
            </div>
          )}
        </div>
      )}

      {!sim && !revealed && <GuiaTigrao key={q.id} q={q} />}

      {sim && <p className="mt-3 text-center text-[0.6875rem] font-semibold text-tinta/75">Modo prova: gabarito e resolução só aparecem no final.</p>}

      {longa && !altsVisiveis && !revealed && !chosen && (
        <button onClick={irParaAlternativas} data-testid="ir-alternativas"
          className="anim-sobe fixed bottom-4 [.com-pomo_&]:bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-noite px-4 py-2.5 text-[0.8125rem] font-extrabold text-white shadow-xl ring-2 ring-white">
          <ArrowDown className="h-4 w-4" /> Ir para as alternativas
        </button>
      )}

      <div ref={altsRef} className={`mt-3 scroll-mt-3 ${q.options ? "space-y-2.5" : "grid grid-cols-5 gap-2"}`} data-testid="alternativas">
        {letras.map((o) => {
          const isChosen = chosen === o.letter;
          const isAns = o.letter === q.answer;
          let cls = "bg-papel ring-borda";
          if (sim && isChosen) cls = "bg-azul-claro ring-azul";
          if (revealed && isAns) cls = "bg-teal-claro ring-teal";
          if (revealed && isChosen && !isAns) cls = "bg-vermelho-claro ring-vermelho anim-shake";
          return (
            <button key={o.letter} onClick={() => choose(o.letter)} disabled={revealed} aria-label={`Alternativa ${o.letter}`}
              className={`${cls} flex w-full items-start gap-3 rounded-2xl p-3 text-left ring-2 transition active:scale-[.98] ${q.options ? "" : "justify-center"}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl font-black ${revealed && isAns ? "bg-teal text-white" : revealed && isChosen ? "bg-vermelho text-white" : isChosen ? "bg-azul text-white" : "bg-ceu text-titulo"}`}>
                {o.letter}
              </span>
              {revealed && (isAns || isChosen) && (
                <span className={`-ml-2 mt-1.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white ${isAns ? "bg-teal" : "bg-vermelho"}`} aria-label={isAns ? "resposta certa" : "sua resposta, errada"} data-testid={isAns ? "marca-certa" : "marca-errada"}>
                  {isAns ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                </span>
              )}
              {(o.text || o.img) && (
                <span className="pt-1 text-[0.875rem] leading-5">
                  {o.text}
                  {o.img && <img src={o.img.src} alt={`Alternativa ${o.letter}`} width={o.img.width} height={o.img.height} loading="lazy" className="mt-1 block h-auto max-h-40 w-auto max-w-full rounded-lg bg-white" />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div ref={feedbackRef} className="anim-pop mt-4 scroll-mt-3 space-y-3">
          <ReacaoTigrao q={q} correct={correct} gain={gain} sorte={frase.sorte} titulo={correct ? frase.ok : frase.erro} nDicas={nDicas} marco={marco} onReview={() => resolucaoRef.current?.focus()} />
          <div ref={resolucaoRef} tabIndex={-1} role="region" aria-label="Resolução da questão" className="scroll-mt-4 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-texto"><Resolucao q={q} /></div>
        </div>
      )}

      {(revealed || (sim && chosen)) && (
        <button onClick={() => avancar(chosen)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-azul py-3.5 font-titulo text-lg font-extrabold text-white shadow-md active:scale-95">
          {ultima ? "Ver resultado" : sim ? "Confirmar e seguir" : "Próxima questão"} <ChevronRight className="h-5 w-5" />
        </button>
      )}
      {sim && !chosen && (
        <button onClick={() => avancar(null)} className="mt-4 w-full rounded-full bg-papel py-3 text-sm font-bold text-tinta/80 ring-1 ring-borda">
          {ultima ? "Deixar em branco e ver resultado" : "Pular (deixar em branco)"}
        </button>
      )}
    </div>
  );
}

/* Markdown simples das resoluções: **negrito**, listas "- ", parágrafos. */
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, k) => (part.startsWith("**") && part.endsWith("**") ? <b key={k}>{part.slice(2, -2)}</b> : part));
}

function SeloResolucao({ q }: { q: Question }) {
  const ex = q.explanation!;
  const base = "mb-3 rounded-2xl px-3 py-2 text-[0.75rem] font-extrabold leading-4";
  if (ex.author === "IA")
    return <div data-testid="selo" className={`${base} bg-ouro-claro text-titulo ring-2 ring-laranja`}>🤖 Resolução gerada por IA · Resolução ainda não revisada pelo professor</div>;
  if (ex.reviewed)
    return <div data-testid="selo" className={`${base} bg-teal-claro text-teal-texto ring-1 ring-teal`}>✅ Revisada pelo Prof. Silas</div>;
  return (
    <div data-testid="selo" className={`${base} bg-ouro-claro text-titulo ring-2 ring-laranja`}>
      🤖 Explicação gerada por IA ({ex.author.replace(/^IA \((.*)\)$/, "$1")}) · Aguardando revisão do professor
      {ex.lowConfidence && " · ⚠️ Confiança baixa: confira com atenção."}
    </div>
  );
}

function Secao({ titulo, children, testid }: { titulo: string; children: React.ReactNode; testid?: string }) {
  return (
    <div data-testid={testid}>
      <div className="mb-1 text-[0.75rem] font-black uppercase tracking-wide text-azul-texto">{titulo}</div>
      {children}
    </div>
  );
}
const Lista = ({ itens }: { itens: string[] }) => (
  <ul className="ml-4 list-disc space-y-1 marker:text-laranja">{itens.map((t, k) => <li key={k}>{inline(t.replace(/^(\*\*)?([a-záéíóúâêôãõç])/, (_m, b, c) => (b ?? "") + c.toUpperCase()))}</li>)}</ul>
);

/** Resolução em tópicos: Ideia-chave / Como resolver / Por que as outras estão erradas / Resposta (mesmo texto, só reorganizado). */
function ResolucaoTopicos({ q }: { q: Question }) {
  const r = estruturar(q.explanation!, q.answer);
  const ideias = r.conceito ? [`**${r.conceito.replace(/\.$/, "")}**${r.ideia.length ? ": " + r.ideia[0] : ""}`, ...r.ideia.slice(1)] : r.ideia;
  return (
    <div className="space-y-3 text-[0.875rem] leading-5" data-testid="resolucao-topicos">
      {ideias.length > 0 && <Secao titulo="💡 Ideia-chave" testid="sec-ideia"><Lista itens={ideias} /></Secao>}
      {r.passos.length > 0 && <Secao titulo="🧭 Como resolver" testid="sec-como"><Lista itens={r.passos} /></Secao>}
      {r.outras.length > 0 && <Secao titulo="🚫 Por que as outras estão erradas" testid="sec-outras"><Lista itens={r.outras} /></Secao>}
      {q.explanation!.commonMistake && <Secao titulo="⚠️ Erro comum"><Lista itens={[q.explanation!.commonMistake]} /></Secao>}
      <div className="rounded-2xl bg-teal-claro px-3 py-2 font-bold text-titulo" data-testid="sec-resposta">
        ✅ Resposta: {r.resposta}{r.porQue ? <span className="font-semibold"> · {inline(r.porQue)}</span> : null}
      </div>
    </div>
  );
}

function Resolucao({ q }: { q: Question }) {
  const ex = q.explanation;
  return (
    <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
      <div className="mb-2 flex items-center gap-2">
        <img src={T + "avatar.webp"} className="h-8 w-8 rounded-full object-cover" alt="" />
        <span className="font-titulo text-lg font-extrabold text-azul-texto">Resolução comentada</span>
      </div>
      <div className="mb-3 rounded-2xl bg-teal-claro px-3 py-2 text-[0.8125rem] font-bold text-tinta">✅ Gabarito oficial (Inep): letra {q.answer}{q.options ? <> — <OpcaoResumo q={q} letter={q.answer} /></> : ""}</div>
      {ex ? (
        <>
          <SeloResolucao q={q} />
          <ResolucaoTopicos q={q} />
        </>
      ) : (
        <p className="text-[0.8125rem] text-tinta/85">A resolução comentada desta questão ainda não foi escrita. Confira o gabarito oficial acima.</p>
      )}
      <div className="mt-3 border-t border-borda pt-2 text-[0.6875rem] leading-4 text-tinta/75">
        {fonteQuestao(q)}.{" "}
        <a className="inline-flex items-center gap-0.5 font-bold text-azul-texto underline" href={INEP} target="_blank" rel="noreferrer">provas e gabaritos <ExternalLink className="h-3 w-3" /></a>
      </div>
    </div>
  );
}

/** Estratégias de leitura; não revelam alternativa nem contam como dica pontuada. */
function segundaEtapaTigrao(q: Question) {
  if (q.id === "ENEM-CN-2026-REG-D2-C7-Q104") {
    return "Pense na mesma corda, com a mesma tensão. Quando o dedo aperta o traste, que trecho da corda fica livre para vibrar? Compare esse trecho nas duas situações antes de escolher.";
  }
  if (q.figures.length > 0) return "Cruze a figura com o comando: que rótulo, medida ou tendência confirma sua leitura? Teste uma alternativa usando esse detalhe.";
  if (MATERIA.id === "fisica" || MATERIA.id === "matematica") return "Se houver números, confira as unidades ou faça uma estimativa. Se não houver, teste cada explicação com uma condição que o enunciado dá.";
  return "Escolha uma alternativa e procure no enunciado um trecho que a sustente ou contradiga. Depois faça o mesmo com outra que pareça plausível.";
}

function GuiaTigrao({ q }: { q: Question }) {
  const [aberto, setAberto] = useState(false);
  const [passo2, setPasso2] = useState(false);
  const controle = useRef<HTMLButtonElement>(null);
  const texto1 = q.figures.length > 0
    ? "Primeiro, acha o que a questão está pedindo. Depois volta pra figura: título, rótulos e unidades ajudam a decidir o que vale observar."
    : "Começa pela última pergunta do enunciado. Sabendo o que ela quer, volta ao texto e separa só os dados que ajudam a responder.";
  const texto2 = segundaEtapaTigrao(q);
  function fechar() {
    setAberto(false);
    setPasso2(false);
    controle.current?.focus();
  }
  return (
    <aside className="mt-3 rounded-2xl bg-papel p-2.5 ring-1 ring-borda" aria-label="Ajuda de leitura do Tigrão" data-testid="guia-tigrao"
      onKeyDown={(e) => { if (aberto && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); } }}>
      <button ref={controle} type="button" className="flex min-h-11 w-full items-center gap-2 rounded-xl text-left text-titulo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-texto"
        aria-expanded={aberto} aria-controls="tigrao-guia-leitura" onClick={() => { if (aberto) fechar(); else setAberto(true); }}>
        <span className="grid h-11 w-11 shrink-0 place-items-center">
          <Vestido fonte="0.52rem"><img src={T + "acena.webp"} alt="" className={`tigrao-guia-avatar h-10 w-10 rounded-full object-cover ring-2 ring-azul-claro ${aberto ? "tigrao-guia-aberto" : ""}`} /></Vestido>
        </span>
        <span className="min-w-0 flex-1"><span className="block text-[0.6875rem] font-extrabold uppercase tracking-wide text-azul-texto">Tigrão copiloto</span><span className="block text-sm font-bold">{aberto ? "Fechar meu conselho" : "Por onde eu começo?"}</span></span>
        <ChevronRight aria-hidden="true" className={`mr-1 h-4 w-4 shrink-0 ${aberto ? "rotate-90" : ""}`} />
      </button>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{aberto ? passo2 ? `Passo 2. ${texto2}` : `Passo 1. ${texto1}` : ""}</span>
      <div id="tigrao-guia-leitura" hidden={!aberto} className="mt-2 rounded-xl bg-ceu px-3 py-2 text-[0.8125rem] font-semibold leading-5 text-tinta">
        <p><strong>1. Leia o comando.</strong> {texto1}</p>
        <button type="button" className="mt-1 min-h-11 rounded-lg px-1 text-left font-extrabold text-azul-texto underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-azul-texto"
          aria-expanded={passo2} aria-controls="tigrao-guia-estrategia" onClick={() => setPasso2(!passo2)}>
          {passo2 ? "Ocultar o passo 2" : "Quero uma estratégia"}
        </button>
        <p id="tigrao-guia-estrategia" hidden={!passo2} data-testid="tigrao-passo-2" className="mt-1"><strong>2. Teste seu raciocínio.</strong> {texto2}</p>
      </div>
    </aside>
  );
}

/* ---------- reações do Tigrão (acerto, erro, sequência, erro recuperado, meta do dia, bônus surpresa) ---------- */
type Reacao = "acerto" | "erro" | "sequencia" | "recuperou" | "meta" | "surpresa";
function tipoReacao(correct: boolean, g: Gain | null): Reacao {
  if (!correct) return "erro";
  if (g?.metaBatida) return "meta";
  if (g?.recuperou) return "recuperou";
  if (g?.sequencia && g.sequencia >= 2) return "sequencia";
  if (g?.surpresa) return "surpresa";
  return "acerto";
}
/** Cada reação usa uma arte/expressão diferente do Tigrão (mesmas artes de public/tigrao, variando recorte, moldura e animação). */
const VISUAL: Record<Reacao, { img: string; emoji: string; moldura: string; fundo: string; alt: string }> = {
  acerto: { img: "avatar.webp", emoji: "🎉", moldura: "", fundo: "bg-teal text-white", alt: "Tigrão comemorando" },
  surpresa: { img: "avatar.webp", emoji: "🎁", moldura: "ring-4 ring-ouro-claro", fundo: "bg-teal text-white", alt: "Tigrão com um presente" },
  erro: { img: "busto.webp", emoji: "🤔", moldura: "", fundo: "bg-vermelho-claro text-tinta ring-2 ring-vermelho/40", alt: "Tigrão pensativo, dando força" },
  sequencia: { img: "avatar.webp", emoji: "🔥", moldura: "ring-4 ring-laranja", fundo: "bg-gradient-to-r from-laranja-escuro to-laranja text-white", alt: "Tigrão animado com a sequência" },
  recuperou: { img: "acena.webp", emoji: "💪", moldura: "ring-4 ring-white", fundo: "bg-gradient-to-r from-teal to-azul text-white", alt: "Tigrão vibrando com o erro recuperado" },
  meta: { img: "cena.webp", emoji: "🏆", moldura: "ring-4 ring-ouro-claro", fundo: "bg-gradient-to-r from-noite to-azul text-white", alt: "Tigrão no laboratório comemorando a meta" },
};
function falaTigrao(tipo: Reacao, q: Question, g: Gain | null, sorte: number): { titulo?: string; fala: string } {
  const c = q.explanation?.keyConcept?.replace(/\.$/, "");
  const n = g?.sequencia ?? 0;
  const um = (xs: string[]) => xs[Math.floor(sorte * xs.length) % xs.length];
  switch (tipo) {
    case "erro":
      if (!q.explanation) return { fala: `Oxe, essa pegou! O gabarito é ${q.answer}. Volta ao enunciado e procura um dado que ajude a testar essa alternativa.` };
      return { fala: um([
        c ? `Oxe, essa pegou! O pulo do gato aqui é: ${c}.` : "Oxe, essa pegou! Bora ver a resolução juntos.",
        `Vixe, quase! O gabarito é ${q.answer}. Lê a resolução comigo, sem aperreio.`,
        "Errar aqui é treino. Essa volta na sua revisão e aí você pega de jeito.",
        c ? `Calma! Revê só isto: ${c}. Depois a próxima vem mais fácil.` : "Calma! Respira, lê a resolução e bora pra próxima.",
      ]) };
    case "meta":
      return { titulo: "Meta do dia batida! 🎯", fala: um([`${META_DIARIA} questões hoje! Tô orgulhoso de você, visse? +${XP.metaDiaria} XP de bônus.`, `Bateu as ${META_DIARIA} de hoje. Dever cumprido! +${XP.metaDiaria} XP de bônus.`]) };
    case "recuperou":
      return { titulo: "Virou o jogo! 💪", fala: um(["O que pegou antes, agora você acertou. Isso é aprender de verdade!", "Esse erro agora é acerto. Arretado demais!"]) };
    case "sequencia":
      return { titulo: `${n} dias seguidos! 🔥`, fala: um([`Constância é o que pesa no ENEM. Bora manter o foguinho aceso!`, `Oxente, ${n} dias sem falhar! Tô orgulhoso, visse?`]) };
    case "surpresa":
      return { titulo: "Bônus surpresa! 🎁", fala: um([`Ó o presente: +${XP.surpresa} XP extra por essa resposta!`, `Hoje o Tigrão tá generoso: +${XP.surpresa} XP de bônus!`]) };
    default:
      return { fala: um([`Arretado! Mandou bem em ${q.area}.`, c ? `Isso aí! Você pegou a ideia: ${c}.` : "Isso aí! Raciocínio no ponto.", "Massa! Leu com calma e acertou. Na prova é assim."]) };
  }
}
function ReacaoTigrao({ q, correct, gain, sorte, titulo, nDicas, marco, onReview }: { q: Question; correct: boolean; gain: Gain | null; sorte: number; titulo: string; nDicas: number; marco?: ReturnType<typeof marcoCombo>; onReview: () => void }) {
  const tipo = tipoReacao(correct, gain);
  const v = VISUAL[tipo];
  const f = falaTigrao(tipo, q, gain, sorte);
  const festa = tipo === "meta" || tipo === "sequencia" || tipo === "recuperou" || !!gain?.dominioUp;
  const cls = `h-24 w-24 rounded-2xl object-cover ${v.moldura}`;
  return (
    <div className={`relative overflow-hidden rounded-3xl p-3 ${v.fundo}`} data-testid="reacao-tigrao" data-reacao={tipo} data-gesto={correct ? "acerto" : "erro"}>
      {correct && <Confete n={festa ? 26 : 14} />}
      <div className="relative flex items-center gap-3">
        <div className="relative shrink-0">
          <Vestido fonte="0.75rem" className="tigrao-gesto" ><img src={T + v.img} alt={v.alt} className={`block ${cls}`} data-expressao={tipo} /></Vestido>
          <span className="anim-estrela absolute -right-2 -top-2 text-2xl">{v.emoji}</span>
        </div>
        <div className="min-w-0">
          <div className="font-titulo text-xl font-extrabold leading-6">{f.titulo ?? titulo}</div>
          <div className="text-sm font-semibold opacity-90" data-testid="xp-feedback">
            {correct ? `+${gain?.xp ?? XP.acerto} XP` : `Gabarito oficial: letra ${q.answer}. Sem XP desta vez — vale pela revisão!`}
          </div>
          {correct && nDicas > 0 && <div className="text-xs font-bold">💡 Com {plural(nDicas, "dica", "dicas")}: acerto vale {XP.acertoComDica[Math.min(nDicas, 2)]} XP.</div>}
        </div>
      </div>
      <div className={`relative mt-2 rounded-2xl px-3 py-2 text-[0.8125rem] font-semibold leading-5 ${correct ? "bg-papel/95 text-tinta" : "bg-papel text-tinta"}`} data-testid="fala-tigrao">
        <p><span className="font-extrabold text-azul-texto">Tigrão:</span> {f.fala}</p>
        {q.explanation && <button type="button" onClick={onReview} className="mt-1 min-h-11 rounded-xl px-1 font-extrabold text-azul-texto underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-azul-texto">
          {correct ? "Conferir o raciocínio" : "Rever comigo"}
        </button>}
      </div>
      <div className="relative mt-2 flex flex-wrap gap-1.5 text-[0.75rem] font-extrabold">
        {marco && <span className={`anim-pop rounded-full px-2.5 py-1 ${marco.nivel === 3 ? "bg-noite text-ouro-destaque ring-2 ring-laranja text-sm" : marco.nivel === 2 ? "bg-laranja text-white ring-2 ring-ouro-claro" : "bg-laranja-claro text-laranja-texto"}`} data-testid="combo" data-nivel={marco.nivel}>{marco.texto}</span>}
        {gain?.superado && <span className="anim-sobe rounded-full bg-papel px-2.5 py-1 text-titulo ring-2 ring-teal" data-testid="chip-superado">💪 Erro superado!</span>}
        {gain?.recuperou && <span className="anim-sobe rounded-full bg-papel px-2.5 py-1 text-teal-texto ring-2 ring-teal" data-testid="chip-recuperou">🔁 Erro recuperado! +{XP.revisao} XP de revisão</span>}
        {!!gain?.surpresa && <span className="anim-sobe rounded-full bg-ouro-claro px-2.5 py-1 text-titulo ring-2 ring-laranja" data-testid="bonus-surpresa">🎁 Bônus surpresa: +{gain.surpresa} XP</span>}
        {!!gain?.sequencia && gain.sequencia >= 2 && <span className="anim-sobe rounded-full bg-laranja-claro px-2.5 py-1 text-laranja-texto">🔥 {gain.sequencia} dias seguidos</span>}
        {!correct && <span className="rounded-full bg-papel px-2.5 py-1 text-tinta ring-1 ring-borda">🔁 Ela volta na sua revisão de erros.</span>}
        {gain?.metaBatida && <span className="anim-sobe rounded-full bg-ouro-claro px-2.5 py-1 text-titulo">🎯 Meta do dia batida! +{XP.metaDiaria} XP</span>}
        {gain?.missoes.map((m) => <span key={m} className="rounded-full bg-papel px-2.5 py-1 text-tinta">🗓️ Missão cumprida: {m}</span>)}
        {gain?.levelUp && <span className="rounded-full bg-papel px-2.5 py-1 text-tinta">⬆️ Subiu de nível: {gain.levelUp}!</span>}
        {gain?.newBadges.map((b) => <span key={b} className="rounded-full bg-papel px-2.5 py-1 text-tinta">🏅 Nova medalha: {badgeLabel(b).nome}</span>)}
      </div>
      {gain?.dominioUp && (
        <div role="status" className="anim-pop relative mt-2 rounded-2xl bg-ouro-claro px-3 py-2 text-[0.8125rem] font-extrabold text-titulo ring-2 ring-laranja" data-testid="dominio-up">
          🏅 Subiu de nível em {gain.dominioUp.tema}: agora você está em <b>{gain.dominioUp.nivel}</b>!
        </div>
      )}
    </div>
  );
}

function Confete({ n = 14 }: { n?: number }) {
  const cores = ["#f08a24", "#ffd166", "#ffffff", "#9cc3ff", "#2453a6"];
  return (
    <>
      {Array.from({ length: n }).map((_, k) => (
        <span key={k} className="confete" aria-hidden="true" style={{ left: `${(k * 37 + 5) % 100}%`, top: -10, background: cores[k % cores.length], animationDelay: `${(k % 7) * 0.07}s` }} />
      ))}
    </>
  );
}

/* ---------- RESULTADO ---------- */
function Resultado(p: {
  mode: Mode; topic: string | null; sessao?: Quiz; items: Item[]; xp: number; badges: string[]; levelUp: string | null; missoes: string[]; seconds: number; dominioUps?: string[]; missaoOk?: boolean;
  state: State; onHome: () => void; onAgain: () => void;
}) {
  const sim = isSim(p.mode);
  const score = p.items.filter((it) => it.chosen === it.q.answer).length;
  const total = p.items.length;
  const brancos = p.items.filter((it) => !it.chosen).length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const otimo = pct >= 70;
  const baixo = pct < 40;
  const [aberta, setAberta] = useState<string | null>(null);
  const primeiraRevisao = p.items.find((it) => it.chosen !== it.q.answer);
  const primeiraRevisaoRef = useRef<HTMLButtonElement>(null);
  const msg = pct === 100 ? "GABARITOU! Que sessão, hein? 💯"
    : otimo ? MATERIA.fraseOtimo
      : !baixo ? "Tá no caminho! Revisa as resoluções e volta mais forte."
        : "Calma, todo astronauta começa no chão. Os erros já foram pra sua revisão — bora juntos! 🐾";
  const porTema = TOPICS.map((t) => {
    const its = p.items.filter((it) => it.q.area === t.name);
    return { t, n: its.length, ok: its.filter((it) => it.chosen === it.q.answer).length };
  }).filter((x) => x.n > 0);
  const tituloModo = sim ? `Resultado do ${SIMULADOS[p.mode as SimKind].nome}` : p.mode === "revisao" ? "Revisão concluída" : p.mode === "inteligente" ? "Treino inteligente" : p.mode === "rapido" ? "Treino rápido de 5" : p.mode === "missao" ? "Missão de hoje" : p.mode === "enem2026" ? "Treino ENEM 2026" : p.mode === "aula" ? "Missão da aula" : p.topic ?? "Mistão do dia";
  const faixa = faixaPct(pct);
  const terminouAula = p.mode === "aula" && total > 0 && total === p.sessao?.questions.length;
  return (
    <div className="space-y-4">
      <div className={`relative overflow-hidden rounded-[28px] p-5 text-center text-white shadow-md ${baixo ? "bg-azul" : "bg-noite"}`}>
        <div className="estrelas absolute inset-0" />
        {otimo && <Confete />}
        <div className="relative font-titulo text-sm font-extrabold uppercase tracking-wider text-white/85">{tituloModo}</div>
        <TigraoAnimado clip={otimo ? "anim_acerto" : baixo ? "anim_erro" : "anim_abertura"} poster={otimo ? "acena.webp" : baixo ? "busto.webp" : "avatar.webp"}
          alt={otimo ? "Tigrão comemorando" : baixo ? "Tigrão dando força" : "Tigrão acenando"}
          className="relative mx-auto mt-3 h-44 w-44 rounded-3xl object-cover ring-4 ring-white/70" imgClassName={otimo ? "anim-pulo" : baixo ? "anim-pensa" : "anim-float"} />
        <div className="relative mt-3 font-titulo text-5xl font-extrabold">{score}/{total}</div>
        <div className="relative text-sm font-bold text-white/90">
          {plural(score, "acerto", "acertos")} · <span className={`rounded-full px-2 py-0.5 font-extrabold ${faixa.chip}`} data-testid="pct-geral" data-faixa={faixa.id}>{pct}%</span>{sim ? ` · ${fmt(p.seconds)}` : ""}{sim && brancos ? ` · ${brancos} em branco` : ""}
        </div>
        <Balao className="sem-rabo relative mx-auto mt-3 w-fit">
          {terminouAula && <span className="mb-1 block font-extrabold text-azul-texto" data-testid="tigrao-missao-final">Missão da aula concluída! 🐾</span>}
          {msg}
        </Balao>
        {primeiraRevisao && (
          <button type="button" onClick={() => { setAberta(primeiraRevisao.q.id); primeiraRevisaoRef.current?.focus(); }}
            className="relative mx-auto mt-3 min-h-11 rounded-full bg-papel px-4 py-2 text-sm font-extrabold text-azul-texto shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            data-testid="tigrao-revisar-primeira">
            {primeiraRevisao.chosen ? "Revisar meu primeiro erro" : "Revisar a primeira questão em branco"}
          </button>
        )}
      </div>

      {p.missaoOk && (
        <div role="status" className="anim-pop relative overflow-hidden rounded-3xl bg-teal-claro p-4 text-center text-titulo ring-2 ring-teal" data-testid="missao-concluida">
          <Confete n={20} />
          <div className="relative font-titulo text-xl font-extrabold">🎯 Missão de hoje cumprida!</div>
          <div className="relative text-[0.8125rem] font-semibold">{p.state.daily.count >= META_DIARIA ? "Meta do dia batida" : "Dia contado"} e sequência em {plural(p.state.streak.count, "dia", "dias")} 🔥. Amanhã tem outra.</div>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat v={`+${p.xp}`} l="XP ganhos" cor="text-azul-texto" />
        <Stat v={`${p.state.streak.count}🔥`} l={p.state.streak.count === 1 ? "dia seguido" : "dias seguidos"} cor="text-laranja-texto" />
        <Stat v={levelOf(xpTotal(p.state)).cur.emoji} l={levelOf(xpTotal(p.state)).cur.title} cor="text-teal-texto" />
      </div>

      {sim && (
        <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="relatorio-tema">
          <div className="mb-2 font-titulo text-lg font-extrabold text-titulo">Relatório por tema</div>
          <div className="space-y-2">
            {porTema.map(({ t, n, ok }) => {
              const pt = Math.round((ok / n) * 100);
              const f = faixaPct(pt);
              return (
                <div key={t.name} className="text-[0.8125rem]" data-testid="tema-resultado" data-faixa={f.id}>
                  <div className="flex justify-between font-bold"><span>{t.emoji} {t.name}</span><span>{ok}/{n} · <span className={`rounded-full px-1.5 ${f.chip}`}>{pt}%</span></span></div>
                  <div className="mt-1"><Barra pct={pt} cor={f.barra} /></div>
                </div>
              );
            })}
          </div>
          <LegendaFaixas />
          <p className="mt-2 text-[0.6875rem] leading-4 text-tinta/70">Percentual de acertos neste simulado. Não é nota TRI do ENEM. Os erros já entraram na sua revisão.</p>
        </div>
      )}

      {(p.levelUp || p.badges.length > 0 || p.missoes.length > 0 || !!p.dominioUps?.length) && (
        <div className="anim-pop rounded-3xl bg-laranja-claro p-4 ring-2 ring-laranja">
          {[...new Set(p.dominioUps ?? [])].map((d) => <div key={d} className="text-sm font-bold" data-testid="resultado-dominio-up">🏅 Novo nível de domínio · {d}</div>)}
          {p.levelUp && <div className="font-titulo text-lg font-extrabold">⬆️ Subiu de nível! Agora você é {p.levelUp}</div>}
          {[...new Set(p.missoes)].map((m) => <div key={m} className="text-sm font-bold">🗓️ Missão cumprida: {m}</div>)}
          {[...new Set(p.badges)].map((b) => { const l = badgeLabel(b); return <div key={b} className="text-sm font-bold">{l.emoji} Medalha nova: {l.nome}</div>; })}
        </div>
      )}

      <div className="rounded-3xl bg-papel p-3 shadow-sm ring-1 ring-borda">
        <div className="mb-2 px-1 font-titulo text-lg font-extrabold text-titulo">{sim ? "Gabarito e resoluções" : "Revisão das questões"}</div>
        <div className="space-y-2">
          {p.items.map((it, k) => {
            const ok = it.chosen === it.q.answer;
            const open = aberta === it.q.id;
            return (
              <div key={it.q.id} className={`rounded-2xl p-2.5 ${ok ? "bg-teal-claro" : "bg-vermelho-claro"}`}>
                <button ref={primeiraRevisao?.q.id === it.q.id ? primeiraRevisaoRef : undefined} aria-expanded={open} className="flex w-full scroll-mt-4 items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-azul-texto" onClick={() => setAberta(open ? null : it.q.id)}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white ${ok ? "bg-teal" : "bg-vermelho"}`}>{ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}</span>
                  <span className="min-w-0 flex-1 text-[0.8125rem]">
                    <b>{k + 1}. {it.q.area}</b> · ENEM {it.q.year} Q{it.q.number}
                    <span className="block text-[0.6875rem] text-tinta/80">Sua: {it.chosen ? <>{it.chosen}) <OpcaoResumo q={it.q} letter={it.chosen} /></> : "em branco"}</span>
                    {!ok && <span className="block text-[0.6875rem] font-bold text-tinta">Gabarito: {it.q.answer}) <OpcaoResumo q={it.q} letter={it.q.answer} /></span>}
                  </span>
                  <ChevronRight className={`h-4 w-4 shrink-0 transition ${open ? "rotate-90" : ""}`} />
                </button>
                {open && (
                  <div className="mt-2 space-y-2">
                    <div className="rounded-2xl bg-papel p-3">
                      <Enunciado q={it.q} className="text-[0.8125rem] leading-5" />
                      <Figuras q={it.q} only="alternativas" />
                      {it.q.options && (
                        <ul className="mt-2 space-y-1">
                          {it.q.options.map((o) => {
                            const ans = o.letter === it.q.answer, mine = o.letter === it.chosen;
                            return (
                              <li key={o.letter} className={`rounded-xl px-2 py-1 text-[0.8125rem] ${ans ? "bg-teal-claro font-bold" : mine ? "bg-vermelho-claro" : ""}`}>
                                <b>{o.letter})</b> {o.text} {o.img && <img src={o.img.src} alt={`Alternativa ${o.letter}`} width={o.img.width} height={o.img.height} loading="lazy" className="my-1 inline-block h-auto max-h-28 w-auto max-w-full rounded bg-white align-middle" />} {ans && "✅"} {mine && !ans && "❌ (sua)"}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                    <Resolucao q={it.q} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={p.onHome} className="rounded-full bg-papel py-3 font-bold text-titulo shadow-sm ring-1 ring-borda">Início</button>
        <button onClick={p.onAgain} className="rounded-full bg-vermelho py-3 font-bold text-white shadow-md">Jogar de novo</button>
      </div>
    </div>
  );
}

function Stat({ v, l, cor }: { v: string; l: string; cor: string }) {
  return (
    <div className="rounded-2xl bg-papel p-2.5 shadow-sm ring-1 ring-borda">
      <div className={`font-titulo text-2xl font-extrabold ${cor}`}>{v}</div>
      <div className="truncate text-[0.6875rem] font-semibold text-tinta/75">{l}</div>
    </div>
  );
}

/* ---------- CONQUISTAS ---------- */
function ErrosSuperados() {
  const e = useExtras();
  return (
    <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="erros-superados">
      <div className="font-titulo text-lg font-extrabold text-titulo">💪 Erros superados: {e.superados}</div>
      <p className="mb-2 text-[0.75rem] text-tinta/80">Errou, revisou e acertou depois? Esse erro foi superado. Os erros voltam na revisão em 1, 3 e 7 dias.</p>
      <ol className="flex flex-wrap gap-1.5">
        {NIVEIS_SUPERADO.map((n) => (
          <li key={n.min} className={`rounded-full px-2.5 py-1 text-[0.75rem] font-bold ${e.superados >= n.min ? "bg-teal-claro text-titulo" : "bg-desligado text-tinta/70"}`} data-ok={e.superados >= n.min}>
            {e.superados >= n.min ? n.emoji : "🔒"} {n.nome} ({n.min})
          </li>
        ))}
      </ol>
      <div className="mt-2 text-[0.75rem] text-tinta/80">🏆 Recordes: {e.recordes.combo} seguidas · {plural(e.recordes.dia, "questão", "questões")} num dia</div>
    </div>
  );
}
function Conquistas({ state, onBack }: { state: State; onBack: () => void }) {
  const total = xpTotal(state);
  const lv = levelOf(total);
  const melhor = state.simulados.reduce((m, r) => Math.max(m, r.total ? Math.round((r.score / r.total) * 100) : 0), 0);
  const todas = ALL_BADGES();
  return (
    <div className="space-y-4">
      <Header title="Conquistas" onBack={onBack} />
      <div className="flex items-center gap-3 rounded-3xl bg-noite p-4 text-white shadow-md">
        <img src={T + "busto.webp"} className="h-20 w-20 rounded-2xl object-cover ring-4 ring-white/60" alt="Tigrão" />
        <div>
          <div className="text-xs font-bold uppercase text-white/80">Sua jornada de treino</div>
          <div className="font-titulo text-2xl font-extrabold leading-7">{lv.cur.emoji} {lv.cur.title}</div>
          <div className="text-xs text-white/90">{total} XP no total ({state.xp} em {MATERIA.nome}) · recorde de {plural(state.streak.best, "dia", "dias")} 🔥{state.simulados.length ? ` · melhor simulado ${melhor}%` : ""}</div>
        </div>
      </div>

      <ErrosSuperados />
      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="mb-2 font-titulo text-lg font-extrabold text-titulo">Níveis</div>
        <ol className="space-y-1.5" data-testid="niveis">
          {LEVELS.map((l, k) => {
            const done = total >= l.min;
            return (
              <li key={l.title} className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-sm ${k === lv.index ? "bg-azul text-white" : done ? "bg-teal-claro text-tinta" : "bg-desligado text-tinta"}`}>
                <span className="text-lg">{done ? l.emoji : "🔒"}</span><span className="flex-1 font-bold">{l.title}</span><span className="text-xs font-semibold">{l.min} XP</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[0.6875rem] leading-4 text-tinta/70">Os níveis medem XP, ou seja, treino e dedicação. Não são previsão de nota do ENEM. Pra saber onde você está, veja "Meu domínio".</p>
      </div>

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="mb-2 font-titulo text-lg font-extrabold text-titulo">Medalhas ({state.badges.length}/{todas.length})</div>
        <div className="grid grid-cols-3 gap-2">
          {todas.map((id) => {
            const l = badgeLabel(id);
            const tem = state.badges.includes(id);
            return (
              <div key={id} className={`rounded-2xl p-2 text-center ${tem ? "bg-laranja-claro ring-2 ring-laranja" : "bg-desligado ring-1 ring-borda"}`} title={l.desc}>
                <div className="text-2xl">{tem ? l.emoji : "🔒"}</div>
                <div className="text-[0.6875rem] font-bold leading-3.5 text-tinta">{l.nome}</div>
                <div className="mt-0.5 text-[0.625rem] leading-3 text-tinta/80">{l.desc}</div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="px-2 text-center text-[0.6875rem] text-tinta/70">Seu progresso fica salvo só neste aparelho (sem login). Em Ajustes dá pra gerar um código de backup.</p>
    </div>
  );
}

/* ---------- AJUSTES ---------- */
function Chave({ ligado, onChange, rotulo, testid, disabled }: { ligado: boolean; onChange: (v: boolean) => void; rotulo: string; testid: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} data-testid={testid} disabled={disabled} onClick={() => onChange(!ligado)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-40 ${ligado ? "bg-teal" : "bg-desligado"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${ligado ? "left-[1.375rem]" : "left-0.5"}`} />
    </button>
  );
}
function AjustesSom() {
  const som = useSom();
  const reduced = useReducedMotion();
  const vibraOk = vibracaoSuportada();
  const amostras: { s: Som; n: string }[] = [{ s: "acerto", n: "Acerto" }, { s: "erro", n: "Erro" }, { s: "combo", n: "Sequência" }, { s: "meta", n: "Meta" }, { s: "nivel", n: "Nível" }, { s: "abertura", n: "Tigrão" }];
  return (
    <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="ajustes-som">
      <div className="mb-2 font-titulo text-lg font-extrabold text-titulo">Som e vibração</div>
      <div className="flex items-center gap-3">
        {som.ligado ? <Volume2 className="h-5 w-5 text-azul-texto" /> : <VolumeX className="h-5 w-5 text-vermelho-texto" />}
        <div className="flex-1 text-sm font-bold">Efeitos sonoros<div className="text-[0.6875rem] font-semibold text-tinta/75">{som.ligado ? "Ligados" : "Desligados (modo silencioso)"}</div></div>
        <Chave ligado={som.ligado} rotulo="Som" testid="chave-som" onChange={(v) => { setSomPrefs({ ligado: v, volume: v && som.volume === 0 ? SOM_PADRAO.volume : som.volume }); if (v) setTimeout(() => tocar("acerto"), 0); }} />
      </div>
      <label className={`mt-3 flex items-center gap-3 ${som.ligado ? "" : "opacity-50"}`}>
        <Volume1 className="h-5 w-5 shrink-0 text-azul-texto" />
        <span className="sr-only">Volume</span>
        <input type="range" min={0} max={100} step={5} value={Math.round(som.volume * 100)} disabled={!som.ligado} aria-label="Volume" data-testid="volume"
          onChange={(e) => setSomPrefs({ volume: +e.target.value / 100 })} onPointerUp={() => tocar("acerto")} onKeyUp={() => tocar("toque")}
          className="h-2 flex-1 accent-laranja" />
        <span className="w-10 text-right text-sm font-black" data-testid="volume-valor">{Math.round(som.volume * 100)}%</span>
      </label>
      {som.ligado && (
        <div className="mt-3 flex flex-wrap gap-1.5" data-som="off">
          {amostras.map((a) => (
            <button key={a.s} onClick={() => tocar(a.s)} className="rounded-full bg-ceu px-2.5 py-1 text-[0.75rem] font-bold text-titulo">▶ {a.n}</button>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center gap-3 border-t border-borda pt-3">
        <Vibrate className="h-5 w-5 text-azul-texto" />
        <div className="flex-1 text-sm font-bold">Vibrar no acerto e nas comemorações
          <div className="text-[0.6875rem] font-semibold text-tinta/75">
            {!vibraOk ? "Este aparelho/navegador não vibra (ex.: iPhone)." : reduced ? "Desligada enquanto o sistema pede menos movimento." : som.vibrar ? "Ligada" : "Desligada"}
          </div>
        </div>
        <Chave ligado={som.vibrar} rotulo="Vibração" testid="chave-vibrar" onChange={(v) => { setSomPrefs({ vibrar: v }); if (v) setTimeout(() => haptico("acerto"), 0); }} />
      </div>
      <p className="mt-3 text-[0.6875rem] leading-4 text-tinta/75">Sons gerados no próprio aparelho, sem baixar nada. Nos simulados só tocam o início e o fim, pra não entregar o gabarito. Vale para todas as matérias.</p>
    </div>
  );
}

function AjustesLembrete() {
  const lb = useLembreteWeb();
  const [feito, setFeito] = useState(false);
  return (
    <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="ajustes-lembrete">
      <div className="mb-2 font-titulo text-lg font-extrabold text-titulo">Lembrete diário</div>
      <div className="flex items-center gap-3">
        <Bell className="h-5 w-5 text-azul-texto" />
        <div className="flex-1 text-sm font-bold">Lembrar de estudar
          <div className="text-[0.6875rem] font-semibold text-tinta/75">{lb.ligado ? `Todo dia às ${lb.hora}, pelo calendário do celular` : "Desligado"}</div>
        </div>
        <Chave ligado={lb.ligado} rotulo="Lembrete diário" testid="chave-lembrete" onChange={(v) => { setLembrete({ ligado: v }); setFeito(false); }} />
      </div>
      {lb.ligado && (
        <>
          <label className="mt-3 flex items-center gap-3 text-sm font-bold">
            <Clock className="h-5 w-5 text-azul-texto" />
            <span className="flex-1">Horário</span>
            <input type="time" value={lb.hora} data-testid="hora-lembrete" onChange={(e) => { if (e.target.value) { setLembrete({ hora: e.target.value }); setFeito(false); } }}
              className="rounded-xl bg-ceu px-3 py-1.5 font-black text-titulo" />
          </label>
          <button onClick={() => { baixarIcs(lb.hora); setFeito(true); }} data-testid="baixar-ics"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-laranja px-4 py-3 font-black text-white shadow active:scale-[.98]">
            <CalendarPlus className="h-5 w-5" /> Adicionar lembrete ao calendário
          </button>
          {feito && <p className="mt-2 text-[0.75rem] font-bold text-titulo" role="status">Pronto! Abra o arquivo baixado e toque em “Adicionar” no seu calendário.</p>}
        </>
      )}
      <p className="mt-3 text-[0.6875rem] leading-4 text-tinta/75">O site não manda notificações: cria um evento que se repete todo dia, com alerta, no calendário do seu celular (Google Agenda, Calendário do iPhone). Mudou o horário? Baixe de novo e apague o antigo. Nada é enviado pra lugar nenhum.</p>
    </div>
  );
}

const TEMAS: { id: Tema; nome: string }[] = [
  { id: "claro", nome: "Claro" },
  { id: "escuro", nome: "Escuro" },
  { id: "sistema", nome: "Seguir o sistema" },
];

function AjustesTema() {
  const tema = useTema();
  return (
    <fieldset className="min-w-0 rounded-3xl bg-papel p-4 text-tinta shadow-sm ring-1 ring-borda" data-testid="ajustes-tema">
      <legend className="sr-only">Aparência</legend>
      <div aria-hidden="true" className="mb-2 font-titulo text-lg font-extrabold text-titulo">Aparência</div>
      <div className="grid grid-cols-3 gap-2">
        {TEMAS.map(({ id, nome }) => (
          <label key={id} className="relative flex min-h-11 cursor-pointer items-center justify-center text-center">
            <input type="radio" name="aparencia" value={id} checked={tema === id} onChange={() => definirTema(id)} className="peer sr-only" />
            <span className="flex h-full w-full items-center justify-center rounded-xl bg-ceu px-1.5 py-2 text-sm font-bold leading-tight text-titulo peer-checked:bg-azul peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-azul-texto">
              {nome}
            </span>
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-tinta/75">A aparência fica salva neste navegador.</p>
    </fieldset>
  );
}

function Ajustes({ state, setState, onBack }: { state: State; setState: (s: State) => void; onBack: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [colado, setColado] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, setPendente] = useState<State | null>(null);
  const gerar = async () => {
    const c = await exportCode(state);
    setCodigo(c);
    try { await navigator.clipboard?.writeText(c); setMsg({ ok: true, t: "Código gerado e copiado! Guarde num lugar seguro (WhatsApp, e-mail)." }); }
    catch { setMsg({ ok: true, t: "Código gerado. Copie o texto abaixo e guarde num lugar seguro." }); }
  };
  const baixar = async () => {
    baixarArquivo(`tigrao-enem-progresso-${new Date().toLocaleDateString("sv-SE")}.txt`, await exportCode(state));
    setMsg({ ok: true, t: "Arquivo de backup baixado." });
  };
  const preparar = async (texto: string) => {
    try { setPendente(await importCode(texto)); setMsg(null); }
    catch (e) { setMsg({ ok: false, t: e instanceof Error && !(e instanceof SyntaxError) && !(e instanceof TypeError) ? e.message : "Código inválido ou incompleto. Confira se copiou tudo." }); }
  };
  return (
    <div className="space-y-4">
      <Header title="Ajustes" onBack={onBack} />
      {pendente && (
        <Confirmar titulo="Importar progresso?" ok="Importar" cancelar="Cancelar"
          texto={`O progresso deste aparelho (${state.xp} XP) será substituído pelo do código (${pendente.xp} XP, ${plural(Object.keys(pendente.answers).length, "questão respondida", "questões respondidas")}).`}
          onCancel={() => setPendente(null)}
          onOk={() => { setState(pendente); setPendente(null); setColado(""); setMsg({ ok: true, t: `Progresso importado: ${pendente.xp} XP. Bora continuar!` }); }} />
      )}

      <AjustesTema />
      <AjustesSom />
      <AjustesLembrete />
      <div className="rounded-3xl bg-papel p-4 text-[0.8125rem] leading-5 text-tinta shadow-sm ring-1 ring-borda" data-testid="sobre-app">
        <div className="mb-1 font-titulo text-lg font-extrabold text-titulo">Sobre o app</div>
        <p>As questões são das provas oficiais do ENEM, publicadas pelo Inep, com o gabarito oficial.</p>
        <p className="mt-1">O Tigrão ENEM é independente e não tem vínculo com o Inep nem com o MEC.</p>
        <p className="mt-1">É gratuito e sem anúncios. Classificação indicativa: Livre. Seu progresso fica só neste aparelho.</p>
        <p className="mt-1"><a className="font-bold text-azul-texto underline" href="https://tigrao-enem.vercel.app/privacidade" target="_blank" rel="noopener">Política de privacidade</a> · Contato: <a className="font-bold text-azul-texto underline" href="mailto:profsilasped@gmail.com">profsilasped@gmail.com</a></p>
      </div>
      <AjustesPomodoro state={state} setState={setState} />

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="mb-2 font-titulo text-lg font-extrabold text-titulo">Tamanho da letra</div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tamanho da letra">
          {["Normal", "Grande", "Maior"].map((n, k) => (
            <button key={n} role="radio" aria-checked={state.prefs.fonte === k} onClick={() => setState({ ...state, prefs: { ...state.prefs, fonte: k as 0 | 1 | 2 } })}
              className={`rounded-2xl py-2.5 font-bold ${state.prefs.fonte === k ? "bg-azul text-white" : "bg-ceu text-titulo"}`} style={{ fontSize: `${0.875 + k * 0.125}rem` }}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="font-titulo text-lg font-extrabold text-titulo">Backup do progresso</div>
        <p className="mt-1 text-[0.75rem] leading-4 text-tinta/80">Vai trocar de celular? Gere um código (ou arquivo) aqui e importe no aparelho novo. Sem login, sem servidor: o código fica com você.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={gerar} className="flex items-center justify-center gap-1.5 rounded-full bg-azul py-2.5 text-sm font-bold text-white"><Upload className="h-4 w-4" /> Gerar código</button>
          <button onClick={baixar} className="flex items-center justify-center gap-1.5 rounded-full bg-ceu py-2.5 text-sm font-bold text-titulo"><Download className="h-4 w-4" /> Baixar arquivo</button>
        </div>
        {codigo && <textarea readOnly value={codigo} data-testid="codigo-export" onFocus={(e) => e.currentTarget.select()} aria-label="Código de backup"
          className="mt-2 h-20 w-full break-all rounded-2xl bg-ceu p-2 font-mono text-[0.6875rem]" />}

        <div className="mt-4 border-t border-borda pt-3 text-sm font-bold text-titulo">Importar</div>
        <textarea value={colado} onChange={(e) => setColado(e.target.value)} placeholder="Cole aqui o código TGR1..." aria-label="Colar código de backup"
          className="mt-1 h-20 w-full rounded-2xl bg-fundo p-2 font-mono text-[0.6875rem] ring-1 ring-borda" data-testid="codigo-import" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button disabled={!colado.trim()} onClick={() => preparar(colado)} className="rounded-full bg-teal py-2.5 text-sm font-bold text-white disabled:opacity-50">Importar código</button>
          <label className="flex cursor-pointer items-center justify-center rounded-full bg-ceu py-2.5 text-sm font-bold text-titulo">
            Abrir arquivo
            <input type="file" accept=".txt,.json,text/plain,application/json" className="sr-only"
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) await preparar(await f.text()); e.target.value = ""; }} />
          </label>
        </div>
        {msg && <p role="status" className={`mt-2 rounded-2xl px-3 py-2 text-[0.75rem] font-bold ${msg.ok ? "bg-teal-claro text-teal-texto" : "bg-vermelho-claro text-vermelho-texto"}`}>{msg.t}</p>}
      </div>

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda text-[0.75rem] leading-5 text-tinta/85">
        <div className="mb-1 font-titulo text-lg font-extrabold text-titulo">Sobre</div>
        <p><b>{AVISO}</b></p>
        <p className="mt-1">{QUESTIONS.length} questões de {MATERIA.nome} com gabarito oficial. {notaResolucoes()}</p>
        {MATERIA.id === "matematica" && <p className="mt-1">Questões de Matemática do 2º dia (caderno azul) com tema escolhido por classificação automática (revisão do professor pendente). Algumas foram transcritas do PDF oficial do Inep; questões com texto incompleto, notação perdida ou figura não recuperada ficaram de fora.</p>}
        {MATERIA.id !== "fisica" && MATERIA.id !== "matematica" && <p className="mt-1">Questões de {MATERIA.nome} separadas do caderno de {MATERIA.area} por classificação automática (revisão do professor pendente). Algumas foram transcritas do PDF oficial do Inep; questões com texto incompleto ou figura não recuperada ficaram de fora.</p>}
        <p className="mt-1" data-testid="regras-jogo"><b>Como o jogo funciona:</b> acerto vale +{XP.acerto} XP; erro recuperado na revisão, +{XP.revisao} XP; meta de {META_DIARIA} questões no dia, +{XP.metaDiaria} XP. Em treinos (nunca em simulados), cerca de {Math.round(CHANCE_SURPRESA * 100)}% dos acertos ganham um bônus surpresa de +{XP.surpresa} XP. A sequência conta o dia com pelo menos 1 questão respondida, e você tem 1 dia de folga automático por semana.</p>
        <p className="mt-1">Provas originais: <a className="font-bold text-azul-texto underline" href={INEP} target="_blank" rel="noreferrer">gov.br/inep</a>.</p>
      </div>
    </div>
  );
}

/** Alternativa em resumo (resultado/revisão): texto e, se a alternativa for imagem, a própria imagem. */
function OpcaoResumo({ q, letter }: { q: Question; letter: string }) {
  const o = q.options?.find((x) => x.letter === letter);
  if (!o) return <span className="italic">alternativas na figura da prova</span>;
  return (
    <span data-testid="opcao-resumo">
      {o.text}
      {o.img && <img src={o.img.src} alt={`Alternativa ${o.letter}`} width={o.img.width} height={o.img.height} loading="lazy" className="my-1 block h-auto max-h-24 w-auto max-w-full rounded bg-white" />}
    </span>
  );
}

/* ---------- Pomodoro ---------- */
const NOME_FASE = { foco: "Foco", pausa: "Pausa", longa: "Pausa longa" } as const;
function PomoBarra(p: { pomo: Pomo; agora: number; emQuiz: boolean; emDescanso: boolean; onPausar: () => void; onContinuar: () => void; onParar: () => void; onQuestoes: () => void; onDescanso: () => void }) {
  const { pomo } = p;
  const rest = restante(pomo, p.agora);
  const pausado = !!pomo.pausadoEm;
  return (
    <div className="fixed inset-x-0 bottom-3 z-40 mx-auto flex w-[calc(100%-1.5rem)] max-w-md items-center gap-2 rounded-full bg-noite px-3 py-2 text-white shadow-xl md:max-w-[760px]"
      data-testid="pomo-barra" role="timer" aria-label={`Pomodoro: ${NOME_FASE[pomo.fase]}, ${mmss(rest)} restantes${pausado ? ", pausado" : ""}`}>
      <span aria-hidden>{pomo.fase === "foco" ? "🍅" : "☕"}</span>
      <span className="text-[0.75rem] font-bold" data-testid="pomo-fase">{pomo.fim ? "Pausa acabou!" : NOME_FASE[pomo.fase]}{pausado && " · pausado"}</span>
      <span className="font-titulo text-lg font-extrabold tabular-nums" data-testid="pomo-tempo">{mmss(rest)}</span>
      <span className="ml-auto flex items-center gap-1.5">
        {pomo.fase === "foco" && !p.emQuiz && <button onClick={p.onQuestoes} className="rounded-full bg-white/15 px-3 py-1 text-[0.75rem] font-bold">Questões</button>}
        {pomo.fase !== "foco" && !p.emDescanso && <button onClick={p.onDescanso} className="rounded-full bg-white/15 px-3 py-1 text-[0.75rem] font-bold">Descanso</button>}
        {!pomo.fim && (pausado
          ? <button onClick={p.onContinuar} aria-label="Continuar Pomodoro" className="grid h-8 w-8 place-items-center rounded-full bg-teal"><Play className="h-4 w-4" /></button>
          : <button onClick={p.onPausar} aria-label="Pausar Pomodoro" className="grid h-8 w-8 place-items-center rounded-full bg-white/15"><Pause className="h-4 w-4" /></button>)}
        <button onClick={p.onParar} aria-label="Encerrar Pomodoro" className="grid h-8 w-8 place-items-center rounded-full bg-white/15"><X className="h-4 w-4" /></button>
      </span>
    </div>
  );
}
function Descanso(p: { pomo: Pomo; agora: number; ganho: Gain | null; cfg: PomoCfg; onFoco: () => void; onParar: () => void }) {
  const reduced = useReducedMotion();
  const { pomo } = p;
  if (pomo.fase === "foco") return null;
  const longa = pomo.fase === "longa";
  const noCiclo = ((pomo.ciclos - 1) % 4) + 1;
  return (
    <div className="anim-pop rounded-3xl bg-noite p-5 text-center text-white shadow-md" data-testid="descanso" data-fase={pomo.fase}>
      <div className="font-titulo text-sm font-extrabold uppercase tracking-wider text-ouro-destaque">{longa ? "Pausa longa" : "Pausa"} · ciclo {noCiclo} de 4</div>
      <img src={T + (longa ? "cena.webp" : "acena.webp")} alt="Tigrão descansando" className={`mx-auto mt-3 h-44 w-44 rounded-3xl object-cover ring-4 ring-white/20 ${reduced ? "" : "animate-pulse [animation-duration:4s]"}`} />
      <div className="mt-3 font-titulo text-5xl font-extrabold tabular-nums" data-testid="descanso-tempo">{mmss(restante(pomo, p.agora))}</div>
      <p className="mt-2 text-sm">{pomo.fim ? "Pausa acabou! Bora pro próximo foco?" : longa ? "4 ciclos! Levanta, bebe água, alonga. O Tigrão tá orgulhoso." : "Respira, olha pra longe da tela e bebe água. Já já a gente volta."}</p>
      {p.ganho && <p className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[0.8125rem] font-bold" data-testid="pomo-ganho">🍅 Ciclo completo: +{p.ganho.xp} XP{p.ganho.newBadges.length ? ` · Medalha: ${p.ganho.newBadges.map((b) => `${badgeLabel(b).emoji} ${badgeLabel(b).nome}`).join(", ")}` : ""}{p.ganho.missoes.length ? ` · Missão: ${p.ganho.missoes.join(", ")}` : ""}</p>}
      <div className="mt-4 flex justify-center gap-2">
        <button onClick={p.onFoco} className="rounded-full bg-laranja-escuro px-5 py-2.5 font-bold">{pomo.fim ? `Começar foco de ${p.cfg.foco} min` : "Pular pausa"}</button>
        <button onClick={p.onParar} className="rounded-full bg-white/15 px-5 py-2.5 font-bold">Encerrar</button>
      </div>
    </div>
  );
}
function AjustesPomodoro({ state, setState }: { state: State; setState: (s: State) => void }) {
  const c = state.prefs.pomo;
  const campos: { k: keyof PomoCfg; n: string }[] = [{ k: "foco", n: "Foco" }, { k: "pausa", n: "Pausa" }, { k: "longa", n: "Pausa longa" }];
  const [rasc, setRasc] = useState<Record<string, string>>({});
  const gravar = (k: keyof PomoCfg) => {
    const v = Math.round(Number(rasc[k] ?? c[k]));
    const [a, b] = POMO_LIMITES[k];
    setRasc({ ...rasc, [k]: undefined as unknown as string });
    if (!Number.isFinite(v)) return;
    setState({ ...state, prefs: { ...state.prefs, pomo: { ...c, [k]: Math.min(b, Math.max(a, v)) } } });
  };
  return (
    <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="ajustes-pomodoro">
      <div className="mb-1 font-titulo text-lg font-extrabold text-titulo">🍅 Pomodoro</div>
      <p className="mb-2 text-[0.75rem] text-tinta/80">Pausa longa a cada 4 ciclos. Cada foco completo vale {XP.pomodoro} XP. Vale para o próximo foco ou pausa.</p>
      <div className="grid grid-cols-3 gap-2">
        {campos.map(({ k, n }) => (
          <label key={k} className="text-[0.75rem] font-bold text-titulo">{n} (min)
            <input type="number" inputMode="numeric" min={POMO_LIMITES[k][0]} max={POMO_LIMITES[k][1]} value={rasc[k] ?? String(c[k])} data-testid={"pomo-" + k}
              onChange={(e) => setRasc({ ...rasc, [k]: e.target.value })} onBlur={() => gravar(k)} onKeyDown={(e) => e.key === "Enter" && gravar(k)}
              className="mt-1 w-full rounded-xl bg-ceu px-2 py-2 text-base font-bold" />
          </label>
        ))}
      </div>
    </div>
  );
}

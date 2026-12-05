import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Aparencia from "./Aparencia";
import {
  ArrowLeft, BookOpen, Brain, CalendarCheck, Check, ChevronRight, Clock, Download, ExternalLink, Flame, Gauge, Lightbulb, MessageCircle, RotateCcw,
  ArrowDown, Bell, CalendarPlus, Pause, Play, Settings, Sparkles, Target, Timer, Trophy, Upload, Vibrate, Volume1, Volume2, VolumeX, X, Zap, ZoomIn,
} from "lucide-react";
import { baixarIcs, setLembrete, useLembreteWeb } from "./calendario";
import { SOM_PADRAO, setModoProva, setSomPrefs, haptico, tocar, useSom, vibracaoSuportada, vibrar, type Som } from "./som";
import { LETTERS, MATERIA, QUESTIONS, TOPICS, byTopic, dicas, figuraAlt, plural, topicInfo, type Option, type Question } from "./data";
import {
  ALL_BADGES, CHANCE_SURPRESA, DOMINIO, LEVELS, META_DIARIA, NIVEIS_DOMINIO, SIMULADOS, XP, addDays, badgeLabel, dominioSub, dominioTema, dueReviews, folgaDisponivel,
  levelOf, xpTotal, load, missoes, nivelDominio, practiceSet, proximoPasso, registerAnswer, registerPomodoro, registerSimulado, POMO_LIMITES, type PomoCfg, reviewSet, save, scheduledReviews, simuladoDisponivel,
  simuladoSet, smartSet, missaoSet, semanasDeEstudo, subtemas, temaMaisFraco, topicStats, weekId, type Gain, type SimKind, type State,
} from "./game";
import { estruturar } from "./resolucao";
import { lerRetomada, limparRetomada, questoesDe, salvarRetomada, type Retomada } from "./retomar";
import { avancar, continuar, iniciarFoco, lerPomo, mmss, pausar, restante, salvarPomo, type Pomo } from "./pomodoro";
import { baixarArquivo, exportCode, importCode } from "./backup";
import Estacao from "./Estacao";
import { registrarAtividade } from "./turmas-cliente";
import { energiaRpg, etapaRpg, metaRpg, moverPorSetaRpg, NOME_RPG, perguntasRpg, podeMoverRpg, salaRpg, SALAS_RPG, sentinelaRpg, TURNOS_RPG } from "./rpg";
import {
  ACESSORIOS, NIVEIS_SUPERADO, POS_CLASSE, concluirMissao, equipar, extras, liberar, marcoCombo, registrarRecordes, registrarSuperado, useExtras, type Ctx,
} from "./engaj";

type Mode = "pratica" | "inteligente" | "rapido" | "missao" | "revisao" | "rpg" | SimKind;
const isSim = (m: Mode): m is SimKind => m === "mini" || m === "completo";
type Quiz = { mode: Mode; topic: string | null; questions: Question[]; revisao: string[]; retomada?: Retomada };
type Screen =
  | { name: "home" }
  | { name: "temas" }
  | { name: "mapa-rpg" }
  | { name: "estacao" }
  | { name: "dominio" }
  | { name: "conquistas" }
  | { name: "ajustes" }
  | { name: "armario" }
  | { name: "descanso" }
  | ({ name: "quiz" } & Quiz)
  | { name: "resultado"; mode: Mode; topic: string | null; items: Item[]; xp: number; badges: string[]; levelUp: string | null; missoes: string[]; seconds: number; dominioUps: string[]; missaoOk?: boolean; turnosRpg?: number };
type Item = { q: Question; chosen: string | null };

const T = "./tigrao/";
const INEP = "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos";
const AVISO = "Questões oficiais do ENEM (Inep). App independente, sem vínculo com o Inep/MEC.";
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const frasesAcerto = () => ["Au-au! Acertou em cheio! 🎉", MATERIA.fraseAcerto, "Tá em órbita, hein? 🚀", "Gabaritou essa! Bora pra próxima!"];
const FRASES_ERRO = ["Opa! Essa pegou… bora entender?", "Errar aqui é treino. Lê a resolução comigo!", "Pegadinha clássica do ENEM. Na prova você acerta!", "Calma! Vou farejar onde foi o deslize."];
const FONTES = ["100%", "112.5%", "125%"];

function registrarRespostaDaTurma(q: Question, acerto: boolean) {
  const materia = MATERIA.id === "natureza" ? q.area : MATERIA.nome;
  const tema = MATERIA.id === "natureza" ? q.content ?? q.area : q.area;
  registrarAtividade({ tipo: "resposta", materia, tema: tema.trim().slice(0, 100) || materia, acerto });
}

export default function App({ onTrocar, onTurmas, onCaca }: { onTrocar?: () => void; onTurmas?: () => void; onCaca?: () => void }) {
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

  const go = (q: Quiz) => { if (!q.retomada) limparRetomada(); setPendente(null); setScreen({ name: "quiz", ...q }); };
  const retomar = (r: Retomada) => go({ mode: r.mode as Mode, topic: r.topic, questions: questoesDe(r.ids), revisao: r.revisao, retomada: r });
  const descartar = () => { limparRetomada(); setPendente(null); };
  const startPratica = (topic: string | null, quantidade = 10) => go({ mode: "pratica", topic, questions: practiceSet(state, topic, quantidade), revisao: [] });
  const startRpg = (topic: string | null) => go({ mode: "rpg", topic, questions: perguntasRpg(state, topic), revisao: [] });
  const abrirRpg = () => setScreen({ name: "mapa-rpg" });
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
      {screen.name === "home" && pendente && (
        <div className="mb-3 rounded-3xl bg-ouro-claro p-3 ring-1 ring-laranja/40" data-testid="retomar-quiz" role="region" aria-label="Quiz em andamento">
          <div className="text-[0.8125rem] font-bold text-noite">Você tem um quiz em andamento: questão {pendente.respostas.length + 1} de {pendente.ids.length}.</div>
          <div className="mt-2 flex gap-2">
            <button onClick={() => retomar(pendente)} className="rounded-full bg-azul px-4 py-2 text-[0.8125rem] font-bold text-white">Retomar</button>
            <button onClick={descartar} className="rounded-full bg-papel px-4 py-2 text-[0.8125rem] font-bold text-noite ring-1 ring-borda">Descartar</button>
          </div>
        </div>
      )}
      {screen.name === "home" && (
        <Home state={state} onTemas={() => setScreen({ name: "temas" })} onSimulado={startSimulado} onRevisao={startRevisao} onMix={() => startPratica(null)}
          onInteligente={startInteligente} onRapido={startRapido} setState={setState} onConquistas={() => setScreen({ name: "conquistas" })} onDominio={() => setScreen({ name: "dominio" })}
          onAjustes={() => setScreen({ name: "ajustes" })} onTurmas={onTurmas} onCaca={onCaca} onTrocar={onTrocar} onPomodoro={comecarFoco} onMissao={startMissao} onRpg={abrirRpg} onArmario={() => setScreen({ name: "armario" })} />
      )}
      {screen.name === "mapa-rpg" && <MapaRpg onBack={home} onPick={startRpg} onEstacao={() => setScreen({ name: "estacao" })} />}
      {screen.name === "estacao" && <Estacao onBack={abrirRpg} />}
      {screen.name === "temas" && <Temas state={state} onBack={home} onPick={startPratica} />}
      {screen.name === "dominio" && <Dominio state={state} onBack={home} onPick={startPratica} onRevisao={startRevisao} onSimulado={() => startSimulado("mini")} />}
      {screen.name === "conquistas" && <Conquistas state={state} onBack={home} />}
      {screen.name === "ajustes" && <Ajustes state={state} setState={setState} onBack={home} />}
      {screen.name === "quiz" && (
        <QuizView key={screen.questions.map((q) => q.id).join()} {...screen} state={state} setState={setState} onExit={(manter?: boolean) => { if (!manter) limparRetomada(); home(); }}
          onFinish={(r) => { limparRetomada(); setScreen({ name: "resultado", mode: screen.mode, topic: screen.topic,
            turnosRpg: screen.mode === "rpg" ? screen.questions.length : undefined, ...r }); }} />
      )}
      {screen.name === "resultado" && (
        <Resultado {...screen} state={state} onHome={home} onTreinar={startPratica}
          onAgain={() => (isSim(screen.mode) ? startSimulado(screen.mode) : screen.mode === "revisao" ? startRevisao() : screen.mode === "inteligente" ? startInteligente() : screen.mode === "rapido" ? startRapido() : screen.mode === "missao" ? startMissao() : screen.mode === "rpg" ? abrirRpg() : startPratica(screen.topic))} />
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
  combo1: "bg-laranja-claro text-laranja-escuro ring-laranja", combo2: "bg-laranja text-white ring-ouro-claro", combo3: "bg-noite text-ouro-claro ring-laranja text-base",
  recorde: "bg-ouro-claro text-noite ring-laranja", superado: "bg-teal-claro text-noite ring-teal", dominio: "bg-ouro-claro text-noite ring-laranja", acessorio: "bg-azul-claro text-noite ring-azul",
};
function Toasts({ lista }: { lista: { id: number; txt: string; tipo: string }[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite" data-testid="toasts">
      {lista.map((x) => (
        <div key={x.id} data-testid={"toast-" + x.tipo.replace(/\d$/, "")} className={`anim-pop max-w-sm rounded-full px-4 py-2 text-center text-sm font-extrabold shadow-lg ring-2 ${COR_TOAST[x.tipo] ?? "bg-papel text-noite ring-borda"}`}>{x.txt}</div>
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
                <span className="font-titulo text-sm font-extrabold text-noite">{a.nome}</span>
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
        <div className="flex items-center justify-between text-xs font-bold text-noite">
          <span className="truncate">{lv.cur.emoji} {lv.cur.title}</span>
          <span data-testid="xp-total" title="XP total, somando todas as matérias">{total} XP</span>
        </div>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ceu">
          <div className="h-full rounded-full bg-gradient-to-r from-azul to-laranja transition-all" style={{ width: `${lv.pct}%` }} />
        </div>
        <div className="mt-0.5 text-[0.6875rem] text-tinta/70">{lv.next ? `Faltam ${lv.next.min - total} XP para ${lv.next.title}` : "Nível máximo: Mestre do ENEM! 🏆"} · <span data-testid="xp-materia">{state.xp} XP em {MATERIA.nome}</span></div>
      </div>
      <div className="flex flex-col items-center rounded-2xl bg-laranja-claro px-2.5 py-1 text-laranja-escuro" title={plural(state.streak.count, "dia seguido", "dias seguidos") + " (todas as matérias)"} data-testid="streak">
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
      <h1 className="flex-1 font-titulo text-2xl font-extrabold text-noite">{title}</h1>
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
      className={`grid shrink-0 place-items-center rounded-full bg-papel p-2 text-noite shadow-sm ring-1 ring-borda ${className}`}>
      {ligado ? (som.volume < 0.5 ? <Volume1 className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />) : <VolumeX className="h-5 w-5 text-vermelho" />}
    </button>
  );
}

function Balao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={"balao rounded-2xl bg-papel px-3 py-2 text-sm font-semibold text-tinta shadow-sm " + className}>{children}</div>;
}

type PerguntaTigrao = {
  pergunta: string;
  resposta: string;
  acao?: { rotulo: string; executar: () => void };
};

function vozNatural(voices: SpeechSynthesisVoice[]) {
  const brasileiras = voices.filter(({ lang, name }) =>
    lang.toLowerCase().replace("_", "-") === "pt-br" && /natural|neural|premium|enhanced|aprimorad|melhorad/i.test(name),
  );
  return brasileiras.find(({ name }) => /natural|neural|premium/i.test(name)) ?? brasileiras[0];
}

let pararFalaAtual: (() => void) | undefined;

function OuvirTigrao({ texto }: { texto: string }) {
  const som = useSom();
  const ligado = som.ligado && som.volume > 0;
  const [tocando, setTocando] = useState(false);
  const [aviso, setAviso] = useState("");
  const parar = useRef<(() => void) | undefined>(undefined);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    window.speechSynthesis?.getVoices(); // Alguns navegadores carregam a lista sob demanda.
    const painel = botao.current?.closest("details");
    const fechar = () => { if (!painel?.open) parar.current?.(); };
    painel?.addEventListener("toggle", fechar);
    return () => {
      painel?.removeEventListener("toggle", fechar);
      parar.current?.();
    };
  }, [texto]);

  useEffect(() => {
    if (!ligado) parar.current?.();
  }, [ligado]);

  function ouvir() {
    if (parar.current) {
      parar.current();
      return;
    }
    if (!ligado) {
      setAviso("Ative o som do jogo para ouvir o Tigrão.");
      return;
    }
    const motor = window.speechSynthesis;
    const voz = vozNatural(motor?.getVoices() ?? []);
    if (!motor || !voz || typeof SpeechSynthesisUtterance === "undefined") {
      setAviso("Voz natural em português do Brasil indisponível neste navegador.");
      return;
    }

    pararFalaAtual?.();
    const fala = new SpeechSynthesisUtterance(texto);
    fala.voice = voz;
    fala.lang = voz.lang;
    fala.rate = 0.97;
    fala.volume = som.volume;
    function terminar() {
      if (parar.current !== cancelar) return;
      parar.current = undefined;
      pararFalaAtual = undefined;
      setTocando(false);
    }
    function cancelar() {
      terminar();
      motor.cancel();
    }
    fala.onend = terminar;
    fala.onerror = () => {
      if (parar.current !== cancelar) return;
      terminar();
      setAviso("Não foi possível reproduzir a fala. Tente de novo.");
    };
    parar.current = pararFalaAtual = cancelar;
    setAviso("");
    setTocando(true);
    motor.speak(fala);
  }

  return (
    <div className="mt-1">
      <button ref={botao} type="button" onClick={ouvir}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-papel px-2.5 text-sm font-bold text-azul ring-1 ring-borda">
        {tocando ? <Pause aria-hidden="true" className="h-4 w-4" /> : <Volume2 aria-hidden="true" className="h-4 w-4" />}
        {tocando ? "Parar fala" : "Ouvir Tigrão"}
      </button>
      <div role="status" className={aviso ? "mt-1 rounded-lg bg-papel px-2.5 py-1.5 text-xs text-noite" : ""}>{aviso}</div>
    </div>
  );
}

const VIDEOS_FALADOS_TIGRAO = {
  incentivo: {
    arquivo: "fala-incentivo", poster: "busto.webp", botao: "Ver Tigrão falar",
    descricao: "Tigrão dá uma palavra de incentivo", fala: "Essa pegou? Respira. Bora entender juntos.",
  },
  acerto: {
    arquivo: "fala-acerto", poster: "avatar.webp", botao: "Ver Tigrão comemorar",
    descricao: "Tigrão comemora o acerto", fala: "Boa! Você acertou. Bora pra próxima!",
  },
  missao: {
    arquivo: "fala-missao", poster: "acena.webp", botao: "Ver a celebração da missão",
    descricao: "Tigrão celebra a conclusão da Missão de Hoje", fala: "Missão cumprida! Você mandou bem hoje, visse?",
  },
} as const;

function VideoTigraoFalando({ tipo }: { tipo: keyof typeof VIDEOS_FALADOS_TIGRAO }) {
  const clipe = VIDEOS_FALADOS_TIGRAO[tipo];
  const som = useSom();
  const ligado = som.ligado && som.volume > 0;
  const video = useRef<HTMLVideoElement>(null);
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState("");
  const pausar = useCallback(() => { video.current?.pause(); }, []);

  const liberarAudio = () => {
    if (pararFalaAtual === pausar) pararFalaAtual = undefined;
  };

  useEffect(() => {
    if (video.current) video.current.volume = som.volume;
    if (!ligado) pausar();
  }, [som.volume, ligado, pausar]);

  useEffect(() => () => {
    if (pararFalaAtual === pausar) pararFalaAtual = undefined;
  }, [pausar]);

  function abrirVideo() {
    const elemento = video.current;
    if (!elemento) return;
    if (aberto) {
      pausar();
      setAberto(false);
      setAviso("");
      return;
    }
    if (!ligado) {
      setAviso("Ative o som do jogo para ouvir o Tigrão.");
      return;
    }
    setAviso("");
    setAberto(true);
    if (elemento.error) elemento.load();
    elemento.currentTime = 0;
    elemento.play().catch((erro: DOMException) => {
      if (erro.name !== "AbortError") setAviso("O vídeo não abriu. Feche e tente de novo.");
    });
  }

  return (
    <div className="mt-2">
      <button type="button" onClick={abrirVideo} aria-expanded={aberto}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-papel px-2.5 text-sm font-bold text-azul ring-1 ring-borda">
        {aberto ? <X aria-hidden="true" className="h-4 w-4" /> : <Play aria-hidden="true" className="h-4 w-4" />}
        {aberto ? "Fechar vídeo" : clipe.botao}
      </button>
      <div hidden={!aberto} className="mt-2">
        <video ref={video} data-testid="video-tigrao-fala" aria-label={clipe.descricao}
          controls playsInline preload="none" muted={!ligado} poster={T + clipe.poster}
          className="aspect-video w-full rounded-xl bg-noite object-contain"
          src={T + clipe.arquivo + ".mp4"}
          onPlay={() => {
            if (!ligado) { pausar(); return; }
            if (pararFalaAtual !== pausar) pararFalaAtual?.();
            pararFalaAtual = pausar;
          }}
          onPause={liberarAudio} onEnded={liberarAudio}
          onError={() => setAviso("O vídeo não abriu. Feche e tente de novo.")}>
          <track kind="captions" label="Português (Brasil)" srcLang="pt-BR" src={T + clipe.arquivo + ".vtt"} />
        </video>
        <p className="mt-1.5 text-sm text-noite">“{clipe.fala}”</p>
      </div>
      {aviso && <p role="status" className="mt-1 text-xs text-noite">{aviso}</p>}
    </div>
  );
}

function ConversaTigrao({ perguntas }: { perguntas: PerguntaTigrao[] }) {
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const conversa = escolhida === null ? undefined : perguntas[escolhida];
  return (
    <details className="group rounded-3xl bg-papel px-3.5 shadow-sm ring-1 ring-borda">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 text-sm font-extrabold text-noite [&::-webkit-details-marker]:hidden">
        <MessageCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-azul" />
        <span className="flex-1">Conversar com o Tigrão</span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-90" />
      </summary>
      <div className="space-y-3 pb-3.5">
        <div role="group" aria-label="Perguntas para o Tigrão" className="flex flex-wrap gap-2">
          {perguntas.map(({ pergunta }, indice) => (
            <button key={pergunta} type="button" aria-pressed={escolhida === indice} onClick={() => setEscolhida(indice)}
              className="min-h-11 rounded-xl bg-ceu px-3 py-2 text-left text-sm font-bold text-noite aria-pressed:bg-noite aria-pressed:text-white">
              {pergunta}
            </button>
          ))}
        </div>
        <div role="status" aria-atomic="true">
          {conversa && (
            <p className="rounded-2xl bg-azul-claro px-3 py-2.5 text-sm leading-5 text-noite">
              <span className="block font-extrabold">Tigrão</span>
              {conversa.resposta}
            </p>
          )}
        </div>
        {conversa && <OuvirTigrao key={conversa.resposta} texto={conversa.resposta} />}
        {conversa?.acao && (
          <button type="button" onClick={conversa.acao.executar} className="min-h-11 rounded-full bg-azul px-4 py-2 text-sm font-bold text-white">
            {conversa.acao.rotulo}
          </button>
        )}
      </div>
    </details>
  );
}

function Barra({ pct, cor = "bg-azul", fundo = "bg-ceu" }: { pct: number; cor?: string; fundo?: string }) {
  return <div className={`h-2 overflow-hidden rounded-full ${fundo}`}><div className={`h-full rounded-full ${cor} transition-all`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;
}

const dataCurta = (iso: string) => { const [, m, d] = iso.split("-"); return `${d}/${m}`; };
/** Faixas de acerto com significado: abaixo de 40% vermelho, 40–69% âmbar, 70% ou mais verde. */
const faixaPct = (pct: number) =>
  pct < 40 ? { id: "vermelho", barra: "bg-vermelho", chip: "bg-vermelho-claro text-vermelho" }
    : pct < 70 ? { id: "ambar", barra: "bg-ambar", chip: "bg-ambar-claro text-noite" }
      : { id: "verde", barra: "bg-teal", chip: "bg-teal-claro text-teal" };
const COR_NIVEL = [
  { barra: "bg-vermelho", chip: "bg-vermelho-claro text-vermelho" },
  { barra: "bg-ambar", chip: "bg-ambar-claro text-noite" },
  { barra: "bg-teal", chip: "bg-teal-claro text-teal" },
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
function Home(p: {
  state: State; onTemas: () => void; onSimulado: (k: SimKind) => void; onRevisao: () => void; onMix: () => void; onInteligente: () => void;
  onRapido: () => void; setState: (s: State) => void; onConquistas: () => void; onDominio: () => void; onAjustes: () => void; onTrocar?: () => void; onTurmas?: () => void; onCaca?: () => void; onPomodoro: () => void; onMissao: () => void; onRpg: () => void; onArmario: () => void;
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
      <div className="relative overflow-hidden rounded-[28px] bg-noite p-3.5 text-white shadow-sm sm:p-4">
        <div className="estrelas absolute inset-0" />
        <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-laranja/30" />
        <div className="relative flex items-center gap-3.5">
          <Vestido><TigraoAnimado clip="anim_abertura" poster="acena.webp" alt="Tigrão, o cão astronauta, acenando" className="block h-20 w-20 shrink-0 rounded-2xl object-cover ring-2 ring-white/70 sm:h-24 sm:w-24" imgClassName="anim-float" /></Vestido>
          <div className="min-w-0">
            <h1 className="font-titulo text-2xl font-extrabold leading-tight">Tigrão ENEM</h1>
            <p className="text-sm font-semibold text-white/90">{MATERIA.emoji} {MATERIA.nome}</p>
            {p.onTrocar && (
              <button onClick={p.onTrocar} data-testid="trocar-materia" className="mt-1 min-h-10 rounded-full bg-white/15 px-2.5 text-xs font-bold text-white ring-1 ring-white/40 active:scale-95">
                🔄 Trocar matéria
              </button>
            )}
          </div>
        </div>
      </div>

      <button onClick={p.onRapido} data-testid="treino-rapido"
        className="relative flex w-full items-center gap-3 overflow-hidden rounded-[28px] bg-laranja-escuro p-3.5 text-left text-white shadow-md active:scale-[.98]">
        <span className="shrink-0 rounded-2xl bg-white/20 p-2.5"><Zap aria-hidden="true" className="h-6 w-6" fill="currentColor" /></span>
        <span className="flex-1">
          <span className="block font-titulo text-xl font-extrabold leading-6">Treino rápido de 5</span>
          <span className="text-[0.8125rem] font-bold text-white">5 questões · uns 5 minutos</span>
          <span className="block text-[0.6875rem] font-semibold text-white/90">{due ? "revisão + " : ""}seu ponto fraco ({fraco}) + inédita</span>
        </span>
        <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0" />
      </button>

      {due > 0 ? (
        <button type="button" onClick={p.onRevisao}
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-teal-claro px-3.5 py-2.5 text-left font-bold text-noite ring-1 ring-teal/30 active:scale-[.98]">
          <RotateCcw aria-hidden="true" className="h-5 w-5 shrink-0 text-teal" />
          <span className="flex-1">Revisar {plural(due, "erro", "erros")}</span>
          <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0" />
        </button>
      ) : agendadas > 0 && (
        <p className="px-1 text-xs font-semibold text-tinta/80">{plural(agendadas, "revisão agendada", "revisões agendadas")} para os próximos dias</p>
      )}

      <ConversaTigrao perguntas={[
        {
          pergunta: "Por onde começo?",
          resposta: `Bora de cinco questões de ${MATERIA.nome}? O treino rápido dá atenção a ${fraco}${due ? " e inclui questões que já voltaram pra revisão" : ""}.`,
          acao: { rotulo: "Começar treino rápido", executar: p.onRapido },
        },
        {
          pergunta: "Como reviso meus erros?",
          resposta: due > 0
            ? `Tem ${plural(due, "erro esperando", "erros esperando")} por você hoje. Tenta resolver de memória primeiro. Depois, confere o gabarito comigo!`
            : agendadas > 0
              ? "Suas próximas revisões já estão marcadas. Quando elas voltarem, tenta resolver de novo antes de espiar o gabarito."
              : "Quando uma questão pegar, eu guardo pra você tentar de novo daqui a um tempo. Bora praticar?",
          acao: due > 0 ? { rotulo: "Abrir revisão de erros", executar: p.onRevisao } : undefined,
        },
        {
          pergunta: "Como estou indo hoje?",
          resposta: metaOk
            ? `Meta batida! Hoje você já fez ${plural(state.daily.count, "questão", "questões")}. Pode fechar por aqui ou aproveitar pra revisar.`
            : `Você fez ${plural(state.daily.count, "questão", "questões")} hoje. ${META_DIARIA - state.daily.count === 1 ? "Falta uma pra meta!" : `Faltam ${META_DIARIA - state.daily.count} pra meta. Vai no seu ritmo, visse?`}`,
        },
      ]} />

      <div className="rounded-3xl bg-papel p-3.5 shadow-sm ring-1 ring-borda" data-testid="card-sequencia">
        {avisoFolga && (
          <div className="anim-pop mb-3 rounded-2xl bg-azul-claro px-3 py-2 text-[0.8125rem] font-bold text-noite ring-1 ring-azul/40" data-testid="aviso-folga">
            🛌 Usei seu dia de folga em {dataCurta(avisoFolga)}: sua sequência de {plural(state.streak.count, "dia", "dias")} tá salva!
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-noite"><Target aria-hidden="true" className="h-4 w-4 shrink-0" /> Meta do dia</div>
            <div className="mt-1 text-sm font-extrabold text-noite">{Math.min(state.daily.count, META_DIARIA)}/{META_DIARIA} questões {metaOk && "✅"}</div>
            <div className="mt-1"><Barra pct={metaPct} cor={metaOk ? "bg-teal" : "bg-laranja"} /></div>
            <div className="mt-1 text-xs text-tinta/80">{metaOk ? `+${XP.metaDiaria} XP ganhos` : `+${XP.metaDiaria} XP ao bater a meta`}</div>
          </div>
          <div className="min-w-0 border-l border-borda pl-3">
            <div className="flex items-center gap-1.5 text-sm font-bold text-noite"><Flame aria-hidden="true" className="h-4 w-4 shrink-0 text-laranja-escuro" fill="currentColor" /> Sequência</div>
            <div className="mt-1 text-sm font-extrabold text-noite">{plural(state.streak.count, "dia seguido", "dias seguidos")}</div>
            <div className="mt-1 text-xs text-tinta/80">Recorde: {plural(state.streak.best, "dia", "dias")}</div>
          </div>
        </div>
        <details className="group mt-3 border-t border-borda pt-1 text-xs text-tinta/85" data-testid="folga">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 font-bold text-noite [&::-webkit-details-marker]:hidden">
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-90" />
            Dia de folga: {folgaDisponivel(state) ? "disponível esta semana" : `usado em ${dataCurta(state.folga.usadaEm!)} (volta na segunda)`}
          </summary>
          <p className="pb-1">{state.daily.count > 0 ? "Hoje já conta na sequência." : "Responda 1 questão para contar o dia."} Se você ficar 1 dia sem estudar, a folga cobre esse dia. Você tem 1 por semana.</p>
        </details>
      </div>

      <button onClick={p.onMissao} data-testid="missao-hoje" data-feita={missaoOk ? "sim" : "nao"}
        className={`relative flex w-full items-center gap-3 overflow-hidden rounded-[28px] p-4 text-left shadow-sm active:scale-[.98] ${missaoOk ? "bg-teal-claro text-noite ring-2 ring-teal" : "bg-papel text-noite ring-1 ring-borda"}`}>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-2xl ${missaoOk ? "bg-campo" : "bg-ceu text-azul"}`} aria-hidden>{missaoOk ? "✅" : "🎯"}</span>
        <span className="flex-1">
          <span className="block font-titulo text-lg font-extrabold leading-6">Missão de hoje</span>
          {missaoOk ? (
            <span className="text-[0.8125rem] font-bold">Cumprida! Quer mais 10? Bora de novo.</span>
          ) : (
            <>
              <span className="text-[0.8125rem] font-bold">10 questões · fecha a meta do dia</span>
              <span className="block text-xs font-semibold text-tinta/80">{due ? `${Math.min(due, 4)} de revisão + ` : ""}ponto fraco ({fraco}) + inéditas</span>
            </>
          )}
        </span>
        <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0" />
      </button>

      {p.onCaca && <BigButton wide onClick={p.onCaca} cor="bg-roxo" icon={<span aria-hidden="true" className="text-2xl">🔎</span>}
        titulo="Caça-palavras do Tigrão" sub="Jogue o desafio do dia ou escolha uma disciplina." />}

      {p.onTurmas && <button type="button" onClick={p.onTurmas} className="min-h-11 w-full rounded-2xl bg-papel px-4 py-2 text-left text-sm font-extrabold text-noite ring-1 ring-borda">Turmas e Painel do Professor</button>}

      <BigButton wide onClick={p.onRpg} cor="bg-roxo" icon={<span aria-hidden="true" className="text-2xl">🚀</span>}
        titulo={`RPG · ${NOME_RPG}`} sub="Explore a estação em 3D ou escolha uma rota com questões do ENEM." />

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
      </div>
      <section aria-labelledby="home-simulados" className="space-y-2">
        <h2 id="home-simulados" className="px-1 font-titulo text-lg font-extrabold text-noite">Simulados</h2>
        <div className="grid grid-cols-2 gap-3">
          <BigButton onClick={() => p.onSimulado("mini")} cor="bg-vermelho" icon={<Timer className="h-6 w-6" />} titulo="Mini-simulado" sub={`${SIMULADOS.mini.n} questões · ${SIMULADOS.mini.segundos / 60} min`} />
          <BigButton onClick={() => p.onSimulado("completo")} cor="bg-noite" icon={<Clock className="h-6 w-6" />} titulo="Simulado ENEM"
            sub={`${SIMULADOS.completo.n} questões · 2h30`} disabled={!simuladoDisponivel("completo")} />
        </div>
      </section>
      <div className="mt-3" data-testid="home-pomodoro">
        <BigButton wide onClick={p.onPomodoro} cor="bg-laranja-escuro" icon={<span className="text-2xl" aria-hidden>🍅</span>} titulo="Modo Pomodoro"
          sub={`${p.state.prefs.pomo.foco} min de questões · pausa de ${p.state.prefs.pomo.pausa} min · hoje: ${plural(p.state.pomodoro.hoje, "ciclo", "ciclos")}`} />
      </div>
      <button onClick={p.onDominio} className="w-full rounded-3xl bg-papel p-4 text-left shadow-sm ring-1 ring-borda" aria-label="Meu domínio por tema">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-titulo text-lg font-extrabold text-noite"><Gauge className="h-5 w-5" /> Meu domínio</span>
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
            <div className="pt-1 text-[0.75rem] font-bold text-noite">👉 Próximo passo: <span className="font-semibold">{proximoPasso(state).texto}</span></div>
          </div>
        ) : (
          <div className="mt-1 text-[0.75rem] text-tinta/75">Responda pelo menos {DOMINIO.minTema} questões de um tema para ver seu domínio. Ele usa suas últimas respostas, não o volume.</div>
        )}
      </button>

      <Missoes state={state} />

      <div className="flex flex-wrap gap-1.5 text-[0.6875rem] font-bold text-noite" data-testid="recordes">
        <span className="rounded-full bg-papel px-2.5 py-1 ring-1 ring-borda" data-testid="contador-superados">💪 {plural(ex.superados, "erro superado", "erros superados")}</span>
        <span className="rounded-full bg-papel px-2.5 py-1 ring-1 ring-borda">🏆 Recorde: {ex.recordes.combo} seguidas</span>
        <span className="rounded-full bg-papel px-2.5 py-1 ring-1 ring-borda">📅 Melhor dia: {plural(ex.recordes.dia, "questão", "questões")}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={p.onConquistas} className="flex items-center gap-2 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda">
          <Trophy className="h-7 w-7 shrink-0 text-laranja" />
          <span><span className="block font-titulo text-base font-extrabold leading-5 text-noite">Conquistas</span>
            <span className="text-[0.6875rem] text-tinta/75">{plural(state.badges.length, "medalha", "medalhas")} · {respondidas}/{QUESTIONS.length}</span></span>
        </button>
        <button onClick={p.onAjustes} className="flex items-center gap-2 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda">
          <Settings className="h-7 w-7 shrink-0 text-azul" />
          <span><span className="block font-titulo text-base font-extrabold leading-5 text-noite">Ajustes</span>
            <span className="text-[0.6875rem] text-tinta/75">fonte · backup · sobre</span></span>
        </button>
      </div>
      <button onClick={p.onArmario} data-testid="abrir-armario" className="flex w-full items-center gap-2 rounded-3xl bg-papel p-3 text-left shadow-sm ring-1 ring-borda">
        <span className="text-2xl" aria-hidden>🧥</span>
        <span className="flex-1"><span className="block font-titulo text-base font-extrabold leading-5 text-noite">Armário do Tigrão</span>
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
        <span className="flex items-center gap-1.5 font-titulo text-lg font-extrabold text-noite"><CalendarCheck className="h-5 w-5" /> Missões da semana</span>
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
                <div className="flex justify-between gap-2 text-[0.8125rem] font-bold"><span className={ok ? "text-teal line-through decoration-2" : "text-tinta"}>{m.titulo}</span><span className="shrink-0 text-tinta/70">{v}/{m.meta}</span></div>
                <div className="mt-1"><Barra pct={(v / m.meta) * 100} cor={ok ? "bg-teal" : "bg-azul"} /></div>
              </div>
              <span className="w-12 text-right text-[0.6875rem] font-black text-laranja-escuro">+{m.xp} XP</span>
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
      <span className={`w-fit rounded-2xl p-2 ${p.disabled ? "bg-campo/70" : "bg-white/20"}`}>{p.icon}</span>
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
function avancosDaSemana(log: State["log"], agora: Date) {
  const inicioAtual = weekId(agora);
  const inicioAnterior = addDays(-7, new Date(`${inicioAtual}T12:00:00`));
  const hoje = addDays(0, agora);
  const atual = new Map<string, Map<string, boolean>>();
  const anterior = new Map<string, Map<string, boolean>>();

  for (const { id, area, ok, t } of log) {
    const data = new Date(t);
    if (!Number.isFinite(data.getTime())) continue;
    const dia = addDays(0, data);
    if (dia < inicioAnterior || dia > hoje) continue;
    const semana = dia >= inicioAtual ? atual : anterior;
    const questoes = semana.get(area) ?? new Map<string, boolean>();
    // O histórico está em ordem de resposta. Para cada questão, vale a última da semana.
    questoes.set(id, ok);
    semana.set(area, questoes);
  }

  const percentual = (questoes: Map<string, boolean>) =>
    Math.round([...questoes.values()].filter(Boolean).length * 100 / questoes.size);

  return TOPICS.flatMap(({ name, emoji }) => {
    const antes = anterior.get(name);
    const depois = atual.get(name);
    if (!antes || antes.size < 3 || !depois || depois.size < 3) return [];
    const de = percentual(antes);
    const para = percentual(depois);
    return para > de ? [{ name, emoji, de, para }] : [];
  }).sort((a, b) => (b.para - b.de) - (a.para - a.de)).slice(0, 3);
}

function GraficoAcertos({ state }: { state: State }) {
  const semanas = semanasDeEstudo();
  const dados = semanas.map((inicio) => {
    const total = state.acertosPorSemana[inicio];
    return { inicio, total, pct: total ? Math.round(total.acertos * 100 / total.respondidas) : null };
  });
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const selecionado = dados.find(({ inicio }) => inicio === selecionada) ?? [...dados].reverse().find(({ total }) => !!total);
  const fimSelecionado = selecionado ? addDays(6, new Date(`${selecionado.inicio}T12:00:00`)) : null;

  return (
    <section aria-labelledby="grafico-acertos-titulo" data-testid="grafico-acertos"
      className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
      <h2 id="grafico-acertos-titulo" className="font-titulo text-xl font-extrabold text-noite">Acertos por semana</h2>
      <p className="mt-0.5 text-xs font-semibold text-tinta/80">{MATERIA.nome} · últimas 8 semanas</p>
      {selecionado && fimSelecionado ? (
        <>
          <div className="relative mt-3">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-7 top-5 flex flex-col justify-between">
              <div className="border-t border-borda" />
              <div className="border-t border-dashed border-borda" />
              <div className="border-t border-borda" />
            </div>
            <div role="group" aria-label="Selecione uma semana para ver os acertos" className="relative grid grid-cols-8 gap-1">
              {dados.map(({ inicio, total, pct }) => {
                const ativo = selecionado.inicio === inicio;
                return (
                  <button key={inicio} type="button" aria-pressed={ativo}
                    aria-label={`Semana de ${dataCurta(inicio)}, ${total ? `${pct}% de acertos, ${total.acertos} de ${total.respondidas}` : "sem respostas"}`}
                    className={`grid min-w-0 grid-rows-[1.25rem_7rem_1.75rem] items-center rounded-xl text-center outline-offset-2 hover:bg-azul-claro ${ativo ? "bg-azul-claro/60" : ""}`}
                    onClick={() => setSelecionada(inicio)}>
                    <span aria-hidden="true" className="text-[0.625rem] font-extrabold text-noite sm:text-xs">{pct === null ? "—" : `${pct}%`}</span>
                    <span aria-hidden="true" className="flex h-full items-end justify-center">
                      {pct !== null && (
                        <span className={`min-h-0.5 w-3/5 max-w-10 rounded-t-md ${ativo ? "bg-azul" : "bg-teal"}`}
                          style={{ height: `${pct}%` }} />
                      )}
                    </span>
                    <span aria-hidden="true" className="text-[0.625rem] font-bold tabular-nums text-tinta/90 sm:text-xs">{dataCurta(inicio)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p role="status" className="mt-3 rounded-xl bg-azul-claro px-3 py-2 text-sm text-noite">
            <strong>{dataCurta(selecionado.inicio)} a {dataCurta(fimSelecionado)}</strong>
            {" · "}
            {selecionado.total ? `${plural(selecionado.total.acertos, "acerto", "acertos")} em ${plural(selecionado.total.respondidas, "resposta", "respostas")} (${selecionado.pct}%)` : "Semana sem respostas registradas"}
          </p>
          <p className="mt-2 text-xs text-tinta/80">Cada semana começa na segunda. Semanas anteriores à atualização usam o histórico disponível.</p>
        </>
      ) : (
        <p className="mt-3 text-sm text-tinta/80">Responda uma questão nesta disciplina para começar a acompanhar seus acertos.</p>
      )}
    </section>
  );
}

function EvolucaoSemana({ state }: { state: State }) {
  const hoje = new Date();
  const semana = state.week.id === weekId(hoje) ? state.week : null;
  const avancos = avancosDaSemana(state.log, hoje);
  const indicadores = [
    { rotulo: "questões respondidas", valor: semana?.answered ?? 0 },
    { rotulo: "dias de estudo", valor: semana?.days.length ?? 0 },
    { rotulo: "acertos em revisão", valor: semana?.revisaoAcertos ?? 0 },
  ];
  return (
    <section aria-labelledby="evolucao-titulo" data-testid="evolucao-semana"
      className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
      <h2 id="evolucao-titulo" className="flex items-center gap-2 font-titulo text-xl font-extrabold text-noite">
        <CalendarCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-azul" />
        Minha semana
      </h2>
      <p className="mt-0.5 text-xs font-semibold text-tinta/80">{MATERIA.nome} · desde segunda-feira</p>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {indicadores.map(({ rotulo, valor }) => (
          <div key={rotulo} className="min-w-0 rounded-2xl bg-azul-claro px-2 py-2.5 text-center text-noite">
            <dt className="break-words text-xs font-semibold leading-4">{rotulo}</dt>
            <dd className="font-titulo text-2xl font-extrabold">{valor}</dd>
          </div>
        ))}
      </dl>
      {avancos.length > 0 ? (
        <div className="mt-4 border-t border-borda pt-3">
          <h3 className="text-sm font-extrabold text-noite">Maiores avanços</h3>
          <ul className="mt-1 space-y-1">
            {avancos.map(({ name, emoji, de, para }) => (
              <li key={name} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold">
                <span>{emoji} {name}</span>
                <span className="whitespace-nowrap text-teal">De {de}% para {para}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-tinta/80">Compara o histórico recente com a semana passada. Cada tema precisa de 3 questões diferentes em cada semana.</p>
        </div>
      ) : !semana?.answered && (
        <p className="mt-3 text-sm text-tinta/80">O resumo da semana começa com a sua primeira resposta nesta matéria.</p>
      )}
    </section>
  );
}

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
            <div id="dom-titulo" className="relative font-titulo text-2xl font-extrabold text-noite">Subiu de nível! 🏅</div>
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
          <div className="text-[0.6875rem] font-black uppercase tracking-wide text-laranja-claro">👉 Próximo passo</div>
          <div className="text-[0.8125rem] font-semibold leading-5">{passo.texto}</div>
          <button onClick={acao} className="mt-1.5 rounded-full bg-laranja px-3 py-1.5 text-[0.75rem] font-extrabold text-white">
            {passo.acao === "revisao" ? "Revisar agora" : passo.acao === "simulado" ? "Fazer mini-simulado" : `Treinar ${passo.tema}`}
          </button>
        </div>
      </div>
      <EvolucaoSemana state={state} />
      <GraficoAcertos state={state} />
      <div className="rounded-3xl bg-papel p-3 text-[0.75rem] leading-4 text-tinta shadow-sm ring-1 ring-borda" data-testid="regras-nivel">
        <div className="mb-1.5 font-extrabold text-noite">Como o nível de cada tema é calculado</div>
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
                <button onClick={() => onPick(t.name)} className="mt-1 w-full rounded-full bg-ceu py-2 text-[0.75rem] font-bold text-noite">Praticar {t.name}</button>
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
          <span className="flex items-center justify-end gap-1 border-t border-borda bg-ceu/60 px-2 py-0.5 text-[0.625rem] font-bold text-noite" data-testid="selo-ampliar"><ZoomIn className="h-3 w-3" /> toque pra ampliar</span>
        </button>
      ))}
      {zoom && (
        <div className="fixed inset-0 z-50 flex flex-col bg-noite/95" role="dialog" aria-label="Figura ampliada" data-testid="zoom">
          <div className="flex items-center justify-between gap-2 p-2 text-[0.75rem] font-bold text-white">
            <span>{grande ? "Arraste pra ver o resto · toque pra reduzir" : "Toque na figura pra ampliar mais"}</span>
            <button onClick={() => setZoom(null)} className="rounded-full bg-campo p-2 text-noite" aria-label="Fechar"><X className="h-5 w-5" /></button>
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
          <div className="font-titulo text-xl font-extrabold leading-6 text-noite">{p.titulo}</div>
        </div>
        <p className="mt-3 text-sm text-tinta">{p.texto}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={p.onCancel} className="rounded-full bg-azul py-3 font-bold text-white">{p.cancelar ?? "Continuar"}</button>
          <button onClick={p.onOk} className="rounded-full bg-desligado py-3 font-bold text-tinta ring-1 ring-borda" data-testid="confirmar-ok">{p.ok}</button>
        </div>
        {p.extra && <button onClick={p.extra.onClick} className="mt-2 w-full rounded-full bg-laranja-claro py-3 font-bold text-laranja-escuro ring-1 ring-laranja/40" data-testid="confirmar-extra">{p.extra.label}</button>}
      </div>
    </div>
  );
}

const fonteQuestao = (q: Question) => `Fonte: ENEM ${q.year} (Inep) · caderno ${q.booklet} · questão ${q.number}${q.textoDoPdf ? " · texto transcrito da prova oficial" : ""}`;

// Resumos do tema do banco, independentes do gabarito e da resolução.
const RESUMOS_MISSAO = new Map([
  ["Mecânica", "Identifique o sistema e o que muda nele. Força resultante muda o movimento, e o trabalho de uma força pode transferir energia."],
  ["Eletricidade e Magnetismo", "Corrente é fluxo de carga. A tensão é a diferença de potencial que pode mover essas cargas, e a potência mede a energia transferida por unidade de tempo."],
  ["Ondulatória", "Ondas transportam energia. A distância entre duas cristas é o comprimento de onda, e a frequência indica quantas oscilações ocorrem por segundo."],
  ["Termologia", "Temperatura e calor são grandezas diferentes. Calor é energia transferida por diferença de temperatura. Essa transferência pode mudar a temperatura ou o estado físico."],
  ["Óptica", "Na reflexão, a luz retorna ao meio de origem. Na refração, ela muda de velocidade ao passar para outro meio e pode mudar de direção."],
  ["Física Moderna", "A luz pode trocar energia em pacotes chamados fótons. A energia de cada fóton aumenta com a frequência da luz."],
  ["Ecologia e Meio Ambiente", "A energia passa de um nível trófico a outro e parte se dissipa como calor. A matéria circula entre os seres vivos e o ambiente."],
  ["Genética e Biotecnologia", "O genótipo corresponde à constituição genética. O fenótipo é a característica observável e pode depender tanto dos genes quanto do ambiente."],
  ["Citologia e Bioquímica", "A membrana celular regula as trocas com o ambiente. No transporte passivo, substâncias se movem a favor de seu gradiente, sem gasto direto de ATP."],
  ["Corpo Humano e Saúde", "O organismo regula condições internas como temperatura e glicemia. Nesse equilíbrio, vários órgãos e sistemas trabalham juntos."],
  ["Botânica e Zoologia", "Estruturas de plantas e animais estão ligadas às funções que exercem. Compare como os organismos obtêm energia, trocam gases e se reproduzem."],
  ["Evolução", "A seleção natural atua sobre diferenças herdáveis. Ao longo das gerações, características que favorecem a reprodução em certo ambiente podem se tornar mais comuns."],
  ["Química Geral e Ambiental", "Em uma mistura, os componentes mantêm sua identidade química. Em uma reação, os átomos se reorganizam e formam novas substâncias."],
  ["Química Orgânica", "Os grupos funcionais ajudam a prever propriedades dos compostos. Compare a estrutura das moléculas, as ligações e os átomos presentes."],
  ["Equilíbrio Químico e pH", "No equilíbrio dinâmico, as reações direta e inversa continuam à mesma velocidade. Quanto maior a concentração de íons hidrônio em solução, menor o pH."],
  ["Estequiometria e Cálculos", "Os coeficientes da equação balanceada indicam a proporção em mol entre reagentes e produtos. Compare quantidades usando as mesmas unidades."],
  ["Soluções e Concentração", "A concentração relaciona a quantidade de soluto com a quantidade de solução. Na diluição sem perda de soluto, essa quantidade de soluto permanece constante."],
  ["Eletroquímica", "Oxidar é perder elétrons. Reduzir é ganhar elétrons. Na pilha, uma reação espontânea movimenta elétrons pelo circuito externo."],
  ["Termoquímica e Cinética", "Uma reação exotérmica libera calor. Um catalisador oferece um caminho com menor energia de ativação e pode acelerar a reação."],
  ["Indústria, Economia e Globalização", "Uma cadeia produtiva pode se dividir entre países. Observe onde ficam as matérias-primas, as fábricas, o comando das empresas e o consumo."],
  ["Urbanização e População", "A urbanização aumenta a proporção de pessoas que vivem em cidades. Moradia, emprego, transporte e serviços ajudam a explicar como a população ocupa o espaço urbano."],
  ["Espaço Agrário", "Estrutura fundiária é a forma como a terra está distribuída. Técnicas de produção, acesso à terra e relações de trabalho transformam o campo."],
  ["Clima e Hidrografia", "O clima descreve padrões do tempo atmosférico ao longo de muitos anos. Uma bacia hidrográfica reúne as áreas que drenam para um mesmo sistema de rios."],
  ["Relevo, Solos e Geologia", "Forças internas ajudam a criar e deformar o relevo. Processos externos, como intemperismo e erosão, alteram as rochas e remodelam a superfície."],
  ["Meio Ambiente e Recursos", "Impactos ambientais dependem tanto da dinâmica natural quanto das decisões sobre o uso do território. Observe as causas e quem sofre os efeitos."],
  ["Geopolítica e Conflitos", "As disputas por influência podem envolver território, rotas, recursos ou segurança. Identifique os interesses de cada grupo no contexto apresentado."],
  ["Cartografia e Geotecnologias", "A escala relaciona a distância no mapa com a distância real. Confira a legenda, a orientação e a unidade antes de interpretar a representação."],
  ["Razão, Proporção e Grandezas", "Grandezas diretamente proporcionais mantêm a mesma razão. Grandezas inversamente proporcionais mantêm o mesmo produto."],
  ["Porcentagem e Matemática Financeira", "Toda porcentagem tem uma base de cálculo. Em variações sucessivas, a base muda a cada etapa, então use os fatores multiplicativos."],
  ["Estatística e Probabilidade", "A média usa todos os valores, e a mediana divide os dados ordenados ao meio. Em probabilidade, confira quais resultados são possíveis e se têm a mesma chance."],
  ["Álgebra e Funções", "Uma função associa cada entrada a uma única saída. No gráfico, confira o significado e a unidade de cada eixo antes de comparar valores."],
  ["Geometria Plana", "Perímetro mede o contorno, e área mede a superfície. Em figuras semelhantes, a área varia com o quadrado do fator de escala."],
  ["Geometria Espacial", "Volume mede o espaço ocupado, e área da superfície mede a parte externa. Em sólidos semelhantes, o volume varia com o cubo do fator de escala."],
  ["Antiguidade e Idade Média", "Cidadania, trabalho e autoridade assumiram formas diferentes conforme a sociedade e a época. Leia as fontes a partir do contexto em que foram produzidas."],
  ["Idade Moderna, Iluminismo e Revoluções", "As críticas iluministas ao absolutismo circularam no século XVIII. Compare como ideias de liberdade e igualdade foram incorporadas ou limitadas em diferentes revoluções."],
  ["Mundo Contemporâneo: Guerras e Guerra Fria", "A Guerra Fria envolveu a rivalidade entre Estados Unidos e União Soviética. A disputa passou por alianças, propaganda, corrida tecnológica e conflitos regionais."],
  ["África, América e Povos Originários", "Povos africanos e originários das Américas formaram sociedades diversas. Em contextos coloniais, considere suas ações, negociações e formas de resistência."],
  ["Brasil Colônia", "A colonização articulou controle do território, exploração econômica e trabalho escravizado. Os grupos envolvidos tinham interesses e margens de ação diferentes."],
  ["Brasil Império", "O Império brasileiro combinou debates sobre a centralização política com uma sociedade escravista. A abolição resultou de lutas e pressões de diversos grupos."],
  ["Brasil República: da República Velha à Era Vargas", "A Primeira República foi marcada pelo poder de elites regionais. Na Era Vargas, houve maior centralização federal e novas relações entre Estado e trabalhadores."],
  ["Brasil: Ditadura e Redemocratização", "A ditadura restringiu direitos, usou censura e reprimiu opositores. A redemocratização envolveu mobilização social e reconstrução de instituições democráticas."],
  ["Cultura, Memória e Cidadania", "A memória coletiva é construída por seleções e disputas. Observe quem aparece numa comemoração, num monumento ou numa narrativa e quem fica ausente."],
  ["Filosofia Antiga", "Filósofos antigos investigaram o conhecimento e a vida em comunidade. Diferencie a tese de um autor dos argumentos que ele usa para defendê-la."],
  ["Filosofia Medieval", "A relação entre fé e razão foi um tema importante da filosofia medieval. Diferentes autores propuseram maneiras próprias de conciliar ou distinguir essas fontes de conhecimento."],
  ["Filosofia Moderna: Razão e Conhecimento", "O racionalismo dá destaque à razão na justificativa do conhecimento. O empirismo ressalta o papel da experiência."],
  ["Ética e Moral", "A moral reúne valores e normas de uma sociedade. A ética examina os motivos que sustentam escolhas e julgamentos sobre essas normas."],
  ["Filosofia Política", "Poder é a capacidade de influenciar ou dirigir ações. A legitimidade diz respeito aos motivos pelos quais uma autoridade é reconhecida como válida."],
  ["Filosofia Contemporânea", "Autores contemporâneos questionam pressupostos sobre sujeito, linguagem e poder. Procure primeiro o problema a que o texto responde."],
  ["Cultura, Identidade e Diversidade", "Práticas culturais são aprendidas e mudam no tempo. O etnocentrismo aparece quando alguém usa a própria cultura como medida para julgar outras."],
  ["Trabalho e Sociedade", "A organização do trabalho envolve a divisão de tarefas, o controle do tempo e a distribuição dos resultados. Compare quem toma decisões e quem as executa."],
  ["Política, Estado e Cidadania", "O Estado reúne instituições que exercem autoridade pública. A cidadania envolve direitos e também meios de participar das decisões coletivas."],
  ["Movimentos Sociais e Desigualdades", "Movimentos sociais organizam reivindicações coletivas. Desigualdades podem se reproduzir pelo acesso desigual a renda, oportunidades e poder."],
  ["Globalização, Mídia e Tecnologia", "As redes ampliam a circulação de informação. Observe quem controla as plataformas, quem tem acesso e quais vozes recebem mais visibilidade."],
  ["Interpretação e Gêneros Textuais", "O gênero dá pistas sobre o propósito do texto e o público a que se dirige. Use título, contexto, imagens e tom para confirmar a interpretação."],
  ["Literatura", "O narrador é a voz que apresenta a história. Nos poemas, o eu lírico é a voz que enuncia o texto. Observe como essa perspectiva orienta a leitura."],
  ["Variação Linguística", "As pessoas ajustam a forma de falar conforme região, grupo social e situação. Variedade linguística e preconceito linguístico são conceitos distintos."],
  ["Linguagem, Mídia e Tecnologia", "Em textos que combinam palavras, imagens e sons, cada linguagem contribui para a mensagem. Verifique se esses elementos se reforçam ou criam contraste."],
  ["Funções da Linguagem e Figuras", "As funções da linguagem destacam diferentes focos da comunicação. Figuras como metáfora e ironia produzem efeitos de sentido que dependem do contexto."],
  ["Gramática e Norma-Padrão", "Conectivos, pronomes e pontuação orientam as relações entre ideias. Observe o efeito de uma mudança no trecho e no sentido do texto inteiro."],
  ["Artes Visuais", "Cor, composição, luz e material direcionam o olhar. Relacione essas escolhas ao contexto em que a obra foi produzida e circulou."],
  ["Música", "Ritmo, melodia e timbre são elementos diferentes. Quando há letra, observe como ela dialoga com a forma musical e com o contexto da canção."],
  ["Teatro e Dança", "Corpo, espaço, ritmo e relação com o público constroem sentido na cena. Observe como movimentos, gestos e pausas interferem na leitura."],
  ["Esporte e Sociedade", "O esporte é uma prática cultural organizada por regras e instituições. Mídia, mercado e políticas públicas influenciam o acesso e a participação."],
  ["Saúde e Qualidade de Vida", "Atividade física, descanso e condições de vida podem influenciar o bem-estar. Compare os fatores individuais e coletivos destacados na questão."],
  ["Danças, Lutas, Jogos e Brincadeiras", "Práticas corporais carregam tradições que variam conforme o grupo e o contexto. Seus movimentos, regras e significados podem mudar com o tempo."],
  ["Corpo, Mídia e Padrões de Beleza", "Padrões de beleza variam na história e entre culturas. A mídia pode reforçá-los, ao escolher quais corpos e estilos de vida ganham destaque."],
  ["Literatura e Canção", "Repetição, imagens e contrastes ajudam a construir a voz de um poema ou de uma canção. Observe o tom e a ideia que os versos destacam."],
  ["Cultura e Sociedade", "Uma expressão cultural ganha sentido na situação em que circula. Identifique quem fala, para quem fala e qual experiência essa voz apresenta."],
  ["Vocabulário e Expressões", "Use frases vizinhas, conectivos e exemplos para deduzir o sentido de uma palavra. Palavras parecidas em dois idiomas podem ter significados diferentes."],
  ["Física", "Identifique as grandezas que descrevem o fenômeno. Confira as unidades e o que o enunciado diz que varia ou se conserva."],
  ["Biologia", "Localize a escala do problema, da célula ao ecossistema. Relacione as estruturas descritas aos processos em que participam."],
  ["Química", "Separe as evidências observáveis das explicações em termos de partículas. Observe o que muda e o que se conserva na transformação."],
]);

function CartaoMissao({ q }: { q: Question }) {
  // No modo misto, o banco guarda o tema original em `content`.
  const tema = MATERIA.id === "natureza" && q.content && RESUMOS_MISSAO.has(q.content) ? q.content : q.area;
  const resumo = RESUMOS_MISSAO.get(tema) ?? "Identifique o que a questão pede. Use os dados, textos ou figuras para justificar a resposta.";
  return (
    <section aria-labelledby="cartao-missao-tema" data-testid="cartao-missao"
      className="mb-3 rounded-3xl bg-azul-claro p-4 text-noite shadow-sm ring-1 ring-azul/25">
      <div className="flex items-center gap-2 text-xs font-extrabold">
        <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0" />
        Resumo rápido do Tigrão
      </div>
      <h2 id="cartao-missao-tema" className="mt-1 font-titulo text-xl font-extrabold leading-tight">{tema}</h2>
      <p className="mt-1 text-sm font-semibold leading-5">{resumo}</p>
    </section>
  );
}

function MapaRpg({ onBack, onPick, onEstacao }: { onBack: () => void; onPick: (tema: string | null) => void; onEstacao: () => void }) {
  return (
    <div className="space-y-4">
      <Header title={`RPG · ${NOME_RPG}`} onBack={onBack} />
      <BigButton wide onClick={onEstacao} cor="bg-roxo" icon={<span aria-hidden="true" className="text-2xl">🪐</span>}
        titulo="Estação Aurora · 3D" sub="Explore com o Tigrão e restaure os sistemas com Ciências da Natureza." />
      <section className="overflow-hidden rounded-3xl bg-noite p-4 text-white">
        <div className="flex items-center gap-4">
          <img alt="" src={T + "busto.webp"} className="h-24 w-24 shrink-0 rounded-2xl object-cover" />
          <div>
            <h2 className="font-titulo text-xl font-extrabold">Cadete de pesquisa</h2>
            <p className="mt-1 text-sm leading-5">O reator perdeu energia. Percorra a nave com o Tigrão e recupere as cargas para voltar à órbita.</p>
          </div>
        </div>
        <ul className="mt-3 space-y-1 rounded-xl bg-white/10 p-3 text-sm">
          <li>Cada acerto vale 1 carga para o reator.</li>
          <li>A cada par de acertos seguidos, você ganha 1 carga extra.</li>
          <li>Responda aos desafios de uma sala para liberar a próxima.</li>
          <li>No Reator, cada acerto remove um escudo da Sentinela. Desative todos para vencer.</li>
        </ul>
        <p className="mt-2 text-xs text-white/85">Os desafios finais usam uma estimativa de dificuldade baseada no seu histórico e na estrutura das questões.</p>
      </section>
      <section aria-labelledby="rpg-rotas" className="space-y-2">
        <h2 id="rpg-rotas" className="px-1 font-titulo text-xl font-extrabold text-noite">Escolha uma rota · {MATERIA.nome}</h2>
        <BigButton wide onClick={() => onPick(null)} cor="bg-azul" icon={<Sparkles aria-hidden="true" className="h-6 w-6" />}
          titulo="Rota mista" sub={plural(Math.min(TURNOS_RPG, QUESTIONS.length), "questão de temas variados", "questões de temas variados")} />
        <div className="grid gap-2 sm:grid-cols-2">
          {TOPICS.map((tema) => (
            <button type="button" key={tema.name} onClick={() => onPick(tema.name)}
              className="flex min-h-14 items-center gap-2 rounded-2xl bg-papel p-3 text-left text-sm font-bold text-noite ring-1 ring-borda hover:bg-azul-claro">
              <span aria-hidden="true">{tema.emoji}</span><span className="flex-1">{tema.name}</span>
              <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function TabuleiroNave({ posicao, alvo, ultimaSala, onMover, onAbrir }: {
  posicao: number; alvo: number; ultimaSala: number; onMover: (sala: number) => void; onAbrir: () => void;
}) {
  const mapa = useRef<HTMLElement>(null);
  useEffect(() => { mapa.current?.focus({ preventScroll: true }); }, []);
  const salaAtual = SALAS_RPG[posicao];
  const salaAlvo = SALAS_RPG[alvo];

  return (
    <section ref={mapa} tabIndex={0} aria-labelledby="rpg-mapa-titulo" data-testid="rpg-mapa"
      onKeyDown={(e) => {
        if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        onMover(moverPorSetaRpg(posicao, e.key, alvo));
      }}
      className="rounded-3xl bg-noite p-4 text-white shadow-md outline-offset-2">
      <h2 id="rpg-mapa-titulo" className="font-titulo text-2xl font-extrabold">Mapa da nave</h2>
      <p className="text-sm text-white/90">Use as setas ou toque em uma sala conectada para mover o cadete.</p>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] grid-rows-[minmax(6rem,auto)_1.5rem_minmax(6rem,auto)]">
        <div aria-hidden="true" className={`col-start-3 row-start-2 mx-auto w-2 ${alvo >= 2 ? "bg-teal-claro" : "bg-white/20"}`} />
        <div aria-hidden="true" className={`col-start-2 row-start-3 my-auto h-2 ${alvo >= 1 ? "bg-teal-claro" : "bg-white/20"}`} />
        {SALAS_RPG.map((sala, indice) => {
          const aqui = indice === posicao;
          const ativa = indice <= ultimaSala;
          const status = aqui ? "Você está aqui" : !ativa ? "Fora da rota" : indice > alvo ? "Trancada" : indice < alvo ? "Desafios concluídos" : "Liberada";
          const podeMover = podeMoverRpg(posicao, indice, alvo);
          const classes = aqui ? "bg-teal-claro text-noite ring-2 ring-teal-claro" : indice > alvo ? "bg-white/10 text-white/80" : "bg-azul text-white";
          return (
            <button key={sala.nome} type="button" disabled={!podeMover}
              data-testid={`rpg-sala-${indice}`} aria-current={aqui ? "location" : undefined}
              aria-label={`${sala.nome}, ${status}`}
              className={`${sala.grade} ${classes} flex min-w-0 flex-col items-center justify-center rounded-2xl px-1.5 py-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ouro-claro enabled:cursor-pointer enabled:hover:ring-2 enabled:hover:ring-white`}
              onClick={() => { onMover(indice); mapa.current?.focus({ preventScroll: true }); }}>
              <span aria-hidden="true" className="text-xl">{aqui ? "🧑‍🚀" : indice > alvo && ativa ? "🔒" : sala.icone}</span>
              <span className="font-titulo text-base font-extrabold leading-tight">{sala.nome}</span>
              <span className="mt-1 text-xs leading-tight">{status}</span>
            </button>
          );
        })}
      </div>

      <p role="status" className="mt-4 text-sm font-semibold">
        Cadete no {salaAtual.nome}. {posicao !== alvo ? `O próximo desafio está em ${salaAlvo.nome}.` : "A sala está pronta para o desafio."}
      </p>
      {posicao === alvo && (
        <button type="button" onClick={onAbrir} className="mt-3 min-h-11 w-full rounded-xl bg-ouro-claro px-3 py-2 text-sm font-extrabold text-noite">
          Abrir desafio
        </button>
      )}
    </section>
  );
}

function PainelExpedicao({ turno, total, cargas, pares, sequencia, tema }: { turno: number; total: number; cargas: number; pares: number; sequencia: number; tema: string | null }) {
  const etapa = etapaRpg(turno, total);
  const meta = metaRpg(total);
  return (
    <section className="mb-3 rounded-3xl bg-noite p-4 text-white" aria-labelledby="rpg-etapa" data-testid="painel-expedicao">
      <p className="text-xs font-bold text-white/85">{tema ?? "Rota mista"}</p>
      <h2 id="rpg-etapa" className="font-titulo text-lg font-extrabold">{etapa.nome}</h2>
      <p className="text-sm text-white/90">{etapa.descricao}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm font-bold" role="status">
        <span className="flex items-center gap-1.5"><Zap aria-hidden="true" className="h-4 w-4 text-ouro-claro" /> Cargas do reator</span>
        <span>{cargas}/{meta}{pares > 0 && ` · +${pares} em bônus`}</span>
      </div>
      <div className="mt-1"><Barra pct={cargas * 100 / meta} cor="bg-laranja" fundo="bg-white/20" /></div>
      {sequencia % 2 === 1 && turno < total - 1 && <p className="mt-1 text-xs font-semibold text-ouro-claro">Mais um acerto seguido rende uma carga extra.</p>}
    </section>
  );
}

function PainelSentinela({ totalEscudos, escudos, correto }: {
  totalEscudos: number; escudos: number; correto: boolean | null;
}) {
  return (
    <section aria-labelledby="rpg-sentinela" data-testid="rpg-sentinela"
      className="mb-3 rounded-3xl bg-vermelho-claro p-4 text-noite ring-1 ring-vermelho/30">
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-noite text-2xl">🤖</div>
        <div>
          <h2 id="rpg-sentinela" className="font-titulo text-xl font-extrabold leading-6">Sentinela do Reator</h2>
          <p className="text-sm">Acerte os desafios para desativar os escudos.</p>
        </div>
      </div>
      <div className="mt-3" role="status">
        <p className="text-sm font-bold">Escudos ativos {escudos}/{totalEscudos}</p>
        <div aria-hidden="true" className="mt-1 flex gap-1.5">
          {Array.from({ length: totalEscudos }, (_, indice) => (
            <span key={indice} className={`h-2 flex-1 rounded-full ${indice < escudos ? "bg-vermelho" : "bg-white"}`} />
          ))}
        </div>
        {correto !== null && (
          <p className="mt-2 text-sm font-bold">
            {escudos === 0 ? "Sentinela desativada!" : correto ? "Um escudo caiu!" : "A Sentinela manteve o escudo."}
          </p>
        )}
      </div>
    </section>
  );
}

function QuizView(p: Quiz & {
  state: State; setState: (s: State) => void; onExit: (manterRetomada?: boolean) => void;
  onFinish: (r: { items: Item[]; xp: number; badges: string[]; levelUp: string | null; missoes: string[]; seconds: number; dominioUps: string[]; missaoOk?: boolean }) => void;
}) {
  const { questions, mode } = p;
  const sim = isSim(mode);
  const total = sim ? SIMULADOS[mode].segundos : 0;
  const ret = p.retomada;
  const [i, setI] = useState(ret ? ret.respostas.length : 0);
  const salaAlvo = salaRpg(i, questions.length);
  const [posicaoRpg, setPosicaoRpg] = useState(() => salaRpg(Math.max(0, i - 1), questions.length));
  const [salaAberta, setSalaAberta] = useState<number | null>(null);
  const mapaVisivel = mode === "rpg" && salaAberta !== salaAlvo;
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
    if (respostas.length >= questions.length && !sim) return limparRetomada();
    if (!respostas.length && !ret) return;
    salvarRetomada({ mode, topic: p.topic, ids: questions.map((qq) => qq.id), revisao: p.revisao, respostas: respostas.slice(0, questions.length - 1), nDicas: 0, xp: acc.current.xp, inicio: start.current });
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
        registrarRespostaDaTurma(it.q, it.chosen === it.q.answer);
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
    if (missaoOk) { registrarAtividade({ tipo: "missao" }); liberar(ctxEngaj(acc.current.state)); tocar("meta"); haptico("celebra"); }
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
  }, [i, q?.id, mapaVisivel]);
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
      registrarRespostaDaTurma(q, letter === q.answer);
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
  const tentarSair = () => (emAndamento || sim ? setSair(true) : p.onExit());
  const podeSalvarRpg = mode === "rpg" && !(ultima && revealed);
  const salvarESair = () => {
    const respostas = [...items.map((it) => it.chosen), ...(chosen ? [chosen] : [])];
    salvarRetomada({ mode, topic: p.topic, ids: questions.map((qq) => qq.id), revisao: p.revisao, respostas: respostas.slice(0, questions.length - 1), nDicas: 0, xp: acc.current.xp, inicio: start.current });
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
  const titulo = sim ? SIMULADOS[mode].nome : mode === "revisao" ? "Revisão de erros" : mode === "inteligente" ? "Treino inteligente" : mode === "rapido" ? "Treino rápido de 5" : mode === "missao" ? "Missão de hoje" : mode === "rpg" ? NOME_RPG : p.topic ?? "Mistão do dia";
  const letras: Option[] = q.options ?? LETTERS.map((l) => ({ letter: l, text: "" }));
  const ds = sim ? [] : dicas(q);
  const acertosRpg = mode === "rpg" ? [
    ...items.map((item) => item.chosen === item.q.answer),
    ...(revealed ? [correct] : []),
  ] : null;
  const energia = acertosRpg && energiaRpg(acertosRpg);
  const sentinela = acertosRpg && salaAlvo === SALAS_RPG.length - 1 ? sentinelaRpg(acertosRpg, questions.length) : null;

  return (
    <div>
      <Toasts lista={toasts} />
      {sair && (
        <Confirmar titulo={sim ? "Sair do simulado?" : "Sair agora?"} ok={sim ? "Desistir" : "Sair"} cancelar={sim ? "Continuar prova" : undefined}
          texto={sim ? "Você pode pausar e retomar depois pela tela inicial (o relógio do simulado continua contando). Se desistir, este simulado não conta e as respostas dele são descartadas." : "Suas respostas até aqui já estão salvas. Você vai ver o resumo da sessão."}
          extra={sim || podeSalvarRpg ? { label: sim ? "Pausar e retomar depois" : "Salvar e retomar depois", onClick: () => { setSair(false); salvarESair(); } } : undefined}
          onCancel={() => setSair(false)} onOk={() => { setSair(false); sairAgora(); }} />
      )}
      <div className="mb-3 flex items-center gap-2">
        <button onClick={tentarSair} className="rounded-full bg-papel p-2 shadow-sm ring-1 ring-borda" aria-label="Sair"><X className="h-5 w-5" /></button>
        <div className="flex-1">
          <div className="flex justify-between text-xs font-bold text-noite"><span className="truncate">{titulo}</span><span data-testid="contador">{i + 1}/{questions.length}</span></div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ceu">
            <div className="h-full rounded-full bg-azul transition-all" style={{ width: `${((i + (revealed ? 1 : 0)) / questions.length) * 100}%` }} />
          </div>
        </div>
        <BotaoSom />
        {sim && (
          <div data-testid="cronometro" className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-black ${left < 300 ? "bg-vermelho text-white" : "bg-papel text-vermelho ring-1 ring-borda"}`}>
            <Clock className="h-4 w-4" /> {fmt(Math.max(0, left))}
          </div>
        )}
      </div>

      {mapaVisivel ? (
        <TabuleiroNave posicao={posicaoRpg} alvo={salaAlvo} ultimaSala={salaRpg(questions.length - 1, questions.length)}
          onMover={setPosicaoRpg} onAbrir={() => setSalaAberta(salaAlvo)} />
      ) : (
        <>
          {mode === "missao" && <CartaoMissao q={q} />}
          {energia && (
            <>
              <button type="button" onClick={() => { setSalaAberta(null); window.scrollTo(0, 0); }}
                className="mb-2 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-papel px-3 text-sm font-bold text-noite ring-1 ring-borda">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Ver mapa da nave
              </button>
              <PainelExpedicao turno={i} total={questions.length} tema={p.topic} {...energia} />
              {sentinela && <PainelSentinela {...sentinela} correto={revealed ? correct : null} />}
            </>
          )}

          <div className="anim-pop rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
            <div className="mb-2 flex flex-wrap gap-1.5 text-[0.6875rem] font-bold">
              <span className={`${t.corClara} rounded-full px-2 py-0.5 text-tinta`}>{t.emoji} {q.area}</span>
              <span className="rounded-full bg-ceu px-2 py-0.5 text-tinta/85">ENEM {q.year} · Q{q.number}</span>
              {(mode === "revisao" || ehRevisao(q.id)) && <span className="rounded-full bg-laranja-claro px-2 py-0.5 text-laranja-escuro">🔁 revisão</span>}
            </div>
            <Enunciado q={q} className="text-[0.9375rem] leading-6" />
            <div className="mt-2 text-[0.6875rem] text-tinta/70" data-testid="fonte-questao">{fonteQuestao(q)}</div>
          </div>

          {!q.options && (
            <div className="mt-3 rounded-3xl bg-papel p-3 shadow-sm ring-1 ring-borda">
              <div className="text-[0.75rem] font-bold text-noite">Alternativas (na figura da prova):</div>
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
                <button onClick={() => setNDicas(1)} className="flex w-full items-center gap-2 text-left text-[0.8125rem] font-bold text-laranja-escuro">
                  <Lightbulb className="h-5 w-5 shrink-0" /> Pedir uma Dica do Tigrão <span className="ml-auto text-[0.6875rem] font-semibold text-tinta/70">acerto vale {XP.acertoComDica[1]} XP</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[0.8125rem] font-extrabold text-laranja-escuro"><Lightbulb className="h-5 w-5" /> Dica do Tigrão</div>
                  {ds.slice(0, nDicas).map((d, k) => <p key={k} className="text-[0.8125rem] leading-5">{inline(d)}</p>)}
                  {nDicas < ds.length && (
                    <button onClick={() => setNDicas(nDicas + 1)} className="rounded-full bg-papel px-3 py-1.5 text-[0.75rem] font-bold text-laranja-escuro ring-1 ring-laranja/40">
                      Mais uma dica (acerto vale {XP.acertoComDica[Math.min(nDicas + 1, 2)]} XP)
                    </button>
                  )}
                  <p className="text-[0.625rem] leading-3 text-tinta/70">{q.explanation?.author === "IA" ? "Trecho da resolução gerada por IA, ainda não revisada pelo professor." : "Trecho da resolução escrita por IA (Chico), aguardando revisão do professor."}</p>
                </div>
              )}
            </div>
          )}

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
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl font-black ${revealed && isAns ? "bg-teal text-white" : revealed && isChosen ? "bg-vermelho text-white" : isChosen ? "bg-azul text-white" : "bg-ceu text-noite"}`}>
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

          {!sim && revealed && (
            <div ref={feedbackRef} className="anim-pop mt-4 scroll-mt-3 space-y-3">
              <ReacaoTigrao q={q} correct={correct} gain={gain} sorte={frase.sorte} titulo={correct ? frase.ok : frase.erro} nDicas={nDicas} marco={marco} />
              <Resolucao q={q} />
            </div>
          )}

          {(revealed || (sim && chosen)) && (
            <button onClick={() => avancar(chosen)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-azul py-3.5 font-titulo text-lg font-extrabold text-white shadow-md active:scale-95">
              {ultima ? "Ver resultado" : sim ? "Confirmar e seguir" : mode === "rpg" && salaRpg(i + 1, questions.length) !== salaAlvo ? "Voltar ao mapa" : "Próxima questão"} <ChevronRight className="h-5 w-5" />
            </button>
          )}
          {sim && !chosen && (
            <button onClick={() => avancar(null)} className="mt-4 w-full rounded-full bg-papel py-3 text-sm font-bold text-tinta/80 ring-1 ring-borda">
              {ultima ? "Deixar em branco e ver resultado" : "Pular (deixar em branco)"}
            </button>
          )}
        </>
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
    return <div data-testid="selo" className={`${base} bg-ouro-claro text-noite ring-2 ring-laranja`}>🤖 Resolução gerada por IA · Resolução ainda não revisada pelo professor</div>;
  if (ex.reviewed)
    return <div data-testid="selo" className={`${base} bg-teal-claro text-teal ring-1 ring-teal`}>✅ Revisada pelo Prof. Silas</div>;
  return (
    <div data-testid="selo" className={`${base} bg-ouro-claro text-noite ring-2 ring-laranja`}>
      🤖 Explicação gerada por IA ({ex.author.replace(/^IA \((.*)\)$/, "$1")}) · Aguardando revisão do professor
      {ex.lowConfidence && " · ⚠️ Confiança baixa: confira com atenção."}
    </div>
  );
}

function Secao({ titulo, children, testid }: { titulo: string; children: React.ReactNode; testid?: string }) {
  return (
    <div data-testid={testid}>
      <div className="mb-1 text-[0.75rem] font-black uppercase tracking-wide text-azul">{titulo}</div>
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
      <div className="rounded-2xl bg-teal-claro px-3 py-2 font-bold text-noite" data-testid="sec-resposta">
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
        <span className="font-titulo text-lg font-extrabold text-azul">Resolução comentada</span>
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
        <a className="inline-flex items-center gap-0.5 font-bold text-azul underline" href={INEP} target="_blank" rel="noreferrer">provas e gabaritos <ExternalLink className="h-3 w-3" /></a>
      </div>
    </div>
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
const VISUAL: Record<Reacao, { clip?: Clip; img: string; anim: string; emoji: string; moldura: string; fundo: string; alt: string }> = {
  acerto: { clip: "anim_acerto", img: "avatar.webp", anim: "anim-pulo", emoji: "🎉", moldura: "", fundo: "bg-teal text-white", alt: "Tigrão comemorando" },
  surpresa: { clip: "anim_acerto", img: "avatar.webp", anim: "anim-pulo", emoji: "🎁", moldura: "ring-4 ring-ouro-claro", fundo: "bg-teal text-white", alt: "Tigrão com um presente" },
  erro: { clip: "anim_erro", img: "busto.webp", anim: "anim-pensa", emoji: "🤔", moldura: "", fundo: "bg-vermelho-claro text-tinta ring-2 ring-vermelho/40", alt: "Tigrão pensativo, dando força" },
  sequencia: { img: "avatar.webp", anim: "anim-brilho", emoji: "🔥", moldura: "ring-4 ring-laranja", fundo: "bg-gradient-to-r from-laranja-escuro to-laranja text-white", alt: "Tigrão animado com a sequência" },
  recuperou: { img: "acena.webp", anim: "anim-giro", emoji: "💪", moldura: "ring-4 ring-white", fundo: "bg-gradient-to-r from-teal to-azul text-white", alt: "Tigrão vibrando com o erro recuperado" },
  meta: { img: "cena.webp", anim: "anim-brilho", emoji: "🏆", moldura: "ring-4 ring-ouro-claro", fundo: "bg-gradient-to-r from-noite to-azul text-white", alt: "Tigrão no laboratório comemorando a meta" },
};
function falaTigrao(tipo: Reacao, q: Question, g: Gain | null, sorte: number): { titulo?: string; fala: string } {
  const c = q.explanation?.keyConcept?.replace(/\.$/, "");
  const n = g?.sequencia ?? 0;
  const um = (xs: string[]) => xs[Math.floor(sorte * xs.length) % xs.length];
  switch (tipo) {
    case "erro":
      return { fala: um([
        c ? `Oxe, essa pegou! O pulo do gato aqui é: ${c}.` : "Oxe, essa pegou! Compara a sua escolha com o gabarito e procura o que fez a diferença.",
        `Vixe, quase! O gabarito é ${q.answer}. Qual detalhe do enunciado você olharia de novo?`,
        "Errar aqui é treino. Essa volta na sua revisão e aí você pega de jeito.",
        c ? `Calma! Revê só isto: ${c}.` : "Calma! Volta ao enunciado e grifa mentalmente o que a questão pediu.",
        "Essa deu trabalho, hein? Tenta explicar em uma frase por que você escolheu essa letra.",
        "Bora investigar: qual palavra do enunciado poderia ter mudado sua escolha?",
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
      return { fala: um([`Arretado! Mandou bem em ${q.area}.`, c ? `Isso aí! Você pegou a ideia: ${c}.` : "Isso aí! Raciocínio no ponto.", "Massa! Leu com calma e acertou. Na prova é assim.", "Boa! Você consegue defender a resposta em uma frase?", "Mandou bem! Guarda a pista que te fez escolher essa letra."]) };
  }
}
function ReacaoTigrao({ q, correct, gain, sorte, titulo, nDicas, marco }: { q: Question; correct: boolean; gain: Gain | null; sorte: number; titulo: string; nDicas: number; marco?: ReturnType<typeof marcoCombo> }) {
  const tipo = tipoReacao(correct, gain);
  const v = VISUAL[tipo];
  const f = falaTigrao(tipo, q, gain, sorte);
  const estrategia = correct
    ? "Antes de seguir, tenta explicar em voz alta por que a sua resposta funciona. Se acertou no chute, volta ao enunciado e procura uma pista que sustente a escolha."
    : "Relê o comando e diz com suas palavras o que ele pede. Compara a sua alternativa com a do gabarito e procura uma diferença que mude a resposta.";
  const festa = tipo === "meta" || tipo === "sequencia" || tipo === "recuperou" || !!gain?.dominioUp;
  const cls = `h-24 w-24 rounded-2xl object-cover ${v.moldura}`;
  return (
    <div className={`relative overflow-hidden rounded-3xl p-3 ${v.fundo}`} data-testid="reacao-tigrao" data-reacao={tipo}>
      {correct && <Confete n={festa ? 26 : 14} />}
      <div className="relative flex items-center gap-3">
        <div className="relative shrink-0">
          <Vestido fonte="0.75rem">{v.clip ? (
            <TigraoAnimado clip={v.clip} poster={v.img} alt={v.alt} className={"block " + cls + (tipo === "erro" ? " w-28" : "")} imgClassName={v.anim} />
          ) : (
            <img src={T + v.img} alt={v.alt} className={`block ${cls} ${v.anim}`} data-expressao={tipo} />
          )}</Vestido>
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
      <div className={`relative mt-2 rounded-2xl px-3 py-2 text-[0.8125rem] font-semibold leading-5 ${correct ? "bg-campo/95 text-tinta" : "bg-papel text-tinta"}`} data-testid="fala-tigrao">
        🐾 {f.fala}
        {correct && <OuvirTigrao texto={f.fala} />}
        <VideoTigraoFalando key={q.id} tipo={correct ? "acerto" : "incentivo"} />
      </div>
      <div className="relative mt-2 flex flex-wrap gap-1.5 text-[0.75rem] font-extrabold">
        {marco && <span className={`anim-pop rounded-full px-2.5 py-1 ${marco.nivel === 3 ? "bg-noite text-ouro-claro ring-2 ring-laranja text-sm" : marco.nivel === 2 ? "bg-laranja text-white ring-2 ring-ouro-claro" : "bg-laranja-claro text-laranja-escuro"}`} data-testid="combo" data-nivel={marco.nivel}>{marco.texto}</span>}
        {gain?.superado && <span className="anim-sobe rounded-full bg-campo px-2.5 py-1 text-noite ring-2 ring-teal" data-testid="chip-superado">💪 Erro superado!</span>}
        {gain?.recuperou && <span className="anim-sobe rounded-full bg-campo px-2.5 py-1 text-teal ring-2 ring-teal" data-testid="chip-recuperou">🔁 Erro recuperado! +{XP.revisao} XP de revisão</span>}
        {!!gain?.surpresa && <span className="anim-sobe rounded-full bg-ouro-claro px-2.5 py-1 text-noite ring-2 ring-laranja" data-testid="bonus-surpresa">🎁 Bônus surpresa: +{gain.surpresa} XP</span>}
        {!!gain?.sequencia && gain.sequencia >= 2 && <span className="anim-sobe rounded-full bg-laranja-claro px-2.5 py-1 text-laranja-escuro">🔥 {gain.sequencia} dias seguidos</span>}
        {!correct && <span className="rounded-full bg-papel px-2.5 py-1 text-tinta ring-1 ring-borda">🔁 Ela volta na sua revisão de erros.</span>}
        {gain?.metaBatida && <span className="anim-sobe rounded-full bg-ouro-claro px-2.5 py-1 text-noite">🎯 Meta do dia batida! +{XP.metaDiaria} XP</span>}
        {gain?.missoes.map((m) => <span key={m} className="rounded-full bg-papel px-2.5 py-1 text-tinta">🗓️ Missão cumprida: {m}</span>)}
        {gain?.levelUp && <span className="rounded-full bg-papel px-2.5 py-1 text-tinta">⬆️ Subiu de nível: {gain.levelUp}!</span>}
        {gain?.newBadges.map((b) => <span key={b} className="rounded-full bg-papel px-2.5 py-1 text-tinta">🏅 Nova medalha: {badgeLabel(b).nome}</span>)}
      </div>
      <details className="group relative mt-2 rounded-2xl bg-papel px-3 text-sm text-noite">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
          <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0 text-azul" />
          <span className="flex-1">Como pensar na próxima?</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-90" />
        </summary>
        <p className="pb-2 leading-5"><strong>Tigrão:</strong> {estrategia}</p>
        <div className="pb-2.5"><OuvirTigrao texto={estrategia} /></div>
      </details>
      {gain?.dominioUp && (
        <div role="status" className="anim-pop relative mt-2 rounded-2xl bg-ouro-claro px-3 py-2 text-[0.8125rem] font-extrabold text-noite ring-2 ring-laranja" data-testid="dominio-up">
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
  mode: Mode; topic: string | null; items: Item[]; xp: number; badges: string[]; levelUp: string | null; missoes: string[]; seconds: number; dominioUps?: string[]; missaoOk?: boolean; turnosRpg?: number;
  state: State; onHome: () => void; onAgain: () => void; onTreinar: (tema: string, quantidade: number) => void;
}) {
  const sim = isSim(p.mode);
  const score = p.items.filter((it) => it.chosen === it.q.answer).length;
  const total = p.items.length;
  const brancos = p.items.filter((it) => !it.chosen).length;
  const pendencias = total - score;
  const [soPendencias, setSoPendencias] = useState(false);
  const questoes = p.items.map((item, indice) => ({ item, indice }));
  const visiveis = soPendencias ? questoes.filter(({ item }) => item.chosen !== item.q.answer) : questoes;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const otimo = pct >= 70;
  const baixo = pct < 40;
  const [aberta, setAberta] = useState<string | null>(null);
  const msg = pct === 100 ? "GABARITOU! Que sessão, hein? 💯"
    : otimo ? MATERIA.fraseOtimo
      : !baixo ? "Tá no caminho! Revisa as resoluções e volta mais forte."
        : "Calma, todo astronauta começa no chão. Os erros já foram pra sua revisão — bora juntos! 🐾";
  const porTema = TOPICS.map((t) => {
    const its = p.items.filter((it) => it.q.area === t.name);
    return { t, n: its.length, ok: its.filter((it) => it.chosen === it.q.answer).length };
  }).filter((x) => x.n > 0);
  // Prioriza o tema com mais questões sem acerto. Em empate, usa o menor percentual de acertos.
  const recomendado = porTema.filter(({ n, ok }) => ok < n)
    .sort((a, b) => (b.n - b.ok) - (a.n - a.ok) || a.ok / a.n - b.ok / b.n)[0];
  const quantidadeTreino = recomendado ? Math.min(5, byTopic(recomendado.t.name).length) : 0;
  const acertosRpg = p.turnosRpg ? p.items.map((item) => item.chosen === item.q.answer) : null;
  const energia = acertosRpg && energiaRpg(acertosRpg);
  const escudosRestantes = acertosRpg ? sentinelaRpg(acertosRpg, p.turnosRpg ?? 0).escudos : 0;
  const meta = p.turnosRpg ? metaRpg(p.turnosRpg) : 0;
  const completa = total === p.turnosRpg;
  const tituloModo = sim ? `Resultado do ${SIMULADOS[p.mode as SimKind].nome}` : p.mode === "revisao" ? "Revisão concluída" : p.mode === "inteligente" ? "Treino inteligente" : p.mode === "rapido" ? "Treino rápido de 5" : p.mode === "missao" ? "Missão de hoje" : p.mode === "rpg" ? NOME_RPG : p.topic ?? "Mistão do dia";
  const faixa = faixaPct(pct);
  return (
    <div className="space-y-4">
      {energia && (
        <section aria-labelledby="rpg-resultado" data-testid="rpg-resultado" className="rounded-3xl bg-noite p-4 text-white shadow-md">
          <h2 id="rpg-resultado" className="font-titulo text-2xl font-extrabold">{!completa ? "Expedição interrompida" : escudosRestantes > 0 ? "A Sentinela ainda está ativa" : energia.cargas >= meta ? "Reator online!" : "O reator ainda precisa de energia"}</h2>
          <p className="mt-1 text-sm font-semibold">{p.topic ?? "Rota mista"} · {energia.cargas}/{meta} cargas · {total}/{p.turnosRpg} turnos</p>
          <p className="mt-1 text-sm text-white/90">{!completa
            ? "Você pode escolher uma rota e começar outra expedição."
            : escudosRestantes > 0
              ? `Restaram ${plural(escudosRestantes, "escudo", "escudos")}. Confira o gabarito e tente desativar todos na próxima expedição.`
              : energia.cargas >= meta
                ? "A nave voltou à órbita. Rota concluída, cadete!"
                : "Confira o gabarito e tente outra rota com o Tigrão."}</p>
        </section>
      )}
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
        <Balao className="sem-rabo relative mx-auto mt-3 w-fit">{msg}</Balao>
        <div className="relative"><OuvirTigrao texto={msg} /></div>
      </div>

      {recomendado && quantidadeTreino > 0 && (
        <BigButton wide cor="bg-azul" icon={<Target aria-hidden="true" className="h-6 w-6" />}
          onClick={() => p.onTreinar(recomendado.t.name, quantidadeTreino)}
          titulo={`Treinar ${recomendado.t.name}`}
          sub={`${recomendado.n - recomendado.ok} de ${recomendado.n} sem acerto nesta partida · Treino de ${plural(quantidadeTreino, "questão", "questões")}`} />
      )}

      <ConversaTigrao perguntas={[
        {
          pergunta: "Como fui nessa partida?",
          resposta: score === total
            ? `Você acertou as ${total} de ${total}! Tenta explicar sem olhar o gabarito a questão que deu mais trabalho.`
            : `Você acertou ${score} de ${total}. ${brancos > 0 ? `Você deixou ${plural(brancos, "questão", "questões")} em branco. ` : ""}Começa conferindo uma questão que tenha deixado dúvida.`,
        },
        {
          pergunta: "O que faço agora?",
          resposta: recomendado
            ? `Minha sugestão é praticar ${recomendado.t.name}. Ficaram ${recomendado.n - recomendado.ok} de ${recomendado.n} sem acerto nesse tema. Bora tentar algumas com calma?`
            : "Quer testar se a estratégia funcionou mesmo? Tenta mais uma rodada e observa se consegue justificar cada escolha.",
          acao: recomendado && quantidadeTreino > 0 ? {
            rotulo: `Treinar ${recomendado.t.name}`,
            executar: () => p.onTreinar(recomendado.t.name, quantidadeTreino),
          } : undefined,
        },
      ]} />

      {p.missaoOk && (
        <div role="status" className="anim-pop relative overflow-hidden rounded-3xl bg-teal-claro p-4 text-center text-noite ring-2 ring-teal" data-testid="missao-concluida">
          <Confete n={20} />
          <div className="relative font-titulo text-xl font-extrabold">🎯 Missão de hoje cumprida!</div>
          <div className="relative text-[0.8125rem] font-semibold">{p.state.daily.count >= META_DIARIA ? "Meta do dia batida" : "Dia contado"} e sequência em {plural(p.state.streak.count, "dia", "dias")} 🔥. Amanhã tem outra.</div>
          <div className="relative"><VideoTigraoFalando tipo="missao" /></div>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat v={`+${p.xp}`} l="XP ganhos" cor="text-azul" />
        <Stat v={`${p.state.streak.count}🔥`} l={p.state.streak.count === 1 ? "dia seguido" : "dias seguidos"} cor="text-laranja-escuro" />
        <Stat v={levelOf(xpTotal(p.state)).cur.emoji} l={levelOf(xpTotal(p.state)).cur.title} cor="text-teal" />
      </div>

      {sim && (
        <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda" data-testid="relatorio-tema">
          <div className="mb-2 font-titulo text-lg font-extrabold text-noite">Relatório por tema</div>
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
        <div className="mb-2 px-1 font-titulo text-lg font-extrabold text-noite">{sim ? "Gabarito e resoluções" : "Revisão das questões"}</div>
        {pendencias > 0 && score > 0 && (
          <button type="button" aria-pressed={soPendencias} onClick={() => setSoPendencias((ativo) => !ativo)}
            className="mb-3 min-h-11 rounded-full px-3 text-sm font-bold text-noite ring-1 ring-borda aria-pressed:bg-noite aria-pressed:text-white">
            Só erros e em branco ({pendencias})
          </button>
        )}
        <div className="space-y-2">
          {visiveis.map(({ item: it, indice }) => {
            const ok = it.chosen === it.q.answer;
            const open = aberta === it.q.id;
            return (
              <div key={it.q.id} className={`rounded-2xl p-2.5 ${ok ? "bg-teal-claro" : "bg-vermelho-claro"}`}>
                <button type="button" aria-expanded={open} className="flex w-full items-center gap-2 text-left" onClick={() => setAberta(open ? null : it.q.id)}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white ${ok ? "bg-teal" : "bg-vermelho"}`}>{ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}</span>
                  <span className="min-w-0 flex-1 text-[0.8125rem]">
                    <b>{indice + 1}. {it.q.area}</b> · ENEM {it.q.year} Q{it.q.number}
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
        <button onClick={p.onHome} className="rounded-full bg-papel py-3 font-bold text-noite shadow-sm ring-1 ring-borda">Início</button>
        <button onClick={p.onAgain} className="rounded-full bg-vermelho py-3 font-bold text-white shadow-md">{p.mode === "rpg" ? "Escolher outra rota" : "Jogar de novo"}</button>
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
      <div className="font-titulo text-lg font-extrabold text-noite">💪 Erros superados: {e.superados}</div>
      <p className="mb-2 text-[0.75rem] text-tinta/80">Errou, revisou e acertou depois? Esse erro foi superado. Os erros voltam na revisão em 1, 3 e 7 dias.</p>
      <ol className="flex flex-wrap gap-1.5">
        {NIVEIS_SUPERADO.map((n) => (
          <li key={n.min} className={`rounded-full px-2.5 py-1 text-[0.75rem] font-bold ${e.superados >= n.min ? "bg-teal-claro text-noite" : "bg-desligado text-tinta/70"}`} data-ok={e.superados >= n.min}>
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
        <div className="mb-2 font-titulo text-lg font-extrabold text-noite">Níveis</div>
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
        <div className="mb-2 font-titulo text-lg font-extrabold text-noite">Medalhas ({state.badges.length}/{todas.length})</div>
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
      <div className="mb-2 font-titulo text-lg font-extrabold text-noite">Som e vibração</div>
      <div className="flex items-center gap-3">
        {som.ligado ? <Volume2 className="h-5 w-5 text-azul" /> : <VolumeX className="h-5 w-5 text-vermelho" />}
        <div className="flex-1 text-sm font-bold">Efeitos sonoros<div className="text-[0.6875rem] font-semibold text-tinta/75">{som.ligado ? "Ligados" : "Desligados (modo silencioso)"}</div></div>
        <Chave ligado={som.ligado} rotulo="Som" testid="chave-som" onChange={(v) => { setSomPrefs({ ligado: v, volume: v && som.volume === 0 ? SOM_PADRAO.volume : som.volume }); if (v) setTimeout(() => tocar("acerto"), 0); }} />
      </div>
      <label className={`mt-3 flex items-center gap-3 ${som.ligado ? "" : "opacity-50"}`}>
        <Volume1 className="h-5 w-5 shrink-0 text-azul" />
        <span className="sr-only">Volume</span>
        <input type="range" min={0} max={100} step={5} value={Math.round(som.volume * 100)} disabled={!som.ligado} aria-label="Volume" data-testid="volume"
          onChange={(e) => setSomPrefs({ volume: +e.target.value / 100 })} onPointerUp={() => tocar("acerto")} onKeyUp={() => tocar("toque")}
          className="h-2 flex-1 accent-laranja" />
        <span className="w-10 text-right text-sm font-black" data-testid="volume-valor">{Math.round(som.volume * 100)}%</span>
      </label>
      {som.ligado && (
        <div className="mt-3 flex flex-wrap gap-1.5" data-som="off">
          {amostras.map((a) => (
            <button key={a.s} onClick={() => tocar(a.s)} className="rounded-full bg-ceu px-2.5 py-1 text-[0.75rem] font-bold text-noite">▶ {a.n}</button>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center gap-3 border-t border-borda pt-3">
        <Vibrate className="h-5 w-5 text-azul" />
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
      <div className="mb-2 font-titulo text-lg font-extrabold text-noite">Lembrete diário</div>
      <div className="flex items-center gap-3">
        <Bell className="h-5 w-5 text-azul" />
        <div className="flex-1 text-sm font-bold">Lembrar de estudar
          <div className="text-[0.6875rem] font-semibold text-tinta/75">{lb.ligado ? `Todo dia às ${lb.hora}, pelo calendário do celular` : "Desligado"}</div>
        </div>
        <Chave ligado={lb.ligado} rotulo="Lembrete diário" testid="chave-lembrete" onChange={(v) => { setLembrete({ ligado: v }); setFeito(false); }} />
      </div>
      {lb.ligado && (
        <>
          <label className="mt-3 flex items-center gap-3 text-sm font-bold">
            <Clock className="h-5 w-5 text-azul" />
            <span className="flex-1">Horário</span>
            <input type="time" value={lb.hora} data-testid="hora-lembrete" onChange={(e) => { if (e.target.value) { setLembrete({ hora: e.target.value }); setFeito(false); } }}
              className="rounded-xl bg-ceu px-3 py-1.5 font-black text-noite" />
          </label>
          <button onClick={() => { baixarIcs(lb.hora); setFeito(true); }} data-testid="baixar-ics"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-laranja px-4 py-3 font-black text-white shadow active:scale-[.98]">
            <CalendarPlus className="h-5 w-5" /> Adicionar lembrete ao calendário
          </button>
          {feito && <p className="mt-2 text-[0.75rem] font-bold text-noite" role="status">Pronto! Abra o arquivo baixado e toque em “Adicionar” no seu calendário.</p>}
        </>
      )}
      <p className="mt-3 text-[0.6875rem] leading-4 text-tinta/75">O site não manda notificações: cria um evento que se repete todo dia, com alerta, no calendário do seu celular (Google Agenda, Calendário do iPhone). Mudou o horário? Baixe de novo e apague o antigo. Nada é enviado pra lugar nenhum.</p>
    </div>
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

      <Aparencia />
      <AjustesSom />
      <AjustesLembrete />
      <div className="rounded-3xl bg-papel p-4 text-[0.8125rem] leading-5 text-tinta shadow-sm ring-1 ring-borda" data-testid="sobre-app">
        <div className="mb-1 font-titulo text-lg font-extrabold text-noite">Sobre o app</div>
        <p>As questões são das provas oficiais do ENEM, publicadas pelo Inep, com o gabarito oficial.</p>
        <p className="mt-1">O Tigrão ENEM é independente e não tem vínculo com o Inep nem com o MEC.</p>
        <p className="mt-1">É gratuito e sem anúncios. Classificação indicativa: Livre. Seu progresso fica só neste aparelho.</p>
        <p className="mt-1"><a className="font-bold text-azul underline" href="https://tigrao-enem.vercel.app/privacidade" target="_blank" rel="noopener">Política de privacidade</a> · Contato: <a className="font-bold text-azul underline" href="mailto:profsilasped@gmail.com">profsilasped@gmail.com</a></p>
      </div>
      <AjustesPomodoro state={state} setState={setState} />

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="mb-2 font-titulo text-lg font-extrabold text-noite">Tamanho da letra</div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tamanho da letra">
          {["Normal", "Grande", "Maior"].map((n, k) => (
            <button key={n} role="radio" aria-checked={state.prefs.fonte === k} onClick={() => setState({ ...state, prefs: { ...state.prefs, fonte: k as 0 | 1 | 2 } })}
              className={`rounded-2xl py-2.5 font-bold ${state.prefs.fonte === k ? "bg-azul text-white" : "bg-ceu text-noite"}`} style={{ fontSize: `${0.875 + k * 0.125}rem` }}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda">
        <div className="font-titulo text-lg font-extrabold text-noite">Backup do progresso</div>
        <p className="mt-1 text-[0.75rem] leading-4 text-tinta/80">Vai trocar de celular? Gere um código (ou arquivo) aqui e importe no aparelho novo. Sem login, sem servidor: o código fica com você.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={gerar} className="flex items-center justify-center gap-1.5 rounded-full bg-azul py-2.5 text-sm font-bold text-white"><Upload className="h-4 w-4" /> Gerar código</button>
          <button onClick={baixar} className="flex items-center justify-center gap-1.5 rounded-full bg-ceu py-2.5 text-sm font-bold text-noite"><Download className="h-4 w-4" /> Baixar arquivo</button>
        </div>
        {codigo && <textarea readOnly value={codigo} data-testid="codigo-export" onFocus={(e) => e.currentTarget.select()} aria-label="Código de backup"
          className="mt-2 h-20 w-full break-all rounded-2xl bg-ceu p-2 font-mono text-[0.6875rem]" />}

        <div className="mt-4 border-t border-borda pt-3 text-sm font-bold text-noite">Importar</div>
        <textarea value={colado} onChange={(e) => setColado(e.target.value)} placeholder="Cole aqui o código TGR1..." aria-label="Colar código de backup"
          className="mt-1 h-20 w-full rounded-2xl bg-campo p-2 font-mono text-[0.6875rem] ring-1 ring-borda" data-testid="codigo-import" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button disabled={!colado.trim()} onClick={() => preparar(colado)} className="rounded-full bg-teal py-2.5 text-sm font-bold text-white disabled:opacity-50">Importar código</button>
          <label className="flex cursor-pointer items-center justify-center rounded-full bg-ceu py-2.5 text-sm font-bold text-noite">
            Abrir arquivo
            <input type="file" accept=".txt,.json,text/plain,application/json" className="sr-only"
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) await preparar(await f.text()); e.target.value = ""; }} />
          </label>
        </div>
        {msg && <p role="status" className={`mt-2 rounded-2xl px-3 py-2 text-[0.75rem] font-bold ${msg.ok ? "bg-teal-claro text-teal" : "bg-vermelho-claro text-vermelho"}`}>{msg.t}</p>}
      </div>

      <div className="rounded-3xl bg-papel p-4 shadow-sm ring-1 ring-borda text-[0.75rem] leading-5 text-tinta/85">
        <div className="mb-1 font-titulo text-lg font-extrabold text-noite">Sobre</div>
        <p><b>{AVISO}</b></p>
        <p className="mt-1">{QUESTIONS.length} questões de {MATERIA.nome} com gabarito oficial. {notaResolucoes()}</p>
        {MATERIA.id === "matematica" && <p className="mt-1">Questões de Matemática do 2º dia (caderno azul) com tema escolhido por classificação automática (revisão do professor pendente). Algumas foram transcritas do PDF oficial do Inep; questões com texto incompleto, notação perdida ou figura não recuperada ficaram de fora.</p>}
        {MATERIA.id !== "fisica" && MATERIA.id !== "matematica" && <p className="mt-1">Questões de {MATERIA.nome} separadas do caderno de {MATERIA.area} por classificação automática (revisão do professor pendente). Algumas foram transcritas do PDF oficial do Inep; questões com texto incompleto ou figura não recuperada ficaram de fora.</p>}
        <p className="mt-1" data-testid="regras-jogo"><b>Como o jogo funciona:</b> acerto vale +{XP.acerto} XP; erro recuperado na revisão, +{XP.revisao} XP; meta de {META_DIARIA} questões no dia, +{XP.metaDiaria} XP. Em treinos (nunca em simulados), cerca de {Math.round(CHANCE_SURPRESA * 100)}% dos acertos ganham um bônus surpresa de +{XP.surpresa} XP. A sequência conta o dia com pelo menos 1 questão respondida, e você tem 1 dia de folga automático por semana.</p>
        <p className="mt-1">Provas originais: <a className="font-bold text-azul underline" href={INEP} target="_blank" rel="noreferrer">gov.br/inep</a>.</p>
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
      <div className="font-titulo text-sm font-extrabold uppercase tracking-wider text-ouro-claro">{longa ? "Pausa longa" : "Pausa"} · ciclo {noCiclo} de 4</div>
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
      <div className="mb-1 font-titulo text-lg font-extrabold text-noite">🍅 Pomodoro</div>
      <p className="mb-2 text-[0.75rem] text-tinta/80">Pausa longa a cada 4 ciclos. Cada foco completo vale {XP.pomodoro} XP. Vale para o próximo foco ou pausa.</p>
      <div className="grid grid-cols-3 gap-2">
        {campos.map(({ k, n }) => (
          <label key={k} className="text-[0.75rem] font-bold text-noite">{n} (min)
            <input type="number" inputMode="numeric" min={POMO_LIMITES[k][0]} max={POMO_LIMITES[k][1]} value={rasc[k] ?? String(c[k])} data-testid={"pomo-" + k}
              onChange={(e) => setRasc({ ...rasc, [k]: e.target.value })} onBlur={() => gravar(k)} onKeyDown={(e) => e.key === "Enter" && gravar(k)}
              className="mt-1 w-full rounded-xl bg-ceu px-2 py-2 text-base font-bold" />
          </label>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { chamarTurmas, salvarVinculo, sincronizar, vinculoLocal, type Aluno, type Contagem, type Turma, type TurmaResumo, type Vinculo } from "./turmas-cliente";

const botao = "min-h-11 rounded-xl bg-azul px-4 py-2 text-sm font-extrabold text-white disabled:opacity-55";
const discreto = "min-h-11 rounded-xl bg-papel px-4 py-2 text-sm font-bold text-noite ring-1 ring-borda disabled:opacity-55";
const caixa = "space-y-3 rounded-2xl bg-papel p-4 shadow-sm ring-1 ring-borda";
const campo = "mt-1 block w-full rounded-xl border border-borda bg-campo px-3 py-2 text-noite";
const zero = { total: 0, acertos: 0 };
const taxa = ({ total, acertos }: Contagem) => total ? Math.round(acertos * 100 / total) : null;
const percentual = (n: number | null) => n === null ? "—" : n + "%";
const curto = (dia: string) => dia.split("-").slice(1).reverse().join("/");

function somar(itens: Contagem[]) {
  return itens.reduce((a, b) => ({ total: a.total + b.total, acertos: a.acertos + b.acertos }), zero);
}
function agregar(registros: Record<string, Contagem>[]) {
  const totais = new Map<string, Contagem>();
  for (const registro of registros) for (const [nome, valores] of Object.entries(registro)) {
    totais.set(nome, somar([totais.get(nome) ?? zero, valores]));
  }
  return totais;
}

function ultimasSemanas() {
  const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Fortaleza", dateStyle: "short" }).format(new Date());
  const data = new Date(hoje + "T12:00:00Z");
  data.setUTCDate(data.getUTCDate() - (data.getUTCDay() + 6) % 7 - 7 * 7);
  return Array.from({ length: 8 }, () => {
    const semana = data.toISOString().slice(0, 10);
    data.setUTCDate(data.getUTCDate() + 7);
    return semana;
  });
}

function Erro({ texto }: { texto: string }) {
  return texto ? <p role="alert" className="rounded-xl bg-laranja-claro p-3 text-sm font-semibold text-noite">{texto}</p> : null;
}

function Resumo({ alunos, aluno }: { alunos: Aluno[]; aluno?: Aluno }) {
  const nome = aluno?.apelido ?? "Visão da turma";
  const [materia, setMateria] = useState("");
  const disciplinas = agregar(alunos.map((aluno) => aluno.materias));
  const filtro = disciplinas.has(materia) ? materia : "";
  const total = somar([...disciplinas.values()]);
  const semanas = ultimasSemanas().map((semana) => {
    const dados = agregar(alunos.map((aluno) => aluno.semanas[semana] ?? {}));
    return { semana, ...somar(filtro ? [dados.get(filtro) ?? zero] : [...dados.values()]) };
  });
  const erros = [...agregar(alunos.map((aluno) => aluno.temas))]
    .filter(([tema, d]) => (!filtro || tema.startsWith(filtro + " · ")) && d.total > d.acertos)
    .sort((a, b) => (b[1].total - b[1].acertos) - (a[1].total - a[1].acertos)).slice(0, 5);
  const missoes = alunos.reduce((soma, aluno) => soma + aluno.missoes.length, 0);
  return (
    <section className={caixa} aria-label={nome}>
      <h2 className="font-titulo text-2xl font-extrabold text-noite">{nome}</h2>
      <dl className="grid grid-cols-3 gap-2">
        {[[total.total, "Respostas"], [percentual(taxa(total)), "Acertos"], [missoes, "Missões concluídas"]].map(([valor, rotulo]) => (
          <div key={rotulo} className="rounded-xl bg-ceu p-2 sm:p-3">
            <dt className="text-xs font-bold text-noite">{rotulo}</dt><dd className="text-xl font-black text-noite">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-tinta">{aluno
        ? `RPG · Estação ${aluno.rpg.estacao}/6 · Marte ${aluno.rpg.marte}/6${aluno.ultima ? " · Última atividade " + curto(aluno.ultima) : ""}`
        : `RPG · ${alunos.filter((a) => a.rpg.estacao === 6).length} com a estação recuperada · ${alunos.filter((a) => a.rpg.marte === 6).length} com Marte concluído`}</p>
      {disciplinas.size > 0 && (
        <ul aria-label="Acertos por disciplina" className="space-y-1 text-sm">
          {[...disciplinas].sort(([a], [b]) => a.localeCompare(b, "pt-BR")).map(([nomeDisciplina, d]) => (
            <li key={nomeDisciplina} className="flex flex-wrap justify-between gap-1 rounded-lg bg-ceu/55 px-3 py-2">
              <strong>{nomeDisciplina}</strong> <span>{d.acertos}/{d.total} acertos · {percentual(taxa(d))}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-borda pt-3">
        <h3 className="font-titulo text-lg font-extrabold text-noite">Evolução semanal</h3>
        <label className="mt-2 block text-sm font-bold">Disciplina
          <select className={campo} value={filtro} onChange={(e) => setMateria(e.currentTarget.value)}>
            <option value="">Todas as disciplinas</option>
            {[...disciplinas.keys()].sort((a, b) => a.localeCompare(b, "pt-BR")).map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <ol className="mt-3 space-y-2">
          {semanas.map((s) => (
            <li key={s.semana} className="grid grid-cols-[3.2rem_minmax(1rem,1fr)_4.4rem] items-center gap-2 text-xs">
              <span>{curto(s.semana)}</span>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-ceu"><div className="h-full bg-azul" style={{ width: `${taxa(s) ?? 0}%` }} /></div>
              <span className="text-right font-bold" title={s.total ? `${s.acertos} de ${s.total} respostas` : "Sem respostas"}>{percentual(taxa(s))}</span>
            </li>
          ))}
        </ol>
      </div>
      {!!erros.length && (
        <div className="border-t border-borda pt-3">
          <h3 className="font-titulo text-lg font-extrabold text-noite">Temas com mais erros</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {erros.map(([tema, d]) => <li key={tema}>{tema} · {d.total - d.acertos}/{d.total} respostas incorretas</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function PainelProfessor({ onBack }: { onBack: () => void }) {
  const [area, setArea] = useState<"aluno" | "professor">("aluno");
  const [vinculo, setVinculo] = useState<Vinculo | null>(vinculoLocal);
  const [sessao, setSessao] = useState(false);
  const [professor, setProfessor] = useState(false);
  const [turmas, setTurmas] = useState<TurmaResumo[]>([]);
  const [turma, setTurma] = useState<Turma | null>(null);
  const [selecionado, setSelecionado] = useState("");
  const [ocupado, setOcupado] = useState(true);
  const [erro, setErro] = useState("");

  async function listar() {
    const dados = await chamarTurmas<{ turmas: TurmaResumo[] }>("listar");
    setTurmas(dados.turmas);
  }
  async function abrir(codigo: string) {
    const dados = await chamarTurmas<{ turma: Turma }>("relatorio", { turma: codigo });
    setTurma(dados.turma);
    setSelecionado((atual) => dados.turma.alunos.some((a) => a.id === atual) ? atual : "");
  }
  async function rodar(operacao: () => Promise<void>) {
    setErro("");
    setOcupado(true);
    try { await operacao(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível concluir. Tente novamente."); }
    finally { setOcupado(false); }
  }
  useEffect(() => {
    let ativo = true;
    chamarTurmas<{ professor: boolean; aluno: Vinculo | null }>("status").then(async (dados) => {
      if (!ativo) return;
      setProfessor(dados.professor);
      setSessao(!!dados.aluno);
      if (dados.aluno) { salvarVinculo(dados.aluno); setVinculo(dados.aluno); }
      if (dados.professor) {
        setArea("professor");
        const lista = await chamarTurmas<{ turmas: TurmaResumo[] }>("listar");
        if (ativo) setTurmas(lista.turmas);
      }
    }).catch((e: Error) => { if (ativo) setErro(e.message); })
      .finally(() => { if (ativo) setOcupado(false); });
    return () => { ativo = false; };
  }, []);

  function formulario(operacao: (campos: FormData) => Promise<void>) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const campos = new FormData(form);
      void rodar(async () => { await operacao(campos); form.reset(); });
    };
  }

  const aluno = turma?.alunos.find((a) => a.id === selecionado);
  return (
    <main className="mx-auto min-h-screen max-w-[780px] space-y-4 px-4 py-5 text-noite">
      <header className="rounded-3xl bg-noite p-5 text-white">
        <button type="button" onClick={onBack} className="min-h-10 text-sm font-bold text-white underline underline-offset-4">← Voltar ao jogo</button>
        <h1 className="font-titulo text-3xl font-extrabold">Turmas · Tigrão ENEM</h1>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Acesso por perfil">
        <button type="button" className={area === "aluno" ? botao : discreto} aria-pressed={area === "aluno"} onClick={() => setArea("aluno")}>Entrar em uma turma</button>
        <button type="button" className={area === "professor" ? botao : discreto} aria-pressed={area === "professor"} onClick={() => setArea("professor")}>Painel do Professor</button>
      </nav>
      <Erro texto={erro} />
      {area === "aluno" ? (
        sessao && vinculo ? (
          <section className={caixa}>
            <h2 className="font-titulo text-xl font-extrabold">{vinculo.nomeTurma} · {vinculo.apelido}</h2>
            <p className="text-sm">Suas próximas atividades serão compartilhadas com o professor desta turma.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={botao} onClick={onBack}>Ir para o jogo</button>
              <button type="button" className={discreto} disabled={ocupado} onClick={() => void rodar(async () => {
                await sincronizar();
                await chamarTurmas("sair-aluno");
                salvarVinculo(null); setVinculo(null); setSessao(false);
              })}>Desvincular deste aparelho</button>
            </div>
          </section>
        ) : (
          <form className={caixa} onSubmit={formulario(async (f) => {
            const dados = await chamarTurmas<{ aluno: Vinculo }>("entrar-aluno", { turma: f.get("turma"), identificador: f.get("identificador") });
            salvarVinculo(dados.aluno); setVinculo(dados.aluno); setSessao(true);
          })}>
            <h2 className="font-titulo text-xl font-extrabold">Conectar seu jogo à turma</h2>
            <p className="text-sm">Use os códigos entregues pelo professor. Ele poderá acompanhar suas próximas respostas e etapas concluídas no painel.</p>
            <label className="block text-sm font-bold">Código da turma <input className={campo} name="turma" autoCapitalize="characters" autoComplete="off" maxLength={8} required /></label>
            <label className="block text-sm font-bold">Identificador individual <input className={campo} name="identificador" autoCapitalize="characters" autoComplete="off" maxLength={20} required /></label>
            <button className={botao} disabled={ocupado}>Conectar à turma</button>
          </form>
        )
      ) : !professor ? (
        <form className={caixa} onSubmit={formulario(async (f) => {
          await chamarTurmas("entrar-professor", { chave: f.get("chave") });
          setProfessor(true);
          await listar();
        })}>
          <h2 className="font-titulo text-xl font-extrabold">Painel do Professor</h2>
          <label className="block text-sm font-bold">Chave do professor <input className={campo} name="chave" type="password" autoComplete="current-password" maxLength={256} required /></label>
          <button className={botao} disabled={ocupado}>Acessar painel</button>
        </form>
      ) : (
        <>
          <section className={caixa}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-titulo text-xl font-extrabold">Suas turmas</h2>
              <button type="button" className={discreto} disabled={ocupado} onClick={() => void rodar(async () => {
                await chamarTurmas("sair-professor"); setProfessor(false); setTurma(null); setTurmas([]);
              })}>Sair do painel</button>
            </div>
            <form className="flex flex-wrap items-end gap-2" onSubmit={formulario(async (f) => {
              const dados = await chamarTurmas<{ turma: Turma }>("criar", { nome: f.get("nome") });
              await abrir(dados.turma.codigo); await listar();
            })}>
              <label className="min-w-36 flex-1 text-sm font-bold">Nome da turma <input className={campo} name="nome" maxLength={60} required /></label>
              <button className={botao} disabled={ocupado}>Criar turma</button>
            </form>
            {turmas.length ? (
              <label className="block text-sm font-bold">Turma para acompanhar
                <select className={campo} value={turma?.codigo ?? ""} disabled={ocupado} onChange={(e) => {
                  const codigo = e.currentTarget.value;
                  if (codigo) void rodar(() => abrir(codigo)); else setTurma(null);
                }}>
                  <option value="">Selecione a turma</option>
                  {turmas.map((t) => <option key={t.codigo} value={t.codigo}>{t.nome} · {t.total} aluno(s)</option>)}
                </select>
              </label>
            ) : <p className="text-sm">Crie uma turma para gerar o primeiro código.</p>}
          </section>
          {turma && (
            <>
              <section className={caixa}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><h2 className="font-titulo text-xl font-extrabold">{turma.nome}</h2><p className="text-sm">Código da turma <strong className="font-mono">{turma.codigo}</strong></p></div>
                  <button type="button" className={discreto} disabled={ocupado} onClick={() => void rodar(() => abrir(turma.codigo))}>Atualizar desempenho</button>
                </div>
                <form className="flex flex-wrap items-end gap-2" onSubmit={formulario(async (f) => {
                  await chamarTurmas("adicionar", { turma: turma.codigo, apelido: f.get("apelido") });
                  await abrir(turma.codigo); await listar();
                })}>
                  <label className="min-w-36 flex-1 text-sm font-bold">Nome curto ou apelido <input className={campo} name="apelido" maxLength={48} required /></label>
                  <button className={botao} disabled={ocupado}>Gerar identificador</button>
                </form>
                {turma.alunos.length > 0 && <p className="text-xs">Entregue a cada aluno apenas o identificador dele e o código da turma.</p>}
                <ul className="divide-y divide-borda">
                  {turma.alunos.map((a) => {
                    const total = somar(Object.values(a.materias));
                    return (
                      <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                        <div><strong>{a.apelido}</strong><br /><code className="break-all text-xs">{a.identificador}</code></div>
                        <button type="button" className={discreto} aria-pressed={selecionado === a.id} aria-label={`Ver desempenho de ${a.apelido}`} onClick={() => setSelecionado(a.id)}>
                          {total.total} respostas · {percentual(taxa(total))}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {aluno && <button className={discreto} type="button" onClick={() => setSelecionado("")}>Ver desempenho da turma</button>}
              </section>
              <Resumo key={aluno?.id ?? turma.codigo} alunos={aluno ? [aluno] : turma.alunos} aluno={aluno} />
            </>
          )}
        </>
      )}
    </main>
  );
}

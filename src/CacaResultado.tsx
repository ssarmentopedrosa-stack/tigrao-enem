import { useEffect, useRef, useState } from "react";

type Placar = { titulo: string; tempo: string; dicas: number; palavras: number };
const NOME = "Caça-palavras do Tigrão";

function fundoArredondado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cor: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 32);
  ctx.fillStyle = cor;
  ctx.fill();
}

function carregarMascote() {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const mascote = new Image();
    mascote.onload = () => resolve(mascote);
    mascote.onerror = () => resolve(null);
    mascote.src = "./tigrao/acena.webp";
  });
}

async function gerarCard(placar: Placar): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const mascote = await carregarMascote();
  const fundo = ctx.createLinearGradient(35, 0, 1010, 1350);
  fundo.addColorStop(0, "#1b1531");
  fundo.addColorStop(.52, "#402967");
  fundo.addColorStop(1, "#221833");
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = i % 4 ? "#ab8fce66" : "#ffe4ad90";
    ctx.beginPath();
    ctx.arc(38 + i * 149 % 1000, 24 + i * i * 53 % 1290, 2 + i % 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#9978be";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(47, 47, 986, 1256, 48);
  ctx.stroke();

  const texto = (rotulo: string, x: number, y: number, fonte: string, cor: string, largura = 848) => {
    ctx.fillStyle = cor;
    ctx.font = fonte + " system-ui, sans-serif";
    ctx.fillText(rotulo, x, y, largura);
  };

  texto("TIGRÃO ENEM", 92, 145, "800 33px", "#fcd58d");
  texto("Caça-palavras", 86, 247, "900 91px", "#fff7ff");
  texto("Faro perfeito!", 92, 328, "850 61px", "#bcead2");
  fundoArredondado(ctx, 84, 394, 912, 705, "#291d40");
  texto(placar.titulo, 128, 485, "800 50px", "#eedfff");
  texto(`${placar.palavras}/${placar.palavras}`, 116, 733, "900 188px", "#ffd98e", 690);
  texto("PALAVRAS ENCONTRADAS", 128, 799, "800 33px", "#e1c9f6");

  if (mascote) {
    const lado = Math.min(mascote.naturalWidth, mascote.naturalHeight);
    const sx = (mascote.naturalWidth - lado) / 2;
    const sy = (mascote.naturalHeight - lado) / 2;
    fundoArredondado(ctx, 732, 566, 214, 214, "#8063ad");
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(742, 576, 194, 194, 24);
    ctx.clip();
    ctx.drawImage(mascote, sx, sy, lado, lado, 742, 576, 194, 194);
    ctx.restore();
  }

  fundoArredondado(ctx, 121, 868, 403, 171, "#453166");
  fundoArredondado(ctx, 555, 868, 403, 171, "#453166");
  texto("TEMPO", 156, 927, "800 28px", "#e0cafa", 330);
  texto(placar.tempo, 152, 1000, "850 63px", "#fff5ff", 330);
  texto("PISTAS USADAS", 590, 927, "800 28px", "#e0cafa", 330);
  texto(String(placar.dicas), 586, 1000, "850 63px", "#fff5ff", 330);
  texto("Você encontra todas também?", 91, 1199, "850 46px", "#fcd58d");
  texto("Jogue o mesmo desafio pelo link do resultado.", 93, 1251, "650 31px", "#ead9fa");
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export default function CacaResultado({ titulo, tempo, dicas, palavras, link }: Placar & { link: string }) {
  const [imagem, setImagem] = useState<{ url: string; arquivo: File } | null>(null);
  const [gerando, setGerando] = useState(true);
  const [mensagem, setMensagem] = useState("");
  const [manual, setManual] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const texto = `🐾 ${NOME} ENEM\n${titulo} · ${palavras}/${palavras} palavras · ${tempo} · ${dicas} ${dicas === 1 ? "pista" : "pistas"}\nVocê encontra todas também?`;

  useEffect(() => {
    let montado = true;
    let endereco = "";
    gerarCard({ titulo, tempo, dicas, palavras }).then((blob) => {
      if (!montado || !blob) return;
      const arquivo = new File([blob], "resultado-caca-palavras-tigrao.png", { type: "image/png" });
      endereco = URL.createObjectURL(arquivo);
      setImagem({ url: endereco, arquivo });
    }).catch(() => { /* O resultado e o link ficam disponíveis em texto. */ })
      .finally(() => { if (montado) setGerando(false); });
    return () => {
      montado = false;
      if (endereco) URL.revokeObjectURL(endereco);
    };
  }, [titulo, tempo, dicas, palavras]);

  useEffect(() => {
    if (manual) { campo.current?.focus(); campo.current?.select(); }
  }, [manual]);

  async function copiarResultado() {
    setMensagem("");
    try {
      await navigator.clipboard.writeText(texto + "\n" + link);
      setMensagem("Resultado e link copiados.");
    } catch { setManual(true); }
  }

  async function compartilhar() {
    setMensagem("");
    if (navigator.share) {
      const dados = { title: NOME, text: texto, url: link };
      const comImagem = imagem ? { ...dados, files: [imagem.arquivo] } : null;
      try {
        await navigator.share(comImagem && navigator.canShare?.(comImagem) ? comImagem : dados);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copiarResultado();
  }

  return (
    <section className="caca-card-resultado" aria-labelledby="caca-card-titulo">
      <h4 id="caca-card-titulo">Seu card de resultado</h4>
      {imagem ? (
        <img src={imagem.url} width={1080} height={1350}
          alt={`${titulo}. ${palavras} palavras encontradas em ${tempo}. Pistas usadas: ${dicas}.`} />
      ) : gerando ? <p role="status">Preparando a imagem do resultado…</p> : <p>A imagem está indisponível neste navegador. O link pode ser copiado abaixo.</p>}
      <div className="caca-card-acoes">
        <button type="button" className="caca-acao" onClick={() => void compartilhar()}>Desafiar amigos</button>
        <button type="button" className="caca-secundario" onClick={() => void copiarResultado()}>Copiar resultado e link</button>
        {imagem && <a className="caca-secundario" href={imagem.url} download={imagem.arquivo.name}>Baixar imagem</a>}
      </div>
      {mensagem && <p role="status">{mensagem}</p>}
      {manual && <label>Copie seu resultado e o link<textarea ref={campo} readOnly value={texto + "\n" + link} /></label>}
    </section>
  );
}

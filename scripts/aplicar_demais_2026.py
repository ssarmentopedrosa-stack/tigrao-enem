#!/usr/bin/env python3
"""Importa o lote regular de 2026 a partir dos quatro PDFs, sem alterar Física."""
import argparse
from collections import Counter
from io import BytesIO
import json
import re
from pathlib import Path
import tempfile
import os
import fitz
from PIL import Image

HERE=Path(__file__).resolve().parent
def read(p): return json.loads(p.read_text(encoding="utf-8"))
def save(p,payload):
    p.parent.mkdir(parents=True,exist_ok=True)
    b=payload if isinstance(payload,bytes) else (json.dumps(payload,ensure_ascii=False,indent=1)+"\n").encode()
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as fh:
        fh.write(b); temp=Path(fh.name)
    temp.replace(p)
def matches(p,clip):
    return [("".join(s["text"] for s in line["spans"]).strip(),line["bbox"]) for b in p.get_text("dict",clip=clip)["blocks"] for line in b.get("lines",[])]
def answers(key,day):
    text=key[0].get_text(sort=False)
    # Gabarito oficial tabular: cada linha horizontal contém ambos os blocos.
    out={}
    for lo,hi in ((0,300),(300,650)):
        rows={}
        for w in key[0].get_text("words"):
            if lo<=w[0]<hi:
                rows.setdefault(next((y for y in rows if abs(y-w[1])<0.6), w[1]),[]).append(w)
        for row in rows.values():
            a=[w[4] for w in sorted(row,key=lambda w:w[0])]
            if len(a)<2 or not a[0].isdigit():continue
            n=int(a[0])
            if day==1 and len(a)==3 and 1<=n<=5 and all(x in list("ABCDE") for x in a[1:]):
                out[f"i{n}"]=a[1];out[f"e{n}"]=a[2]
            elif len(a)==2 and 1<=n<=180 and (a[1] in list("ABCDE") or a[1].lower()=="anulado"):
                out[str(n)]=a[1]
    expected=95 if day==1 else 90
    if len(out)!=expected or "2026" not in text or out.get("159","Anulado").lower()!="anulado":
        raise ValueError(f"Gabarito não reconhecido para o dia {day}; {len(out)}/{expected} chaves.")
    return out

def create(doc,record,answer):
    day=record["day"]; n=record["number"]; subject=record["subject"]
    area="LC" if n<=45 else "CH" if n<=90 else "CN" if n<=135 else "MT"
    booklet=1 if day==1 else 7
    suffix="-"+record["language"].upper() if record["language"] else ""
    qid=f"ENEM-{area}-2026-REG-D{day}-C{booklet}-Q{n}{suffix}"
    # Source layouts are validated before using the fixed, reviewed geometry.
    h=record["rects"][-2 if n in {7,20,29,32,35,44,65,68,72,77,156} else -1]
    heading=[s for s,b in matches(doc[h[0]],fitz.Rect(*h[1:])) if re.fullmatch(r"q\s*u\s*e\s*s\s*t\s*[aã]\s*o\s*0*"+str(n),s,re.I)]
    if not heading: raise ValueError(f"{qid}: não encontrei o cabeçalho na posição esperada.")
    figures=[]; images={}; labels=set()
    for idx,(page,*b) in enumerate(record["rects"]):
        p=doc[page]
        shared=(n in range(9,14) or n in range(46,51)) and idx==0
        if not shared:
            labels.update(x[0] for x,bbox in matches(p,fitz.Rect(*b)) if re.match(r"^[A-E](?:\s|$)",x) and (n in {172,180} or bbox[0] < b[0]+105))
        pix=p.get_pixmap(matrix=fitz.Matrix(2.8,2.8),clip=fitz.Rect(*b),alpha=False)
        im=Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
        dest=f"figuras/2026-demais/{qid}-{idx+1}.webp"
        buf=BytesIO(); im.save(buf,format="WEBP",quality=91,method=2)
        images[dest]=buf.getvalue()
        shared=(n in range(9,14) or n in range(46,51)) and idx==0
        figures.append({"src":"./"+dest,"kind":"enunciado" if shared else "alternativas",
                        "label":"Texto-base compartilhado" if shared else f"Questão {n} — original do caderno azul"+(" (continuação)" if idx and not (n in range(9,14) or n in range(46,51)) and len(record["rects"])>1 else ""),
                        "width":pix.width,"height":pix.height})
    if labels != set("ABCDE"):
        raise ValueError(f"{qid}: opções incompletas no recorte: {sorted(labels)}")
    if not re.fullmatch("[A-E]",answer):raise ValueError(f"{qid}: gabarito não classificável")
    return dict(id=qid,year=2026,area=record["area"],content=None,demand=None,
                statement=f"Questão {n} do ENEM 2026. Leia o enunciado e as alternativas nas imagens do caderno.",
                options=None,figures=figures,number=n,booklet=booklet,answer=answer,explanation=None),images

def apply(root,pdfs,verify=False):
    man=read(HERE/"enem2026/demais.json")
    assert len(man)==168 and "159" not in man
    docs={1:fitz.open(pdfs[0]),2:fitz.open(pdfs[2])}
    keys={1:answers(fitz.open(pdfs[1]),1),2:answers(fitz.open(pdfs[3]),2)}
    for d in docs.values():
        if len(d)!=32 or "AZUL" not in d[0].get_text():raise ValueError("Caderno inesperado (formato ou cor).")
    ref=read(HERE/"enem2026/gabarito_de_conferencia.json")
    if {k:keys[v["day"]][k] for k,v in man.items()} != ref:
        raise ValueError("Gabarito diverge da validação independente; nenhum arquivo foi gravado.")
    entries={}; assets={}
    for k,record in man.items():
        q,images=create(docs[record["day"]],record,keys[record["day"]][k]);entries.setdefault(record["subject"],[]).append(q);assets.update(images)
    assert sum(map(len,entries.values()))==168 and len({q["id"] for qs in entries.values() for q in qs})==168
    banks={};added=Counter();counts=read(root/"src/materias/contagem.json")
    ts=(root/"src/data.ts").read_text(encoding="utf-8")
    for subject,items in entries.items():
        path=root/"src/materias"/(subject+".json")
        bank=read(path)
        chunks=ts.split(f'id: "{subject}"',1)
        assert len(chunks)==2
        supported=set(re.findall(r'\bt\("([^"]+)",',chunks[1].split("fraseAcerto:",1)[0]))
        assert {q["area"] for q in items}<=supported, subject
        original=bank["questions"]
        lookup={q["id"]:q for q in original}
        if len(lookup)!=len(original):raise ValueError(f"{subject}: IDs antigos duplicados")
        for q in items:
            if q["id"] in lookup and lookup[q["id"]]!=q:raise ValueError(f"{q['id']}: conflito; a versão existente não será sobrescrita.")
        extra=[q for q in items if q["id"] not in lookup]
        qs=original+extra
        assert qs[:len(original)]==original
        counts[subject]=len(qs);added[subject]=len(extra)
        bank["questions"]=qs
        m=bank["meta"];m["porAno"]=dict(sorted(Counter(str(q["year"]) for q in qs).items()));m["total"]=len(qs)
        if "porArea" in m:m["porArea"]=dict(Counter(q["area"] for q in qs))
        if extra:banks[path]=bank
    if not verify:
        for f,d in assets.items(): save(root/"public"/f,d)
        for path,b in banks.items():save(path,b)
        save(root/"src/materias/contagem.json",counts)
    print(json.dumps({"novas":dict(added),"total_novas":sum(added.values()),"imagens":len(assets),"somente_teste":verify},ensure_ascii=False))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",type=Path,default=HERE.parent)
    p.add_argument("--pdfs",type=Path,nargs=4,required=True,metavar=("PROVA1","GABARITO1","PROVA2","GABARITO2"))
    p.add_argument("--check",action="store_true")
    a=p.parse_args();apply(a.root,a.pdfs,a.check)

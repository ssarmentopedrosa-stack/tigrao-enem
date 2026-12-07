#!/usr/bin/env python3
"""Acrescenta o lote ENEM 2026 ao banco gerado; não executa sync nem usa rede."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import os
import tempfile

ROOT = Path(__file__).resolve().parents[1]
GABARITO = dict(zip((95,97,98,99,104,106,108,111,112,113,116,119,122,125,132,134), "CDECDACEDEADBEAA"))
# Espelho de conferência: Caderno 7, Azul, aplicação regular, 2º dia.
ID = re.compile(r"ENEM-CN-2026-REG-D2-C7-Q(\d+)")

def load(p):
    return json.loads(p.read_text(encoding="utf-8"))

def check_batch(root, batch, old_topics, old_areas):
    assert len(batch) == len(GABARITO), "Lote não tem 16 itens"
    assert {q["number"]:q["answer"] for q in batch} == GABARITO, "Divergência do gabarito"
    assert len({q["id"] for q in batch}) == len(batch), "ID duplicado no lote"
    used = set()
    for q in batch:
        n=q["number"]
        assert q["year"] == 2026 and q["booklet"] == 7 and q["id"] == f"ENEM-CN-2026-REG-D2-C7-Q{n}"
        assert q["area"] in old_areas and q["content"] in old_topics
        assert q["demand"] in ("LOW","MODERATE","HIGH")
        assert len(q["statement"].replace("[[FIG 0]]","").strip()) >= 150
        assert "ENEM2026ENEM" not in q["statement"] and "\ufffd" not in q["statement"]
        assert q["explanation"]["reviewed"] is False and q["explanation"]["author"] == "IA"
        assert q["explanation"]["markdown"].endswith(f"**Resposta: {q['answer']}**")
        if n == 97:
            assert q["options"] is None and [f["kind"] for f in q["figures"]] == ["alternativas"]
        else:
            assert [o["letter"] for o in q["options"]] == list("ABCDE")
            assert all(0 < len(o["text"]) < 220 for o in q["options"])
        for idx in re.findall(r"\[\[FIG (\d+)\]\]",q["statement"]):
            assert int(idx)<len(q["figures"]) and q["figures"][int(idx)]["kind"]=="enunciado"
        if n != 97 and q["figures"]:
            assert "[[FIG 0]]" in q["statement"]
        for f in q["figures"]:
            expected=f"./figuras/2026/{q['id']}-1.webp"
            assert f["src"]==expected and expected not in used
            used.add(expected)
            data=(root/"public"/expected[2:]).read_bytes()
            assert data[:4] == b"RIFF" and data[8:12] == b"WEBP" and f["width"]>200 and f["height"]>100
    assert len(used)==12

def assemble(root, bank):
    original=load(bank)
    kept=original["questions"]
    by_id={q["id"]:q for q in kept}
    if len(kept)!=len(by_id):
        raise ValueError("Banco já contém IDs duplicados; não foi modificado.")
    batch=load(root/"scripts/enem2026/fisica.json")
    check_batch(root,batch,{q["content"] for q in kept},{q["area"] for q in kept})
    for q in batch:
        if q["id"] in by_id and by_id[q["id"]]!=q:
            raise ValueError(f"{q['id']} já existe com outro conteúdo; nenhuma questão foi sobrescrita.")
    new=[q for q in batch if q["id"] not in by_id]
    qs=kept+new
    assert qs[:len(kept)]==kept
    meta=dict(original["meta"])
    meta.update(porAno=dict(sorted(Counter(str(q["year"]) for q in qs).items())),
                total=len(qs),porArea=dict(Counter(q["area"] for q in qs)),
                comExplicacao=sum(bool(q["explanation"]) for q in qs),
                revisadas=sum(bool((q["explanation"] or {}).get("reviewed")) for q in qs))
    return {"meta":meta,"questions":qs},len(new)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check",action="store_true",help="valida e mostra o resultado sem gravar")
    p.add_argument("--bank",type=Path,default=ROOT/"src/questoes.json")
    args=p.parse_args()
    data,n=assemble(ROOT,args.bank)
    if not args.check and n:
        with tempfile.NamedTemporaryFile(dir=args.bank.parent,delete=False,mode="w",encoding="utf-8") as fh:
            json.dump(data,fh,ensure_ascii=False,indent=1)
            name=fh.name
        try:
            os.chmod(name,args.bank.stat().st_mode & 0o777)
            os.replace(name,args.bank)
        finally:
            if os.path.exists(name):
                os.unlink(name)
    print(f"{n} novas; {data['meta']['total']} questões no resultado. " + ("Nenhum arquivo gravado." if args.check else "Banco processado."))

if __name__=="__main__":
    main()

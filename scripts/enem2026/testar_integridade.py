#!/usr/bin/env python3
"""Teste contra uma cópia não modificada do banco. Não altera o projeto."""
import argparse
import importlib.util
import json
from pathlib import Path
from tempfile import TemporaryDirectory
script=Path(__file__).resolve().parents[1]/"aplicar_fisica_2026.py"
spec=importlib.util.spec_from_file_location("aplicar",script)
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
p=argparse.ArgumentParser()
p.add_argument("baseline",type=Path)
args=p.parse_args()
old=m.load(args.baseline)
result,n=m.assemble(m.ROOT,args.baseline)
assert n==16, "Use o banco anterior à inclusão de 2026."
assert old["questions"]==result["questions"][:len(old["questions"])]
assert [q for q in old["questions"] if q["year"]==2021]==[q for q in result["questions"] if q["year"]==2021]
assert len(result["questions"])==len(old["questions"])+16
assert len({q["id"] for q in result["questions"]})==result["meta"]["total"]
assert result["meta"]["porAno"]["2026"]==16
assert result["meta"]["revisadas"]==old["meta"]["revisadas"]
with TemporaryDirectory() as td:
    tmp=Path(td)/"questoes.json"
    tmp.write_text(json.dumps(result,ensure_ascii=False),encoding="utf-8")
    assert m.assemble(m.ROOT,tmp)==(result,0)
    altered=json.loads(tmp.read_text(encoding="utf-8"))
    altered["questions"][-1]["answer"]="B"
    tmp.write_text(json.dumps(altered,ensure_ascii=False),encoding="utf-8")
    try:
        m.assemble(m.ROOT,tmp)
    except ValueError:
        pass
    else:
        raise AssertionError("Conflito não foi bloqueado")
print(f"PASSOU: {len(old['questions'])} → {len(result['questions'])}; questões antigas intactas, lote válido, reaplicação sem duplicar e conflito bloqueado.")

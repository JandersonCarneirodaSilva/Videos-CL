#!/usr/bin/env python3
"""Etapa 1b: repara palavras com duracao ~zero do Whisper (timestamps colapsados).

Um grupo de palavras consecutivas com duracao < 30 ms e espalhado pelo intervalo livre ate a
proxima palavra, em proporcao ao tamanho de cada uma (limite de 0,08 + 0,05*letras por palavra).
Original preservado em work/words_raw.json; o resultado vai para work/words.json.

Uso: python3 01b_fix_words.py work/
"""
import json
import shutil
import sys
from pathlib import Path

work = Path(sys.argv[1])
raw = work / "words_raw.json"
if not raw.exists():
    shutil.copy(work / "words.json", raw)
data = json.loads(raw.read_text())
w = data["words"]
n = len(w)
MIN_DUR = 0.03
fixed_groups = fixed_words = 0
i = 0
while i < n:
    if w[i]["end"] - w[i]["start"] < MIN_DUR:
        j = i
        while j + 1 < n and w[j + 1]["end"] - w[j + 1]["start"] < MIN_DUR:
            j += 1
        grp = list(range(i, j + 1))
        t0 = max(w[g]["start"] for g in grp[:1])
        nxt = w[j + 1]["start"] if j + 1 < n else t0 + 1.0
        room = nxt - t0 - 0.03
        need = [0.08 + 0.05 * len("".join(c for c in w[g]["w"] if c.isalnum())) for g in grp]
        if room > 0.06:
            k = min(1.0, room / sum(need))
            t = t0
            for g, d in zip(grp, need):
                w[g]["start"], w[g]["end"] = round(t, 3), round(t + d * k, 3)
                t += d * k
            fixed_groups += 1
            fixed_words += len(grp)
        i = j + 1
    else:
        i += 1
data["words"] = w
(work / "words.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
print(f"{fixed_words} palavras reparadas em {fixed_groups} grupos (de {n})")

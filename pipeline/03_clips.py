#!/usr/bin/env python3
"""Etapa 3b: monta 8 clipes de 30-60s a partir de keep.json (ja sem pausas/vicios).

Cada clipe = lista de trechos [start,end] do video original, na ordem, ja editados.
Comeca na frase-ancora, acumula trechos ate ~48s e termina numa frase fechada
(pontuacao final) entre 38s e 60s.

Uso: python3 03_clips.py work/   -> work/clips.json
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

work = Path(sys.argv[1])
words = json.loads((work / "words.json").read_text())["words"]
keep = json.loads((work / "keep.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


toks = [norm(w["w"]) for w in words]

# (id, frase-ancora, dica de tempo em segundos, titulo de trabalho)
CANDIDATES = [
    ("c1", "ansiedades que eu tenho", 70, "Ansiedade de possuir", "vamo ligar pra ela"),
    ("c2", "era uma armacao", 4990, "O Iago era gay", "no japao"),
    ("c3", "morreu por 9 mil", 5140, "Morreu por 9 mil", "tem coracao mano"),
    ("c4", "preciso cagar", 6000, "Pano de prato", None),
    ("c5", "possivel eu peguei", 8350, "Assalto que deu errado", "liberar o carro forte"),
    ("c6", "tigrao escapou", 10130, "Nunca joguei no controle", "eu vou morrer"),
    ("c7", "tigrao voce gostou", 10800, "Tigrao", None),
    ("c8", "falta 14", 12350, "Falta 14% pro jogo acabar", "mas eu nao sou nao"),
]

MIN_END, TARGET, MAX = 38.0, 48.0, 59.5
# segundos de contexto antes da frase-ancora (para clipes que ficaram < 30s)
LEAD = {"c1": 4}


def find(phrase, hint, win=240):
    p = phrase.split()
    best = None
    for i in range(len(toks) - len(p)):
        if abs(words[i]["start"] - hint) > win:
            continue
        if toks[i:i + len(p)] == p:
            d = abs(words[i]["start"] - hint)
            if best is None or d < best[0]:
                best = (d, i)
    return None if best is None else words[best[1]]["start"]


def words_in(s, e):
    return [w for w in words if w["start"] >= s - 0.01 and w["end"] <= e + 0.01]


clips = []
for cid, phrase, hint, title, end_phrase in CANDIDATES:
    t0 = find(phrase, hint)
    if t0 is None:
        print(cid, "ANCORA NAO ACHADA:", phrase)
        continue
    anchor_t = t0
    t0 = t0 - LEAD.get(cid, 0)
    end_t, end_tail = None, 0.12
    if end_phrase:
        e = find(end_phrase, anchor_t + 60, win=700)
        if e is None:
            print(cid, "FIM NAO ACHADO:", end_phrase)
        else:
            p = end_phrase.split()
            for i in range(len(toks) - len(p)):
                if words[i]["start"] == e:
                    end_t = words[i + len(p) - 1]["end"]
                    nxt = words[i + len(p)]["start"] if i + len(p) < len(words) else end_t + 1
                    end_tail = max(0.02, min(0.12, nxt - end_t - 0.02))   # nao invade a proxima palavra
    segs, total = [], 0.0
    end_choice = None
    for k in keep:
        if k["end"] <= t0:
            continue
        s = k["start"] if LEAD.get(cid) else max(k["start"], t0)
        kend = k["end"]
        if end_t is not None and s < end_t <= kend:      # trunca no fim da frase final
            kend = min(kend, end_t + end_tail)
        d = kend - s
        if total + d > MAX:
            break
        segs.append([round(s, 3), round(kend, 3)])
        total += d
        last = words_in(s, kend)
        closed = bool(last) and re.search(r"[.?!]$", last[-1]["w"])
        if end_t is not None and kend >= end_t - 0.01:
            end_choice = (len(segs), total)
            break
        if end_t is None and total >= MIN_END and closed:
            end_choice = (len(segs), total)
        if total >= TARGET and end_choice:
            break
    if end_choice:
        segs, total = segs[:end_choice[0]], end_choice[1]
    if total < 30:
        print("  AVISO", cid, "menos de 30s:", round(total, 1))
    text = " ".join(w["w"] for w in words_in(segs[0][0], segs[-1][1]))
    clips.append({"id": cid, "title": title, "orig_start": segs[0][0],
                  "orig_end": segs[-1][1], "edited_s": round(total, 1),
                  "segments": segs, "text": text})
    print(f"{cid} {title:28s} orig {segs[0][0]/3600:.0f}h{(segs[0][0]%3600)/60:05.2f}  "
          f"editado {total:5.1f}s  {len(segs)} trechos")

(work / "clips.json").write_text(json.dumps(clips, ensure_ascii=False, indent=1))

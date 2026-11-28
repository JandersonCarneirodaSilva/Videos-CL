#!/usr/bin/env python3
"""Etapa 3: cortes SO nos silencios, removendo pausas e vicios ("ne", "e...", "tipo").

Le work/words.json (tempo por palavra) e work/audio.wav.
Gera work/keep.json: lista de trechos [start, end] a manter, ja sem pausas/vicios,
cada um com bordas em silencio real (medido no audio, nao so no timestamp do Whisper).

Uso: python3 02_cuts.py work/
"""
import json
import numpy as np
import re
import subprocess
import sys
from pathlib import Path

work = Path(sys.argv[1])
data = json.loads((work / "words.json").read_text())
words = data["words"]

FILLERS = {"né", "ne", "é", "ééé", "ahn", "hum", "hmm", "tipo", "então", "assim", "aí"}
# So remove "tipo/então/assim/aí/é" quando isolados e curtos (vicio), nao em frase.
MAX_FILLER_DUR = 0.45
PAUSE_MIN = 0.35   # pausa maior que isso e cortada
PAD = 0.06         # respiro mantido em volta da fala
MIN_CLIP = 0.4

# 1) silencios reais pelo audio
r = subprocess.run(
    ["ffmpeg", "-i", str(work / "audio.wav"), "-af",
     "silencedetect=noise=-35dB:d=0.25", "-f", "null", "-"],
    capture_output=True, text=True)
silences = []
cur = None
for line in r.stderr.splitlines():
    m = re.search(r"silence_start: ([\d.]+)", line)
    if m:
        cur = float(m.group(1))
    m = re.search(r"silence_end: ([\d.]+)", line)
    if m and cur is not None:
        silences.append((cur, float(m.group(1))))
        cur = None


def snap(t, direction):
    """Move o ponto de corte para dentro do silencio mais proximo (max 0.25s)."""
    best = None
    for s, e in silences:
        if s - 0.25 <= t <= e + 0.25:
            mid = (s + e) / 2
            cand = min(max(t, s), e) if s <= t <= e else (s if t < s else e)
            best = cand if best is None or abs(cand - t) < abs(best - t) else best
            _ = mid
    return best if best is not None else t


def clean(w):
    return re.sub(r"[^\wà-ú]", "", w.lower())


# energia do audio (10 ms) para cortar vicios no meio da frase no ponto mais calmo
import wave
with wave.open(str(work / "audio.wav")) as wf:
    _pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768
_n = len(_pcm) // 160
ENV = np.sqrt((_pcm[:_n * 160].reshape(_n, 160) ** 2).mean(1))


def quietest(lo, hi):
    a, b = max(0, int(lo * 100)), min(_n - 1, int(hi * 100))
    return (a + int(np.argmin(ENV[a:b + 1]))) / 100


# 2) marca vicios
is_f = []
for i, w in enumerate(words):
    token = clean(w["w"])
    dur = w["end"] - w["start"]
    prev_gap = w["start"] - words[i - 1]["end"] if i else 9
    next_gap = words[i + 1]["start"] - w["end"] if i + 1 < len(words) else 9
    is_f.append(token in {"né", "ne", "ééé", "ahn", "hum", "hmm"} or (
        token in FILLERS and dur <= MAX_FILLER_DUR and (prev_gap > 0.15 or next_gap > 0.15)))

# 3) agrupa palavras em trechos, quebrando em pausas; vicio no MEIO da frase corta o audio dele
#    (bordas no ponto de menor energia ao redor da palavra); [ini, fim, ini_fixo, fim_fixo]
runs = []
cs = ce = None
cs_fixed = False
pend_start = None
for i, w in enumerate(words):
    if is_f[i]:
        if cs is not None and w["start"] - ce <= PAUSE_MIN:
            prev_end = words[i - 1]["end"] if i else w["start"] - 0.10
            next_start = words[i + 1]["start"] if i + 1 < len(words) else w["end"] + 0.10
            # nunca entra nas palavras vizinhas (timestamps do Whisper tem ~30 ms de erro)
            cut_a = quietest(max(w["start"] - 0.10, prev_end), w["start"] + 0.04)
            cut_b = quietest(w["end"] - 0.04, min(w["end"] + 0.10, next_start))
            if cut_b - cut_a > 0.06 and cut_a > cs:
                runs.append([cs, cut_a, cs_fixed, True])
                cs, ce, cs_fixed = None, None, False
                pend_start = cut_b
        continue
    if cs is None:
        use_pend = pend_start is not None and (w["start"] - pend_start) <= PAUSE_MIN
        cs, ce = (pend_start if use_pend else w["start"]), w["end"]
        cs_fixed = use_pend
        pend_start = None
    elif w["start"] - ce > PAUSE_MIN:
        runs.append([cs, ce, cs_fixed, False])
        cs, ce, cs_fixed, pend_start = w["start"], w["end"], False, None
    else:
        ce = w["end"]
if cs is not None:
    runs.append([cs, ce, cs_fixed, False])

# 4) respiro e encaixe em silencio (bordas ja fixas por vicio ficam como estao)
out = []
for s, e, sf, ef in runs:
    s2 = s if sf else snap(max(0, s - PAD), "in")
    e2 = e if ef else snap(e + PAD, "out")
    if e2 - s2 >= MIN_CLIP:
        out.append({"start": round(s2, 3), "end": round(e2, 3)})

# une trechos que ficaram colados
merged = []
for c in out:
    if merged and c["start"] - merged[-1]["end"] < 0.05:
        merged[-1]["end"] = c["end"]
    else:
        merged.append(c)

total = sum(c["end"] - c["start"] for c in merged)
(work / "keep.json").write_text(json.dumps(merged, indent=1))
print(f"{len(merged)} trechos | {total/60:.1f} min mantidos de {data['duration']/60:.1f} min")

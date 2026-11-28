#!/usr/bin/env python3
"""Etapa 3: cortes SO nos silencios, removendo pausas e vicios ("ne", "e...", "tipo").

Le work/words.json (tempo por palavra) e work/audio.wav.
Gera work/keep.json: lista de trechos [start, end] a manter, ja sem pausas/vicios,
cada um com bordas em silencio real (medido no audio, nao so no timestamp do Whisper).

Uso: python3 02_cuts.py work/
"""
import json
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


# 2) descarta vicios isolados
kept = []
for i, w in enumerate(words):
    token = clean(w["w"])
    dur = w["end"] - w["start"]
    prev_gap = w["start"] - words[i - 1]["end"] if i else 9
    next_gap = words[i + 1]["start"] - w["end"] if i + 1 < len(words) else 9
    is_filler = token in {"né", "ne", "ééé", "ahn", "hum", "hmm"} or (
        token in FILLERS and dur <= MAX_FILLER_DUR and (prev_gap > 0.15 or next_gap > 0.15))
    if not is_filler:
        kept.append(w)

# 3) agrupa palavras em trechos, quebrando em pausas
clips = []
cs, ce = None, None
for w in kept:
    if cs is None:
        cs, ce = w["start"], w["end"]
    elif w["start"] - ce > PAUSE_MIN:
        clips.append([cs, ce])
        cs, ce = w["start"], w["end"]
    else:
        ce = w["end"]
if cs is not None:
    clips.append([cs, ce])

# 4) aplica respiro e encaixa bordas em silencio
out = []
for s, e in clips:
    s, e = snap(max(0, s - PAD), "in"), snap(e + PAD, "out")
    if e - s >= MIN_CLIP:
        out.append({"start": round(s, 3), "end": round(e, 3)})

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

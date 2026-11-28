#!/usr/bin/env python3
"""Etapa 5: legenda dinamica palavra a palavra (ASS) e queima no video vertical.

Grupos de 1-3 palavras em MAIUSCULAS; a palavra falada fica amarela e "pula".
Posicao: logo acima da faixa da webcam (clipes jogo+webcam) ou no terco inferior (camera cheia).

Uso: python3 05_captions.py work/ [c1 c2 ...]
Saidas: work/edit/cX.ass, work/edit/cX_cap.mp4, work/review_words.txt
"""
import json
import re
import subprocess
import sys
from pathlib import Path

work = Path(sys.argv[1])
only = set(sys.argv[2:])
edit = work / "edit"
FONTS = "/usr/share/fonts/opentype/inter"
MASK_PROFANITY = True

words_all = json.loads((work / "words.json").read_text())["words"]
clips = json.loads((work / "clips.json").read_text())

# correcoes seguras (so nomes/ortografia obvia)
FIX = {"iag": "Iago", "agu": "Iago", "iago": "Iago", "lúcio": "Lúcia", "lucio": "Lúcia",
       "possui": "possuir", "to": "tô", "tigrao": "Tigrão"}
MASK = {"caralho": "c*****o", "carai": "c****", "porra": "p***a", "cu": "c*", "puta": "p***",
        "viado": "v***o", "f***": "f***", "caga": "c***", "cagar": "c****"}
UNCERTAIN = {"shibiu", "ceda", "gava", "chiquei", "waterbuilds", "malditório", "danzão",
             "salmo", "plada", "inflado", "teagador", "cumprendo", "servitiva", "grara"}


def clean(w):
    return re.sub(r"[^\wà-úÀ-Ú*]", "", w.lower())


def clip_words(c):
    """Palavras do clipe no tempo editado (mesma conta do corte: trechos em multiplos de 1/30 s)."""
    cum, out = 0.0, []
    for s, e in c["segments"]:
        d = round((e - s) * 30) / 30
        for w in words_all:
            if s <= (w["start"] + w["end"]) / 2 < e:
                out.append({"w": w["w"], "t0": cum + (w["start"] - s),
                            "t1": cum + min(w["end"], e) - s})
        cum += d
    return out, cum


def normalise(ws):
    out = []
    for w in ws:
        t = w["w"].strip()
        if t == "%" and out:                       # "14 %" -> "14%"
            out[-1]["w"] += "%"
            out[-1]["t1"] = w["t1"]
            continue
        if t.startswith("-") and out:              # "bem -vindo" -> "bem-vindo"
            out[-1]["w"] += t
            out[-1]["t1"] = w["t1"]
            continue
        core = clean(t)
        trail = re.search(r"[.,!?…]+$", t)
        trail = trail.group(0) if trail else ""
        if core in FIX:
            t = FIX[core] + trail
            core = clean(t)
        if MASK_PROFANITY and core in MASK:
            t = MASK[core] + trail
        out.append({"w": t, "t0": w["t0"], "t1": w["t1"], "core": core})
    return out


def groups(ws, max_chars=17, max_words=3):
    g, cur = [], []
    for w in ws:
        txt = " ".join(x["w"] for x in cur + [w])
        if cur and (len(txt) > max_chars or len(cur) >= max_words or
                    w["t0"] - cur[-1]["t1"] > 0.45):
            g.append(cur)
            cur = []
        cur.append(w)
        if re.search(r"[.!?…]$", w["w"]):
            g.append(cur)
            cur = []
    if cur:
        g.append(cur)
    return g


def ts(t):
    t = max(0, t)
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


HEAD = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Black,84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,9,4,2,60,60,{marginv},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def build_ass(c, ws, full_cam, dur):
    marginv = 1920 - (1500 if full_cam else 1195)
    events = []                                  # (t0, t1, texto)
    for grp in groups(ws):
        for k, w in enumerate(grp):
            t0 = w["t0"]
            nxt = grp[k + 1]["t0"] if k + 1 < len(grp) else None
            t1 = nxt if nxt is not None and nxt - w["t1"] < 0.35 else w["t1"] + 0.12
            parts = []
            for j, x in enumerate(grp):
                txt = x["w"].upper()
                if j == k:
                    parts.append("{\\1c&H0000E5FF&\\fscx80\\fscy80\\t(0,90,\\fscx112\\fscy112)}"
                                 + txt + "{\\r}")
                else:
                    parts.append(txt)
            events.append([t0, t1, " ".join(parts)])
    events = [e for e in events if e[0] < dur - 0.02]
    for e in events:
        e[1] = min(e[1], dur)                    # nao passa do fim do video
    for i in range(len(events) - 1):             # nunca sobrepor o evento seguinte
        events[i][1] = min(events[i][1], events[i + 1][0])
    lines = [HEAD.format(marginv=marginv)]
    prev_end = 0.0
    for t0, t1, txt in events:
        t0 = max(t0, prev_end)                  # nunca comeca antes do fim do anterior
        t1 = max(t1, t0 + 0.04)
        prev_end = t1
        lines.append(f"Dialogue: 0,{ts(t0)},{ts(t1)},Cap,,0,0,0,,{txt}")
    return "\n".join(lines) + "\n"


review = []
for c in clips:
    if only and c["id"] not in only:
        continue
    ws, dur = clip_words(c)
    ws = normalise(ws)
    track = json.loads((edit / f"{c['id']}_track.json").read_text())
    full_cam = sum(track["mode"]) / max(1, track["n"]) > 0.5
    ass = edit / f"{c['id']}.ass"
    ass.write_text(build_ass(c, ws, full_cam, dur))
    unsure = [w["w"] for w in ws if w["core"] in UNCERTAIN]
    if unsure:
        review.append(f"{c['id']}: conferir -> {', '.join(unsure)}")
    out = edit / f"{c['id']}_cap.mp4"
    r = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(edit / f"{c['id']}_vert.mp4"),
         "-vf", f"ass={ass}:fontsdir={FONTS}", "-c:v", "libx264", "-preset", "medium",
         "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", str(out)],
        capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg falhou:\n" + r.stderr[-1200:])
    print(c["id"], f"{len(ws)} palavras", "camera cheia" if full_cam else "jogo+webcam", "ok", flush=True)

(work / "review_words.txt").write_text("\n".join(review) + "\n")
print("\n".join(review))

#!/usr/bin/env python3
"""Etapa 7: animacoes em codigo disparadas pela fala.

1) acha cada palavra-chave no tempo editado do clipe  -> events
2) renderiza cada animacao (HTML/JS deterministico) em PNG com alpha (Playwright)
3) compoe tudo sobre cX_final.mp4 (video legendado + audio final)  -> cX_motion.mp4

Uso: python3 07_motion.py work/ [c1 c2 ...]
"""
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

work = Path(sys.argv[1])
only = set(sys.argv[2:])
edit = work / "edit"
mot = work / "motion"
mot.mkdir(exist_ok=True)
HERE = Path(__file__).resolve().parent
FPS = 30
STICKER_Y, COUNTER_Y, FULLCAM_Y = 430, 520, 1090

words_all = json.loads((work / "words.json").read_text())["words"]
clips = json.loads((work / "clips.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def S(emoji, label, **k):
    return {"type": "sticker", "emoji": emoji, "label": label, "dur": 1.9, **k}


# (tokens, ocorrencia: 1=primeira, -1=ultima, animacao)
RULES = {
    "c1": [
        (["10h40"], 1, S("🕥", "10:40 da manhã", color="white")),
        (["namorada"], 1, S("💘", "Namorada", burst="❤️")),
        (["carro"], 1, S("🚗", "Carro")),
        (["ligar", "pra", "ela"], 1, S("📞", "Ligar pra ela", shake=True, color="green")),
    ],
    "c2": [
        (["amava"], 1, S("💘", "Amava o Jason", burst="❤️")),
        (["familia"], 1, S("🏠", "Família")),
        (["japao"], 1, S("🇯🇵", "Negar GTA no Japão", color="white", dur=2.2)),
    ],
    "c3": [
        (["9", "mil"], 1, {"type": "counter", "emoji": "💰", "prefix": "R$ ", "value": 9000,
                           "label": "Morreu por isso", "dur": 2.6}),
        (["triste"], 1, S("😢", "Triste")),
        (["fanfics"], 1, S("📱", "Fanfics no TikTok", color="white", dur=2.2)),
        (["coracao"], -1, S("💔", "Sem coração?", color="red", shake=True, burst="💔", dur=2.2)),
    ],
    "c4": [
        (["pano"], 1, S("🍽️", "Pano de prato")),
        (["papel", "toalha"], 1, S("🧻", "Papel toalha", color="white")),
        (["terra", "sem", "lei"], 1, S("⚖️", "Terra sem lei", color="red", dur=2.2)),
    ],
    "c5": [
        (["alarme"], 1, S("🚨", "Alarme!", color="red", shake=True)),
        (["17", "mil"], 1, {"type": "counter", "emoji": "📉", "prefix": "-R$ ", "value": 17000,
                            "color": "red", "pcolor": "red", "label": "Perdeu tudo", "dur": 2.1}),
        (["c4"], 1, S("💣", "C4")),
        (["carro", "forte"], -1, S("🚛", "Carro forte", color="white")),
    ],
    "c6": [
        (["superman"], 1, S("🦸", "Superman", burst="⚡")),
        (["controle"], 1, S("🎮", "No controle", color="white")),
        (["morrer"], 1, S("💀", "Vou morrer", color="red", shake=True)),
    ],
    "c7": [
        (["tigrao"], 1, S("🐯", "Tigrão")),
        (["aeroporto"], 1, S("✈️", "Aeroporto", color="white")),
        (["dominar"], 1, S("👑", "Dominar tudo", burst="✨")),
        (["porta", "esta", "aberta"], 1, S("🚪", "Porta aberta", color="white")),
    ],
    "c8": [
        (["14"], 1, {"type": "bar", "from": 0, "to": 86, "label": "Faltam 14%", "dur": 3.0}),
        (["74"], 1, S("😤", "Preso nos 74%", color="white", dur=2.2)),
        (["dormi"], 1, S("😴", "Dormiu de novo", burst="💤")),
        (["iago"], -1, S("🪦", "Iago", color="white")),
    ],
}
HOOKS = {
    "c1": "Ansiedade de <b>possuir</b> 😰",
    "c2": "A história do <b>Iago</b> 💔",
    "c3": "Morreu por <b>9 mil</b> 💸",
    "c4": "Plano B: <b>pano de prato</b> 🍽️",
    "c5": "O assalto <b>deu ruim</b> 🚨",
    "c6": "Nunca joguei <b>no controle</b> 🎮",
    "c7": "O <b>Tigrão</b> não foge 🐯",
    "c8": "O fim do <b>GTA VI</b> 😭",
}


def clip_words(c):
    cum, out = 0.0, []
    for s, e in c["segments"]:
        d = round((e - s) * FPS) / FPS
        for w in words_all:
            if s <= (w["start"] + w["end"]) / 2 < e:
                out.append((norm(w["w"]), cum + (w["start"] - s)))
        cum += d
    return out, cum


def find(toks, pat, nth):
    hits = [toks[i][1] for i in range(len(toks) - len(pat) + 1)
            if all(toks[i + j][0] == pat[j] for j in range(len(pat)))]
    if not hits:
        return None
    return hits[0] if nth == 1 else hits[-1]


def region(cy, h=760):
    return {"x": 0, "y": max(0, min(1920 - h, int(cy - h / 2))), "width": 1080, "height": h}


jobs, plan, log = [], {}, []
for c in clips:
    cid = c["id"]
    if only and cid not in only:
        continue
    toks, dur = clip_words(c)
    track = json.loads((edit / f"{cid}_track.json").read_text())
    full_cam = track["mode"].count(1) > 0.5 * len(track["mode"])
    evs = [(0.15, {"type": "hook", "html": HOOKS[cid], "dur": 2.4, "y": 150, "x": 540}, None)]
    for pat, nth, anim in RULES.get(cid, []):
        t = find(toks, pat, nth)
        if t is None:
            log.append(f"{cid}: palavra-chave nao encontrada {pat}")
            continue
        evs.append((max(0.05, t - 0.08), dict(anim), pat))
    evs.sort(key=lambda e: e[0])
    kept, busy_until = [], -1.0
    for t, a, pat in evs:
        if a["type"] != "hook":
            a = dict(a)
            if t + 0.8 > dur - 0.05:          # fala no finzinho (piada final): entra mais cedo
                t = dur - 0.85
            a["dur"] = max(0.8, min(a["dur"], dur - 0.05 - t))
            if t < busy_until + 0.15:
                log.append(f"{cid}: {pat} descartada (conflito de tempo)")
                continue
            busy_until = t + a["dur"]
            cy = COUNTER_Y if a["type"] in ("counter", "bar") else STICKER_Y
            if full_cam:                      # escolhe o ponto mais longe do rosto naquele instante
                fi = min(len(track["cy"]) - 1, int((t + a["dur"] / 2) * FPS))
                face_y = track["cy"][fi] * 1920 / 720
                cy = max((430, FULLCAM_Y), key=lambda y: abs(y - face_y))
            a["x"], a["y"] = 540, cy
            reg = region(cy)
        else:
            reg = {"x": 0, "y": 0, "width": 1080, "height": 340}
        kept.append((t, a, reg))
    plan[cid] = kept
    for i, (t, a, reg) in enumerate(kept):
        jobs.append({"id": f"{cid}_e{i}", "ev": a, "region": reg,
                     "outDir": str((mot / cid / f"e{i}").resolve())})

(mot / "events.json").write_text(json.dumps(jobs, ensure_ascii=False))
print(f"{len(jobs)} animacoes -> renderizando quadros...", flush=True)
r = subprocess.run(["node", str(HERE / "motion" / "render_frames.js"), str((mot / "events.json").resolve())],
                   capture_output=True, text=True, cwd=str(HERE))
if r.returncode:
    sys.exit("render falhou:\n" + (r.stderr or r.stdout)[-1500:])
print(r.stdout.strip().splitlines()[-1], flush=True)

summary = []
for cid, kept in plan.items():
    src = edit / f"{cid}_final.mp4"
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(src)]
    chain, last = [], "0:v"
    for i, (t, a, reg) in enumerate(kept):
        cmd += ["-itsoffset", f"{t:.3f}", "-framerate", str(FPS), "-i",
                str(mot / cid / f"e{i}" / "%04d.png")]
        out = f"v{i}"
        chain.append(f"[{last}][{i + 1}:v]overlay=0:{reg['y']}:eof_action=pass:format=auto[{out}]")
        last = out
        label = a.get("label") or re.sub(r"<[^>]+>", "", a.get("html", ""))
        summary.append(f"{cid}  {t:5.1f}s  {a['type']:8s} {label}")
    cmd += ["-filter_complex", ";".join(chain), "-map", f"[{last}]", "-map", "0:a",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "copy", str(edit / f"{cid}_motion.mp4")]
    rr = subprocess.run(cmd, capture_output=True, text=True)
    if rr.returncode:
        sys.exit(f"{cid} ffmpeg falhou:\n" + rr.stderr[-1500:])
    print(cid, f"{len(kept)} animacoes compostas", flush=True)

for cid in plan:
    (mot / f"events_{cid}.txt").write_text("\n".join(l for l in summary if l.startswith(cid + " ")) + "\n")
(mot / f"log_{'_'.join(sorted(plan))}.txt").write_text("\n".join(log) + "\n")
allsum = []
for cid in sorted(c["id"] for c in clips):
    f = mot / f"events_{cid}.txt"
    if f.exists():
        allsum.append(f.read_text().rstrip())
(mot / "events_summary.txt").write_text("\n".join(allsum) + "\n")
print("\n".join(log) or "todas as palavras-chave encontradas")

#!/usr/bin/env python3
"""Mixa a narracao com vento, efeitos sincronizados com a fala e musica com ducking; -14 LUFS.
Saida: audio/final.wav  (e audio/report.txt)
"""
import json, re, subprocess, sys, unicodedata, wave
from pathlib import Path
import numpy as np

SR = 48000
DUR = 61.5
root = Path(__file__).resolve().parent
A = root / "audio"
words = json.loads((root / "words_voz.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9%]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


nw = [{**w, "n": norm(w["w"])} for w in words]


def fw(cands, after=0.0):
    for w in nw:
        if w["t0"] >= after - 0.01 and w["n"] in cands:
            return w["t0"]
    return after


T = {}
T["metros"] = fw(["metros"]); T["telh"] = fw(["telhados"]); T["refl"] = fw(["reflete"])
T["n90"] = fw(["90", "noventa"]); T["ener"] = fw(["energia"]); T["mar"] = fw(["mar"]); T["bola"] = fw(["bola"])
T["m700"] = fw(["700", "setecentos"]); T["coment"] = fw(["comenta"]); T["fech"] = fw(["fechadas"])
T["colh"] = fw(["colheita"]); T["cob"] = fw(["cobertos"]); T["nev"] = fw(["nevasca"])
T["qual"] = fw(["qual"], 53.5); T["chov"] = fw(["chovesse"]); T["fiz"] = fw(["fizesse"])
SCB = [5.956, 7.915, 13.322, 18.808, 27.638, 32.549, 37.538, 47.177, 53.708, T['chov'] - .35, T['fiz'] - .35, T['coment'] - .3]   # inicio das cenas
rng = np.random.default_rng(11)
N = int(SR * (DUR + 0.5))


def lp(x, a):            # passa-baixa de 1 polo (a em 0..1; menor = mais grave)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y


def env_at(pts, n=N):
    t = np.arange(n) / SR
    xs, ys = zip(*pts)
    return np.interp(t, xs, ys)


def put(track, t0, sig, gain=1.0):
    i = int(t0 * SR)
    if i >= len(track):
        return
    e = min(len(track), i + len(sig))
    track[i:e] += sig[:e - i] * gain


# ------------------------------------------------------------------ vento (cresce com o frio)
def make_wind():
    n = rng.normal(size=N)
    w = lp(n, 0.045) * 7 + lp(rng.normal(size=N), 0.012) * 14      # grave + sopro
    t = np.arange(N) / SR
    gust = 0.65 + 0.35 * np.sin(2 * np.pi * (0.13 * t + 0.4 * np.sin(0.31 * t)))
    level = env_at([(0, .75), (5.9, 1.0), (7.9, .25), (13.3, .35), (18.8, .5), (27.6, .6), (32.5, .8),
                    (37.5, .55), (47.2, .12), (53.7, .10), (DUR, .06)])
    w = w * gust * level
    w /= np.max(np.abs(w)) + 1e-9
    # chuva (hiss agudo) e calor (cigarras) nas cenas finais
    hiss = (n - lp(n, 0.35)) * 0.9
    rain = hiss * env_at([(0, 0), (T['chov'] - .5, 0), (T['chov'] - .2, 1), (T['fiz'] - .55, 1), (T['fiz'] - .25, 0), (DUR, 0)]) * 0.55
    cic = np.sin(2 * np.pi * 4300 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 34 * t)) * env_at([(0, 0), (T['fiz'] - .5, 0), (T['fiz'] - .1, 1), (T['coment'] - .5, 1), (T['coment'], 0), (DUR, 0)]) * 0.35
    w = w + rain * 2.0 / (np.max(np.abs(rain)) + 1e-9) * 0.8 + cic * 0.4
    w /= np.max(np.abs(w)) + 1e-9
    return np.stack([w, np.roll(w, 700)], 1) * 0.5


# ------------------------------------------------------------------ efeitos
def whoosh(dur=.55, up=True):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    x = rng.normal(size=n)
    a = lp(x, .02) * 10 + lp(rng.normal(size=n), .15) * 2.5
    env = np.sin(np.pi * t) ** 1.6
    sweep = (0.3 + 0.7 * (t if up else 1 - t))
    return a * env * sweep


def boom(dur=.9):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 90 * np.exp(-t * 4) + 28
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    hit = lp(rng.normal(size=n), .3) * np.exp(-t * 30) * 2
    return (body + hit) * 0.9


def crash(dur=1.3):
    n = int(dur * SR); t = np.arange(n) / SR
    x = lp(rng.normal(size=n), .25) * 6 * np.exp(-t * 3.0)
    for k in range(9):                                   # pedacos batendo
        i = int(rng.uniform(.02, .9) * SR)
        m = min(n - i, int(.12 * SR))
        if m > 0:
            tt = np.arange(m) / SR
            x[i:i + m] += np.sin(2 * np.pi * rng.uniform(70, 260) * tt) * np.exp(-tt * 28) * rng.uniform(.4, .9)
    return x * .9


def bell(freq, dur=1.2):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) + .5 * np.sin(2 * np.pi * freq * 2.76 * t) + .25 * np.sin(2 * np.pi * freq * 5.4 * t)) * np.exp(-t * 3.6) * .5


def pop(freq=620, dur=.09):
    n = int(dur * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (freq + 500 * t) * t) * np.exp(-t * 38) * .7


def shimmer(dur=3.0):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for k in range(14):
        i = int(rng.uniform(0, dur - .4) * SR); f = rng.choice([1568, 1760, 2093, 2349, 2637, 3136])
        m = int(.35 * SR); tt = np.arange(m) / SR
        x[i:i + m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9) * rng.uniform(.25, .5)
    return x * .5


def zipper(dur=.6):
    n = int(dur * SR); x = np.zeros(n)
    for i in range(20):
        t0 = int((i * 0.026 * (1 - i / 60)) * SR); m = int(.006 * SR)
        if t0 + m < n:
            x[t0:t0 + m] += rng.normal(size=m) * np.exp(-np.arange(m) / (.0015 * SR)) * (0.5 + i / 30)
    return lp(x, .6) * 2.2 * np.hanning(n) ** .3


def powerdown(dur=.9):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 320 * np.exp(-t * 3.2) + 40
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * .6


def make_sfx():
    tr = np.zeros(N)
    for i, tb in enumerate(SCB):
        put(tr, tb - .28, whoosh(.55, up=i % 2 == 0), .5)
    put(tr, T["metros"] - .02, boom(), .75)
    put(tr, T["telh"] + .04, crash(), .8)
    put(tr, T["n90"] + .05, bell(1318), .6)
    put(tr, T["mar"] - .1, shimmer(3.2), .55)
    put(tr, T["bola"] - .05, bell(659, 1.6), .45)
    put(tr, T["ener"] + .35, powerdown(), .6)
    put(tr, 14.4 - .02, pop(520, .11), .6)                 # gorro
    put(tr, 19.6, zipper(), .55)                           # casaco
    put(tr, 28.2 - .02, pop(430, .11), .6)                 # luvas
    put(tr, 53.9 - .05, whoosh(.4, up=False), .45)         # tira tudo
    put(tr, T["coment"] - .1, bell(988, 1.3), .5)
    for tt, f in [(T["fech"], 700), (T["colh"], 560), (T["cob"], 640), (T["m700"], 840), (T["nev"], 700), (T["qual"], 700), (T["chov"], 560), (T["fiz"], 640)]:
        put(tr, tt - .05, pop(f), .5)
    return np.stack([tr, np.roll(tr, 90)], 1)


# ------------------------------------------------------------------ musica (pad caloroso, 78 bpm)
def make_music():
    bpm = 78; beat = 60 / bpm; bars = int(np.ceil((DUR + .5) / (beat * 4))) + 1
    n = int(SR * beat * 4 * bars); mix = np.zeros(n)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = [(33, [57, 60, 64]), (29, [53, 57, 60]), (36, [55, 60, 64]), (31, [55, 59, 62])]
    bl = int(SR * beat * 4)
    for b in range(bars):
        bass, ch = prog[b % 4]; s0 = b * bl; seg = np.arange(bl) / SR
        env = np.minimum(1, seg / .5) * np.minimum(1, (bl / SR - seg) / .7)
        pad = sum(np.sin(2 * np.pi * hz(m) * (1 + d) * seg + .3 * np.sin(2 * np.pi * .2 * seg)) + .2 * np.sin(2 * np.pi * 2 * hz(m) * (1 + d) * seg)
                  for m in ch for d in (-.003, .003))
        mix[s0:s0 + bl] += .05 * pad * env
        mix[s0:s0 + bl] += .22 * np.sin(2 * np.pi * hz(bass) * seg) * np.exp(-seg * .9) * np.minimum(1, seg / .03)
        for k, nt in enumerate([ch[0], ch[1], ch[2], ch[1] + 12]):    # arpejo suave
            i = s0 + int(k * beat * SR); m = min(n - i, int(.9 * SR)); tt = np.arange(m) / SR
            mix[i:i + m] += .05 * np.sin(2 * np.pi * hz(nt + 12) * tt) * np.exp(-tt * 4)
    mix = mix[:N]
    mix /= np.max(np.abs(mix)) * 1.1
    fade = env_at([(0, 0), (.8, 1), (DUR - 2.0, 1), (DUR + .3, 0)])
    mix = mix * fade
    return np.stack([mix, np.roll(mix, 120)], 1)


def write(path, st):
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("falhou:\n" + " ".join(map(str, cmd))[:260] + "\n" + r.stderr[-1500:])
    return r.stderr


def lufs(path):
    e = sh(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"])
    t = e[e.rindex("Summary:"):]
    return (float(re.search(r"I:\s+(-?[\d.]+) LUFS", t).group(1)), float(re.search(r"LRA:\s+([\d.]+)", t).group(1)),
            float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", t).group(1)))


def measure(path):
    e = sh(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "loudnorm=I=-14:TP=-2:LRA=11:print_format=json", "-f", "null", "-"])
    return json.loads(e[e.rindex("{"):e.rindex("}") + 1])


def ln(i, tp, m):
    return (f"loudnorm=I={i}:TP={tp}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


if __name__ == "__main__":
    write(A / "wind.wav", make_wind()); write(A / "sfx.wav", make_sfx()); write(A / "music.wav", make_music())
    print("trilhas sintetizadas")
    # 1) narracao a -16 LUFS (2 passadas)
    vin = A / "voz_completa.mp3"
    m = measure(vin)
    sh(["ffmpeg", "-y", "-i", str(vin), "-af", ln(-16, -2, m) + f",aresample={SR},pan=stereo|c0=c0|c1=c0", str(A / "voz_n.wav")])
    # 2) mix: musica abaixa quando ha voz (sidechain); vento e efeitos fixos
    fc = (f"[0:a]asplit=2[vo][key];"
          f"[1:a]volume=0.55,afade=t=in:d=0.8[mus];[mus][key]sidechaincompress=threshold=0.02:ratio=9:attack=20:release=500:makeup=1[duck];"
          f"[2:a]volume=0.30[wind];[3:a]volume=1.0[sfx];"
          f"[vo][duck][wind][sfx]amix=inputs=4:duration=longest:normalize=0,atrim=0:{DUR:.2f},apad=whole_dur={DUR:.2f}[mix]")
    sh(["ffmpeg", "-y", "-i", str(A / "voz_n.wav"), "-i", str(A / "music.wav"), "-i", str(A / "wind.wav"), "-i", str(A / "sfx.wav"),
        "-filter_complex", fc, "-map", "[mix]", "-ac", "2", "-ar", str(SR), str(A / "mix.wav")])
    # 3) -14 LUFS final, folga de pico para o AAC
    m2 = measure(A / "mix.wav")
    rep = []
    for tp in (-2.4, -3.0, -2.7, -3.3):
        sh(["ffmpeg", "-y", "-i", str(A / "mix.wav"), "-af", ln(-14, tp, m2) + f",alimiter=limit=0.708:level=false:attack=3:release=50,aresample={SR}", "-ac", "2", str(A / "final.wav")])
        sh(["ffmpeg", "-y", "-i", str(A / "final.wav"), "-c:a", "aac", "-b:a", "192k", str(A / "_t.m4a")])
        I, LRA, TP = lufs(A / "_t.m4a")
        ok = abs(I + 14) <= 1 and TP <= -1.8
        rep.append(f"tp={tp}: {I:.1f} LUFS | LRA {LRA:.1f} | pico {TP:.1f} dBTP | {'OK' if ok else 'fora'}")
        if ok:
            break
    (A / "report.txt").write_text("\n".join(rep) + "\n"); print("\n".join(rep))

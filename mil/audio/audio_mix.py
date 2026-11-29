#!/usr/bin/env python3
"""Sonoplastia de "E se a humanidade sumisse por 1000 anos?": ambiente espaco/cidade, murmurio da multidao,
sfx mil/thump/pop/whoosh/sino, musica leve ~100 bpm com ducking, mixagem -14 LUFS. Tudo sintetizado (numpy). Rodar da raiz:
    python3 mil/audio/audio_mix.py
Saidas em mil/audio/: final.wav, report.json, trilhas intermediarias (*.wav)."""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "mil" / "audio"
TL = json.loads((ROOT / "mil" / "timeline.json").read_text())
DUR = TL["duracao"]
N = int(round(SR * DUR))
rng = np.random.default_rng(2025)
t_ax = np.arange(N) / SR
CUES = TL["cues"]; SCN = TL["cenas"]


def lp(x, fc):                      # passa-baixa de 1 polo via FFT (resposta 1/(1+jf/fc))
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + 1j * f / fc), len(x))


def hp(x, fc):
    return x - lp(x, fc)


def bp(x, f0, f1):
    return lp(hp(x, f0), f1)


def interp(pts):
    xs, ys = zip(*pts); return np.interp(t_ax, xs, ys)


def put(tr, t0, sig, g=1.0):
    i = int(round(t0 * SR))
    if i >= len(tr) or i + len(sig) <= 0:
        return
    s = max(i, 0); e = min(len(tr), i + len(sig)); tr[s:e] += sig[s - i:e - i] * g


def cval(s, key):                   # valor de clima: numero ou {"de","para"} -> (inicio, fim)
    v = s["clima"].get(key, 0)
    return (v["de"], v["para"]) if isinstance(v, dict) else (v, v)


def step_env(key, ramp=0.7):        # valor por cena (rampa linear de->para dentro da cena), suavizado nas fronteiras
    pts = []
    for k, s in enumerate(SCN):
        a, b = cval(s, key)
        pts += [(s["t0"] + (ramp / 2 if k else 0), a), (s["t1"] - (ramp / 2 if k < len(SCN) - 1 else 0), b)]
    pts = [(0, pts[0][1])] + pts + [(DUR, pts[-1][1])]
    return interp(pts)


# ---------------------------------------------------------------- ambiente por cena
# peso (0..1) de cada camada por id de cena; rampas de 1,2 s nas fronteiras
LAY = {
 "city":    {"hook": .9, "premissa": .9, "somem": .8, "reencontro": .12},
 "quiet":   {"somem": .5, "resto": .9, "dia1": .5, "ratos": .5, "bichos": .3, "concreto": .2, "plutonio": .5, "plastico": .3},
 "hum":     {"resto": .35, "dia1": .9, "usina": .5},
 "rain":    {"raizes": .8, "pontes": .9},
 "wind":    {"pripyat": .8, "lobos": .35, "concreto": .4, "rushmore": .6, "plastico": .5, "plutonio": .5, "oceano": .6, "aviso": .3, "gatilho": .4, "ano300": .25},
 "crickets":{"radio": .8, "ceu": .2, "lobos": .3, "usina": .12, "metro": .12, "piscinas": .12},
 "birds":   {"bichos": .5, "floresta": .9, "arvores": .9, "ano300": .6, "seculos": .8, "ano1000": .9, "rushmore": .45, "reencontro": .8, "aviso": .7, "concreto": .3},
 "water":   {"hook": .3, "metro": .6, "piscinas": .9, "ratos": .6, "pontes": .45, "oceano": .5, "ano1000": .15},
 "fire":    {"incendio": .9, "floresta": .3},
 "leaves":  {"floresta": .5, "arvores": .6, "ano300": .5, "seculos": .6, "ano1000": .6, "reencontro": .5, "aviso": .5, "raizes": .2},
 "drips":   {"metro": .8, "piscinas": .6, "ratos": .7, "raizes": .4, "pontes": .3},
}
def layer_env(name, ramp=1.2):
    pts = []
    for s in SCN:
        w = LAY[name].get(s["id"], 0.0)
        pts += [(s["t0"] + ramp / 2, w), (s["t1"] - ramp / 2, w)]
    return interp([(0, pts[0][1])] + pts + [(DUR, pts[-1][1])])

def noise(): return rng.normal(size=N)

def make_ambient():
    E = {k: layer_env(k) for k in LAY}
    gente = step_env("gente", .9); rain = step_env("chuva", .9)
    sl = lambda f, a=.13, ph=0: .6 + .4 * np.sin(2 * np.pi * f * t_ax + ph)
    sig = np.zeros(N)
    # cidade viva: rumor de transito + murmurio de gente + buzinas distantes; ∝ gente
    cg = E["city"] * (.35 + .65 * np.clip(gente / .8, 0, 1))
    traffic = lp(noise(), 260) * 7 * sl(.21) + bp(noise(), 600, 2500) * .5 * sl(.37, 1)
    murm = sum(bp(noise(), fc * .7, fc * 1.4) * (.5 + .5 * np.sin(2 * np.pi * (.4 + fc / 3000) * t_ax + fc)) ** 2 for fc in (300, 600, 1000)) * 1.3
    sig += cg * (traffic * .5 + murm * .35)
    for tt in (1.6, 2.9, 5.5, 7.2, 9.6, 11.4):         # buzinas distantes enquanto ha gente
        if gente[int(tt * SR)] > .3:
            k = np.arange(int(.35 * SR)) / SR; put(sig, tt, (np.sin(2 * np.pi * 410 * k) + np.sin(2 * np.pi * 520 * k)) * np.minimum(1, k * 80) * np.exp(-k * 7) * .05)
    # silencio estranho: ar quase parado + tom grave oscilante e brilho muito leve
    q = np.sin(2 * np.pi * 55 * t_ax + 1.5 * np.sin(2 * np.pi * .08 * t_ax)) * .25 + np.sin(2 * np.pi * 82.4 * t_ax) * .12
    sig += E["quiet"] * (lp(noise(), 300) * 2.2 + q * .8 + hp(lp(noise(), 6000), 3000) * .06 * sl(.09))
    # zumbido de reatores/maquinas (60 Hz + harmonicos, leve vibracao) ate parar; apagao em 20,23 corta com queda de pitch
    t_ap = next(c["t"] for c in CUES if c.get("nome") == "apagao")
    reat = step_env("reator", .9)
    humenv = E["hum"] * np.where(t_ax < t_ap, 1.0, np.exp(-(t_ax - t_ap) * 3.0)) + np.where(t_ax >= t_ap, .45 * reat * E["hum"] * 0 + .5 * reat * ((t_ax > 21.0) & (t_ax < 27.5)), 0)
    f0 = 60 * np.where(t_ax < t_ap, 1.0, np.exp(-(t_ax - t_ap) * .9) * .8 + .2)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    hum = sum(np.sin(ph * h + h) * a for h, a in ((1, .5), (2, .35), (3, .22), (4, .1), (6, .05))) * (1 + .08 * np.sin(2 * np.pi * 7.3 * t_ax))
    machines = bp(noise(), 120, 900) * 1.6 * (.7 + .3 * np.sin(2 * np.pi * 3.1 * t_ax))
    sig += humenv * (hum * .22 + machines * .08 * (t_ax < t_ap))
    # chuva: chuvisco agudo + gotas + rumor
    ch = hp(lp(noise(), 9000), 3000) * .45 + bp(noise(), 400, 2000) * .22
    sig += E["rain"] * ch
    # vento: ruido grave/medio modulado lentamente (rajadas)
    gust = (.45 + .55 * np.sin(2 * np.pi * .13 * t_ax + 1) * np.sin(2 * np.pi * .071 * t_ax + .4)) ** 2
    sig += E["wind"] * (bp(noise(), 150, 900) * 3.2 * gust + hp(lp(noise(), 2500), 500) * .25 * gust)
    # grilos: pulsos de ~4,2 kHz em trens de 3 pulsos
    cr = np.zeros(N)
    for _ in range(3):
        f = rng.uniform(4000, 4800); pulse = np.sin(2 * np.pi * f * t_ax) * np.clip(np.sin(2 * np.pi * (rng.uniform(5.5, 7.5)) * t_ax + rng.uniform(0, 6)), 0, 1) ** 2
        cr += pulse * np.clip(np.sin(2 * np.pi * rng.uniform(.8, 1.2) * t_ax + rng.uniform(0, 6)) + .3, 0, 1)
    sig += E["crickets"] * cr * .045
    # passaros: gorjeios curtos aleatorios (FM) por cena (densidade ∝ peso)
    birds = np.zeros(N)
    for s in SCN:
        w = LAY["birds"].get(s["id"], 0)
        if w < .1: continue
        for tt in np.sort(rng.uniform(s["t0"] + .4, s["t1"] - .4, int(w * (s["t1"] - s["t0"]) * 1.6))):
            put(birds, tt, chirp(rng.uniform(2200, 4200), rng.integers(2, 5)), rng.uniform(.4, 1.0) * w)
    sig += birds * .5
    # agua: corrente/borbulhar (ruido 100-900 Hz modulado) para metro/piscinas/rio/mar
    wat = bp(noise(), 120, 1100) * 3 * (.6 + .4 * np.sin(2 * np.pi * .23 * t_ax)) + hp(lp(noise(), 5000), 1500) * .22 * (.5 + .5 * np.sin(2 * np.pi * .6 * t_ax + 2)) ** 2
    sig += E["water"] * wat * .8
    # gotejar na galeria/metro
    dr = np.zeros(N)
    for s in SCN:
        w = LAY["drips"].get(s["id"], 0)
        if w < .1: continue
        for tt in np.sort(rng.uniform(s["t0"], s["t1"], int(w * (s["t1"] - s["t0"]) * .9))):
            put(dr, tt, drip(rng.uniform(900, 2100)), rng.uniform(.3, .8) * w)
    sig += dr * .35
    # fogo crepitando (estalos + rugido baixo)
    fr = lp(noise(), 400) * 2.2 * sl(.7)
    cr2 = np.zeros(N)
    for s in SCN:
        w = LAY["fire"].get(s["id"], 0)
        if w < .1: continue
        for tt in np.sort(rng.uniform(s["t0"], s["t1"], int(w * (s["t1"] - s["t0"]) * 22))):
            m = int(rng.uniform(.004, .03) * SR); k = np.arange(m)
            put(cr2, tt, bp(rng.normal(size=m), 1500, 7000) * np.exp(-k / (m / 4)) * rng.uniform(.4, 2.0))
    sig += E["fire"] * fr * .5 + cr2 * .5
    # folhagem: farfalhar suave
    sig += E["leaves"] * hp(lp(noise(), 6500), 1800) * .22 * (.5 + .5 * np.sin(2 * np.pi * .19 * t_ax + 3)) ** 1.5
    sig = sig / (np.percentile(np.abs(sig), 99.5) + 1e-9) * 0.5
    return np.stack([sig, np.roll(sig, 85) * .97], 1), E


def chirp(f, n_notes=3):
    out = np.zeros(int(.5 * SR)); pos = 0
    for _ in range(n_notes):
        m = int(rng.uniform(.05, .11) * SR); k = np.arange(m) / SR
        fr = f * (1 + rng.uniform(-.15, .35) * np.linspace(0, 1, m) + .06 * np.sin(2 * np.pi * 28 * k))
        s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.clip(np.sin(np.pi * k / k[-1]), 0, 1) ** 1.3 * .25
        if pos + m < len(out): out[pos:pos + m] += s
        pos += m + int(rng.uniform(.02, .07) * SR)
    return out


# ---------------------------------------------------------------- efeitos
def whoosh(dur=.55, up=True):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    a = lp(rng.normal(size=n), 700) * 9 + hp(lp(rng.normal(size=n), 4000), 1200) * 2
    return a * np.sin(np.pi * t) ** 1.6 * (0.3 + 0.7 * (t if up else 1 - t))

def pop(freq=620, dur=.09):
    n = int(dur * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (freq + 500 * t) * t) * np.exp(-t * 38) * .7

def bell(freq, dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) + .5 * np.sin(2 * np.pi * freq * 2.76 * t) + .25 * np.sin(2 * np.pi * freq * 5.4 * t)) * np.exp(-t * 3.0) * .5

def drip(f=1500, dur=.25):
    n = int(dur * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * t * 8)) / SR) * np.exp(-t * 22) * .6

def thump_fx():
    n = int(2.0 * SR); k = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-k * 3) + 30) / SR) * np.exp(-k * 2.6) * 1.1
    body = lp(rng.normal(size=n), 260) * 14 * np.exp(-k * 7) * np.minimum(1, k / .004)
    thud = np.sin(2 * np.pi * 110 * k) * np.exp(-k * 22) * .6
    dust = bp(rng.normal(size=n), 400, 3500) * 3.5 * np.exp(-k * 2.2) * np.minimum(1, k / .08)
    return sub * .9 + body * .6 + thud + dust * .3

def fx_agua():          # agua entrando: swell de ruido 80-1200 Hz + borbulhos
    n = int(3.2 * SR); k = np.arange(n) / SR
    env = np.minimum(1, k / .9) * np.exp(-np.maximum(0, k - 1.6) * 1.1)
    x = bp(rng.normal(size=n), 80, 1200) * 11 * env * (.7 + .3 * np.sin(2 * np.pi * 3 * k))
    for tt in rng.uniform(.2, 2.6, 14): put(x, tt, drip(rng.uniform(300, 1100), .22), rng.uniform(.3, .8))
    return x

def fx_apagao():        # zumbido que cai (pitch 120 -> 22 Hz) + estalo eletrico
    n = int(2.0 * SR); k = np.arange(n) / SR
    f = 120 * np.exp(-k * 2.2) + 20; ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * h) * a for h, a in ((1, .8), (2, .4), (3, .25), (5, .1))) * np.exp(-k * 1.3) * np.minimum(1, k / .01)
    m = int(.25 * SR); kk = np.arange(m) / SR
    x[:m] += bp(rng.normal(size=m), 1500, 8000) * np.exp(-kk * 30) * 2.4 + np.sin(2 * np.pi * 1900 * kk) * np.exp(-kk * 60) * .5
    return x * .9

def fx_fogo():
    n = int(3.2 * SR); k = np.arange(n) / SR
    x = lp(rng.normal(size=n), 500) * 8 * np.minimum(1, k / .5) * np.exp(-np.maximum(0, k - 1.8) * 1.2)
    for tt in rng.uniform(0, 2.8, 55):
        m = int(rng.uniform(.004, .03) * SR); kk = np.arange(m)
        put(x, tt, bp(rng.normal(size=m), 1200, 7000) * np.exp(-kk / (m / 4)) * rng.uniform(.4, 2.2) * .8)
    return x

def fx_passaros():
    n = int(2.8 * SR); x = np.zeros(n)
    for tt in np.sort(rng.uniform(0, 2.2, 7)): put(x, tt, chirp(rng.uniform(2400, 4400), rng.integers(2, 6)), rng.uniform(.5, 1))
    return x * 1.6

def fx_lobo():          # uivo: glissando 300->560->400 Hz com vibrato e harmonicos
    n = int(3.6 * SR); k = np.arange(n) / SR; u = k / 3.6
    f = 300 + 260 * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** .8 - 90 * np.clip((u - .65) / .35, 0, 1)
    f = f * (1 + .012 * np.sin(2 * np.pi * 5.2 * k) * np.minimum(1, k / 1.0))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * h + .3 * h) * a for h, a in ((1, 1), (2, .5), (3, .32), (4, .15), (5, .08)))
    x += lp(rng.normal(size=n), 1800) * .25
    env = np.minimum(1, k / .5) * np.minimum(1, (3.6 - k) / .8)
    return x * env * .8

def fx_vento():
    n = int(3.4 * SR); k = np.arange(n) / SR
    env = np.sin(np.pi * k / 3.4) ** 1.5
    return (bp(rng.normal(size=n), 120, 800) * 8 + hp(lp(rng.normal(size=n), 2500), 600) * 1.2) * env * (.8 + .2 * np.sin(2 * np.pi * 1.3 * k))

def fx_desmoronar():    # impacto + estrondo grave + pedras caindo + poeira
    n = int(3.6 * SR); k = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(65 * np.exp(-k * 1.4) + 25) / SR) * np.exp(-k * 1.5) * 1.1
    body = lp(rng.normal(size=n), 220) * 18 * np.exp(-k * 1.6) * (.6 + .4 * np.sin(2 * np.pi * 7 * k)) ** 2 * np.minimum(1, k / .03)
    dust = bp(rng.normal(size=n), 500, 5000) * 3 * np.exp(-k * 1.0) * np.minimum(1, k / .1)
    for tt in rng.uniform(.1, 2.6, 24):
        m = int(.04 * SR); kk = np.arange(m) / SR
        put(body, tt, (np.sin(2 * np.pi * rng.uniform(80, 200) * kk) * 2 + bp(rng.normal(size=m), 300, 3000)) * np.exp(-kk * 70), rng.uniform(.4, 1.4) * np.exp(-tt * .5))
    return sub * .9 + body * .6 + dust * .35

def fx_grilos():
    n = int(3.2 * SR); k = np.arange(n) / SR; x = np.zeros(n)
    for f, r in ((4300, 6.3), (4700, 7.1), (3900, 5.6)):
        x += np.sin(2 * np.pi * f * k) * np.clip(np.sin(2 * np.pi * r * k), 0, 1) ** 2 * np.clip(np.sin(2 * np.pi * .9 * k + f) + .4, 0, 1) * .25
    return x * np.minimum(1, k / .4) * np.minimum(1, (3.2 - k) / .6)

def fx_estrelas():      # brilho agudo suave: cluster de senoides em 2-6 kHz com cintilacao
    n = int(2.4 * SR); k = np.arange(n) / SR; x = np.zeros(n)
    for f in (1760, 2349, 2637, 3520, 4699, 5274):
        x += np.sin(2 * np.pi * f * k + rng.uniform(0, 6)) * (.6 + .4 * np.sin(2 * np.pi * rng.uniform(3, 8) * k + rng.uniform(0, 6))) * np.exp(-k * rng.uniform(1.2, 2.2)) * .12
    return x * np.minimum(1, k / .25)

FX = {"agua": (fx_agua, .5), "apagao": (fx_apagao, .8), "fogo": (fx_fogo, .5), "passaros": (fx_passaros, .45), "lobo": (fx_lobo, .5),
      "vento": (fx_vento, .5), "desmoronar": (fx_desmoronar, .8), "grilos": (fx_grilos, .3), "estrelas": (fx_estrelas, .3), "thump": (thump_fx, .8)}
PRE = {"apagao": 0.0, "desmoronar": 0.0}

def make_sfx():
    tr = np.zeros(N); used = []
    for c in CUES:
        t, tp = c["t"], c["tipo"]
        if tp != "sfx": continue
        nm = c["nome"]
        if nm == "whoosh": put(tr, t - .08, whoosh(.5, up=len(used) % 2 == 0), .22); used.append(("whoosh", t))
        elif nm == "pop": put(tr, t, pop(620 + 60 * (len(used) % 3)), .22); used.append(("pop", t))
        elif nm == "sino": put(tr, t, bell(1175, 1.8), .5); put(tr, t + .22, bell(1568, 1.4), .3); used.append(("sino", t))
        elif nm in FX: fn, g = FX[nm]; put(tr, t, fn(), g); used.append((nm, t))
        else: print("sfx desconhecido:", nm)
    for tz in TL.get("transicoes", []):
        if not any(c["tipo"] == "sfx" and c["nome"] == "whoosh" and abs(c["t"] - tz["t"]) < .8 for c in CUES):
            put(tr, tz["t"] - .2, whoosh(.5), .22); used.append(("whoosh (transicao)", tz["t"]))
    for c in CUES:
        if c["tipo"] in ("adesivo", "numero_grande") and not any(abs(c2["t"] - c["t"]) < .05 and c2["tipo"] == "sfx" for c2 in CUES):
            put(tr, c["t"], pop(700, .07), .2); used.append(("pop leve (" + c["tipo"] + ")", c["t"]))
    return np.stack([tr, np.roll(tr, 90)], 1), sorted(used, key=lambda x: x[1])


# ---------------------------------------------------------------- musica: 66 bpm, piano + pad, menor -> maior no final
def make_music():
    bpm = 66; beat = 60 / bpm; bar = beat * 4; bars = int(np.ceil(DUR / bar)) + 1
    bl = int(SR * bar); n = bl * bars; mix = np.zeros(n + 3 * SR)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    minor = [(38, [62, 65, 69, 72]), (34, [62, 65, 70, 74]), (31, [62, 67, 70, 74]), (33, [61, 64, 69, 73])]   # Dm7, Bbmaj7/D, Gm7, A7
    minor2 = [(38, [62, 65, 69, 72]), (31, [62, 67, 70, 74]), (34, [62, 65, 70, 74]), (36, [60, 64, 67, 71])]
    major = [(41, [60, 65, 69, 72]), (36, [60, 64, 67, 74]), (34, [62, 65, 70, 74]), (43, [62, 67, 70, 74])]    # F, Cadd9, Bbmaj7, Gm7 -> esperanca
    hope = [(41, [60, 65, 69, 72]), (36, [60, 64, 67, 72]), (34, [62, 65, 69, 74]), (41, [60, 65, 69, 76])]
    def piano(i, m, v):
        mm = int(3.2 * SR); tt = np.arange(mm) / SR; f = hz(m)
        s = (np.sin(2 * np.pi * f * tt) + .45 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt * 3) + .2 * np.sin(2 * np.pi * 3 * f * tt) * np.exp(-tt * 5) + .08 * np.sin(2 * np.pi * 4.01 * f * tt) * np.exp(-tt * 8))
        s *= np.exp(-tt * (1.3 + m / 60)) * np.minimum(1, tt / .004) * v
        mix[i:i + mm] += s
    for b in range(bars):
        tb = b * bar
        prog = hope if tb >= 118 else major if tb >= 109 else minor if (b % 2 == 0 or tb < 60) else minor2
        if tb >= 109: prog = hope if tb >= 116 else major
        bass, ch = prog[b % 4]; s0 = b * bl; seg = np.arange(bl + SR) / SR
        env = np.minimum(1, seg / 1.2) * np.clip((bar + .8 - seg) / 1.6, 0, 1)
        pad = sum(np.sin(2 * np.pi * hz(m - 12) * (1 + d) * seg) for m in ch for d in (-.004, .004))
        pad += .5 * sum(np.sin(2 * np.pi * hz(m) * (1 + d) * seg) * (.5 + .5 * np.sin(.4 * seg)) for m in ch[:2] for d in (-.003, .003))
        pw = .02 if tb < 20 else .026
        mix[s0:s0 + bl + SR] += pw * pad * env
        piano(s0, bass, .12)                                   # nota grave a cada compasso
        arp = [0, 1, 2, 3, 2, 1, 2, 3] if tb < 109 else [0, 1, 2, 3, 3, 2, 1, 2]
        for k, ix in enumerate(arp):
            if rng.random() < .12 and tb < 109: continue
            vel = .05 * (1 if k % 4 == 0 else .75) * (1.25 if tb >= 109 else 1)
            piano(s0 + int(k * beat / 2 * SR), ch[ix] + (12 if k >= 4 and tb >= 109 else 0), vel)
        if tb >= 116:                                           # sinos agudos de esperanca
            piano(s0 + int(2 * beat * SR), ch[3] + 24, .025)
    mix = mix[:N]; mix /= np.max(np.abs(mix)) * 1.1
    mix *= interp([(0, 0), (1.5, .8), (20, 1), (DUR - 4, 1), (DUR - .1, 0)])
    return np.stack([mix, np.roll(mix, 130)], 1)


# ---------------------------------------------------------------- util
def write(path, st):
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def read(path):
    with wave.open(str(path)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()) / 32768.0


def sh(cmd):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if r.returncode: sys.exit("falhou: " + " ".join(map(str, cmd))[:240] + "\n" + r.stderr[-1500:])
    return r.stderr


def lufs(path):
    e = sh(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"])
    t = e[e.rindex("Summary:"):]
    return (float(re.search(r"I:\s+(-?[\d.]+) LUFS", t).group(1)), float(re.search(r"LRA:\s+([\d.]+)", t).group(1)),
            float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", t).group(1)))


def measure(path, i=-14):
    e = sh(["ffmpeg", "-hide_banner", "-i", path, "-af", f"loudnorm=I={i}:TP=-2:LRA=11:print_format=json", "-f", "null", "-"])
    return json.loads(e[e.rindex("{"):e.rindex("}") + 1])


def ln(i, tp, m):
    return (f"loudnorm=I={i}:TP={tp}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def rms_db(x):
    return 10 * np.log10(np.mean(x ** 2) + 1e-12)


def band_rms(x, a=300, b=3400):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < a) | (f > b)] = 0
    return np.sqrt(np.mean(np.fft.irfft(X, len(x)) ** 2) + 1e-14)


if __name__ == "__main__":
    amb, E = make_ambient()
    sfx, used = make_sfx()
    write(OUT / "musica.wav", make_music())
    print("trilhas sintetizadas")
    vin = ROOT / "mil" / "voz" / "voz_completa.mp3"
    m = measure(vin, -16)
    sh(["ffmpeg", "-y", "-i", vin, "-af", ln(-16, -2, m) + f",aresample={SR},pan=stereo|c0=c0|c1=c0,apad=whole_dur={DUR},atrim=0:{DUR}", OUT / "voz_n.wav"])
    vv = np.pad(read(OUT / "voz_n.wav")[:, 0], (0, N))[:N]; fr20 = SR // 50
    e20 = np.sqrt(np.convolve(vv ** 2, np.ones(fr20) / fr20, "same"))
    msk = (e20 > 0.0015).astype(float)
    cs = np.cumsum(np.pad(msk, (0, 0))); L = int(.30 * SR); h = L // 2           # dilata +-150 ms (antecipa e segura)
    pad = np.concatenate([np.zeros(h + 1), cs, np.full(h, cs[-1])]); msk = ((pad[L + 1:L + 1 + len(cs)] - pad[:len(cs)]) > 0).astype(float)
    msk = np.convolve(msk, np.hanning(int(.05 * SR)) / np.hanning(int(.05 * SR)).sum(), "same")
    DUCK_SFX_DB = 40.0
    sfx = sfx * (10 ** (-DUCK_SFX_DB / 20 * msk))[:, None]
    write(OUT / "sfx.wav", sfx)
    amb = amb * (10 ** (-18.0 / 20 * msk))[:, None]                           # ambiente: -8 dB antecipado + sidechain
    write(OUT / "ambiente.wav", amb)
    side = "sidechaincompress=threshold=0.008:ratio=10:attack=20:release=500:makeup=1"
    sider = "sidechaincompress=threshold=0.008:ratio=6:attack=15:release=350:makeup=1"
    sidef = "sidechaincompress=threshold=0.02:ratio=3.5:attack=10:release=250:makeup=1"
    AMB_G, SFX_G, MUS_G = 0.24, 0.5, 0.32
    fc = (f"[0:a]asplit=3[vo][key][key2];[1:a]volume={MUS_G},afade=t=in:d=0.8[mus];[mus][key]{side}[duck];"
          f"[2:a]volume={AMB_G}[r0];[r0][key2]{sider}[amb];[3:a]volume={SFX_G}[sfx];"
          f"[duck][amb][sfx]amix=inputs=3:duration=longest:normalize=0,atrim=0:{DUR},apad=whole_dur={DUR},asplit=2[bed][bed2];"
          f"[vo][bed]amix=inputs=2:duration=longest:normalize=0,atrim=0:{DUR},apad=whole_dur={DUR}[mix]")
    sh(["ffmpeg", "-y", "-i", OUT / "voz_n.wav", "-i", OUT / "musica.wav", "-i", OUT / "ambiente.wav", "-i", OUT / "sfx.wav",
        "-filter_complex", fc + ";[bed2]anull[bedo]", "-map", "[mix]", "-ac", "2", "-ar", SR, OUT / "mix.wav", "-map", "[bedo]", "-ac", "2", "-ar", SR, OUT / "_bed.wav"])
    sh(["ffmpeg", "-y", "-i", OUT / "voz_n.wav", "-i", OUT / "musica.wav", "-filter_complex",
        f"[0:a]anull[key];[1:a]volume={MUS_G}[mus];[mus][key]{side}[d]", "-map", "[d]", "-ac", "2", "-ar", SR, OUT / "musica_duck.wav"])
    v = read(OUT / "voz_n.wav")[:, 0]; mu = read(OUT / "musica.wav") * MUS_G; md = read(OUT / "musica_duck.wav")
    k = min(len(v), len(mu), len(md)); fr = SR // 30
    nf = k // fr; env = np.array([np.sqrt(np.mean(v[i * fr:(i + 1) * fr] ** 2)) for i in range(nf)])
    sp = env > 0.02
    red = np.array([rms_db(mu[i * fr:(i + 1) * fr]) - rms_db(md[i * fr:(i + 1) * fr]) for i in range(nf)])
    red_sp = float(np.mean(red[sp])); red_all = float(np.mean(red))
    # relacao voz/resto na banda 300-3400 Hz (janelas de 0,25 s com fala), antes do bus/loudnorm (ganho comum)
    bed = read(OUT / "_bed.wav").mean(1); wl = SR // 10; ratios = []; wt = []        # janelas de 0,1 s com fala efetiva
    nw = (min(len(v), len(bed)) - wl) // wl
    bvs = np.array([band_rms(v[i * wl:(i + 1) * wl]) for i in range(nw)])
    gate = 0.03                                           # fala efetiva: banda 300-3400 da voz >= 0,03 (~ -30 dBFS); exclui caudas/pausas
    for i in range(nw):
        if bvs[i] < gate: continue
        ratios.append(20 * np.log10(bvs[i] / band_rms(bed[i * wl:(i + 1) * wl]))); wt.append(round(i * wl / SR, 2))
    ratios = np.array(ratios)
    vr = dict(mediana_db=float(np.median(ratios)), p5_db=float(np.percentile(ratios, 5)), minimo_db=float(ratios.min()), janelas=len(ratios), piores=[(wt[j], round(float(ratios[j]), 1)) for j in np.argsort(ratios)[:5]])
    print("voz/resto 300-3400:", vr)
    rep = []; done = False
    for thr, ratio in ((0.18, 2.0), (0.14, 2.5), (0.1, 3.0)):
        sh(["ffmpeg", "-y", "-i", OUT / "mix.wav", "-af", f"acompressor=threshold={thr}:ratio={ratio}:attack=5:release=120:makeup=1", OUT / "_bus.wav"])
        m2 = measure(OUT / "_bus.wav", -14)
        for tp, lim in ((-2.4, 0.708), (-3.0, 0.65), (-3.0, 0.6), (-3.0, 0.55)):
            sh(["ffmpeg", "-y", "-i", OUT / "_bus.wav", "-af", ln(-14, tp, m2) + f",alimiter=limit={lim}:level=false:attack=3:release=50,aresample={SR},apad=whole_dur={DUR},atrim=0:{DUR}", "-ac", "2", OUT / "final.wav"])
            sh(["ffmpeg", "-y", "-i", OUT / "final.wav", "-c:a", "aac", "-b:a", "192k", OUT / "_t.m4a"])
            Ia, LRAa, TPa = lufs(OUT / "_t.m4a")
            ok = abs(Ia + 14) <= 1 and TPa <= -1.8
            rep.append(dict(comp_thr=thr, comp_ratio=ratio, folga_tp=tp, limit=lim, lufs_aac=Ia, lra_aac=LRAa, pico_aac_dbtp=TPa, ok=ok))
            if ok: done = True; break
        if done: break
    if not done: sys.exit("nenhuma combinacao atingiu o criterio: " + json.dumps(rep))
    If, LRAf, TPf = lufs(OUT / "final.wav")
    dur_final = len(read(OUT / "final.wav")) / SR
    scen = []
    for sc in SCN:
        a, b = int(sc["t0"] * SR), int(sc["t1"] * SR)
        scen.append(dict(id=sc["id"], t0=sc["t0"], t1=sc["t1"], chuva=cval(sc, "chuva"),
                         rms_db_ambiente=float(rms_db(amb[a:b]))))
    json.dump(dict(tentativas=rep, final_wav=dict(lufs=If, lra=LRAf, pico_amostra_db=TPf, dur=dur_final),
                   ducking=dict(media_db_na_fala=red_sp, media_db_total=red_all, frac_quadros_fala=float(sp.mean())),
                   voz_sobre_resto_300_3400=vr, voz_antes=m, cenas=scen, cues=[dict(tipo=u, t=round(t, 3)) for u, t in used]),
              open(OUT / "report.json", "w"), indent=1, ensure_ascii=False)
    for r in rep: print(r)
    print(f"final.wav: {If:.1f} LUFS LRA {LRAf:.1f} dur {dur_final:.3f}s | ducking {red_sp:.1f} dB na fala")

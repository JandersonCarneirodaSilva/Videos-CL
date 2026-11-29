#!/usr/bin/env python3
"""Sonoplastia de "E se todo mundo pulasse ao mesmo tempo?": ambiente espaco/cidade, murmurio da multidao,
sfx pulo/thump/pop/whoosh/sino, musica leve ~100 bpm com ducking, mixagem -14 LUFS. Tudo sintetizado (numpy). Rodar da raiz:
    python3 pulo/audio/audio_mix.py
Saidas em pulo/audio/: final.wav, report.json, trilhas intermediarias (*.wav)."""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "pulo" / "audio"
TL = json.loads((ROOT / "pulo" / "timeline.json").read_text())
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


# ---------------------------------------------------------------- ambiente
SPACE = {"hook", "realidade", "cancelam"}


def make_ambient():
    esc = step_env("escala", 0.9); mult = step_env("multidao", 0.9)
    space = interp([(0, 0)] + [p for s in SCN for p in ((s["t0"] + .45, 1.0 if s["id"] in SPACE else 0.0), (s["t1"] - .45, 1.0 if s["id"] in SPACE else 0.0))] + [(DUR, 0)])
    city = 1 - space
    # espaco: drone grave suave + brilho lento (quintas)
    drone = sum(np.sin(2 * np.pi * f * t_ax + .5 * np.sin(2 * np.pi * (.07 + .01 * k) * t_ax)) * a for k, (f, a) in enumerate([(65.4, .5), (98.0, .3), (130.8, .22), (196.2, .1)]))
    shim = lp(hp(rng.normal(size=N), 1500), 5000) * 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * .11 * t_ax)) ** 2
    spc = (drone * .09 + shim * .05) * space
    # cidade: ar suave + rumor distante + passaros/ponto de vento
    air = lp(rng.normal(size=N), 500) * 4 * (0.7 + 0.3 * np.sin(2 * np.pi * .13 * t_ax))
    hiss = bp(rng.normal(size=N), 1500, 4000) * .35 * (0.6 + .4 * np.sin(2 * np.pi * .17 * t_ax + 1))
    cty = (air * .30 + hiss * .10) * city
    # murmurio de multidao (cena juntar e depois): vozes sem palavras, sopros formantes em 200-1200 Hz
    murm = np.zeros(N)
    for fc, w in ((350, 1.0), (700, .8), (1100, .5)):
        murm += bp(rng.normal(size=N), fc * .7, fc * 1.4) * w * (0.6 + 0.4 * np.sin(2 * np.pi * (.5 + fc / 2500) * t_ax + fc)) ** 2
    murm *= 3.0 * mult ** 1.3 * (0.8 + 0.2 * np.sin(2 * np.pi * .9 * t_ax))
    # "pontinho" do atomo: tom agudo fino que sobe com a escala (>2.2) + pings espacados
    at = np.clip((esc - 2.2) / 1.8, 0, 1) * ((t_ax > 37.9) & (t_ax < 48))
    tone = np.sin(2 * np.pi * np.cumsum(2600 + 1400 * at) / SR) * (0.6 + .4 * np.sin(2 * np.pi * 5 * t_ax))
    tone = tone * at ** 1.5 * .05
    sig = spc + cty + murm * .5 + tone
    for tt in np.arange(38.5, 47, .6):      # pings de "zoom" que ficam mais agudos
        k = np.arange(int(.12 * SR)) / SR; fr = 1800 + 2200 * np.clip((tt - 38) / 8, 0, 1)
        put(sig, tt, np.sin(2 * np.pi * fr * k) * np.exp(-k * 35) * .035)
    sig = sig / (np.percentile(np.abs(sig), 99.5) + 1e-9) * 0.5
    return np.stack([sig, np.roll(sig, 85) * .97], 1), esc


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


def crack(dur=.35):
    n = int(dur * SR); t = np.arange(n) / SR
    return bp(rng.normal(size=n), 1200, 5000) * np.exp(-t * 28) * 2.2 + lp(rng.normal(size=n), 400) * np.exp(-t * 12) * 2.5


def rumble_thunder(dur=3.6):
    n = int(dur * SR); t = np.arange(n) / SR
    x = lp(rng.normal(size=n), 110) * 22
    roll = 0.55 + 0.45 * np.sin(2 * np.pi * 1.7 * t + 1.2 * np.sin(2 * np.pi * .6 * t)) ** 2
    env = np.minimum(1, t / .12) * np.exp(-t * 1.05)
    sub = np.sin(2 * np.pi * np.cumsum(48 * np.exp(-t * .6) + 24) / SR) * np.exp(-t * 1.4) * .6
    return (x * roll + sub) * env


def jump_fx(t):                      # impulso: whoosh ascendente + 'boing' curto em t
    n = int(.55 * SR); u = np.linspace(0, 1, n); k = np.arange(n) / SR
    ns = bp(rng.normal(size=n), 300, 6000) * 5 * (u ** 1.8) * np.sin(np.pi * np.minimum(1, u * .98 + .02) / 2) ** 2
    sw = np.sin(2 * np.pi * np.cumsum(180 + 900 * u ** 2) / SR) * u ** 2 * .35
    ris = (ns * .35 + sw) * np.minimum(1, (1 - u) * 12 + .0)
    m = int(.5 * SR); kk = np.arange(m) / SR
    boing = np.sin(2 * np.pi * np.cumsum(260 + 420 * np.exp(-kk * 12) * (1 + .8 * np.sin(2 * np.pi * 14 * kk)) ) / SR) * np.exp(-kk * 8) * .75
    boing += .3 * np.sin(2 * np.pi * np.cumsum(520 + 840 * np.exp(-kk * 12)) / SR) * np.exp(-kk * 11)
    return ris, boing


def thump_fx():                      # multidao pousando: sub + corpo + poeira
    n = int(2.0 * SR); k = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-k * 3) + 30) / SR) * np.exp(-k * 2.6) * 1.1
    body = lp(rng.normal(size=n), 260) * 14 * np.exp(-k * 7) * np.minimum(1, k / .004)
    thud = np.sin(2 * np.pi * 110 * k) * np.exp(-k * 22) * .6
    dust = bp(rng.normal(size=n), 400, 3500) * 3.5 * np.exp(-k * 2.2) * np.minimum(1, k / .08)
    steps = np.zeros(n)
    for tt in rng.uniform(0, .25, 40):          # pezinhos chegando em ondas
        m = int(.03 * SR); kk = np.arange(m) / SR
        put(steps, tt, lp(rng.normal(size=m), 600) * np.exp(-kk * 120) * 6, rng.uniform(.3, 1))
    return sub * .9 + body * .6 + thud + dust * .3 + steps * .15


def make_sfx():
    tr = np.zeros(N); used = []
    for c in CUES:
        t, tp = c["t"], c["tipo"]
        if tp == "sfx":
            nm = c["nome"]
            if nm == "whoosh": put(tr, t - .08, whoosh(.5, up=len(used) % 2 == 0), .22); used.append(("whoosh", t))
            elif nm == "pop": put(tr, t, pop(620 + 60 * (len(used) % 3)), .55); used.append(("pop", t))
            elif nm == "pulo":
                ris, bo = jump_fx(t); put(tr, t - .45, ris, .8); put(tr, t, bo, .7); used.append(("pulo (impulso ascendente + boing)", t))
            elif nm == "thump": put(tr, t, thump_fx(), .9); used.append(("thump (sub + poeira + passos)", t))
            elif nm == "sino": put(tr, t, bell(1175, 1.8), .5); put(tr, t + .22, bell(1568, 1.4), .3); used.append(("sino", t))
    for tz in TL.get("transicoes", []):
        if not any(c["tipo"] == "sfx" and c["nome"] == "whoosh" and abs(c["t"] - tz["t"]) < .8 for c in CUES):
            put(tr, tz["t"] - .2, whoosh(.5), .22); used.append(("whoosh (transicao)", tz["t"]))
    for c in CUES:
        if c["tipo"] in ("adesivo", "numero_grande") and not any(abs(c2["t"] - c["t"]) < .05 and c2["tipo"] == "sfx" for c2 in CUES):
            put(tr, c["t"], pop(700, .07), .3); used.append(("pop leve (" + c["tipo"] + ")", c["t"]))
    return np.stack([tr, np.roll(tr, 90)], 1), sorted(used, key=lambda x: x[1])


# ---------------------------------------------------------------- musica (C-Am-F-G, 100 bpm, leve e curiosa)
def make_music():
    bpm = 100; beat = 60 / bpm; bar = beat * 4; bars = int(np.ceil(DUR / bar)) + 1
    bl = int(SR * bar); n = bl * bars; mix = np.zeros(n + SR)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = [(36, [64, 67, 71, 74]), (33, [64, 67, 72, 76]), (41, [65, 69, 72, 76]), (43, [62, 67, 71, 74])]
    mel = [[0, 2, 3, 1, 2, 3, 2, 0], [1, 0, 2, 3, 1, 2, 0, 1]]
    for b in range(bars):
        bass, ch = prog[b % 4]; s0 = b * bl; seg = np.arange(bl) / SR
        env = np.minimum(1, seg / .5) * np.minimum(1, (bar - seg) / .5)
        pad = sum(np.sin(2 * np.pi * hz(m - 12) * (1 + d) * seg) for m in ch for d in (-.003, .003))
        mix[s0:s0 + bl] += .03 * pad * env
        for k in (0, 1.5, 2, 3.5):                          # baixo saltitante (pizzicato)
            i = s0 + int(k * beat * SR); m = int(.35 * SR); tt = np.arange(m) / SR
            mix[i:i + m] += .2 * np.sin(2 * np.pi * hz(bass + (12 if k == 3.5 else 0)) * tt) * np.exp(-tt * 9) * np.minimum(1, tt / .005)
        for k in range(8):                                  # marimba: pluck curioso, oitava aguda
            if (b % 4 == 3 and k > 5) or rng.random() < .15: continue
            nt = ch[mel[b % 2][k] % 4] + 12
            i = s0 + int(k * beat / 2 * SR); m = int(.5 * SR); tt = np.arange(m) / SR
            mix[i:i + m] += .07 * (np.sin(2 * np.pi * hz(nt) * tt) + .25 * np.sin(2 * np.pi * 4 * hz(nt) * tt) * np.exp(-tt * 20)) * np.exp(-tt * 9) * (.6 + .4 * (k % 2 == 0))
        for k in range(8):                                  # shaker suave
            i = s0 + int((k * beat / 2 + (beat / 4 if k % 2 else 0) * 0) * SR); m = int(.04 * SR)
            mix[i:i + m] += hp(rng.normal(size=m), 5000) * np.exp(-np.arange(m) / (.01 * SR)) * (.035 if k % 2 else .02)
    mix = mix[:N]
    mix /= np.max(np.abs(mix)) * 1.1
    mix *= interp([(0, 0), (.8, 1), (DUR - 3.0, 1), (DUR - .1, 0)])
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
    amb, esc = make_ambient()
    sfx, used = make_sfx()
    write(OUT / "musica.wav", make_music())
    print("trilhas sintetizadas")
    vin = ROOT / "pulo" / "voz" / "voz_completa.mp3"
    m = measure(vin, -16)
    sh(["ffmpeg", "-y", "-i", vin, "-af", ln(-16, -2, m) + f",aresample={SR},pan=stereo|c0=c0|c1=c0,apad=whole_dur={DUR},atrim=0:{DUR}", OUT / "voz_n.wav"])
    vv = np.pad(read(OUT / "voz_n.wav")[:, 0], (0, N))[:N]; fr20 = SR // 50
    e20 = np.sqrt(np.convolve(vv ** 2, np.ones(fr20) / fr20, "same"))
    msk = (e20 > 0.004).astype(float)
    msk = np.maximum(msk, np.roll(msk, -int(.06 * SR)))                       # antecipa 60 ms (lookahead)
    msk = np.convolve(msk, np.hanning(int(.05 * SR)) / np.hanning(int(.05 * SR)).sum(), "same")
    DUCK_SFX_DB = 20.0
    sfx = sfx * (10 ** (-DUCK_SFX_DB / 20 * msk))[:, None]
    write(OUT / "sfx.wav", sfx)
    amb = amb * (10 ** (-8.0 / 20 * msk))[:, None]                           # ambiente: -8 dB antecipado + sidechain
    write(OUT / "ambiente.wav", amb)
    side = "sidechaincompress=threshold=0.02:ratio=9:attack=20:release=500:makeup=1"
    sider = "sidechaincompress=threshold=0.02:ratio=5:attack=15:release=350:makeup=1"
    sidef = "sidechaincompress=threshold=0.02:ratio=3.5:attack=10:release=250:makeup=1"
    AMB_G, SFX_G, MUS_G = 0.30, 0.55, 0.45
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
        scen.append(dict(id=sc["id"], t0=sc["t0"], t1=sc["t1"], escala=cval(sc, "escala"), multidao=cval(sc, "multidao"),
                         rms_db_ambiente=float(rms_db(amb[a:b]))))
    json.dump(dict(tentativas=rep, final_wav=dict(lufs=If, lra=LRAf, pico_amostra_db=TPf, dur=dur_final),
                   ducking=dict(media_db_na_fala=red_sp, media_db_total=red_all, frac_quadros_fala=float(sp.mean())),
                   voz_sobre_resto_300_3400=vr, voz_antes=m, cenas=scen, cues=[dict(tipo=u, t=round(t, 3)) for u, t in used]),
              open(OUT / "report.json", "w"), indent=1, ensure_ascii=False)
    for r in rep: print(r)
    print(f"final.wav: {If:.1f} LUFS LRA {LRAf:.1f} dur {dur_final:.3f}s | ducking {red_sp:.1f} dB na fala")

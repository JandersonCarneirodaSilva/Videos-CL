#!/usr/bin/env python3
"""Sonoplastia de "E se chovesse por um ano?": chuva guiada por clima.chuva, trovoes, whoosh, pop, sino,
musica melancolica com ducking, mixagem -14 LUFS. Tudo sintetizado (numpy). Rodar da raiz:
    python3 chuva/audio/audio_mix.py
Saidas em chuva/audio/: final.wav, report.json, trilhas intermediarias (*.wav)."""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "chuva" / "audio"
TL = json.loads((ROOT / "chuva" / "timeline.json").read_text())
DUR = TL["duracao"]
N = int(round(SR * DUR))
rng = np.random.default_rng(2024)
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


def step_env(key, ramp=0.7):        # valor por cena com rampas suaves centradas nas fronteiras
    pts = []
    for k, s in enumerate(SCN):
        v = s["clima"][key] if key != "agua_m" else s["clima"]["agua_m"]
        pts += [(s["t0"] + (ramp / 2 if k else 0), v), (s["t1"] - (ramp / 2 if k < len(SCN) - 1 else 0), v)]
    pts = [(0, pts[0][1])] + pts + [(DUR, pts[-1][1])]
    return interp(pts)


# ---------------------------------------------------------------- chuva
def make_rain():
    I = step_env("chuva", 0.9)
    W = step_env("agua_m", 1.2) / 4.0
    studio = 1 - np.clip(I * 4, 0, 1)                      # clima 0 -> ambiente de estudio
    n1 = rng.normal(size=N); n2 = rng.normal(size=N)
    hiss = hp(n1, 3500) * 0.9                              # chuvisco agudo
    sheet = bp(n2, 900, 2800) * 1.6                        # corpo medio da chuva
    rumble = lp(rng.normal(size=N), 160) * 14              # rumor grave
    tremor = 0.85 + 0.15 * np.sin(2 * np.pi * (0.7 * t_ax + 0.3 * np.sin(0.4 * t_ax)))
    base = hiss * I ** 1.0 * 0.55 + sheet * I ** 1.3 * 0.55 + rumble * I ** 1.8 * 0.6 * tremor
    # gotas: ticks agudos com densidade proporcional a I
    drops = np.zeros(N)
    for sc in SCN:
        rate = 5 + 55 * sc["clima"]["chuva"] ** 1.2
        if sc["clima"]["chuva"] <= 0: continue
        for tt in rng.uniform(sc["t0"], sc["t1"], int(rate * (sc["t1"] - sc["t0"]))):
            m = int(rng.uniform(.012, .03) * SR); k = np.arange(m) / SR
            f = rng.uniform(1800, 5200)
            put(drops, tt, np.sin(2 * np.pi * f * k * (1 + .3 * np.exp(-k * 200))) * np.exp(-k * rng.uniform(150, 350)), rng.uniform(.15, .5))
    # ondas de enchente: onda lenta de agua corrente (cresce com agua_m)
    flood = bp(rng.normal(size=N), 80, 700) * 10 * W ** 0.9 * (0.6 + 0.4 * np.sin(2 * np.pi * (0.18 * t_ax + .3 * np.sin(.23 * t_ax))))
    # estudio/espaco: zumbido grave + ar suave com pequenos "sopros"
    air = lp(rng.normal(size=N), 400) * 5 * (0.7 + 0.3 * np.sin(2 * np.pi * .09 * t_ax))
    hum = (np.sin(2 * np.pi * 55 * t_ax) + .5 * np.sin(2 * np.pi * 110.5 * t_ax) + .25 * np.sin(2 * np.pi * 165 * t_ax)) * .05
    room = (air * .35 + hum) * studio
    sig = base + drops * I + flood * 0.7 + room
    sig = sig / (np.percentile(np.abs(sig), 99.5) + 1e-9) * 0.5
    L = sig; R = np.roll(sig, 85) * 0.97 + np.roll(drops * I, 300) * .1
    return np.stack([L, R], 1), I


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


def make_sfx():
    tr = np.zeros(N); used = []
    thunder_ts = [c["t"] for c in CUES if c["tipo"] == "sfx" and c["nome"] == "trovao"]
    for c in CUES:
        t, tp = c["t"], c["tipo"]
        if tp == "relampago":                       # flash: estalo; trovao ~0.5 s depois se nao houver cue
            put(tr, t, crack(.25), 0.5); used.append(("relampago (estalo do flash)", t))
            if not any(abs(tt - t) < 0.9 for tt in thunder_ts):
                put(tr, t + .5, rumble_thunder(3.4), .8); used.append(("trovao grave (flash+0,5 s)", t + .5))
        elif tp == "sfx":
            nm = c["nome"]
            if nm == "trovao":
                put(tr, t, crack(.35), 0.8); put(tr, t + .04, rumble_thunder(), 0.9); used.append(("trovao (estalo+grave)", t))
            elif nm == "whoosh": put(tr, t - .2, whoosh(.5, up=len(used) % 2 == 0), .5); used.append(("whoosh", t))
            elif nm == "pop": put(tr, t, pop(620 + 60 * (len(used) % 3)), .55); used.append(("pop", t))
            elif nm == "gota": put(tr, t, drip(), .5); put(tr, t + .17, drip(1800, .2), .25); used.append(("gota", t))
            elif nm == "sino": put(tr, t, bell(1175 if t < 45 else 880, 1.8), .5); put(tr, t + .22, bell(1568 if t < 45 else 1318, 1.4), .3); used.append(("sino", t))
    for tz in TL.get("transicoes", []):
        if not any(c["tipo"] == "sfx" and c["nome"] == "whoosh" and abs(c["t"] + .0 - tz["t"]) < .8 for c in CUES):
            put(tr, tz["t"] - .2, whoosh(.5), .5); used.append(("whoosh (transicao)", tz["t"]))
    # estalo de pop tambem em adesivos/numeros sem sfx proprio
    for c in CUES:
        if c["tipo"] in ("adesivo", "numero_grande") and not any(abs(c2["t"] - c["t"]) < .05 and c2["tipo"] == "sfx" for c2 in CUES):
            put(tr, c["t"], pop(700, .07), .3); used.append(("pop leve (" + c["tipo"] + ")", c["t"]))
    return np.stack([tr, np.roll(tr, 90)], 1), sorted(used, key=lambda x: x[1])


# ---------------------------------------------------------------- musica (Dm-Bb-Gm-A, 72 bpm, melancolica)
def make_music():
    bpm = 72; beat = 60 / bpm; bar = beat * 4; bars = int(np.ceil(DUR / bar)) + 1
    bl = int(SR * bar); n = bl * bars; mix = np.zeros(n)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = [(38, [62, 65, 69, 72]), (34, [58, 62, 65, 69]), (43, [58, 62, 67, 70]), (33, [61, 64, 67, 69])]
    for b in range(bars):
        bass, ch = prog[b % 4]; s0 = b * bl; seg = np.arange(bl) / SR
        env = np.minimum(1, seg / .9) * np.minimum(1, (bar - seg) / .9)
        pad = sum(np.sin(2 * np.pi * hz(m - 12) * (1 + d) * seg + .4 * np.sin(2 * np.pi * .15 * seg)) for m in ch for d in (-.004, .004))
        mix[s0:s0 + bl] += .045 * pad * env
        mix[s0:s0 + bl] += .24 * np.sin(2 * np.pi * hz(bass) * seg) * np.exp(-seg * .7) * np.minimum(1, seg / .03)
        for k in range(8):                                  # arpejo suave em colcheias (cai como gotas)
            nt = [ch[0], ch[2], ch[1], ch[3], ch[2], ch[1], ch[3], ch[2]][k] + 12
            i = s0 + int(k * beat / 2 * SR); m = min(n - i, int(1.0 * SR)); tt = np.arange(m) / SR
            mix[i:i + m] += .05 * (np.sin(2 * np.pi * hz(nt) * tt) + .3 * np.sin(2 * np.pi * 2 * hz(nt) * tt)) * np.exp(-tt * 4.5) * (0.6 + .4 * (k % 2 == 0))
        for k in (0, 2):                                    # pulso leve (bumbo macio) nos tempos 1 e 3
            i = s0 + int(k * beat * SR); m = int(.25 * SR); tt = np.arange(m) / SR
            mix[i:i + m] += .16 * np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 25) + 42) / SR) * np.exp(-tt * 12)
        for k in range(8):                                  # chiado de "chuva" ritmado
            i = s0 + int((k * beat / 2 + beat / 4 * 0) * SR); m = int(.05 * SR)
            mix[i:i + m] += hp(rng.normal(size=m), 6000) * np.exp(-np.arange(m) / (.012 * SR)) * .03
    mix = mix[:N]
    mix /= np.max(np.abs(mix)) * 1.1
    mix *= interp([(0, 0), (1.0, 1), (DUR - 3.0, 1), (DUR - .1, 0)])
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


if __name__ == "__main__":
    rain, I = make_rain(); write(OUT / "chuva.wav", rain)
    sfx, used = make_sfx(); write(OUT / "sfx.wav", sfx)
    write(OUT / "musica.wav", make_music())
    print("trilhas sintetizadas")
    vin = ROOT / "chuva" / "voz" / "voz_completa.mp3"
    m = measure(vin, -16)
    sh(["ffmpeg", "-y", "-i", vin, "-af", ln(-16, -2, m) + f",aresample={SR},pan=stereo|c0=c0|c1=c0,apad=whole_dur={DUR},atrim=0:{DUR}", OUT / "voz_n.wav"])
    side = "sidechaincompress=threshold=0.02:ratio=9:attack=20:release=500:makeup=1"
    sider = "sidechaincompress=threshold=0.02:ratio=5:attack=15:release=350:makeup=1"
    sidef = "sidechaincompress=threshold=0.02:ratio=3.5:attack=10:release=250:makeup=1"
    fc = (f"[0:a]asplit=4[vo][key][key2][key3];[1:a]volume=0.5,afade=t=in:d=0.8[mus];[mus][key]{side}[duck];"
          f"[2:a]volume=0.30[r0];[r0][key2]{sider}[rain];[3:a]volume=0.7[s0];[s0][key3]{sidef}[sfx];"
          f"[vo][duck][rain][sfx]amix=inputs=4:duration=longest:normalize=0,atrim=0:{DUR},apad=whole_dur={DUR}[mix]")
    sh(["ffmpeg", "-y", "-i", OUT / "voz_n.wav", "-i", OUT / "musica.wav", "-i", OUT / "chuva.wav", "-i", OUT / "sfx.wav",
        "-filter_complex", fc, "-map", "[mix]", "-ac", "2", "-ar", SR, OUT / "mix.wav"])
    # musica isolada com ducking, para medir a reducao
    sh(["ffmpeg", "-y", "-i", OUT / "voz_n.wav", "-i", OUT / "musica.wav", "-filter_complex",
        f"[0:a]anull[key];[1:a]volume=0.5[mus];[mus][key]{side}[d]", "-map", "[d]", "-ac", "2", "-ar", SR, OUT / "musica_duck.wav"])
    v = read(OUT / "voz_n.wav")[:, 0]; mu = read(OUT / "musica.wav") * 0.5; md = read(OUT / "musica_duck.wav")
    k = min(len(v), len(mu), len(md)); fr = SR // 30
    nf = k // fr; env = np.array([np.sqrt(np.mean(v[i * fr:(i + 1) * fr] ** 2)) for i in range(nf)])
    sp = env > 0.02                                    # quadros com fala
    red = [rms_db(mu[i * fr:(i + 1) * fr]) - rms_db(md[i * fr:(i + 1) * fr]) for i in range(nf)]
    red = np.array(red); red_sp = float(np.mean(red[sp])); red_all = float(np.mean(red))
    rep = []; done = False
    for thr, ratio in ((0.18, 2.0), (0.14, 2.5), (0.1, 3.0)):         # compressor de barramento leve -> pesado
        sh(["ffmpeg", "-y", "-i", OUT / "mix.wav", "-af", f"acompressor=threshold={thr}:ratio={ratio}:attack=5:release=120:makeup=1", OUT / "_bus.wav"])
        m2 = measure(OUT / "_bus.wav", -14)
        for tp, lim in ((-2.4, 0.708), (-3.0, 0.65), (-3.0, 0.6), (-3.0, 0.55)):   # folga escolhida por medicao no AAC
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
        scen.append(dict(id=sc["id"], t0=sc["t0"], t1=sc["t1"], chuva=sc["clima"]["chuva"], agua_m=sc["clima"]["agua_m"],
                         rms_db_camada_chuva=float(rms_db(rain[a:b]))))
    json.dump(dict(tentativas=rep, final_wav=dict(lufs=If, lra=LRAf, pico_amostra_db=TPf, dur=dur_final),
                   ducking=dict(media_db_na_fala=red_sp, media_db_total=red_all, frac_quadros_fala=float(sp.mean())),
                   voz_antes=m, cenas=scen, cues=[dict(tipo=u, t=round(t, 3)) for u, t in used]),
              open(OUT / "report.json", "w"), indent=1, ensure_ascii=False)
    for r in rep: print(r)
    print(f"final.wav: {If:.1f} LUFS LRA {LRAf:.1f} dur {dur_final:.3f}s | ducking {red_sp:.1f} dB na fala")

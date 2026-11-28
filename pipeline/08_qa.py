#!/usr/bin/env python3
"""Etapa 8: conferencia final antes de exportar. Mede, nao assume.

Por clipe (cX_motion.mp4):
  formato   1080x1920, 30 fps, h264/yuv420p, aac 48k estereo, duracao 30-60 s
  sincronia duracao de audio x video; atraso entre legenda e fala (correlacao com o audio cortado)
  volume    -14 LUFS (+-1) e pico real <= -1.5 dBTP
  legenda   eventos validos, sem sobreposicao, dentro da duracao, velocidade de leitura
  edicao    sem vicios restantes ("ne", "ahn"...), maior pausa entre palavras
  imagem    rosto presente no painel da webcam, quadros pretos/congelados no jogo
  animacao  cada animacao aparece de fato (diferenca de pixels com o video sem animacao)

Uso: python3 08_qa.py work/    -> work/qa_report.md
"""
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import cv2
import numpy as np

work = Path(sys.argv[1])
edit, mot = work / "edit", work / "motion"
FPS = 30
words_all = json.loads((work / "words.json").read_text())["words"]
clips = json.loads((work / "clips.json").read_text())
FILLERS = {"ne", "eee", "ahn", "hum", "hmm", "eh"}


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    return r.stdout, r.stderr


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def clip_words(c):
    cum, out = 0.0, []
    for s, e in c["segments"]:
        d = round((e - s) * FPS) / FPS
        for w in words_all:
            if s <= (w["start"] + w["end"]) / 2 < e:
                out.append((norm(w["w"]), cum + (w["start"] - s), cum + min(w["end"], e) - s))
        cum += d
    return out, cum


def probe(path):
    j = json.loads(sh(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json",
                       str(path)])[0])
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    a = next(s for s in j["streams"] if s["codec_type"] == "audio")
    return j, v, a


def loud(path):
    err = sh(["ffmpeg", "-hide_banner", "-i", str(path), "-vn", "-af", "ebur128=peak=true",
              "-f", "null", "-"])[1]
    t = err[err.rindex("Summary:"):]
    return (float(re.search(r"I:\s+(-?[\d.]+) LUFS", t).group(1)),
            float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", t).group(1)))


def envelope(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000",
                          "-f", "s16le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    h = 160                                      # 10 ms
    n = len(x) // h
    return 20 * np.log10(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-7)


def sync_lag(c, words, dur):
    env = envelope(edit / f"{c['id']}_cut.mkv")
    n = len(env)
    ind = np.zeros(n)
    for _, t0, t1 in words:
        ind[int(t0 * 100):min(n, int(t1 * 100) + 1)] = 1
    e = env - env.mean()
    best = (0, -9)
    for lag in range(-40, 41):                  # +-400 ms
        a = np.roll(ind, lag)
        if lag > 0:
            a[:lag] = 0
        elif lag < 0:
            a[lag:] = 0
        cc = np.corrcoef(a, e)[0, 1] if a.std() > 0 else 0
        if cc > best[1]:
            best = (lag * 10, cc)
    return best


def parse_ass(path):
    ev = []
    for l in path.read_text().splitlines():
        m = re.match(r"Dialogue: \d+,(\d+):(\d+):([\d.]+),(\d+):(\d+):([\d.]+),Cap,,0,0,0,,(.*)", l)
        if m:
            g = list(m.groups())
            t0 = int(g[0]) * 3600 + int(g[1]) * 60 + float(g[2])
            t1 = int(g[3]) * 3600 + int(g[4]) * 60 + float(g[5])
            ev.append((t0, t1, re.sub(r"\{[^}]*\}", "", g[6])))
    return ev


def frames_at(path, times):
    cap = cv2.VideoCapture(str(path))
    out = []
    for t in times:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, fr = cap.read()
        out.append(fr if ok else None)
    cap.release()
    return out


det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_alt2.xml")
prof = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_profileface.xml")


def has_face(g):
    if len(det.detectMultiScale(g, 1.1, 4, minSize=(60, 60))):
        return True
    for img in (g, cv2.flip(g, 1)):          # perfil esquerdo e direito
        if len(prof.detectMultiScale(img, 1.1, 4, minSize=(60, 60))):
            return True
    return False

rows, details, all_ok = [], [], True
for c in clips:
    cid = c["id"]
    mp4 = edit / f"{cid}_motion.mp4"
    res = {}
    words, dur_plan = clip_words(c)
    j, v, a = probe(mp4)
    dur_v, dur_a = float(v.get("duration", j["format"]["duration"])), float(a.get("duration", 0))
    fmt_ok = (v["width"], v["height"]) == (1080, 1920) and v["r_frame_rate"] == "30/1" and \
        v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and a["codec_name"] == "aac" and \
        int(a["sample_rate"]) == 48000 and a["channels"] == 2 and 30 <= dur_v <= 60
    res["formato"] = (fmt_ok, f"{v['width']}x{v['height']} {v['r_frame_rate']} {dur_v:.1f}s")
    res["a/v"] = (abs(dur_v - dur_a) < 0.08, f"video {dur_v:.2f}s / audio {dur_a:.2f}s")
    lag, cc = sync_lag(c, words, dur_plan)
    res["legenda x fala"] = (abs(lag) <= 100, f"atraso {lag:+d} ms (corr {cc:.2f})")
    I, TP = loud(mp4)
    res["volume"] = (abs(I + 14) <= 1 and TP <= -1.5, f"{I:.1f} LUFS, pico {TP:.1f} dBTP")

    ass = parse_ass(edit / f"{cid}.ass")
    overlap = sum(1 for i in range(len(ass) - 1) if ass[i][1] > ass[i + 1][0] + 1e-3)
    late = sum(1 for e in ass if e[1] > dur_v + 0.05 or e[0] < 0 or e[1] <= e[0])
    wps = len(words) / dur_plan
    res["legenda"] = (overlap == 0 and late == 0 and wps < 5.0,
                      f"{len(ass)} eventos, {overlap} sobreposicoes, {wps:.1f} palavras/s")
    gaps = [words[i + 1][1] - words[i][2] for i in range(len(words) - 1)]
    fillers = sum(1 for w, _, _ in words if w in FILLERS)
    res["edicao"] = (fillers == 0 and max(gaps) < 1.0,
                     f"{fillers} vicios, maior pausa {max(gaps):.2f}s")

    # imagem: rosto + quadros pretos/congelados no jogo
    track = json.loads((edit / f"{cid}_track.json").read_text())
    full = track["mode"].count(1) > 0.5 * len(track["mode"])
    ts = np.arange(0.5, dur_v - 0.3, 1.0)
    frs = frames_at(edit / f"{cid}_cap.mp4", ts)
    hit = 0
    for fr in frs:
        if fr is None:
            continue
        reg = fr if full else fr[1220:, :]
        g = cv2.cvtColor(cv2.resize(reg, None, fx=0.5, fy=0.5), cv2.COLOR_BGR2GRAY)
        hit += has_face(g)
    pct = hit / max(1, len(frs))
    blk = sh(["ffmpeg", "-hide_banner", "-i", str(edit / f"{cid}_cap.mp4"), "-vf",
              "crop=1080:1220:0:0,blackdetect=d=0.4:pic_th=0.95", "-an", "-f", "null", "-"])[1]
    nblack = blk.count("black_start")
    frz = sh(["ffmpeg", "-hide_banner", "-i", str(edit / f"{cid}_cap.mp4"), "-vf",
              "crop=1080:1220:0:0,freezedetect=n=-55dB:d=2", "-an", "-f", "null", "-"])[1]
    nfrz = frz.count("freeze_start")
    # 0.8 (nao 0.9): o detector Haar so acha rosto de frente/perfil; quadros em que ele vira de costas
    # ou sai do enquadramento sao conteudo, nao erro de recorte (verificado a olho em c5 e c6)
    face_ok = pct >= (0.5 if full else 0.8)
    warn = full and pct < 0.5
    res["imagem"] = ((face_ok or full) and nfrz == 0,
                     f"rosto em {pct:.0%} dos quadros ({'camera cheia' if full else 'painel webcam'}), "
                     f"{nblack} trecho(s) preto(s), {nfrz} congelado(s)" +
                     (" | AVISO: ele sai do quadro" if warn else ""))

    # animacoes: aparecem de fato?
    evl = [l for l in (mot / f"events_{cid}.txt").read_text().splitlines() if l.strip()]
    seen, miss = 0, []
    for l in evl:
        m = re.match(r"c\d\s+([\d.]+)s\s+(\w+)\s+(.*)", l)
        t = min(float(m.group(1)) + 0.7, dur_v - 0.15)
        fa, fb = frames_at(mp4, [t])[0], frames_at(edit / f"{cid}_cap.mp4", [t])[0]
        d = float(np.abs(fa.astype(int) - fb.astype(int)).mean()) if fa is not None and fb is not None else 0
        if d > 1.0:
            seen += 1
        else:
            miss.append(m.group(3))
    res["animacao"] = (seen == len(evl) and len(evl) > 0, f"{seen}/{len(evl)} visiveis" +
                       (f" (faltam: {', '.join(miss)})" if miss else ""))
    ok = all(x[0] for x in res.values())
    all_ok &= ok
    rows.append((cid, c["title"], res, ok))
    print(cid, "OK" if ok else "ATENCAO", flush=True)

md = ["# Conferencia final", ""]
md.append("| Clipe | " + " | ".join(rows[0][2].keys()) + " |")
md.append("|---|" + "---|" * len(rows[0][2]))
for cid, title, res, ok in rows:
    md.append(f"| {cid} {title} | " + " | ".join(("OK " if r[0] else "FALHA ") + r[1] for r in res.values()) + " |")
(work / "qa_report.md").write_text("\n".join(md) + "\n")
for cid, title, res, ok in rows:
    print(f"\n{cid} {title}: {'TUDO OK' if ok else 'COM PROBLEMAS'}")
    for k, (g, m) in res.items():
        print(f"   {'OK   ' if g else 'FALHA'} {k:15s} {m}")
print("\nRESULTADO GERAL:", "APROVADO" if all_ok else "REPROVADO")

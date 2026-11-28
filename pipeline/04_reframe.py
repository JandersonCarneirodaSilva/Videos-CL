#!/usr/bin/env python3
"""Etapa 4: monta cada clipe (corta/concatena trechos) e enquadra em 9:16 seguindo o rosto.

Dois modos, decididos por analise de rosto (quadro a quadro, suavizado):
  game : painel de cima = recorte do jogo; painel de baixo = webcam, recorte que segue o rosto
  full : camera em tela cheia -> recorte vertical que segue o rosto

Saidas por clipe (work/edit/):
  cX_cut.mkv     corte editado em resolucao original, 30 fps (lossless-ish)
  cX_track.json  modo + centro do rosto por quadro
  cX_vert.mp4    1080x1920 sem legenda (base para as proximas etapas)

Uso: python3 04_reframe.py work/ [c1 c2 ...]
"""
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

work = Path(sys.argv[1])
only = set(sys.argv[2:])
edit = work / "edit"
edit.mkdir(exist_ok=True)
SRC = work / "live.mp4"
OUT_W, OUT_H, FPS = 1080, 1920, 30

# layout medido no quadro 1280x720
CAM = (0, 112, 292, 305)          # x0,y0,x1,y1 da webcam pequena
GAME_PANEL_H = 1220
CAM_PANEL_H = OUT_H - GAME_PANEL_H  # 700
CAM_CROP_W = 250                   # largura do recorte da webcam (px de origem)


def run(cmd):
    r = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if r.returncode:
        sys.exit("ffmpeg falhou:\n" + r.stderr[-1500:])


def build_cut(clip):
    """Extrai cada trecho mantido (busca rapida no original) e concatena.
    Duracao de cada trecho = multiplo de 1/30 s, para video e audio ficarem alinhados."""
    cut = edit / f"{clip['id']}_cut.mkv"
    if cut.exists():
        return cut
    tmp = edit / f"{clip['id']}_segs"
    tmp.mkdir(exist_ok=True)
    lst = []
    for i, (s, e) in enumerate(clip["segments"]):
        frames = max(1, round((e - s) * FPS))
        d = frames / FPS
        fade = min(0.008, d / 4)
        f = tmp / f"s{i:03d}.mkv"
        run(["ffmpeg", "-y", "-ss", f"{s:.3f}", "-i", str(SRC), "-t", f"{d:.4f}",
             "-vf", f"fps={FPS}", "-frames:v", str(frames),
             "-af", f"afade=t=in:d={fade:.3f},afade=t=out:st={d - fade:.3f}:d={fade:.3f},"
                    f"apad,atrim=end={d:.4f}",
             "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12",
             "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", str(f)])
        lst.append(f"file '{f.resolve()}'")
    (tmp / "list.txt").write_text("\n".join(lst))
    part = edit / f"{clip['id']}_cut.part.mkv"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(tmp / "list.txt"),
         "-c", "copy", str(part)])
    part.rename(cut)
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()
    return cut


def largest(faces):
    return max(faces, key=lambda f: f[2]) if len(faces) else None


def track(cut, clip_id):
    tj = edit / f"{clip_id}_track.json"
    if tj.exists():
        return json.loads(tj.read_text())
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_alt2.xml")
    cap = cv2.VideoCapture(str(cut))
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    STEP = 3
    mode = np.full(n, np.nan, np.float32)
    cx = np.full(n, np.nan, np.float32)
    cy = np.full(n, np.nan, np.float32)
    x0, y0, x1, y1 = CAM
    i = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if i % STEP == 0:
            # modo: a marca vermelha "PICHAU" so existe no layout jogo+webcam
            r = fr[305:335, 0:90].astype(int)
            red = float(((r[..., 2] > 170) & (r[..., 1] < 70) & (r[..., 0] < 70)).mean())
            if red > 0.05:
                mode[i] = 0
                roi = cv2.cvtColor(fr[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
                f = largest(det.detectMultiScale(roi, 1.1, 4, minSize=(35, 35)))
                if f is not None:
                    cx[i], cy[i] = x0 + f[0] + f[2] / 2, y0 + f[1] + f[3] / 2
            else:
                mode[i] = 1
                small = cv2.cvtColor(cv2.resize(fr, (640, 360)), cv2.COLOR_BGR2GRAY)
                f = largest(det.detectMultiScale(small, 1.1, 5, minSize=(40, 40)))
                if f is not None:
                    cx[i], cy[i] = (f[0] + f[2] / 2) * 2, (f[1] + f[3] / 2) * 2
        i += 1
    cap.release()
    idx = np.arange(n)

    def fill(a):
        ok = ~np.isnan(a)
        if not ok.any():
            return a
        return np.interp(idx, idx[ok], a[ok])

    mode_f = fill(mode)
    # suaviza o modo (mediana ~1,5 s) e evita piscar
    k = 45
    pad = np.pad(mode_f, k // 2, mode="edge")
    mode_s = np.array([np.median(pad[j:j + k]) for j in range(n)]) > 0.5
    cx_f, cy_f = fill(cx), fill(cy)
    if np.isnan(cx_f).all():
        cx_f[:], cy_f[:] = 640, 360

    # suaviza o rosto: EMA bidirecional (sem atraso)
    def ema(a, al):
        out = a.copy()
        for j in range(1, len(a)):
            out[j] = al * a[j] + (1 - al) * out[j - 1]
        for j in range(len(a) - 2, -1, -1):
            out[j] = al * out[j] + (1 - al) * out[j + 1]
        return out

    data = {"n": n, "fps": FPS, "mode": mode_s.astype(int).tolist(),
            "cx": ema(cx_f, 0.08).round(1).tolist(), "cy": ema(cy_f, 0.08).round(1).tolist()}
    tj.write_text(json.dumps(data))
    return data


def sharpen(img):
    blur = cv2.GaussianBlur(img, (0, 0), 1.2)
    return cv2.addWeighted(img, 1.5, blur, -0.5, 0)


def render(cut, tr, clip_id):
    out = edit / f"{clip_id}_vert.mp4"
    cap = cv2.VideoCapture(str(cut))
    enc = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
         "-s", f"{OUT_W}x{OUT_H}", "-r", str(FPS), "-i", "-", "-i", str(cut),
         "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
         "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", str(out)],
        stdin=subprocess.PIPE)
    gw = int(round(720 * OUT_W / GAME_PANEL_H))  # largura do recorte do jogo (637)
    gx = (1280 - gw) // 2
    cam_h = CAM_CROP_W * CAM_PANEL_H / OUT_W
    x0, y0, x1, y1 = CAM
    for i in range(tr["n"]):
        ok, fr = cap.read()
        if not ok:
            break
        cx, cy = tr["cx"][i], tr["cy"][i]
        if tr["mode"][i] == 0:
            top = cv2.resize(fr[:, gx:gx + gw], (OUT_W, GAME_PANEL_H), interpolation=cv2.INTER_CUBIC)
            fx = min(max(cx, x0 + CAM_CROP_W / 2), x1 - CAM_CROP_W / 2)
            fy = min(max(cy, y0 + cam_h / 2), y1 - cam_h / 2)
            sx, sy = int(round(fx - CAM_CROP_W / 2)), int(round(fy - cam_h / 2))
            cam = fr[sy:sy + int(round(cam_h)), sx:sx + CAM_CROP_W]
            bot = sharpen(cv2.resize(cam, (OUT_W, CAM_PANEL_H), interpolation=cv2.INTER_LANCZOS4))
            frame = np.vstack([top, bot])
        else:
            cw = 720 * OUT_W / OUT_H           # 405
            sx = int(round(min(max(cx - cw / 2, 0), 1280 - cw)))
            frame = cv2.resize(fr[:, sx:sx + int(round(cw))], (OUT_W, OUT_H),
                               interpolation=cv2.INTER_CUBIC)
        enc.stdin.write(np.ascontiguousarray(frame).tobytes())
        if i % 300 == 0:
            print(f"  {clip_id} {i}/{tr['n']}", flush=True)
    enc.stdin.close()
    enc.wait()
    cap.release()
    return out


clips = json.loads((work / "clips.json").read_text())
for c in clips:
    if only and c["id"] not in only:
        continue
    print(c["id"], "cortando...", flush=True)
    cut = build_cut(c)
    print(c["id"], "rastreando rosto...", flush=True)
    tr = track(cut, c["id"])
    full = sum(tr["mode"]) / max(1, tr["n"])
    print(f"{c['id']} {tr['n']} quadros | camera cheia em {full:.0%} | renderizando...", flush=True)
    render(cut, tr, c["id"])
    print(c["id"], "pronto", flush=True)

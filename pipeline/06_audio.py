#!/usr/bin/env python3
"""Etapa 6: loudness igual (-14 LUFS) + musica de fundo com ducking.

Para cada clipe:
  1) voz+jogo -> -16 LUFS (loudnorm 2 passadas, linear)
  2) musica (sintetizada aqui, ou --music arquivo) entra com sidechain: abaixa quando ha fala
  3) mix final -> -14 LUFS / -1.5 dBTP (loudnorm 2 passadas) e mux no video legendado
  4) mede o resultado e grava work/audio_report.txt

Uso: python3 06_audio.py work/ [--music faixa.wav] [c1 c2 ...]
Saidas: work/edit/cX_final.mp4, work/music/bed.wav, work/audio_report.txt
"""
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

args = sys.argv[1:]
work = Path(args.pop(0))
music_arg = None
if "--music" in args:
    i = args.index("--music")
    music_arg = Path(args[i + 1])
    del args[i:i + 2]
only = set(args)
edit = work / "edit"
mdir = work / "music"
mdir.mkdir(exist_ok=True)
SR = 48000
TARGET_I, TARGET_TP, TARGET_LRA = -14.0, -1.5, 11.0
BASE_I = -16.0
FINAL_TP = -3.0   # folga: o AAC acrescenta ~0.5-1 dB de pico depois do loudnorm


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("falhou:\n" + " ".join(map(str, cmd))[:300] + "\n" + r.stderr[-1500:])
    return r.stderr


def measure(path_or_filter_in, af_prefix=""):
    """Roda loudnorm em modo medicao e devolve o dict do JSON."""
    af = (af_prefix + "," if af_prefix else "") + \
        f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json"
    err = sh(["ffmpeg", "-hide_banner", "-i", str(path_or_filter_in), "-vn", "-af", af,
              "-f", "null", "-"])
    return json.loads(err[err.rindex("{"):err.rindex("}") + 1])


def loudnorm_filter(i, tp, lra, m):
    return (f"loudnorm=I={i}:TP={tp}:LRA={lra}:measured_I={m['input_i']}:"
            f"measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
            f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def ebur(path):
    err = sh(["ffmpeg", "-hide_banner", "-i", str(path), "-vn", "-af",
              "ebur128=peak=true", "-f", "null", "-"])
    tail = err[err.rindex("Summary:"):]
    I = float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail).group(1))
    LRA = float(re.search(r"LRA:\s+([\d.]+) LU", tail).group(1))
    TP = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail).group(1))
    return I, LRA, TP


# ---------------------------------------------------------------- musica
def synth_music(path):
    """Fundo lo-fi proprio (livre de direitos): pad de acordes, baixo, kick/snare/hat suaves."""
    bpm = 92
    beat = 60 / bpm
    bars = 16                                    # 4 ciclos de 4 acordes
    n = int(SR * beat * 4 * bars)
    t = np.arange(n) / SR
    rng = np.random.default_rng(7)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = [(33, [57, 60, 64]), (29, [53, 57, 60]), (36, [55, 60, 64]), (31, [55, 59, 62])]

    mix = np.zeros(n)
    bar_len = int(SR * beat * 4)
    for b in range(bars):
        bass, chord = prog[b % 4]
        s0 = b * bar_len
        seg = np.arange(bar_len) / SR
        env = np.minimum(1, seg / 0.35) * np.minimum(1, (bar_len / SR - seg) / 0.5)
        pad = np.zeros(bar_len)
        for note in chord:
            f = hz(note)
            for det in (-0.0035, 0.0035):
                pad += np.sin(2 * np.pi * f * (1 + det) * seg + 0.3 * np.sin(2 * np.pi * 0.2 * seg))
                pad += 0.25 * np.sin(2 * np.pi * 2 * f * (1 + det) * seg)
        mix[s0:s0 + bar_len] += 0.045 * pad * env
        bseg = np.sin(2 * np.pi * hz(bass) * seg) * np.exp(-seg * 1.1) * np.minimum(1, seg / 0.02)
        mix[s0:s0 + bar_len] += 0.30 * bseg

    def burst(x0, sig):
        e = min(len(sig), n - x0)
        if e > 0:
            mix[x0:x0 + e] += sig[:e]

    k_t = np.arange(int(0.28 * SR)) / SR
    kick = np.sin(2 * np.pi * (45 * k_t + 75 * (1 - np.exp(-k_t * 28)) / 28 * 1)) * np.exp(-k_t * 14) * 0.55
    sn_t = np.arange(int(0.16 * SR)) / SR
    snare = np.convolve(rng.normal(size=len(sn_t)), np.ones(3) / 3, "same") * np.exp(-sn_t * 28) * 0.12
    ht = np.arange(int(0.04 * SR)) / SR
    hat = np.diff(rng.normal(size=len(ht) + 1)) * np.exp(-ht * 90) * 0.05
    for bt in range(bars * 4):
        x = int(bt * beat * SR)
        if bt % 4 in (0, 2):
            burst(x, kick)
        if bt % 4 in (1, 3):
            burst(x, snare)
        burst(x, hat)
        burst(x + int(beat * SR / 2), hat * 0.7)
    # lowpass leve (calor lo-fi)
    k = 6
    mix = np.convolve(mix, np.ones(k) / k, "same")
    mix /= np.max(np.abs(mix)) * 1.15
    st = np.stack([mix, np.roll(mix, 90)], 1)     # leve largura estereo
    pcm = (st * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


music = music_arg or (mdir / "bed.wav")
if music_arg is None and not music.exists():
    print("sintetizando musica de fundo...", flush=True)
    synth_music(music)

# ---------------------------------------------------------------- clipes
clips = json.loads((work / "clips.json").read_text())
report = [f"alvo: {TARGET_I} LUFS, pico real <= {TARGET_TP} dBTP", ""]
for c in clips:
    cid = c["id"]
    if only and cid not in only:
        continue
    src = edit / f"{cid}_cap.mp4"
    dur = float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                    str(src)]).strip() or 0) if False else float(
        subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                        "csv=p=0", str(src)], capture_output=True, text=True).stdout)
    print(cid, "voz -> -16 LUFS...", flush=True)

    # 1) voz+jogo no nivel-base
    m1 = measure(src)
    voice = edit / f"{cid}_voice.wav"
    sh(["ffmpeg", "-y", "-i", str(src), "-vn", "-af",
        loudnorm_filter(BASE_I, -2.0, TARGET_LRA, m1) + f",aresample={SR}", "-ac", "2", str(voice)])

    # 2) mix com ducking
    fade_out = 1.6
    fc = (
        f"[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,asplit=2[vo][key];"
        f"[1:a]aformat=sample_rates={SR}:channel_layouts=stereo,atrim=0:{dur:.3f},asetpts=PTS-STARTPTS,"
        f"volume=0.55,afade=t=in:d=0.6,afade=t=out:st={dur - fade_out:.3f}:d={fade_out}[mus];"
        f"[mus][key]sidechaincompress=threshold=0.02:ratio=12:attack=15:release=420:makeup=1[duck];"
        f"[vo][duck]amix=inputs=2:duration=first:normalize=0[mix]"
    )
    mixwav = edit / f"{cid}_mix.wav"
    sh(["ffmpeg", "-y", "-i", str(voice), "-i", str(music), "-filter_complex", fc,
        "-map", "[mix]", "-ac", "2", "-ar", str(SR), str(mixwav)])

    # 3+4) loudness final: tenta folgas de pico crescentes ate cumprir volume E pico no MP4 (AAC)
    print(cid, "mix -> -14 LUFS...", flush=True)
    m2 = measure(mixwav)
    final_wav = edit / f"{cid}_final.wav"
    out = edit / f"{cid}_final.mp4"
    I0 = ebur(src)[0]
    for tp in (-2.4, -3.0, -2.7, -3.3, -2.1):
        sh(["ffmpeg", "-y", "-i", str(mixwav), "-af",
            loudnorm_filter(TARGET_I, tp, TARGET_LRA, m2) + f",aresample={SR}", "-ac", "2",
            str(final_wav)])
        sh(["ffmpeg", "-y", "-i", str(src), "-i", str(final_wav), "-map", "0:v", "-map", "1:a",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(out)])
        I, LRA, TP = ebur(out)
        ok = abs(I - TARGET_I) <= 1.0 and TP <= TARGET_TP
        if ok:
            break
    report.append(f"{cid}: antes {I0:6.1f} LUFS -> depois {I:6.1f} LUFS | LRA {LRA:4.1f} | "
                  f"pico real {TP:5.1f} dBTP | {'OK' if ok else 'FORA DO ALVO'}")
    print(report[-1], flush=True)
    for f in (voice, mixwav, final_wav):
        f.unlink()

(work / "audio_report.txt").write_text("\n".join(report) + "\n")
print("\n".join(report))

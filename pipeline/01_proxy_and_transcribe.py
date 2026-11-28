#!/usr/bin/env python3
"""Etapa 1+2: cria a copia leve (proxy 540p) e transcreve com tempo por palavra.

Uso: python3 01_proxy_and_transcribe.py work/live.mp4 work/
Saidas: work/proxy.mp4, work/audio.wav, work/words.json
"""
import json
import wave

import numpy as np
import subprocess
import sys
from pathlib import Path

from faster_whisper import WhisperModel

src = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

proxy = out / "proxy.mp4"
audio = out / "audio.wav"

if not audio.exists():
    subprocess.run([
        "ffmpeg", "-y", "-i", str(src), "-vn", "-ac", "1", "-ar", "16000",
        "-c:a", "pcm_s16le", str(audio),
    ], check=True)

with wave.open(str(audio)) as wf:
    pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16)
samples = pcm.astype(np.float32) / 32768.0

model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
segments, info = model.transcribe(
    samples, language="pt", word_timestamps=True, beam_size=1, condition_on_previous_text=False,
    vad_filter=True, vad_parameters={"min_silence_duration_ms": 300},
)

words = []
for seg in segments:
    for w in seg.words or []:
        words.append({"w": w.word.strip(), "start": round(w.start, 3),
                      "end": round(w.end, 3), "p": round(w.probability, 3)})
    print(f"{seg.end:8.1f}s  {len(words)} palavras", flush=True)

(out / "words.json").write_text(json.dumps(
    {"duration": info.duration, "language": info.language, "words": words},
    ensure_ascii=False, indent=1))
print("ok", len(words), "palavras")

# copia leve depois da transcricao
if not proxy.exists():
    subprocess.run([
        "ffmpeg", "-y", "-i", str(src),
        "-vf", "scale=-2:540,fps=30", "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "28", "-c:a", "aac", "-b:a", "96k", str(proxy),
    ], check=True)


# Áudio - "E se todo mundo pulasse ao mesmo tempo?"
Gerado por `python3 pulo/audio/audio_mix.py` (raiz do repo; ~25 s; semente fixa 2025). Tudo sintetizado em numpy, sem áudio de terceiros. Saída: `final.wav` (48 kHz estéreo, 59.300 s = timeline), `report.json`. Voz: `pulo/voz/voz_completa.mp3` (59,245 s). Sem chuva/trovão.

## Medições (AAC 192 kbps do final.wav)
| Item | Valor |
|---|---|
| Loudness integrado (AAC) | -14.0 LUFS (alvo -14 ±1); final.wav -14.0 |
| LRA (AAC) | 1.7 LU |
| Pico real do AAC | -2.8 dBTP (critério <= -1,8) |
| Duração final.wav | 59.300 s (timeline 59,3) |
| Ducking da música (sidechain thr 0,02, razão 9, atq 20 ms, rel 500 ms) | 21.0 dB médios nos quadros com fala (76% dos quadros); 19.4 dB média geral |
| Voz / resto, banda 300-3400 Hz | mediana 34.4 dB (critério >= 10); mínimo 4.7 dB (critério >= 3); p5 19.0 dB; 408 janelas de 0,1 s com fala (banda da voz >= 0,03; caudas/pausas excluídas) |
| Whisper (faster-whisper small, do final.wav) | 134 de 136 palavras, similaridade 0,93 com words.json; diferenças só numerais ("30", "8 bilhões", "360") e "pôsa"; roteiro inteiro reconhecido, incluindo gatilho |

Cadeia final: mix -> compressor de barramento (thr 0.18, razão 2.0) -> loudnorm 2 passadas I=-14 TP=-2.4 -> alimiter 0.708 -> AAC (1ª tentativa passou).
Inteligibilidade: música com sidechain; ambiente e sfx com ducking antecipado (lookahead 60 ms, -8 dB e -20 dB sob a fala) mais sidechain no ambiente; whooshes a 0,22 de ganho (na 1ª versão caíam sobre caudas de palavra e davam voz/resto < 0 dB).

## Camadas
- Ambiente: espaço (hook, realidade, cancelam): drone C/G suave + brilho; cidade (demais): ar suave e rumor distante. Rampas 0,9 s.
- Murmúrio de multidão: ruído formante 200-1500 Hz proporcional a `clima.multidao` (cresce de 0 a 1 em `juntar`, fica em `pulo`/`no_ar`/`pouso`).
- Átomo: tom fino 2,6 -> 4 kHz modulado + pings curtos (38,5-47 s) ∝ `clima.escala` (>2,2); sobe até a escala 4.
- `pulo` 20,55: riser ascendente (ruído + sweep 180->1080 Hz) começando 0,45 s antes + boing curto (260-680 Hz, vibrato) em 20,55 (cai numa pausa da voz entre "Agora," e "pulo!").
- `thump` 33,3: sub 100->30 Hz, corpo grave, estalo seco, poeira (ruído 0,4-3,5 kHz, 2 s) e pezinhos em onda.
- pop (números), whoosh (cues + transições), pop leve (adesivos), sino 58,42 (1175 + 1568 Hz).
- Música: Dó maior, 100 bpm, Cmaj7-Am7-F-G; pad, baixo saltitante, marimba curiosa, shaker; fade-in 0,8 s, fade-out 3 s.

## Cues de áudio usados (45) {'pop': 9, 'whoosh': 9, 'pop leve': 24, 'pulo': 1, 'thump': 1, 'sino': 1}
pop 0.84, whoosh 0.84, pop leve (adesivo) 3.06, whoosh 4.44, pop leve (adesivo) 5.26, pop leve (adesivo) 7.06, pop leve (adesivo) 8.28, pop leve (adesivo) 10.36, pop 10.98, whoosh 12.21, pop leve (adesivo) 13.15, pop 13.63, pop leve (adesivo) 15.11, pop leve (adesivo) 16.99, pop 18.09, whoosh 19.62, pulo (impulso ascendente + boing) 20.55, pop leve (adesivo) 22.02, pop 22.98, pop leve (adesivo) 26.09, whoosh 26.69, pop 27.12, pop leve (adesivo) 28.32, pop leve (adesivo) 30.12, pop leve (adesivo) 30.72, whoosh 32.0, pop leve (adesivo) 33.22, thump (sub + poeira + passos) 33.3, pop 33.82, pop leve (adesivo) 35.77, whoosh 37.85, pop leve (adesivo) 38.51, pop 39.33, pop leve (adesivo) 43.01, pop 44.15, pop leve (adesivo) 46.37, whoosh 46.93, pop leve (adesivo) 47.4, pop leve (adesivo) 49.76, pop leve (adesivo) 52.08, whoosh 52.74, pop leve (adesivo) 54.0, pop leve (adesivo) 55.06, pop leve (adesivo) 57.26, sino 58.42

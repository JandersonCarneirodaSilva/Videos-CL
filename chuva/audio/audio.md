# Áudio - "E se chovesse por um ano?"
Gerado por `python3 chuva/audio/audio_mix.py` (raiz do repo; ~30 s; determinístico, semente fixa; rodada 2x com mesmo md5). Tudo sintetizado em numpy, sem áudio de terceiros. Saída: `final.wav` (48 kHz estéreo, 57,200 s = timeline).

## Medições (AAC 192 kbps do final.wav)
| Item | Valor |
|---|---|
| Loudness integrado (AAC) | -14.1 LUFS (alvo -14 ±1); final.wav: -14.0 LUFS |
| LRA (AAC) | 5.1 LU (final.wav 5.3) |
| Pico real do AAC | -2.3 dBTP (critério <= -1,8) |
| Duração final.wav | 57.200 s (timeline 57,2) |
| Voz | -16.24 LUFS medido, normalizada a -16 LUFS (loudnorm 2 passadas) |
| Ducking da música (sidechaincompress thr 0,02, razão 9, ataque 20 ms, release 500 ms) | redução média 21.1 dB nos quadros com fala (81% dos quadros); 19.8 dB média geral (RMS da música com vs sem sidechain, quadros de 1/30 s) |
| Cadeia final | mix -> compressor de barramento (thr 0.18, razão 2.0) -> loudnorm 2 passadas I=-14 TP=-2.4 -> alimiter limit=0.708 -> AAC |

Folga escolhida por medição no AAC: o AAC 192k soma ~3-4 dB de sobrepico em ruído de chuva; sem o compressor de barramento a folga ficava fora do critério (pico +0,5 a -2,6 dBTP, LUFS < -15). Com o compressor leve, a 1ª tentativa passou.

## Intensidade de chuva por cena (clima.chuva da timeline -> camada de chuva)
| Cena | t (s) | chuva | agua_m | gráfico | RMS da camada (dBFS) |
|---|---|---|---|---|---|
| hook | 0.00-4.18 | 0.15 | 0 | `###                 ` | -32.3 |
| pedido | 4.18-10.60 | 0.45 | 0 | `#########           ` | -25.2 |
| mes1 | 10.60-16.64 | 0.80 | 0.4 | `################    ` | -18.2 |
| mes3 | 16.64-23.40 | 0.90 | 0.8 | `##################  ` | -16.4 |
| mes6 | 23.40-30.95 | 0.75 | 2.0 | `###############     ` | -16.6 |
| mes12 | 30.95-37.38 | 1.00 | 4.0 | `####################` | -12.7 |
| realidade_a | 37.38-43.28 | 0.00 | 0 | `                    ` | -29.3 |
| realidade_b | 43.28-50.35 | 0.00 | 0 | `                    ` | -26.9 |
| gatilho | 50.35-57.20 | 0.00 | 0 | `                    ` | -29.7 |

Camadas: chuvisco agudo (>3,5 kHz, ∝ I), corpo médio (0,9-2,8 kHz, ∝ I^1,3), rumor grave (<160 Hz, ∝ I^1,8), gotas (ticks aleatórios, densidade 5-60/s ∝ chuva), ondas de enchente (ruído 80-700 Hz modulado, ∝ agua_m). Rampas de 0,9 s entre cenas. Com chuva 0 (realidade_a/b e gatilho) entra o ambiente de estúdio/espaço (zumbido grave 55 Hz + ar suave).

## Música
Ré menor, 72 bpm: Dm - Bbmaj7 - Gm - A (progressão menor), pad detunado + arpejo suave em colcheias (caem como gotas) + pulso de bumbo macio nos tempos 1 e 3 + chiado rítmico; ducking forte sob a voz; fade-in 1 s e fade-out nos últimos 3 s.

## Cues de áudio usados (42) - tipo @ tempo (s)
Contagem: {'trovao': 3, 'pop': 12, 'pop leve': 9, 'whoosh': 9, 'gota': 2, 'relampago': 3, 'sino': 3, 'trovao grave': 1}.
Trovões: cues sfx `trovao` (0,1; 20,9; 31,3) com estalo + grave longo no próprio t; relâmpago 35,2 sem trovão na timeline: estalo no flash e grave em 35,7 (+0,5 s). Relâmpagos 20,9 e 31,3: estalo no flash e trovão no mesmo t do cue sfx. Whoosh: cues sfx e todas as 8 transições (4,182; 10,599; 16,643; 23,399; 30,948; 37,384; 43,282; 50,351) já cobertas por whoosh a <= 0,8 s. Sino: 29,85; 39,26; 50,6 (convite final "E se agora?"). Gotas: 4,43; 11,87. Pop leve adicional em adesivos/números sem sfx próprio.

trovao (estalo+grave) 0.1, pop 0.66, pop leve (adesivo) 3.1, whoosh 4.2, gota 4.432, pop 5.142, pop 8.782, whoosh 10.5, gota 11.869, pop 12.209, whoosh 15.709, whoosh 16.55, pop leve (adesivo) 18.263, relampago (estalo do flash) 20.9, trovao (estalo+grave) 20.9, pop leve (adesivo) 20.963, pop 22.103, whoosh 23.3, pop 26.409, pop leve (adesivo) 28.329, sino 29.849, whoosh 30.9, relampago (estalo do flash) 31.3, trovao (estalo+grave) 31.3, pop 32.298, pop 34.278, relampago (estalo do flash) 35.2, trovao grave (flash+0,5 s) 35.7, pop leve (adesivo) 35.778, whoosh 37.3, sino 39.264, pop 40.844, whoosh 43.2, pop 44.522, pop leve (adesivo) 46.502, pop 48.382, pop leve (adesivo) 49.582, whoosh 50.3, sino 50.601, pop leve (adesivo) 52.521, pop leve (adesivo) 54.561, pop 55.881

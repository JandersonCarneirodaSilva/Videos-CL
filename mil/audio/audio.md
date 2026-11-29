# Áudio - "E se a humanidade sumisse por 1000 anos?"
Gerado por `python3 mil/audio/audio_mix.py` (raiz do repo; ~35 s; semente 2025). Tudo sintetizado em numpy. Saídas: `final.wav` (48 kHz estéreo, 134,000 s = timeline; git-ignorado), `report.json`. Voz: `mil/voz/voz_completa.mp3` (133,695 s).

## Medições (AAC 192 kbps do final.wav)
| Item | Valor |
|---|---|
| Loudness integrado (AAC) | -14.0 LUFS (alvo -14 ±1); final.wav -14.0 |
| LRA (AAC) | 1.9 LU |
| Pico real do AAC | -2.8 dBTP (critério <= -1,8) |
| Duração final.wav | 134.000 s |
| Ducking da música (sidechain thr 0,008, razão 10, atq 20 ms, rel 500 ms) | 28.2 dB médios nos quadros com fala (79% dos quadros); 26.7 dB média geral |
| Voz / resto 300-3400 Hz (método inteligib2, words.json, 1092 janelas de 0,1 s) | mediana 41.0 dB (critério >= 12); mínimo 5.1 dB, nenhuma janela < 4 dB; p5 21.0 dB |
| Whisper (faster-whisper small, do final.wav) | similaridade 0,90 com words.json, idêntica à da voz pura (0,904); diferenças só numerais por extenso/algarismos, "Iorque", "Prypiat", "sésio"; roteiro inteiro reconhecido, incluindo "a Via Láctea brilha" e o gatilho |

Cadeia final: mix -> compressor de barramento (thr 0.18, razão 2.0) -> loudnorm 2 passadas I=-14 TP=-2.4 -> alimiter 0.708 -> AAC (1ª tentativa passou).
Inteligibilidade: música com sidechain; ambiente -18 dB e sfx -40 dB sob máscara de fala (dilatada ±150 ms) mais sidechain no ambiente; whoosh e pop com ganho 0,22 / pop leve 0,20. Ganhos do mix: ambiente 0,24, sfx 0,5, música 0,32. Efeitos grandes (agua, fogo, desmoronar, vento) ocupam as pausas da fala.

## Camadas de ambiente (peso por cena, rampas de 1,2 s)
cidade viva (trânsito, murmúrio de gente, buzinas; ∝ `clima.gente`; hook-somem) | silêncio estranho (ar parado + tom grave; somem/resto/dia1, ratos, plutônio) | zumbido de reatores/máquinas 60 Hz + harmônicos até o apagão (20,23: queda de pitch, estalo) e sobra do reator até 27,5 s | chuva (chuvisco agudo + rumor; raizes, pontes) | vento em rajadas (Pripyat, lobos, concreto, Rushmore, oceano, gatilho) | grilos à noite (radio, ceu, lobos) | pássaros de manhã/dia (gorjeios FM; bichos, floresta, árvores, séculos, ano 1000, reencontro, aviso) | água/borbulhar + gotejar (hook, metro, piscinas, ratos, pontes, oceano) | fogo crepitando (incendio, floresta) | folhagem (mata densa). Noite estrelada (ceu): quase silêncio, só grilos leves e brilho.

## Música
66 bpm; piano sintetizado (aditivo, decaimento) em arpejos + nota grave por compasso + pads de cordas suaves. Dm7 / Bbmaj7 / Gm7 / A7 (melancólica) até 109 s; a partir de "ceu" Fá/Dó/Sib/Sol m7 mais abertos; a partir de 116 s (reencontro) acordes maiores com oitava acima e sinos agudos (esperança). Fade-in 1,5 s, fade-out 4 s.

## Cues de áudio usados (79: 41 pops leves de adesivo, 13 pops, 10 whooshes + os abaixo)
agua 2.079, pop 3.129, whoosh 4.07, pop 6.178, whoosh 16.98, apagao 20.228, whoosh 21.15, pop 22.317, pop 26.97, agua 29.535, pop 31.406, whoosh 35.15, thump 45.851, fogo 48.782, whoosh 49.88, passaros 51.564, pop 55.149, pop 57.693, lobo 62.238, pop 66.871, desmoronar 71.604, whoosh 71.9, pop 72.248, desmoronar 75.426, pop 81.158, whoosh 82.72, agua 87.723, whoosh 89.01, pop 95.396, pop 100.485, vento 104.05, whoosh 108.9, grilos 109.257, estrelas 111.842, pop 113.614, whoosh 115.88, passaros 119.871, sino 126.851
Whooshes extra nas transições sem cue próprio (flashes) já incluídos. Sfx sintetizados: agua (swell + borbulhos), apagao, fogo, passaros, lobo (glissando 300-560-400 Hz, harmônicos, vibrato), vento, desmoronar (sub + estrondo + pedras + poeira), grilos, estrelas (cluster 1,7-5,3 kHz com cintilação), thump, sino (1175 + 1568 Hz).

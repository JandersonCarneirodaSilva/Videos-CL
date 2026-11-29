# Voz - "E se a humanidade sumisse por 1000 anos?"
- Voz Will (CstacWqMhJQlnfLPxRG4), 3 geracoes (B1 687, B2 554, B3 585 caracteres), texto identico ao roteiro. Creditos: 59 -> 17 (14 cada, 42 gastos). Sem regeracao.
- Blocos (ffprobe): B1 51,958 s, B2 41,247 s, B3 45,558 s. voz_completa.mp3 = blocos com 0,35 s de pausa: duracao 139.389 s (acima do alvo 125-135 s, abaixo do maximo 140 s). Inicio dos blocos no arquivo final: 0, 52,27, 93,82 s.
- 327 palavras, ~141 wpm. env.json: 4182 quadros (30 fps, p95=1, limitado a 0..1).
- Metodo: faster-whisper small por bloco, numerais expandidos (2003, 1986, 0,1...), mapeamento por sequencia (difflib), palavras sem correspondencia (17) interpoladas entre vizinhas; inicio apos pausa >=120 ms ajustado ao fim do silencio por energia; snap ao pico de fluxo de energia (+-50 ms). Validacao: subida de energia a +-80 ms em 91-95% das palavras (limiar 2% do p95; com limiar 3%: ~88%). Todas com t1>t0.
- Palavras do roteiro nao reconhecidas pelo Whisper (tempos interpolados): York, se, a (B1); Decadas, cavalos, a, beira-mar, manutencao, cesio, virgula, por, cento (B2); e, meio, por, cento, A (B3). Audio confere com o texto.
- Maiores gaps: 1,10 s (apos "seis."), 0,87 ("curso."), 0,74 ("selvagens."), 0,69 ("lugar?").

| Linha | inicio (s) | fim (s) | dur (s) |
|---|---|---|---|
| L0 | 0.07 | 4.04 | 3.97 |
| L1 | 4.66 | 8.92 | 4.26 |
| L2 | 9.61 | 17.64 | 8.03 |
| L3 | 18.26 | 22.28 | 4.02 |
| L4 | 22.64 | 28.68 | 6.04 |
| L5 | 28.68 | 36.78 | 8.10 |
| L6 | 36.78 | 43.80 | 7.02 |
| L7 | 44.30 | 51.70 | 7.40 |
| L8 | 52.32 | 58.79 | 6.47 |
| L9 | 59.89 | 67.03 | 7.14 |
| L10 | 67.77 | 75.31 | 7.54 |
| L11 | 75.96 | 80.85 | 4.89 |
| L12 | 80.85 | 86.89 | 6.04 |
| L13 | 86.89 | 93.03 | 6.14 |
| L14 | 93.90 | 101.90 | 8.00 |
| L15 | 101.90 | 108.22 | 6.32 |
| L16 | 108.22 | 114.00 | 5.78 |
| L17 | 114.00 | 121.04 | 7.04 |
| L18 | 121.04 | 127.68 | 6.64 |
| L19 | 127.68 | 131.72 | 4.04 |
| L20 | 132.34 | 139.12 | 6.78 |

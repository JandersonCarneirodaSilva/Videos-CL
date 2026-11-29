# Legendista — "E se chovesse por um ano?"
Entregas: `modules/captions.js`, `modules/captions_test.html` (servir a raiz em http, porta 8782), `modules/captions_amostras/*.jpg`, `legendas/legendas.json`.

## Regras
- Texto = roteiro (words.json); tempos do Whisper/locutor. Faixa y 1118-1268, Inter Black 84 px, contorno 14 px, sombra; amarelo #FFE500 na palavra falada (pop 0,18 s, easeOutBack), azul #7fd6ff nas palavras-chave.
- Dígitos: "vinte e seis/sete" -> 26/27 (um token, t0 de "vinte" a t1 de "seis/sete"); "nove dias" -> 9, "cinco vezes" -> 5, "dois metros" -> 2 (só quando seguidos da unidade dias/vezes/metros). Demais palavras ficam por extenso ("um", "primeiro", "sexto").
- Palavras-chave azuis: todo número, a unidade depois do número, chuva, metros, impossível, doenças, safra, Sol. Chave ativa continua azul (pop maior, 0,20); palavra comum ativa fica amarela.
- Grupos: máx. 3 palavras / 19 caracteres (até 4 palavras se couber em 19 caracteres); frases quebram em pontuação e pausa > 0,45 s e cada frase é particionada por programação dinâmica: nunca termina grupo em artigo/preposição/conjunção, nunca deixa palavra funcional sozinha, número fica com a unidade. Pontuação final (. , : ;) é omitida; ? e ! ficam.
- Janela de exibição: início = max(t0 - 0,02 s, fim do grupo anterior); fim = max(t1 da última, min(t1 + 0,25 s, início do próximo - 0,02 s)). Sem sobreposição.
- update(t) é função pura de t. Cues da timeline (adesivo/numero_grande) só são lidos se passados em `timeline`; a legenda não se move (faixa oficial não colide com adesivos x500-1060 y>=1280 nem títulos y300-560); `collisions` lista cues com y perto da faixa.

## Estatísticas (medidas no Chromium, Inter Black 84 px)
- 53 grupos, 131 tokens (139 palavras; 8 fundidas em dígitos).
- Máx. 5 palavras/s (janela de 1 s a partir de 31,198 s; limite 5). Máx. 4 palavras (3 na maioria) e 19 caracteres por grupo.
- Maior largura medida (texto + contorno, em qualquer palavra ativa/pop): 854,8 px ("nesse ritmo recorde"), limite 1000; margens esquerda/direita mínimas 112 px; nada corta.
- 0 sobreposições, 0 aparições > 40 ms antes da palavra, 0 sumiços antes do fim da palavra.

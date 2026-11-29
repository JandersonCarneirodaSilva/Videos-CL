# Legendista — "E se todo mundo pulasse ao mesmo tempo?"
Entregas: `modules/captions.js` (API `createCaptions({root,words,timeline})` -> `{update(t),groups,collisions}`), `modules/captions_test.html`, `modules/captions_amostras/*.jpg` (10 quadros vistos), `legendas/legendas.json`. Base: chuva/ (copiado e adaptado).

## Regras
- Texto = words.json (roteiro); tempos do locutor. Faixa y1118-1268, Inter Black 84 px, contorno 14 px, sombra; amarelo #FFE500 na palavra falada (pop 0,18 s), azul #7fd6ff nas palavras-chave (chave ativa continua azul).
- Dígitos só quando a palavra falada coincide: oito->8, trinta->30, três->3 (antes de "por"), nove->9, doze->12 (antes de unidade), "trezentas e sessenta"->360, "duas mil"->2 mil. Unidades ficam como faladas ("quilômetros por hora", não "km/h"; "meio segundo" idem).
- Chaves: números, unidade após número, átomo, Terra, bilhões, trilhões, toneladas, TNT, Lua, humanidade.
- Grupos: máx. 3 palavras / 19 caracteres (4 se couber em 19); quebra em . ? ! e pausa > 0,45 s; vírgula/dois-pontos e pausa curta após palavra solta não quebram (evita órfão); programação dinâmica penaliza terminar em artigo/preposição, palavra funcional sozinha e palavra solta no fim de frase. Pontuação . , : ; omitida; ? ! ficam.
- Janela: início = max(t0-0,02, fim anterior); fim = max(t1, min(t1+0,25, próximo início-0,02)). maxW=855 (escala reduz se passar).

## Estatísticas (Chromium, Inter Black 84 px)
- 54 grupos, 133 tokens (136 palavras faladas), 0 grupos de 1 palavra.
- Máx. 5 palavras/s (limite 5). Máx. 4 palavras, 19 caracteres.
- Maior largura medida (texto+contorno, pop máx.): 836,4 px ("Premissa todo mundo"); margens 121 px esq / 959 dir.
- 0 sobreposições, 0 aparições > 40 ms antes, 0 sumiços antes do fim da palavra.
- Limitação: grupo "a 3" (curto) antes de "por metro quadrado"; "um pulo de" termina em preposição (melhor alternativa do DP).

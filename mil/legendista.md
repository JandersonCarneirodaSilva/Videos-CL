# Legendista — "E se a humanidade sumisse por 1000 anos?"
Entregas: `modules/captions.js` (`createCaptions({root,words,timeline})` -> `{update(t),groups,collisions}`), `modules/captions_test.html`, `modules/captions_run.js` (Playwright via http://render.local, sem servidor; `NODE_PATH=$(npm root -g) node mil/modules/captions_run.js`), `modules/captions_amostras/*.jpg` (11 quadros vistos), `legendas/legendas.json` (grupos, start/end, largura medida, palavras com t0/t1/key). Base: pulo/ (copiado e adaptado).

## Regras
- Texto = words.json; faixa y1118-1268, Inter Black 84 px, contorno 14, sombra; palavra falada #FFE500 (pop 0,18 s); chaves #7fd6ff.
- Dígitos só quando a fala coincide (palavras de duração ~0 são fundidas num token): quatrocentos 400; dois mil e três 2003; mil novecentos e oitenta e seis 1986; zero vírgula um por cento 0,1%; noventa e sete por cento 97%; dois milímetros e meio 2,5 mm; 2 dias, 20 piscinas, 40/100/300 anos (só antes da unidade). "mil anos", "um terço", "um ano" ficam por extenso.
- Chaves: números, unidade após número, metrô, reatores, Pripyat, Chernobyl, plástico, plutônio, césio, estrôncio, radioativos, Rushmore, Via Láctea, mil anos, humanidade, Terra.
- Grupos: DP por frase (quebra forte em . ? ! e pausa > 0,8 s); vírgula/pausa > 0,45 s dentro do grupo custa; sem grupo de 1 palavra; não termina em artigo/preposição quando evitável; "Via/Nova/Monte" ficam com o nome. Máx. 3 palavras/19 caracteres (4 palavras se couber em 19; 3 palavras até 22 caracteres como último recurso, largura medida ok).
- Janela: início = max(t0-0,02, fim anterior); fim = max(t1, min(t1+0,25, próximo início-0,02)).

## Estatísticas (Chromium, Inter Black 84 px)
- 121 grupos, 308 tokens (327 palavras faladas), 0 grupos de 1 palavra, máx. 4 palavras/grupo, máx. 22 caracteres (3 grupos: "Ninguém faz manutenção", "só resistem estruturas", "Agora imagina voltar" 20).
- Máx. 5 palavras/s. Maior largura medida (texto+contorno, pop máx.): 841,4 px ("Ninguém faz manutenção"); margens 119 esq / 961 dir. "beira-mar", "césio", "estrôncio", "Rushmore" cabem sem escala.
- 0 sobreposições, 0 aparições > 40 ms antes, 0 sumiços antes do fim da palavra.
- Limitação: "lobos e" termina em conjunção (melhor opção do DP); timeline.json ainda não existe (colisões só calculadas se houver).

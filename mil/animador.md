# Animador do boneco (mil) - relatorio

Arquivos: `modules/host.js`, `host_ajustes.json`, `host_test.html`, `host_medir.js|.py`, `host_amostras/` (montagem.jpg, troca_montagem.jpg, troca/, medicao.txt). Base: `pulo/modules/host.js` (nao editado).

API: `createHost({root,posesUrl,envUrl,timeline,W,H})` -> `{update(t), debug(t), desloc(t,ponto), acaoCue(t), agenda}`. Padroes: `/mil/voz/env.json` (4011 quadros; `envAt` faz clamp alem do fim) e `/mil/voz/words.json`. Tudo funcao pura de t; a agenda e montada uma vez na criacao.

Como funciona
- Troca seca: antecipacao 0,06 s (squash -4,5%) + overshoot amortecido (+3,5%); nunca dois bonecos (1 canvas visivel por quadro).
- Agenda: gestos da timeline (107) + gesticulacao automatica nos vaos (por intencao da fala: numero, pergunta, susto, cta...). `corpo_inteiro` da timeline e ignorado (escala propria); o vao de 0,2 s e absorvido pelo gesto seguinte.
- Limite de permanencia: gesto/segmento <= 2,4 s (`maxRun`); acima disso e subdividido com pose automatica.
- Variedade (`janelaVar`=10 s): passe final que troca qualquer pose igual a vizinha ou que seria a 3a ocorrencia em 10 s (pode substituir pose da timeline; marca `fonte:'...+variado'`, `original`).
- Reacoes (cues sfx, lidos da timeline): `apagao` tranco/stretch breve (0,5 s); `desmoronar` pose `pare` 1,3 s + recuo; `lobo` pose `encolhe_ombros` 1,2 s + vira o tronco; `agua` balanco leve 1,3 s. Ajuste em `REACAO_POSE` e `acaoCue`.
- Boca: env.json -> 3 niveis abertos (+ fechada original), suavizada; ajustes por pose em `host_ajustes.json`.
- Movimento continuo: respiracao, balanco, inclinacao (energia pela voz). Entrada deslizando com pop (0-0,8 s).
- Remendo do polegar de `pare`: a arte tem o polegar cortado na borda do PNG; o host amplia a tela da camada em 30 px e fecha a ponta (pele em gradiente amostrado da borda + contorno) via `remendarPolegar`, configuravel em `host_ajustes.json` > `remendos`. A correcao verdadeira e do modelador (repintar o PNG).

Prova (0-134 s, 4020 quadros, Playwright com page.route em render.local, sem servidor): ver `host_amostras/medicao.txt` e relatorio final do animador. Reproduzir: `node modules/host_medir.js quadros <dir> 0 134` + `python3 modules/host_medir.py <dir>`.

Limitacoes: bordas retas de braco em algumas poses (arte); boca de poses viradas aproximada; deslocamento do rosto ate ~31 px (inclinacao/squash em torno da base), busto (y1700) ate ~19 px; `punhos_b` sem lip-sync.

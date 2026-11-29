# Animador do boneco (pulo) - relatorio

Arquivos: `modules/host.js`, `host_ajustes.json`, `host_test.html`, `host_medir.js|.py`, `host_troca.js`, `host_amostras.js`, `host_amostras/` (montagem.jpg, t*.jpg, troca *.png). Base: `chuva/modules/host.js` (nao editado).

API: `createHost({root,posesUrl,envUrl,timeline,W,H})` -> `{update(t), debug(t), acaoCue(t), agenda}`. Defaults ja apontam para `/pulo/voz/env.json` e `/pulo/voz/words.json`. Tudo funcao pura de t.

Herdado: troca seca (anticipacao 0,06 s + overshoot, sem crossfade, 1 pose por quadro), gestos da timeline + auto-gesto entre eles (maxHold 2,3 s: gesto longo e subdividido), boca por env.json (3 niveis, ajustes por pose em host_ajustes.json), respiracao/balanco/inclinacao.
Mudancas: aceno final `tchau` so se a timeline tiver (senao os gestos finais da timeline mandam); lexico com "pulo/impacto".

Novo (cues sfx da timeline.json, lidos em runtime):
- `pulo` (20,55): agacha 0,2 s antes (-8% altura), arco de 0,62 s (52 px, stretch +7%, leve rotacao), pouso com squash e 1 quique amortecido (~0,45 s).
- `thump` (33,3): impacto seco (desce 15 px, squash -10%) + tremor horizontal/rotacao amortecido por ~0,9 s.
Ajuste: constante `PULO` e funcao `acaoCue` em host.js.

Prova (0-59,3 s, 1779 quadros a 30 fps, porta 8792): 39 trocas (0,66/s), 14 poses distintas, maximo 2,30 s na mesma pose (media 1,48 s); 0 quadros com mais de 1 pose (max 1); variacao media de pixel 4,7/255 por quadro (min janela 1 s: 1,26).
Reproduzir: `python3 -m http.server 8792` na raiz; `node modules/host_medir.js oficial <dir> 0 59.3 8792`; `python3 modules/host_medir.py <dir>`; `node modules/host_troca.js <dir> 20.55,33.3 8792`.

Limitacoes: bordas retas de braco em algumas poses (arte); o pulo desloca o busto ate 52 px (base prolongada cobre o rodape); boca de poses viradas aproximada.

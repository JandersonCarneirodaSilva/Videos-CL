# Edição — "E se chovesse por um ano?"
Fonte: `chuva/timeline.json` (duração 57,2 s = áudio 56,712 s + ~0,5 s; 30 fps). Tudo em segundos do vídeo final.

## Cenas (início = 1ª palavra da linha − 0,25 s; hook em 0)
| id | linha | t0–t1 | HUD | câmera / assunto | luz e clima |
|---|---|---|---|---|---|
| hook | L0 | 0–4,182 | 26 METROS EM UM ANO | régua de 26 m ao lado de prédio de ~9 andares na cidade (0,0,-3); aproxima | claro-nublado, chuva .15 |
| pedido | L1 | 4,182–10,599 | VOCÊS PEDIRAM | nuvens chegando sobre a cidade, olhar para cima (y 12–14) | cinza claro, chuva .45 |
| mes1 | L2 | 10,599–16,643 | MÊS 1/12 | cidade (câmera m1 da neve), poças e rios | cinza-azulado, chuva .8, água .4 m |
| mes3 | L3 | 16,643–23,399 | MÊS 3/12 | encosta com deslizamento e estrada afundando em x −150 | escuro, chuva .9, relâmpago, água .8 m |
| mes6 | L4 | 23,399–30,948 | MÊS 6/12 | lavoura alagada em x +150 | cinza, chuva .75, água 2 m |
| mes12 | L5 | 30,948–37,384 | MÊS 12/12 | gráfico em z +170, x 0: régua 26 m vs régua 1 m | muito escuro, chuva 1, relâmpagos, água 4 m |
| realidade_a | L6 | 37,384–43,282 | NA PRÁTICA | globo com atmosfera finíssima em z −170 (fundo espaço) | espaço #070b1e, sem chuva |
| realidade_b | L7 | 43,282–50,351 | NA PRÁTICA | barras 3D (Sol amarelo vs evaporação azul 5x) em z +170, **x +60** (para não colidir com a régua do mes12 em x 0) | palco neutro claro |
| gatilho | L8 | 50,351–57,2 | PRÓXIMO VÍDEO | cidade ensolarada + terreno seco rachado (câmera ask/cta da neve) | ensolarado |
Todas as cenas têm câmera de/para (aproximação lenta ou deriva) com fov 46–50; escala da cidade ~34x34, casas ~8 m. Observação ao cenógrafo: ordem de grandeza da régua do hook (26 m) é maior que as casas; o prédio de 9 andares (~27 m) serve de comparação.

## Cues (todos com `t` = t0 exato de uma palavra de words.json, verificado em script)
- numero_grande: "26 m" (vinte, 0,66), "+2 m" (mais, 12,209), "26 m" (vinte, 32,298), "26x" (vinte, 34,278 — 'vinte e seis vezes'), "27x" (vinte, 40,844), "9 dias" (nove, 44,522), "5x" (cinco, 48,382). Dur 1,8–2,6 s, em y 300–560.
- adesivos (1 por vez, x 780, y 1500; nunca sobre a legenda): 📍 Cherrapunji (F4, 'Num lugar'), 🌧️ Chuva sem parar, 🏆 Ritmo recorde, 🌊 Rios enchem, 🪨 Solo saturado, ⛰️ Deslizamento (deslizam), 🛣️ Estrada afunda (estradas), 🌾 Metade da safra, 💧 Água suja, 🦠 Risco de doenças (risco), 🌍 Chuva média do planeta, 🚫 Impossível, ♨️ Evaporar tudo, ☀️ Luz do Sol, ❓ E se agora?, ☀️ Muito calor?, 🏜️ Parar de chover?, 💬 Comenta aqui (Comenta).
- sfx: trovao, relampago, whoosh, pop, sino, gota; `relampago` (tipo próprio) em 20,9 / 31,3 / 35,2 para o flash de céu. Whoosh ~0,1 s antes de cada corte.
- transicoes: flash em cada troca de cena (8 cortes).

## Gestos
36 segmentos contíguos de 0 a 57,2 s, nenhum > 2,5 s; todos com nomes canônicos. Chave: apontando_camera no "vinte e seis metros" e depois pare (choque); joinha no pedido; pensando/encolhe_ombros no mes3; indicador_cima no "risco de doenças"; punhos_a/maos_abertas no mes12; pare em "impossível"; ideia na conta da energia (47,5–49,9); apontando_camera em "Qual e se agora?", joinha no calor, indicador_cima/maos_abertas na 2ª opção, tchau em "Comenta aqui" até o fim.

## Teaser (19,7 s) — `chuva/teaser/teaser.json`
Trechos: [0,4.1] gancho; [31.1,37.2] "26 vezes a chuva média"; [43.45,50.3] "9 dias / 5x a luz do Sol"; [54.25,56.9] convite. Capa: "26 METROS DE CHUVA?". Cortes caem em limites de frase (silêncios).

## Validação (script)
Cobertura 0→57,2 sem buracos/sobreposição; menor cena 4,18 s; todas as cenas têm ≥2 eventos visuais; poses canônicas; adesivos sem sobreposição temporal e dentro da zona; todos os cues dentro da duração e da sua cena; teaser 19,7 s.

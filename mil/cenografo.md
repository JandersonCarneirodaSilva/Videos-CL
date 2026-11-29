# Cenografo 3D - mil (world.js)
Arquivos em `mil/modules/`: `world.js` (`createWorld({THREE,RoundedBoxGeometry,canvas,W,H,timeline}) -> {render(t), state(t), proj(x,y,z)}`), `world_test.html`, `world_render.js` (Playwright, http://render.local, sem servidor: `node world_render.js cenas` = 1 quadro/cena em `world_amostras/`; `t1,t2`; `det`; `bench`). three de `/neve/node_modules/three`.
Funcao pura de t (so `rnd`), determinismo 25/25 instantes (3 renders intercalados, hash PNG igual).
## Clima (25 campos, todos aceitam {de,para})
ano, luzes, noite, estrelas, via_lactea, calor, gente, agua_metro, corte_subsolo, vegetacao, mato, rachaduras, ruina, ferrugem, animais, lixo, plastico_po, fogo, relampago, chuva, neve, reator, radioatividade, rios, co2. Ausentes: carregam o valor da cena anterior (ano, luzes, gente, vegetacao, mato, rachaduras, ruina, ferrugem, animais, lixo, plastico_po, rios, co2); demais = 0 (agua_metro 1 se ano>=0,5; reator 1 se ano<=0,004). `luz.para` interpola luz.
## Implementado
Predios em 3 segmentos + telhado (inclinam, caem em etapas, entulho, poeira so se ruina varia na cena), nucleos grossos sobrevivem; janelas apagam; vegetacao (blobs em fachadas/telhados, 380 arvores, floresta externa, arbustos, flores, mato), rachaduras/raizes/lajes; ferrugem; carros, postes, mastro de antena que cai, roda-gigante, ponte de aco cedendo, rio velho seca/rio novo (rios), metro com corte (chao do lado sul afunda com corte_subsolo; tunel, trem, bombas, agua subindo, vazamentos, bolhas, 20 patinhos = "piscinas"), escada da entrada com agua, usina (reator brilha/apaga, torres com vapor), barragem, Rushmore, estatua de bronze (azinhavra), pessoas que somem em pontinhos e voltam por portal de luz (reencontro), animais (cao, gato, rato, vaca, cavalo, lobo, cervo, passaros), incendio (chamas, fumaca, brasas, luz), raios (flash + raio), chuva/respingos/poças, neve, noite estrelada + Via Lactea procedural, sol com raios pontilhados / lua, calor (termometro, ervas secas), medidor de radiacao (barra log, anclado na tela x850 y~860, abaixo de y600), medidor CO2 + moleculas caindo no mar, plastico virando po, lixo, placas/barris de perigo.
## Camera
Da timeline (de/para suave + deriva), `setViewOffset(W,H,0,0.2H,W,H)`. Adicionei recuo (dolly-out ate x1,55, teto 100 m) para cameras altas/distantes, pois os valores da timeline assumem quadro paisagem. Instancias a <5-9 m da camera sao ocultadas (arvores/animais/postes) para nao tapar a tela.
## Medicao (SwiftShader 1080x1920, so render+readPixels, 30 instantes)
~510-540 ms/quadro (max ~1,8 s no 1o quadro, compilacao de shaders). Antialias desligado e sombra 1024 para chegar perto do alvo; `antialias:true` em p1 custa ~+100 ms.
## Limitacoes
- Acima do alvo de 450 ms (media ~520).
- Cenas de rua (ratos, raizes, bichos, lobos, concreto, aviso) ficam muito proximas; vegetacao ainda tapa parte em concreto/ano1000/plastico/aviso.
- Chamas sao cones (parecem chapeus), fumaca escura; "usina" e "plutonio" mostram so parte da usina; ponte pouco visivel em "pontes".
- Zona do boneco/legenda nao foi verificada quantitativamente; assunto no terco superior. Sem texto 3D alem de "M" e "CO2".

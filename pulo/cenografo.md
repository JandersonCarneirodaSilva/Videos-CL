# Cenografo 3D — pulo (world.js)

Arquivos em `pulo/modules/`: `world.js` (`createWorld({THREE,RoundedBoxGeometry,canvas,W,H,timeline}) -> {render(t), info, proj}`), `world_test.html` (expoe `renderAt(t)`, `__ready`; aceita `?w=&h=`), `world_render.js` (Playwright, porta 8791: `node world_render.js 1,8,21.5` grava `world_amostras/`; `det` testa determinismo; `bench` mede). Base: chuva/ (nao editado). three vem de `/neve/node_modules/three`.

## Como le a timeline
Cena por `t0/t1`; luz (`ceu/hemi/sol/neblina`) e `clima`: `escala`, `multidao`, `pulo`, `slowmo`, `poeira`, `energia_pulso`, `terra_tremor`, `cancelam`, `pessoas_globo`, `pulo_t`, `impacto_t`, `pulo_h_m`; qualquer numerico aceita `{de,para}`. Estacao inferida do `camera.de.olhar` (z<-100 globo; x>100 multidao; senao cidade), sem tabela por id. Cues usadas: `numero_grande /pula/` (quique do globo), adesivo `/lua/` (lua aparece). Tabela `CAM_FIX` no codigo substitui cameras por cena (timeline nao foi editada).
Tudo e funcao pura de t (so `rnd(seed)`); mesmo t duas vezes -> mesma imagem (testado em 9 instantes, 3 renders intercalados: IGUAL).

## Cenas
- hook: globo (raio 12, nao 22: com 22 estourava a largura 1080) em espaco com estrelas, ~240 pessoinhas aparecendo em terra (pop), nuvens, quique no "PULA!".
- premissa: cidade-palco (casas, escola, carro, poste) + multidao rala (~280 bonecos), nuvens brancas.
- juntar: x=150, camera desce do alto; ate ~6400 bonecos (grade 80x80, ~62 m de lado, borda amarela "Rhode Island") correm de fora para dentro em ordem aleatoria; `multidao` 0->1.
- pulo / no_ar / pouso: tudo derivado de `pulo_t` 20,55 e `impacto_t` 33,3 (nao de `clima.pulo`, que so vale se faltarem): agachar 0,85 s antes, esticar na saida, parabola suave com tempo de ar esticado (h = 1-|2s-1|^3,4, camera lenta), pouso com squash que amortece, anel de energia amarelo + faiscas no pulo, anel branco + nuvem de poeira + tremor de camera no impacto. Sombra-blob por pessoa encolhe com a altura. Altura visual 0,75 u (pessoa 1,15 u): 0,3 m reais seriam ~0,2 u, exagerei para ler.
- realidade: globo; zoom exponencial `escala` 0 planeta -> ~1,3 chao (faces do globo) -> ~2 pessoa de brinquedo com 4 amigos (camera gira, "up" alinha com a normal) -> fade escuro em 2,75-3,05 -> 3,05-4 atomo (nucleo, 3 orbitas, eletrons, ponto amarelo minusculo com anel e linha = deslocamento da Terra). Tremor do globo `terra_tremor` x8 (ilustrativo). Niveis renderizados em passes com near/far proprios (camadas 0/1/2).
- cancelam: globo menor (x0,66) com 240 saltadores e setas vermelhas apontando ao centro (reacao); `cancelam` 0->1 espalha de um aglomerado (todos em fase, seta liquida amarela grande acima do globo, globo empurrado) para distribuicao uniforme com fases diferentes (seta liquida calculada de verdade, cai para ~0,2 do pico; vira so um ponto/anel).
- gatilho: cidade ensolarada, sol com raios pontilhados, terreno rachado seco com arvore/cacto, lua aparece na cue "Lua".
Camera: `setViewOffset(W,H,0,0.2H,W,H)`; assunto no terco superior/central; zona do boneco (x0-620,y1230-1920) so tem chao/ceu (nas cenas de multidao, fileira da frente do publico chega a ~y 1100-1200).

## Medicao (Chrome headless, SwiftShader, 1080x1920)
Somente `render(t)` + readPixels: 65-110 ms (globo/zoom), 200-300 ms (multidao 4-5 mil visiveis, culling por frustum), pico 465 ms no 1o quadro de cada estacao (compilacao de shaders; 1o quadro do processo ~0,9 s). Com screenshot JPEG: media 278 ms em 20 instantes, max ~420 ms.

## Limitacoes
- Multidao e de brinquedo: 3/m2 pedido, aqui ~2/m2 e bonecos maiores que o real; area 62 m (nao 60x60 exato). Pessoas nao mexem bracos.
- A escala "2000x menor que um atomo" nao e proporcional (ponto ~40x menor que o atomo no quadro); o zoom entre niveis usa fade escuro, nao continuidade real.
- Poeira e translucida plana (sem sombra); sombra real so na cidade, na multidao sao blobs.
- Zoom ate o chao mostra faces grandes do globo (estilo low-poly), sem grama detalhada.
- Cameras da timeline foram sobrescritas em premissa, juntar, pulo, no_ar, pouso, cancelam, gatilho (CAM_FIX).
- Sem texto 3D (HUD/adesivos ficam por conta do overlay).

# Cenografo 3D — world.js

Arquivos: `modules/world.js` (API `createWorld({THREE,RoundedBoxGeometry,canvas,W,H,timeline}) -> {render(t)}`), `modules/world_test.html` (expoe `renderAt(t)`/`__ready`), `modules/world_render.js` (Playwright: `node world_render.js 2,14,31.5` grava em `world_amostras/`; `node world_render.js bench` mede). Servir a raiz do repo (porta 8781 nos testes). three vem de `/neve/node_modules/three` via importmap.

## Como le a timeline (nada de tempo fixo no codigo)
- Cena = `cenas[]` (por `t0/t1`, `id`). `camera.de/para` (absolutas), `luz.ceu/hemi/sol/neblina`, `clima.chuva/agua_m/relampago` sao lidos em tempo de execucao; mistura de 0,7 s com a cena anterior (luz/chuva/nuvens; camera so se for a mesma estacao).
- `cues` tipo `relampago` -> flash + raio; `clima.relampago:true` gera relampagos automaticos (~a cada 3 s) na cena, sem sobrepor os dos cues.
- Cues por texto usadas como ancora: `numero_grande "26x"` (pilha de 26 blocos de 1 m), adesivo com "planeta" (regua de 1 m aparece), adesivo "Evaporar" (inicio das barras), `"5x"` (fim da barra azul). Se faltarem, ha fallback por fracao da cena.
- Campos opcionais extras em `clima` (numero, ou `[de,para]` = rampa na cena): `regua`, `poca`, `nuv`, `deslize`, `afunda`, `apodrece`, `cobertura`, `seca`, `derrete`. Sem eles valem os padroes por id (tabela DEFS no codigo). Cena desconhecida cai na CIDADE.
- `agua_m` sobe suavemente ate o valor da cena (comeca do valor da cena anterior se mesma estacao); escala visual por estacao (cidade 1, regua 0,75, encosta 0,6, lavoura 0,5) para nao esconder o que importa.

## Cenas (estacoes combinadas: cidade 0,0,0; encosta x-150; lavoura x+150; planeta z-170; regua z+170; barras x60 z+170)
- hook: cidade com predio de 9 andares (escala 0,8) + regua de 26 m que enche 0->26,46 m em ~3,5 s (marca vermelha "26 m"), chuva leve, nuvens chegando.
- pedido: regua esvazia, nuvens escuras se aproximam, chuva media, criancas com guarda-chuva, boneco de neve derretendo (poca crescendo), poças com aneis.
- mes1: chuva forte, enchente rasa, rio subindo, poças, pluviometro de 3 m (enche ate 2,2 m), luzes acesas.
- mes3 (encosta): deslizamento (24 blocos marrons + 5 arvores tombando, cicatriz marrom na encosta), estrada afundando com rachaduras, agua barrenta subindo, relampagos.
- mes6 (lavoura): plantas amarelando/apodrecendo ate marrom, agua marrom, destrocos e bolhas, celeiro.
- mes12 (regua): predio + regua cheia (26,46 m), pilha de 26 blocos de 1 m (o 1o amarelo = media do planeta) e regua de 1 m ao lado, enchente, relampagos.
- realidade_a: planeta com camada fina de atmosfera, nuvens cobrindo e chuva radial.
- realidade_b: 9 gotas/dias (tiles numerados 1-9) e barras 3D: amarela (1 cubo, sol) e azul 5,5 cubos (gota no topo).
- gatilho: cidade ensolarada, sol grande com raios pontilhados, agua some, terreno rachado ao lado (x+38) com arvore seca/cacto; camera termina panoramica nele.
Clima: chuva em camadas (900 gotas perto + 1500 longe, finas e inclinadas), respingos (140), aneis (90), nuvens instanciadas que escurecem, neblina/ceu da timeline, flash no ceu/luz + raio low-poly.

## Ajustes de camera feitos por mim (tabela CAM_FIX em world.js; a timeline nao foi editada)
mes3, mes6 (afastadas: a original cortava o cenario), realidade_b (mais alta, para separar as fileiras de gotas) e gatilho `para` (panoramica ate o terreno seco). O resto usa as cameras da timeline.

## Medicao
Chrome headless + SwiftShader, 1080x1920, render + screenshot JPEG: media 307 ms/quadro em 14 instantes (min 124 ms nas barras, max 443 ms na encosta; o 1o quadro do processo ~0,9 s por compilacao de shaders). So `render(t)` sem screenshot e mais rapido.

## Limitacoes
- A regua/predio sao "de mentira" (escala 0,8): 26,46 m nominais cabem no quadro; a barra azul tem 5,5x a amarela ("mais de cinco vezes").
- Agua e uma lamina plana (sem ondas); relampago e um unico raio por flash; sem sombras de chuva.
- Luz do mes12 muito escura (timeline); compensei com emissivo na regua e nos blocos.
- `Inter` so e usada nos numeros 3D se a fonte estiver carregada (fallback Arial).

# Edição — "E se todo mundo pulasse ao mesmo tempo?"
Fonte: `pulo/timeline.json` (59,3 s = voz 59,245 s; 30 fps). Cena inicia 0,25 s antes da 1ª palavra da linha (hook em 0). L6 e L7 viram duas cenas (cortei em "E espalhados", 47,03) para não deixar 14,9 s sem troca.

## Cenas
| id | t0–t1 | HUD (mes) | assunto / câmera |
|---|---|---|---|
| hook | 0–4,54 | TODO MUNDO, JUNTO (0) | globo (0,14,-170) r~22 em fundo espacial; aproxima rápido |
| premissa | 4,54–12,31 | A PREMISSA (0) | cidade-palco (0,0,0), multidão rala de bonecos |
| juntar | 12,31–19,72 | ETAPA 1/5 | zoom do mundo até a área "Rhode Island" em x=150: multidão enche de 0 a 1 |
| pulo | 19,72–26,79 | ETAPA 2/5 | multidão em x=150 perto; salto em 20,55 ("pulo!") |
| no_ar | 26,79–32,10 | ETAPA 3/5 | câmera baixa, todos no ar em câmera lenta, sombras no chão |
| pouso | 32,10–37,95 | ETAPA 4/5 | pouso em 33,30 com anel de poeira |
| realidade | 37,95–47,03 | ETAPA 5/5 | globo; zoom de escala planeta -> átomo (clima.escala 0->4) |
| cancelam | 47,03–52,84 | ETAPA 5/5 | globo orbitando, pessoas espalhadas, setas opostas se anulam |
| gatilho | 52,84–59,3 | PRÓXIMO VÍDEO | cidade ensolarada (calor/Lua = próximos temas) |
Enquadramento: assunto no terço superior (olhar y 9–14). Menor cena 4,54 s.

## Cues (todo `t` de adesivo/número = t0 exato de palavra de words.json, verificado)
- numero_grande: PULA! 0,84; 30 cm 10,98 (trinta); 8 bi 13,63 (oito); 3 por m² 18,09 (três); 360 t 22,98 (trezentas); 0,5 s 27,12 (meio); 9 km/h 33,82 (nove); 12 tri x 39,33 (doze); 2.000x 44,15 (duas). Cada valor aparece uma única vez e é o do fato (F16 0,3 m, F1, F9/34, F21, F18, F18, F13, nossa conta F12/F15). Nenhum número repetido para dois valores.
- adesivos x=800, y=1500 (x>=700 evita a mão em x~640), um por vez, nunca cruzam cena, só texto sem números novos (Rhode Island, TNT, degrau etc.).
- sfx: pop nos números, whoosh 0,1 s antes de cada flash (8) + whoosh em 0,84, `pulo` 20,55, `thump` 33,30, `sino` 58,42. Sem trovão e sem relâmpago.
- transições: flash em cada troca (8).

## Gestos
40 segmentos contíguos 0–59,3, nenhum >2,4 s, só nomes canônicos. Apontando_camera nos números (oito bilhões, 360 t, 9 km/h, doze trilhões, duas mil vezes); pare em "TNT" e no pouso; encolhe_ombros em "Ninguém toca o chão" e "mal se mexe"; ideia em "cabem em Rhode Island" e "átomo"; indicador_cima no "Qual e se agora?" (gatilho) e no início; óculos escuros no calor; pensando na Lua; joinha em "Comenta aqui" até o fim.

## Pedidos ao cenógrafo (campos em `clima`; qualquer numérico pode vir como `{"de":a,"para":b}`, interpolado suave ao longo da cena)
- `escala` 0..4 contínuo: 0 planeta, 2 multidão/cidade, 4 átomo (zoom do "realidade": planeta -> pessoa -> átomo).
- `multidao` 0..1: densidade de bonecos na área de x=150 (1 = área cheia, ~3/m²); em `premissa` 0,15 espalhados.
- `pulo` 0..1: altura normalizada do salto (0 chão, 1 topo); `pulo_t` 20,55 (início do salto), `pulo_h_m` 0,3.
- `slowmo` 1 no no_ar (arco lento exagerado); `impacto_t` 33,3 e `poeira` 1 (anel/pó e leve tremor de câmera no pouso).
- `energia_pulso` 1 (pulso/anel de energia no pulo).
- `terra_tremor` 0..0,02 (deslocamento minúsculo do globo; só ilustrativo), `cancelam` 0..1 e `pessoas_globo` 1 (pontos de pessoas em volta do globo com setas opostas).
- Locais: globo em (0,14,-170) r~22, fundo espaço #070b1e; área da multidão centrada em (150,0,0) ~60x60; cidade-palco em (0,0,0).
- `luz.neblina` pode ser larga ([200,400]) nas cenas de espaço. `hud.pilula` ("ETAPA n/5"); `mes` = etapa. Overlay de chuva usa prefixo 🌧️ e regex /12: adaptar para pulo (🦘, /5, sem medidores).

## Teaser (18,38 s) — `pulo/teaser/teaser.json`
[0,4.5] gancho; [19.72,26.6] pulo + 360 t TNT; [42.7,47.0] "mal se mexe, 2.000x menos que um átomo"; [56.6,59.3] Lua + Comenta aqui. Capa: "E SE TODO MUNDO PULASSE?".

## Validação (script)
Cobertura 0->59,3 sem buracos/sobreposição; poses canônicas; gestos <=2,4 s; adesivos sem sobreposição, em x>=700 e dentro da zona; cues dentro da duração e da própria cena; sem erros.

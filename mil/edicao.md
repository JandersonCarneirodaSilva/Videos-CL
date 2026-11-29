# Edição — "E se a humanidade sumisse por 1000 anos?"
Fonte: `mil/timeline.json` (134,0 s para voz de 133,695 s; 30 fps). 30 cenas, de 3,03 s a 7,40 s; cada cena começa 0,2–0,3 s antes da primeira palavra da fala que ela ilustra (hook em 0). Linhas longas viram 2 cenas, cortadas 0,25 s antes da palavra-gatilho (ex.: "bichos" 14,17, "Hoje" 30,41, "E em Chernobyl" 61,21). Nenhuma cena com mais de 7,4 s, e todas têm câmera de/para com deslocamento claro.

## Cenas (id: t0 / pílula / assunto)
hook 0 (E SE...?) metrô alagando, aérea que desce até a boca do metrô | premissa 4,17 (A PREMISSA, flash) | somem 8,80 gente some da rua | resto 13,92 aérea, "o resto fica" | dia1 17,08 (DIA 1, flash) dia vira anoitecer, luzes caem | usina 21,25 noite, usina | metro 27,23 corte do subsolo | piscinas 30,26 água sobe | ratos 35,25 (ANO 1, flash) | bichos 39,30 | raizes 42,45 (ANOS, chuva) | incendio 46,55 (raio, fogo, noite) | floresta 49,98 (DÉCADAS, flash) | pripyat 53,33 (neve opcional) | arvores 56,94 | lobos 61,00 (anoitecer) | concreto 64,12 | pontes 68,75 (chuva) | ano300 72,00 (ANO 300, flash) | radio 76,84 (noite, contador) | seculos 82,82 (SÉCULOS, flash) | ano1000 89,11 (ANO 1000, flash) | rushmore 93,72 | plastico 97,03 | plutonio 100,17 | oceano 103,29 | ceu 109,00 (noite estrelada) | reencontro 115,98 (O REENCONTRO, flash) | aviso 122,35 | gatilho 126,60 (PRÓXIMO "E SE", sol forte = calor).
Variação de luz: dia, nublado, anoitecer, noite, chuva, neve (Pripyat), noite estrelada, sol quente. Só pílulas com respaldo do roteiro: DIA 1, ANO 1, ANOS, DÉCADAS, ANO 300, SÉCULOS, ANO 1000, O REENCONTRO. `mes` = época 0..8 (roteiro). `hud.medidores` = false em todas.
Flash só nas 8 trocas de época (premissa, dia1, ratos, floresta, ano300, seculos, ano1000, reencontro), com whoosh 0,1 s antes; whoosh extra (sem flash) em usina e ceu.

## Cues (todo `t` de adesivo/número = t0 exato da palavra em words.json, verificado por script)
- numero_grande (um por vez, y 430; só 0,1% usa `y:330` porque o contador didático de radioatividade fica abaixo de y 600): 2 dias 3,129; 1000 anos 6,178; 400+ 22,317; 2003 26,97; ~20 piscinas 31,406; 1986 55,149; <40 anos 57,693; 100 anos 66,871; 300 anos 72,248; 0,1% 81,158; 2,5 mm 95,396; 97% 100,485; 1/3 113,614. Cada valor aparece uma vez; todos falados (fatos F16, F1/F2, F3, F13/F14, F31, F25/F27, F65, F18, F61, tema). Pedido ao overlay: o campo opcional `y` do numero_grande (padrão 430); hoje só é lido o texto.
- adesivos x=840, y=1500, um por vez (sem sobreposição), só texto sem número novo (Apagão, Pripyat, Mil anos depois...), nenhum atravessa um flash. "2 dias" e "2003" cruzam cortes sem flash.
- sfx (sempre um por evento): pop nos números; whoosh nas trocas; agua (alagaria 2,08; "enche" 29,54; rios 87,72), apagao (luzes 20,23), thump (telhados caem 45,85), fogo (incêndio 48,78), passaros (floresta 51,56; mata fechada 119,87), lobo (62,24), desmoronar (ceder 71,60; caiu 75,43), vento (oceano 104,05), grilos (À noite 109,26), estrelas (Via Láctea 111,84), sino (convite 126,85).

## Gestos
107 segmentos contíguos 0–134, nenhum >2,4 s, só poses canônicas. Apontando_camera nos números; pensando em perguntas ("E se...", "Qual é o próximo e se?", "O que sobra?"); encolhe_ombros em estimativas ("cerca de", "estimam", "mudam de vida", "ainda sobra"); pare em cuidado (Sem manutenção/Sem ela, césio, Mas cuidado); oculos_escuros em "Agora imagina voltar" e em "calor"; ideia em "desligam sozinhos"; joinha final em "Comenta aqui". Lacunas preenchidas com maos_abertas, apresentando, indicador_cima, punhos, hang_loose etc. rodando sem repetir adjacente (o animador pode refinar).

## Pedidos ao cenógrafo
Qualquer campo numérico de `clima` pode vir como `{"de":a,"para":b}` (interpola suave ao longo da cena). `luz` traz `hora` (dia, nublado, anoitecer, noite, chuva, neve, noite_estrelada, dia_quente) e, quando há transição interna, `luz.para` com ceu/hemi/sol/neblina de destino (dia1: dia -> anoitecer; incendio: anoitecer -> noite). Convenção de lugares (câmeras usam isto): cidade em (0,0,0) raio ~30 (rua principal em z>0, boca do metrô em (0,0,10)); subsolo/metrô logo abaixo, y -3 a -8; usina+barragem em (70,0,-30); Monte Rushmore (monumento de pedra) em (-90,22,-40) a oeste; mar/costa em z>=40; ponte em x -10..-30.
Campos de `clima` (todos 0..1 salvo indicação):
- `ano` 0..1000 contínuo: idade da cidade (envelhecer tudo); 0,003 = 1 dia, 1 = 1 ano, 300, 1000.
- `luzes`: janelas e postes acesos (1 -> 0 em dia1 = apagão). `noite`: escurece e liga céu/estrelas mesmo com `luz` fixa. `estrelas`: densidade; `via_lactea`: faixa da galáxia (pico no `ceu`). `calor`: miragem e sol forte (gatilho).
- `gente`: pedestres e carros (some na cena "somem"; 0,15 no reencontro = humanos voltando de longe).
- `agua_metro`: nível d'água no subsolo (0 seco, 1 cheio); `corte_subsolo`: câmera vê o corte do chão (metro/piscinas; no hook sobe de 0,3 a 0,9 com a água subindo).
- `vegetacao`: árvores/arbustos e trepadeiras sobre prédios (0,05 a 1); `mato`: capim e raízes entre o asfalto; `rachaduras`: asfalto/calçadas rachando com raízes; `ruina`: telhados caindo, paredes e prédios desabando, pontes cedendo (0,97 aos 1000 anos: só estruturas grossas ficam); `ferrugem`: aço oxidado (concreto/pontes).
- `animais`: bichos soltos (ratos, cães, vacas, cervos, lobos, cavalos); `lixo`: sacos/lixo na rua (cai com o tempo); `plastico_po`: plástico virando pó/fragmentos coloridos no chão.
- `fogo` (0..1: incêndio sem bombeiros); `relampago` (bool); `chuva` e `neve` (0..1).
- `reator` 1 -> 0: usina apagando sozinha (scram: brilho cai); `radioatividade` 1 -> 0,001: contador/medidor didático no mundo (posicione abaixo de y 600; numero_grande fica em y 330 nessa cena).
- `rios` 0..1: rios mudam de curso (leito novo aparece); `co2`: 1 -> 0,6 (indicador discreto no `oceano`).
Todos independentes: valores ausentes valem 0 (ou o da cena anterior, ao critério do cenógrafo).

## Validação (script, mil/ — ver relatório)
Cobertura 0->134 sem buracos nem sobreposição; 30 cenas (3,03–7,40 s); todos os `t` dentro da duração; todo adesivo/número casa com t0 de palavra; adesivos sem sobreposição, x>=830 e na zona 1280–1860; números sem sobreposição; sem cue cruzando flash; poses canônicas; gestos <=2,4 s contíguos; sem sfx duplicado no mesmo t.
## Teaser (19,55 s)
`mil/teaser/teaser.json`: [0,4.17] gancho; [17.08,21.25] primeiro dia/luzes; [61.0,64.12] lobos e cavalos; [109.0,113.15] Via Láctea; [126.85,130.8] convite. Capa: "E SE A HUMANIDADE SUMISSE POR 1000 ANOS?".

# Relatório QA — "E se chovesse por um ano?" (export/e-se-chovesse-por-um-ano.mp4)
Revisor QA. Nada foi corrigido; scripts e quadros em `chuva/qa/` (decode.py, boca.py, boca2.py, montagem_boneco.py, amostras.py, legenda_qa.py, inteligib.py, whisper_qa.py, whisper_voz.py; quadros/trocas_*.jpg, amostra_1..5.jpg, realidade_b_sequencia.jpg, halo_boca_zoom.jpg, pare_corte_t2.0.png).

## Veredito
Tecnicamente aprovado (formato, volume, pico, sem pretos/congelados, boneco, legenda, números). NÃO aprovado sem ressalvas em 3 pontos: (1) a mixagem deixa a voz ininteligível em 4 trechos (Whisper erra só no MP4; a voz pura sai 100% certa), (2) o gráfico "26x" do mês 12 não mostra a barra de "1 m" (cortada pela borda), (3) 26x e 27x na mesma fala (mesma razão, dois números).

## Tabela
| # | Item | Resultado | Evidência |
|---|---|---|---|
| 1 | Formato | OK | 1080x1920, 30/1 fps, 1716 quadros, h264 High yuv420p, aac LC 48 kHz estéreo, 57,200 s (<=62). Vídeo e áudio ambos start 0 / dur 57,200000 (dif 0 ms); palavras do words.json x Whisper do MP4: mediana 0 ms, 91% dentro de 80 ms. Info: 63 MB (8,6 Mbps) |
| 2 | Volume | OK (raspando no pico) | ebur128 no MP4: -14,1 LUFS, LRA 5,1, pico real -2,3 dBTP (limite -1,5: folga 0,8 dB) |
| 3 | Preto/congelado | OK | blackdetect (d 0,03) e freezedetect (n 0,0005, d 0,3): 0 eventos |
| 4a | Boneco: ritmo de poses | OK | timeline: 36 gestos em 57,2 s = 1,59 s/pose; maior 2,3 s. No vídeo há cortes extras do host (ex.: 11,07 s e 32,83 s), maior intervalo entre cortes ~2,4 s. Nenhuma pose >4 s |
| 4b | Boneco: duplo/fantasma | OK | 35 trocas vistas em 7 quadros cada (trocas_1..6.jpg): cortes secos, sem dois bonecos; trocas coincidem com flash de cena ficam só esbranquiçadas. Corte ocorre ~2 quadros (67 ms) depois do t0 da timeline. Sem halo em fundo escuro (halo_boca_zoom.jpg) |
| 4c | Boca x voz | OK com ressalva | A boca REAL está perto de (300,1480), ~40 px abaixo do (300,1440) do enunciado (1440 é nariz/olhos). Caixa 130x70 em (300,1478): mediana das correlações dentro de cada pose entre variação de luminância e env.json = 0,65 (controle no peito 0,17; olhos 0,05). Global 0,30 (misturam poses). Pontos fracos: 12,6 s (0,16), 32,3 s (0,09), 55,8 s tchau (0,11). Boca fechada vira um traço cinza fino (pouco legível) |
| 4d | Boneco: recorte | FALHA leve | pose "pare" (1,3–3,0; 15,7; 20,9; 39,2 s): polegar cortado em linha reta em x≈518 (pare_corte_t2.0.png). O PNG já vem cortado (6% das colunas da borda direita opacas) |
| 5 | Legenda | OK | 53 grupos, 0 sobreposições, largura máx 855 px, esq 112 / dir 968 (margens ok), centro y≈1195 (faixa 1118–1268). Amarelo nos quadros: concordância 91% com words.json, melhor deslocamento 1 quadro (33 ms) (<=80 ms). Grupos de 2–4 palavras, 19 caracteres no máximo. Obs.: a cabeça do boneco encosta na base da faixa (y~1232–1268) em vários quadros (permitido pelo contrato, mas apertado) |
| 6 | Imagem | ATENÇÃO | 38 quadros vistos (amostra_1..5.jpg; todas as 9 cenas, 3 relâmpagos, 7 números, 18 adesivos). Todas as cenas mudam (dif inicio-fim 23–65). Problemas abaixo (P3, P4, P6, P7, P9) |
| 6b | Medidor x pílula | OK | 2,2 m/mês confere: mês1 2,2; mês3 6,6; mês6 13,2; mês12 26,5 (visto em 12,9; 17,1; 18,8; 23,9; 26,9; 33,0 s). Ressalva: água na régua do prédio no mês1 ~1 m e 4 m no mês 12 (mundo limitado), enquanto o medidor mostra lâmina caída (2,2 / 26,5) |
| 7a | Trovão x relâmpago | OK | brilho do vídeo salta em 20,9 / 31,3 / 35,2; stem sfx inicia em 20,900 / 31,300 / 35,200 (diferença 0). Extras: flashes em 18,47 e 32,83 s sem trovão; trovão em 0,10 s sem relâmpago (cena hook) |
| 7b | Chuva x clima | ATENÇÃO | stem de chuva (>3,5 kHz) cresce: -40 / -31 / -26 / -24 / -25 / -22 dB (chuva 0,15→1,0). Na mixagem final a mesma banda só vai de -34 a -29 dB e cenas sem chuva ficam em -31: o compressor/voz achatam a diferença |
| 7c | Música x voz | OK | música ~45 dB abaixo da voz na banda 300–3400 Hz (p5 27 dB). Quem mascara é chuva e SFX (P1) |
| 7d | Whisper x roteiro | FALHA | ver P1 |
| 8 | Fatos | ATENÇÃO | ver tabela de números e P2, P5, P8 |
| 9 | Coerência didática | OK com ressalva | "Num lugar só" (0 s), "nesse ritmo recorde, numa região" (7 s), adesivos "Cherrapunji, Índia" e "Ritmo recorde", medidor "NO RITMO DO RECORDE" e "no mundo todo seria impossível" deixam a premissa clara. Ressalvas: só o adesivo cita Cherrapunji (1 s, sem fala), nunca diz que o recorde é de 1860-61; a cena do ano é uma cidade genérica |

## Problemas priorizados
P1 ALTA — Voz mascarada por SFX/chuva (responsável: sonoplasta). Whisper no áudio puro (voz_completa.mp3) = roteiro quase literal; no MP4: "Já choveu"→"Já subiu/surgiu", "os rios enchem"→"o cruze enche", "deslizam"→"explizam", "No fim do ano"→"No segundo ano". Coincidem com trovão 0,1 s (sobre a 1ª palavra!), whoosh 15,7, trovão 20,9, trovão 31,3/whoosh 30,9. Voz/resto (300–3400 Hz, janelas de 100 ms de fala): mediana 7,9 dB, 25% das janelas <0 dB; mes12 média -4,3 dB (chuva 1,0 em cima da voz); piores 0,4–1,5 s, 10,5 s, 15,6–16,5 s, 21,2 s, 29–33 s, 35,8–37,3 s. Pedido: baixar trovões/whoosh sob a fala (ou deslocar o trovão de 0,1 s para antes da voz / ducking das SFX), reduzir a chuva em mes12 na banda 1–4 kHz.
P2 MÉDIA — "26x" (31–36 s) e "27x" (40,8 s): é a mesma razão (26,5–26,7: F32/F34) falada como dois números; HUD mostra 26,5 m e o número grande "26 m" (truncado de 26,461). Pedir ao pesquisador/roteirista para unificar ("quase 27 vezes" nas duas, ou "26,5").
P3 MÉDIA — Gráfico do mês 12: a barra de "1 m" (referência da média global) fica na borda direita, rótulo "1m" cortado (36,9 s); a 2ª barra azul alta parece outra régua; o rótulo "26 m" da régua fica atrás do cartão do medidor (36–37 s). O "26 vezes" não é legível visualmente (cenografo-3d: reenquadrar câmera x, aproximar a barra de 1 m; ver amostra_3.jpg, 34,98 e 36,28 s).
P4 MÉDIA — Torre "5x" (48–50 s): topo da pilha cortado pela borda superior e perto da pílula; contam-se ~4,5 blocos (realidade_b_sequencia.jpg, amostra_4.jpg). Além disso F35 dá ~6,2x (2.100/340 W/m²) e a tela mostra "5x" sem "+"; "mais de 5 vezes" falado é correto, o visual é conservador (cenografo-3d / editor-cortes).
P5 MÉDIA — Fontes: F35 usa 340 W/m² e F34 usa 510 milhões km², ambos marcados como conhecimento geral não confirmado no fatos.json (confiança "media"); L2 tem fatos F31/F17 mas "rios enchem" não está em nenhum fato citado (usar F18/F19 ou F20). A sequência "mês 3 deslizamento / mês 6 lavoura" é narrativa, sem fonte de calendário (pesquisador: nota "ilustrativo"). Adesivo "Metade da safra" omite o "até" de F23 (soja alagada >4 dias até -50%; trigo -20 a -50%) (editor-cortes: "Até metade da safra").
P6 MÉDIA — Adesivos colidem com a mão do boneco: 3,6 s (Cherrapunji), 30,35 s (Risco de doenças), 36,28 s (Chuva média do planeta), pose indicador_cima chega até x≈640 contra zona de adesivo 500–1060 (animador-personagem ou editor-cortes: mover adesivo para x>=700 ou trocar de pose). Adesivos ainda dentro da zona: máx. x≈1053 (raspando 1060).
P7 BAIXA — Pose "pare" com polegar cortado (4d) (animador-personagem; arquivo vem do modelador-personagem).
P8 BAIXA — Flashes não planejados em 18,47 e 32,83 s sem trovão; trovão a 0,10 s sem relâmpago (cenografo-3d/sonoplasta).
P9 BAIXA — Início de realidade_b (43,3–44,2 s): chão cinza quase vazio por ~0,8 s; "9 dias" aparece em 44,5 s mas o 9º azulejo só em ~45,8 s (cenografo-3d: adiantar o contador).
P10 BAIXA — Mundo mostra água de até 4 m com medidor em 26,5 m (é lâmina de chuva, F4 observa isso); falta uma frase/ícone que diferencie "chuva caída" de "nível da água" (roteirista, opcional).

## Números no vídeo (tela e fala) → fato
| Número | Onde | Fato | Obs. |
|---|---|---|---|
| 26 m / "vinte e seis metros" / 26,5 m (medidor) / pílula "26 METROS EM UM ANO" / régua 26 m | 0,7; 33; fala L0, L5 | F4 (26.461 mm, OMM) | 26 vs 26,5: arredondamento diferente na mesma tela |
| Cherrapunji, Índia | 3,1 s adesivo | F4 | ok; ano 1860-61 não citado |
| 2,2 m/mês, "mais de dois metros", "+2 m" | 10,6–16,6; 12,2 s | F31 (2.205 mm) | ok |
| Medidor 4,9 / 6,6 / 10,5 / 13,2 / 18,4 / 21,3 / 26,5 m; MÊS 1,3,6,12/12 | HUD | F31 (×meses) | coerente; 12 meses |
| "26x" / "vinte e seis vezes a chuva média" | 34,3 s | F32 (26,5–26,7) | ver P2 |
| "27x" / "vinte e sete vezes a chuva real" | 40,8 s | F34 (26,7) | ver P2 |
| "9 dias" / "nove dias" / tiles 1–9 | 44,5 s | F11 (8,9±0,4 d) | ok, simplificação "guarda 9 dias de chuva" |
| "5x" / "mais de cinco vezes a luz do Sol" | 48,4 s | F35 (6,2x; teto 4,3 m/ano) | ver P4/P5 |
| 1 m (barra de referência), "Chuva média do planeta" | mes12 | F1 (~1.000 mm) | barra cortada (P3) |
| Régua 5–25 m e prédio ~9 andares | hook/mes12 | F4 (escala); prédio ~27 m = conhecimento geral | ok, sem fonte formal |
| "até metade da safra" | L4, adesivo | F23 | ver P5 |
Nenhum número sem fonte ou contra a pesquisa; os que passaram raspando: 26 vs 27, "5x" vs 6,2x, F35/F34 dependentes de constantes não verificadas.

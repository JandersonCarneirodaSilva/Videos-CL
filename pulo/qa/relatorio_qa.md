# Relatório QA — "E se todo mundo pulasse ao mesmo tempo?" (export/e-se-todo-mundo-pulasse.mp4)
Revisor QA. Nada foi corrigido. Scripts em `pulo/qa/` (decode.py, boca.py, boca2.py, legenda_qa.py, legenda2.py, inteligib.py, inteligib2.py, whisper_qa.py, amostras.py, montagem_boneco.py, pulo_boneco.py, pulo_multidao.py, capstrip.py); quadros em `pulo/qa/quadros/` (amostra_1..8.jpg = 59 quadros; trocas_1..7.jpg = 38 trocas de pose; pulinho_20_55.jpg; reacao_33_3.jpg; multidao_pulo.jpg; no_ar_pes.jpg; entrada_boneco_0s.jpg; adesivo_RI_borda.jpg; leg_terra.jpg). Transcrição Whisper do MP4: `pulo/qa/whisper_mp4.txt`, `whisper_words.json`.

## Veredito
Tecnicamente sólido (formato, volume, pico, sem pretos/congelados, boneco, números). Aprovado com 1 ressalva ALTA/MÉDIA de sincronia: a legenda (e adesivos/números de 21 a 25 s) vai 0,4–0,9 s ADIANTADA da voz na linha L3, por `words.json` errado. Resto são ressalvas médias/baixas.

## Tabela
| # | Item | Resultado | Evidência |
|---|---|---|---|
| 1 | Formato | OK | ffprobe: 1080x1920, 30/1 fps, 1779 quadros, h264 High yuv420p; aac LC 48 kHz estéreo; vídeo 59,300 s = áudio 59,300 s (start 0 em ambos; dif 0 ms). 96 MB / 13 Mbps |
| 2 | Volume | OK (raspando no limite estrito) | ebur128 no MP4: -14,0 LUFS, LRA 1,7, true peak -2,8 dBTP (limite -1,5, folga 1,3 dB) |
| 3 | Preto/congelado | OK | blackdetect (d 0,03) e freezedetect (n 0,0005, d 0,3): 0 eventos |
| 4a | Boneco: ritmo de poses | OK | timeline: 39 gestos, média 1,52 s/pose, máximo 2,40 s (<4 s). No vídeo, 63 picos de variação no recorte do boneco, casando com os t0 (+2 a 3 quadros) |
| 4b | Nunca dois bonecos | OK | 38 trocas × 7 quadros (trocas_1..7.jpg): cortes secos, sem pose dupla nem fantasma. Entrada do boneco desliza da esquerda em 0,07–0,13 s (cortado na borda por 3 quadros; entrada, não defeito) |
| 4c | Pulinho em 20,55 | OK | pulinho_20_55.jpg: agacha 20,43–20,50, sobe 20,57, pico ~20,75–20,85, pouso 21,05 (troca de pose). Amplitude ~50 px |
| 4d | Reação em 33,3 | OK (leve) | reacao_33_3.jpg: 33,27 cabeça desce/inclina (thump), pose pare→apontando em 33,37–33,40 (~100 ms após a timeline, inclui antecipação). Reação discreta, só 0,9 s de tremor |
| 4e | Boca x voz | OK | caixa 130x70 em (300,1478) (a boca real fica ~40 px abaixo do 1440 do contrato): mediana das correlações dentro de cada pose (std de luminância × env.json) = 0,68; controle no peito 0,02. Fracos (<0,3): 0,0 s (0,32 só 8 quadros), 3,0 s (0,03), 6,0 s (-0,11), 15,1 s (-0,53), 19,7 s (-0,07), 33,3 s (0,22). Ver P8 |
| 5a | Legenda: margens/faixa | OK | 54 grupos, 0 sobreposições, largura máx 836 px, esq 121 / dir 959, destaque entre y 1118–1226; cortes: nenhum. Cabelo do boneco encosta na base do texto em 20,25 e 31,0 s (permitido) |
| 5b | Legenda: timing vs voz | FALHA parcial | legendas.json = words.json (dif 0 ms). Render concorda com legendas.json (destaque 1 quadro depois, mediana +33 ms). Mas words.json vs voz real (Whisper no MP4, energia de voz_n.wav): 81% das palavras dentro de ±80 ms, 88% ±150 ms; mediana 13 ms. Piores: L3 inteira — "Juntos," legenda 21,06 s, voz 21,58 s; "energia" 22,02 vs 22,5; "trezentas e sessenta" 22,98–24,9 vs voz "360" 23,4–24,9; "pulo!" 20,52 vs voz 20,70 (boing cobre a pausa); L5 "Igual descer" 35,77 vs 36,2 s. Ver P1 |
| 6 | Imagem | OK com ressalvas | 59 quadros vistos (0–5 s, antes/durante/depois do pulo, átomo, cancelam, gatilho, todas as 9 cenas, todos os adesivos). Todas as cenas mudam. Problemas: P3, P4, P5, P7 |
| 6b | Halos/recortes de pose | OK | sem halo em fundo claro/escuro nos quadros vistos; pose "pare" sem corte no 32,6–33,4 s |
| 7 | Voz inteligível | OK com ressalvas | Whisper (faster-whisper small) no MP4 = roteiro quase literal: números em dígitos ("360", "9", "12 trilhões", "2 mil"), "pousa"→"pôsa", "Só que" virou continuação sem ponto; 100% das 9 frases reconhecidas. Voz/resto 300–3400 Hz com `_bed.wav`: mediana 33,8 dB, p5 10,7, mínimo -17 dB; 8 janelas <3 dB, em 19,6, 20,5–20,6 (boing/riser exatamente na pausa antes de "pulo", sem sobrepor voz real), 35,7, 42,8, 54,8 s. Nenhuma troca de palavra no Whisper nessas janelas. (inteligib.py usa stems pós-ganho e dá números piores; use inteligib2.py) |
| 8 | Fatos | OK com ressalvas | tabela abaixo; P2 |
| 9 | Clareza da premissa | OK com ressalva | "Premissa: todo mundo, no mesmo instante" falado, pílula "A PREMISSA", pin, adesivo "Todo mundo, junto" — clara. Ressalva P6 |
| 10 | "Pulo" visual = sincronia | OK fraco | multidão (multidao_pulo.jpg): topo sobe 17–20 px (de 1920) e a malha se estica em 20,62–21,3; boneco pula junto. Lê-se como um tremor/subida, não como "milhões pulam juntos"; ver P5 |
| 11 | Rhode Island plausível | OK fraco | retângulo amarelo com pin "Rhode Island (EUA)" e multidão densa (18,6–20 s); sem mapa, sem escala nem comparação (a cidade de brinquedo de 4–12 s não tem relação de tamanho). Plausível como "campo cheio", não verificável. Ver P5 |

## Problemas priorizados
P1 MÉDIA-ALTA — `words.json` desalinhado na L3 e parte da L5 (responsável: locutor refazer tempos com Whisper por palavra, não "redistribuição por nº de letras" como diz voz.md; legendista reprocessa). Legenda, adesivos "Energia do pulo" 22,02 e número "360 t" 22,98 saem 0,4–0,9 s antes da voz falar; em 36,2 s "Igual descer" idem. Prova: voz_n.wav tem segmentos de fala 20,76–21,08; 21,58–22,24; 22,48–23,34; 23,44–24,86; 25,03–26,01 e 36,20–37,89, e a legenda já mostra "Juntos" em 21,06.
P2 MÉDIA — "2.000x / duas mil vezes menos que um átomo" (44,15 s) não consta em fatos.json como valor: F12 diz "<1 átomo" e, na observação, "mais de mil vezes menor" (conta própria 5e-14 m ≈ 1e-10/2000). Aritmética confere, mas o fato citado em L6 (F10,F13,F12,F15) não traz o 2000; F15 é velocidade (2,6e-13 m/s), não deslocamento. Pesquisador: registrar F37 "deslocamento ~5e-14 m, ~2.000x menor que 1e-10 m" com a conta; roteirista citá-lo.
P3 MÉDIA — Colisão adesivo × mão do boneco nas poses indicador_cima/ideia, quando a mão vai até x≈640–670 e o adesivo (x=800, largura ~560) começa em ~500: 3,3 s (Menos que um átomo), 7,3 s (Premissa), 17,2 e 18,6 s (Rhode Island; borda direita em x≈1058, no limite 1060), 46,5 s (átomo), 54,2 s (E se agora). Responsável: editor-cortes (x≥ 860, ou trocar pose) ou animador.
P4 MÉDIA — "2.000x" amarelo cobre o núcleo do átomo em 44,5–46 s (número grande sobre o objeto); o átomo mostra núcleo+órbitas, sem relação visual de escala com a Terra/pessoas (a ideia "2 mil vezes menos" não aparece desenhada). Responsável: cenografo-3d (régua/seta mostrando o deslocamento como ponto minúsculo) e editor-cortes (número em outra altura).
P5 BAIXA-MÉDIA — Pulo da multidão sutil na vista distante (±20 px) e Rhode Island sem referência de escala; a ideia "juntos no mesmo instante" depende da fala. Responsável: cenografo-3d (exagerar subida em 20,6–21,3, ou câmera mais baixa; mostrar contorno RI ao lado da área do chão).
P6 BAIXA — Premissa: "um pulo de uns 30 cm" = F16 (20–49 cm, adotado como ilustrativo, confiança média); os 3 por m² vêm de RI-terra (F9 media). Um espectador pode supor que "3/m²" cabe no vídeo da multidão visual (parece mais denso que 3/m²). Responsável: roteirista (nota "em média").
P7 BAIXA — Cena "cancelam" 48,2–49,4 s mostra pessoas/setas concentradas em um canto do globo, contradizendo "espalhados"; só ~50 s fica distribuído. "+" não mostra soma zero. Responsável: cenografo-3d.
P8 BAIXA — Boca: correlação fraca em poses com mão perto do rosto ou virada: 3,0 s e 19,7 s (punhos_b, -0,07), 15,1 s (apresentando, -0,53 por mão/camisa). Responsável: animador-personagem.
P9 BAIXA — env.json não é 0..1 (máx 1,644, p95 1,0 segundo voz.md); 1777 quadros contra 1779 do vídeo. Responsável: locutor (só documentação).
P10 BAIXA — Pico real -2,8 dBTP e LRA 1,7 (compressão forte, mix chapado); pós-processamento do AAC folga ok.

## Números no vídeo (fala/tela) → fato
| Número | Onde | Fato | Obs. |
|---|---|---|---|
| "menos que um átomo" | 0 s, 3,06 s, 46,4 s | F12 | OK |
| 30 cm | 10,98 s | F16 (20–49 cm, média ilustrativa) | OK, confiança média |
| 8 bi / 8 bilhões | 13,6 s | F1 (8,2 bi) | OK, arredondado p/ baixo |
| Rhode Island, "3 por m²" | 17–19 s | F9 (2.678 km²) → 3,1/m² (F34 obs.) | OK (3,06 exato ≈ 3) |
| 360 t / 360 toneladas de TNT | 22,98 s | F20/F21 (358 t) | OK; é energia potencial mínima (F20 obs.), omite "mínimo" |
| 0,5 s | 27,12 s | F18 (0,49 s) | OK |
| 9 km/h | 33,8 s | F35/F18: v=2,43 m/s=8,7 km/h | OK; derivado, sem número em F18 |
| "degrau alto" | 35,8 s | F35 (baixa) | qualitativo, sem fonte |
| 12 trilhões / "12 tri x" | 39,3 s | F13 (1,2e13) | OK |
| "2.000x" / "2 mil vezes menos" | 44,15 s | F12 obs. (conta própria) | ver P2 |
| ETAPA n/5 | HUD | timeline | OK, coerente com cenas 1..5 |
Nenhum número sem origem; "9 km/h", "2.000x" e "360 t" são derivados (conta própria) e merecem linha explícita em fatos.json.

## Passou raspando
Pico -2,8 dBTP (ok); legenda L3 desalinhada (P1); adesivo RI a 2 px do limite 1060.

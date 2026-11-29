# Relatório QA — "E se a humanidade sumisse por 1000 anos?" (export/e-se-a-humanidade-sumisse-1000-anos.mp4)
Revisor QA. Nada foi corrigido. Scripts em `mil/qa/` (decode.py, amostras.py, medidor.py, adesivos_borda.py, montagem_boneco.py, pose_video.py/pose_video2.py, boneco_ritmo.py, boca.py, legenda_qa.py, legenda_qa2.py, legenda_render.py, cues_qa.py, verif_cues.py, inteligib2.py, whisper_qa.py, whisper_cmp.py, movimento_cenas.py) e saídas `*.out`/`*.txt`. Quadros em `mil/qa/quadros/`: amostra_01..13.jpg (103 quadros, TODAS as 30 cenas em início/meio/fim + os 14 números grandes), adesivos_1..2.jpg (49 adesivos), trocas_01..11.jpg (106 trocas de pose x 6 quadros; vistas 01, 03, 06, 08), pare_polegar.jpg, medidor.jpg/medidor2.jpg, legenda_vs_boneco.jpg. Transcrição Whisper do MP4: `whisper_mp4.txt`, `whisper_words.json`.

## Veredito
Tecnicamente sólido (formato, volume, pico, sem preto/congelado, boneco, boca, legenda limpa, cues no t0). Aprovável, com ressalvas: (1) legendas/cues com 3 palavras 0,2–0,5 s adiantadas e 89,8% (não 90%) das palavras em ±80 ms; (2) "2,5 mm" cobre os rostos do Rushmore; (3) várias cenas ilegíveis (vegetação/primeiro plano) justamente nas explicações de 89–109 s; (4) afirmações sem a ressalva pedida pela pesquisa (metrô "2 dias", usinas).

## Tabela
| # | Item | Resultado | Evidência |
|---|---|---|---|
| 1 | Formato | OK | ffprobe: 1080x1920, 30/1 fps, 4020 quadros, h264 High yuv420p; aac LC 48 kHz estéreo; vídeo 134,000 s = áudio 134,000 s (start 0 nos dois; dif 0 ms); 138,6 MB / 8,1 Mbps. 134 s <= 135 s (pedido 2:15) e <= 140 s (contrato) |
| 2 | Volume/pico | OK (pico com folga 1,3 dB) | ebur128 no MP4: -14,0 LUFS, LRA 1,9, true peak -2,8 dBTP (limite -1,5). LRA baixo = mix chapado |
| 3 | Preto/congelado | OK | blackdetect (d 0,03) e freezedetect (n 0,0005, d 0,3): 0 eventos (`blackfreeze.txt` vazio). Todas as 30 cenas mudam (dif início-fim 28-89 em 0-255, `movimento_cenas.out`) |
| 4a | Boneco: ritmo | OK | No VÍDEO (máscara de pele, `pose_video.out`): 98 trocas, 1 a cada 1,37 s; maior permanência 2,40-2,50 s (3 casos 2,47-2,5 = 33,1, 106,6, 4,5 s; 1-3 quadros de tolerância do detector). Timeline: 107 gestos, média 1,25 s, máx exatamente 2,40 s. RASPANDO no limite 2,4 s |
| 4b | Nunca dois bonecos | OK | 40 trocas vistas (6 quadros cada): cortes secos, nenhum fantasma/duplo; nos flashes de cena o boneco clareia junto (ok) |
| 4c | Pose "pare" / polegar | OK | pare_polegar.jpg (6 ocorrências, 12 quadros): polegar fechado com ponta arredondada, sem corte na borda (remendo do host; arte original segue cortada, ver B4) |
| 4d | Boca x voz | OK | caixa 130x70 em (300,1478): corr(std de luminância, env.json) 0,40 global (olhos 0,02, peito 0,03, fundo 0,02); dentro de cada pose (74 poses): mediana 0,67, controle 0,04; 63/74 (85%) >= 0,3. Atraso ótimo 0 quadros. Fracos: 41,9 (punhos_a -0,79), 77,0 (hang_loose -0,61), 72,2 (-0,35) etc. (mão/ângulo; `boca.out`) |
| 5a | Legenda: faixa/margens/corte | OK | 121 grupos, 0 sobreposições, largura máx 841 px ("Ninguém faz manutenção", margem >=119 px de cada lado); texto centrado em y~1195 nos 103 quadros (faixa 1118-1268), nada cortado; destaque amarelo (falada) e azul (números) corretos |
| 5b | Legenda: texto = words.json | OK | legendas.json t0 = words.json (dif 0 ms em 293 pares); render segue legendas.json (melhor atraso 0-33 ms, concordância 90%) |
| 5c | Legenda: ±80 ms da fala | FALHA marginal | Whisper no MP4 vs words.json: 294/327 casadas, **89,8% em ±80 ms**, 92,9% em ±150 ms, mediana +5 ms. Energia do voz_n.wav (limiar após pausa): 61,9% em ±80 ms e 98,4% em ±150 ms (onsets de palavras curtas/átonas imprecisos); fronteira vs vale de energia: 83,7% / 97,5%. Meta 90% não atingida por pouco. Outliers reais (energia confirma): "prédios" 12,11 vs voz 12,54; "pontes" 69,50 vs 70,00; "só" 33,51 vs ~33,74; "usinas" 12,96 vs 13,28; "um" 47,48 vs 47,88; "já" 58,69 vs 59,02; "bronze" 91,9 vs 92,26. Ver M1 |
| 5d | Cues no t0 da palavra | OK com 3 exceções | 62 cues adesivo/número: todos exatamente no t0 da palavra-gatilho de words.json (dif 0 ms). Contra a voz real: 57 em ±150 ms; fora: "Tudo fica" 12,109 (voz 12,54, -0,43 s), "Pontes cedem" 69,505 (voz 70,0, -0,5 s), "Só Nova York" 33,505 (~-0,2 s). Mesma causa de M1 |
| 6 | Imagem | OK com ressalvas | 103 quadros + 49 adesivos vistos; cenas todas cobertas. Problemas A1, A2, M2..M6, B1..B3 |
| 6b | Halos/recortes de pose | OK | sem halos nos quadros vistos; adesivos todos dentro do quadro (direita máx ~1070 px) |
| 7 | Inteligibilidade | OK | Whisper (small) do MP4 vs roteiro: similaridade 0,983, WER ~2%; diferenças só "E se a"→"e sua" em 4,4 s ("E" 0,16 s antes da fala, emendado com "dois dias."), "césio"→"sésio", "cavalos"→"cavalo". Voz/resto 300-3400 Hz (inteligib2): mediana 41,0 dB, p5 21,0, mín 5,1 dB (90,5 s, "Pedra, bronze..."), <10 dB só 3 janelas (28,2, 30,9, 90,5); nenhuma <3 dB |
| 8 | Fatos | OK com ressalvas | tabela abaixo; M7..M9, B4..B6 |
| 9 | Duração/ritmo | OK com ressalva | 30 cenas (3,0-7,4 s, nenhuma >12 s), flash por época, 98 trocas de pose, 62 cues. Ver M6 (monotonia verde nos últimos 45 s) |

## Problemas priorizados
**ALTA**
- A1 — `2,5 mm` (95,4-97,0 s, y~430) cobre os 4 rostos do Monte Rushmore (quadros 95,90 e 96,78 em amostra_10.jpg), o elemento didático da cena. Responsável: editor-cortes (número y mais alto/baixo ou lateral) ou cenografo-3d (subir a escultura).
- A2 — Cenas em que o assunto falado NÃO aparece (vegetação/primeiro plano tapa tudo): `concreto` 64,1-68,8 (só folhas, "Concreto armado... 100 anos" sem concreto), `ano1000` 89,1-93,7 ("Pedra, bronze e vidro": só árvores), `plastico` 97,0-100,2 (tronco e blocos cinza; "virou pó" não se vê), `pripyat` 53,3-56,9 (blobs verdes + hexágonos brancos; só o "M" do metrô de NY, que nada tem a ver com Pripyat), `raizes` 42,5-46,5 (asfalto cinza vazio; "telhados caem" em 45,5 sem telhado), `lobos` 61-64 (cavalo marrom em close, lobo não identificável), `oceano` 103,3-109 (água azul 60% do quadro; "oceano absorve" sem nada absorvendo). São ~35 s dos 134. Responsável: cenografo-3d (câmera, afastar vegetação do eixo do assunto, mostrar o objeto) e editor-cortes (câmera).

**MÉDIA**
- M1 — words.json tem 3-7 palavras 0,2-0,5 s adiantadas (lista no item 5c); legenda + adesivo "Tudo fica", "Pontes cedem", "Só Nova York" saem antes da voz; 89,8% em ±80 ms (<90%). Responsável: locutor (realinhar com Whisper por palavra) e legendista/editor-cortes reprocessam.
- M2 — Medidor de radiação (☢) não escala com os números: "0,1%" termina com barra ~38% (76,9 s ~80% -> 82,7 s ~38%); "97% do plutônio" mostra ~35%. Dois valores opostos com a mesma barra. "0,1%" (y 330) cobre o topo do medidor e o símbolo, e o ☢ sobe sob a pílula "ANO 300" em 82,7 (medidor.jpg/medidor2.jpg). Responsável: cenografo-3d (barra proporcional, 0,1% quase vazia/97% quase cheia) e editor-cortes (número em outra posição).
- M3 — Número grande vaza para a cena seguinte: "2003" (26,97-28,47) fica 1,2 s sobre o trem da cena `metro` (27,23+), enquanto a voz já está em "Sem bombas". Responsável: editor-cortes (dur 0,25 s mais curta).
- M4 — Colisões boneco x adesivo/legenda: dedo/mão tocam o adesivo em 14,9 (Bichos ficam), 25,2 (Reatores desligam), 85,8 (Só estruturas grossas), 132,1 (Terra parar de girar); a lâmpada da pose `ideia` encosta na legenda em ~24,9 (desligam), 51,6-53,1, 61,2 ("Chernobyl"), 112,5, 132,1. Responsável: editor-cortes (adesivo x>=860) / animador-personagem (ícone).
- M5 — Gancho confuso nos primeiros 4 s: fala "metrô alagaria em dois dias" mas as cenas 0-4 mostram uma rua e a placa do M, sem água visível (só um corte pequeno em 2,08); o tema do vídeo só aparece em 4,4 s. Responsável: roteirista (gancho) / cenografo-3d (alagamento visível).
- M6 — Ritmo/atenção: 30 cenas e muito movimento de câmera/pose, mas de 89 a 134 s (45 s) o fundo é verde dominante (ano1000 55%, plastico 74%, reencontro 63% de pixels verdes) e a voz fica 20 s (89-109 s) explicando coisas não visíveis (pedra/bronze/vidro, plástico, plutônio, oceano). O "M" do metrô aparece em ~20 cenas como âncora (inclusive em Pripyat). 13 cenas <4 s (3,0-3,9 s), todas sobre cortes de fala (aceitável). Áudio com LRA 1,9 (sem dinâmica). Responsável: cenografo-3d/editor-cortes.
- M7 — Não afirmar (pesquisa §3): "2 dias" é estimativa de livro (F16, Weisman/NPR; outra fonte ~36 h) e o hook diz "alagaria em cerca de dois dias" como fato, sem "estima-se"; o número aparece em tela. Responsável: roteirista (atribuir: "estima-se/segundo um especialista").
- M8 — Usinas: L4 diz "os mais de 400 reatores desligam sozinhos, como num apagão de 2003" (F3 = os reatores afetados em 2003, scram automático). Omite que depois há piscinas/diesel/refrigeração sem operador (F4-F7; F7: Weisman diz que usinas falhariam/derreteriam em 1 ano; pesquisa recomenda "muitas usinas sofreriam acidentes"). O vídeo passa a ideia de "usinas desligam e fica tudo bem" até o aviso "lixo perigoso". Responsável: roteirista (+pesquisador confirmar redação).
- M9 — "Rios mudam de curso" (L13), "só resistem estruturas muito grossas" e "vidro" em "pedra, bronze e vidro" sem fato (F68 é barragem; F19 é bronze/Rushmore; "vidro" está nas lacunas da pesquisa). Só L11 tem "estimam". Responsável: roteirista (hedge "estima-se") / pesquisador (fato F-id).

**BAIXA**
- B1 — Números em duas formas: "mil anos" (voz/legenda) x "1000 anos" (número grande/pílula), "um terço" x "1/3", "quatrocentos" x "400+" (convenção da série: legenda fonética, tela em dígitos). Responsável: editor-cortes (decidir).
- B2 — Cavalos selvagens em Chernobyl (F38 diz que foram SOLTOS por humanos em 1998-2004): usado como "natureza volta" na premissa "humanos somem". "Hoje, um terço da humanidade nunca viu" (F61 diz "não vê" a Via Láctea). "~20 piscinas" sem "olímpicas" (F13 é conta nossa, fontes 10-14 milhões de galões). Responsável: roteirista.
- B3 — 97% e 0,1% estão só na observação de F65 (conta nossa, correta: 2^(-1000/24000)=97,1%; 10 meias-vidas de 30 anos=0,098%); 300 anos para "maioria caiu" só tem F71 (livro). Responsável: pesquisador (linhas explícitas em fatos.json).
- B4 — Arte de `pare` ainda tem o polegar cortado no PNG (o host remenda; a correção real é do modelador); `punhos_b` sem lip-sync; trocas de pose de 0,1 s (27 gestos <0,35 s, 14 de 0,1 s) geram piscadas de pose. timeline.json/gestos != pose do vídeo (o host reescreve; ex.: 69,0 e 77,8 `pare` na timeline aparecem como `caneca`; 98 trocas no vídeo vs 106 na timeline; 11 trocas sem gesto). Responsável: animador-personagem / editor-cortes (documentar).
- B5 — env.json tem 4011 valores para 4020 quadros (9 quadros, depois da última palavra, sem efeito).
- B6 — Pílulas vagas "ANOS" / "DÉCADAS" (50-72 s, 22 s sem número) enquanto o texto fala de 40 e 100 anos; pílula "DIA 1" mantém-se durante "dois dias" no hook de volta. Responsável: editor-cortes.

## Números no vídeo (fala/tela) -> fato
| Número | Onde | Fato | Obs. |
|---|---|---|---|
| "dois dias" / 2 dias | 0-4,2 s, 3,13 | F16 (media; estimativa de livro, 36 h-2 dias) | falta atribuição (M7) |
| mil anos / 1000 anos | 4,4-8,8, pílula ANO 1000 | F71 (premissa do usuário) | OK |
| mais de quatrocentos / 400+ | 22,3 s | F1 (413-440), F2 (416) | OK ("mais de 400" é a redação recomendada) |
| 2003 | 26,97 s | F3 (apagão de 2003, NRC) | OK, ver M8 |
| quase vinte / ~20 piscinas | 31,4 s | F13 (13 milhões gal ~ 49 mil m3 ~ 20 piscinas olímpicas, conta nossa) | OK |
| 1986 | 55,15 s | F31 (evacuada em 1986) | OK |
| menos de 40 anos / <40 anos | 57,7 s | F31 (33 anos em 2019) | OK |
| cerca de 100 anos | 66,87 s | F25 (~100 anos, marinho, estimativa) | OK ("com manutenção") |
| 300 anos | 72,25 s | F65 (10 meias-vidas) / F71 | OK p/ radiação; "maioria caiu" só F71 (B3) |
| 0,1% | 81,16 s | F65 obs. (conta nossa correta) | OK; medidor não escala (M2) |
| 2,5 mm (dois milímetros e meio) | 95,4 s | F18 (alta, NPS) | OK; coberto por número (A1) |
| 97% | 100,5 s | F65 obs. (2^(-1000/24000)) | OK |
| um terço / 1/3 | 113,6 s | F61 (~1/3 não vê a Via Láctea) | "nunca viu" > "não vê" (B2) |
| DIA 1 / ANO 1 / ANO 300 / ANO 1000 | HUD | timeline | OK |
Lista "não afirmar": respeitadas (sem "usinas explodem", sem "plástico 450 anos", sem "Golden Gate cai em X", sem "CO2 volta ao normal", sem "Chernobyl prova que radiação não faz mal", sem Varosha/Voyager/pirâmide); violada em parte: número exato de dias do metrô sem citar que é estimativa de livro (M7).

## Passou raspando
Permanência máxima de pose 2,40 s (limite 2,4); legenda 89,8% (meta 90%); voz/resto mínimo 5,1 dB em 90,5 s; pico -2,8 dBTP (ok, folga 1,3 dB); duração 134 s (limite 135).

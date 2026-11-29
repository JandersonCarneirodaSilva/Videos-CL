# Notas de postagem — "E se chovesse por um ano?" (série "E se…")

Formato: **vertical 1080x1920, 30 fps, 57,2 s** (`export/e-se-chovesse-por-um-ano.mp4`), legenda dinâmica, ~-14 LUFS.

> **Leia antes de postar**
> - **Sem dados do canal.** O "por que engaja" é avaliação minha a partir do conteúdo, não métrica. Nenhum número de alcance, retenção ou CTR foi medido ou estimado.
> - **Hashtags não foram validadas por ferramenta** de palavras-chave: são sugestões.
> - **Pendências do QA** (`chuva/qa/relatorio_qa.md`): a voz mascarada (P1) foi corrigida com um remix (Whisper no MP4 final transcreve o roteiro; -14,0 LUFS, pico -2,9 dBFS). Seguem abertos "26x" e "27x" na mesma fala (P2) e a barra "1 m" cortada no mês 12 (P3). Veja "Riscos".
> - Placeholders: `[CANAL]` = seu @. Substitua antes de publicar.

## Títulos (≤ 60 caracteres)
1. **26 metros de chuva em 1 ano: isso já aconteceu** (46) — **recomendado**: traz o número e deixa claro que é fato real, o que protege a premissa "numa região".
2. E se chovesse por um ano inteiro? (34) — continuidade da série; mas sozinho sugere o planeta inteiro (ver Riscos).
3. E se chovesse sem parar por um ano? (35) — pedido direto do público ("vocês pediram").

## Gancho (3 s)
Fala L0: "Já choveu vinte e seis metros em um ano. Num lugar só." Na tela: medidor/pílula "26 METROS EM UM ANO" (~0,7 s) e adesivo "Cherrapunji, Índia" (~3,1 s). O "num lugar só" já fixa a premissa no primeiro segundo.

## Legenda do post
"Já choveu 26 metros em UM ano. Num lugar só (Cherrapunji, Índia, recorde da OMM de 1860-61). 🌧️ Neste vídeo: e se esse ritmo durasse 12 meses, numa região? E por que no mundo todo seria impossível. Qual 'E se…' vem agora: calor extremo ou parar de chover? Comenta aqui 👇"

## Hashtags (8 — sugestões, NÃO validadas por ferramenta)
#EseChovesse #Chuva #Curiosidades #Ciencia #Clima #Meteorologia #VocêSabia #Shorts

## Comentário fixado
"Premissa: chuva no ritmo do recorde (26,4 m em 12 meses, Cherrapunji, Índia), numa região, não no planeta inteiro. Agora vote: o próximo é 'E se fizesse muito calor?' ou 'E se parasse de chover?' 👇"

## Capa
**Segundo 0,7**: nesse instante entra o "26 METROS EM UM ANO" (QA, tabela de números), com texto de capa do teaser "26 METROS DE CHUVA?". É o número que dá a razão para parar de rolar. Cuidado: confira que o quadro não pega o trovão sem relâmpago de 0,10 s nem o adesivo sobre a mão do boneco (colide em 3,6 s, P6). Alternativa: ~34,3 s ("26x"), mas o gráfico tem a barra de 1 m cortada (P3), então não recomendo.

## Melhor uso por plataforma (avaliação minha)
- **Shorts/Reels/TikTok:** vídeo inteiro (57,2 s cabe nos 60 s; folga de 2,8 s). Título no Shorts; legenda curta nos demais.
- **Teaser de 19,7 s** (`chuva/teaser/teaser.json`: 0–4,1 / 31,1–37,2 / 43,45–50,3 / 54,25–56,9): para stories/X ou teste de gancho; o convite "Comenta aqui!" fecha o teaser.

## Estratégia de série: neve -> chuva -> calor
- "E se nevasse" -> "E se chovesse" -> **próximo: "E se fizesse muito calor?"**, com "E se parasse de chover?" como reserva (as duas opções do gatilho L8).
- O gatilho final ("Qual e se agora? E se fizesse muito calor? Ou se parasse de chover? Comenta aqui!") vira enquete: o comentário fixado repete as duas opções para concentrar votos e dá o tema do próximo episódio.
- Elo natural calor -> chuva: ar quente guarda ~7% mais vapor por °C (F13) e evaporar custa energia (F15). Mantenha o padrão: gancho com um recorde real, meses numerados, "mas no mundo todo seria impossível".
- Sugestão: título/capa com mesmo molde ("E se…" + número) e série em playlist; postar "chuva" antes do "calor" para o público já votado esperar.

## Riscos
- **Premissa:** o vídeo NÃO diz que choveria 26 m no planeta todo. A premissa é **"numa região, no ritmo do recorde"** (fala L1, adesivo "Ritmo recorde", medidor "NO RITMO DO RECORDE"). O título 2 e o tema "E se chovesse" podem ser lidos como mundial; mantenha o "num lugar só"/"numa região" na legenda e no pin.
- **Razão 26x x 27x (QA P2):** é a mesma razão (26,5–26,7; F32/F34): 26x aos ~34 s (26 m ÷ chuva média ~1 m/ano) e 27x aos ~40,8 s (chover no planeta inteiro vs. ciclo real). Quem comentar "são dois números diferentes" tem razão aparente. Não repita só um deles na legenda sem o contexto; peça ao roteirista unificar ("quase 27 vezes") se for regravar.
- **Recorde de 1860-61 (F4):** pluviômetro da época; NOAA diz que nem todos os dados foram verificados; o ano não é citado no vídeo (só no pin/legenda acima). Valor é lâmina de chuva caída, não nível da água (QA P10).
- **Frases a checar:** "metade da safra" é "até" (F23: trigo -20 a -50%, soja até -50%); doenças são risco, não certeza (F20/F21); mês 3 (deslizamento) e mês 6 (lavoura) são narrativa ilustrativa, sem fonte de calendário; "5x a luz do Sol" é conservador (F35 dá ~6,2x) e depende de 340 W/m² não verificado.
- **Qualidade técnica (QA):** a voz mascarada (P1) foi corrigida no remix; reconferida por transcrição do MP4 final (-14,0 LUFS, pico -2,9 dBFS).
- Sem termos sensíveis nem políticos; os dados de enchentes (RS 2024, Paquistão 2022) não aparecem no vídeo. Se citar nos comentários, use "mais de 170 mortes" (F30) com fonte.

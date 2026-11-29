# Pesquisa — "E se todo mundo da Terra pulasse ao mesmo tempo?"

Nota de método: busca web (WebSearch); as páginas não foram abertas na íntegra, só trechos dos resultados. Todas as URLs de `fatos.json` apareceram nos resultados (exceto 3 fatos sem URL, marcados: F22, F35, F36). Wikipedia só como ponteiro para física/convenções. Valores calculados por nós estão marcados como tal. 36 fatos: 13 alta, 21 media, 2 baixa (F35, F36); F22, F35 e F36 sem URL.

## 1. Fatos prontos para usar (ids em fatos.json)

- Somos ~8,2 bilhões (ONU 2024). [F1, F2]
- Adulto médio pesa 62 kg (Walpole 2012). Humanidade inteira ~ 500 milhões de toneladas (conta A). [F3, F4]
- Los Angeles (cidade) tem ~1.216 km²; Rhode Island ~2.678 km² de terra. [F8, F9]
- A Terra pesa 5,97 x 10^24 kg, mais de 10 trilhões de vezes a humanidade; vai a 29,78 km/s na órbita. [F10, F11, F13]
- Pulo médio: ~0,3 m, no ar ~0,5 s. [F14-F18]
- Energia do pulo total: ~1,5 x 10^12 J = ~360 t de TNT, ~2% de um terremoto M6, ~2,4% de Hiroshima. [F20-F23]
- Empurrão na Terra: ~5 x 10^-14 m (mais de mil vezes menor que um átomo); velocidade ~2 x 10^-13 m/s. [F12, F15]
- Multidões de verdade já aparecem em sismógrafos (SoFi, Camp Nou, Utah); sincronia importa. [F25-F29]
- Pessoas estão em todos os fusos (15°/h): o "mesmo instante" não existe no relógio local. [F30, F31, F36]
- Sem se juntar, os empurrões se cancelam; depois do pouso a Terra volta. [F32, F33]

## 2. Contas (todas as passagens)

Premissas: N = 8,2 x 10^9 pessoas; m = 62 kg (média adulta; crianças pesam menos, então é superestimativa); h = 0,30 m; g = 9,81 m/s²; M_Terra = 5,9722 x 10^24 kg.

**A. Massa e área para juntar todo mundo.**
- Massa total = 8,2e9 x 62 = 5,08e11 kg = ~508 milhões de toneladas. [F3]
- Área a 4/m² (confortável) = 8,2e9 / 4 = 2,05e9 m² = 2.050 km². A 5/m²: 1.640 km². A 6/m²: 1.367 km². A 10/m² (impossível/perigoso): 820 km². [F6, F7]
- Los Angeles: 469,49 mi² x 2,58999 = 1.216 km² -> 8,2e9 / 1,216e9 m² = **6,7 pessoas/m²** (apertado, no limite do perigo). [F8, F34]
- Rhode Island (terra): 1.033,89 mi² x 2,58999 = 2.678 km² -> **3,1 pessoas/m²** (cabe confortável; com água, 4.000 km², 2,0/m²). [F9]
- Frase falável: "Todo mundo cabe em Rhode Island." (verdadeira a ~3 por m².) "Em Los Angeles também, mas bem apertado" (~7 por m²).

**B. Altura do pulo e tempo no ar.**
- Velocidade de saída v = raiz(2·g·h) = raiz(2 x 9,81 x 0,30) = 2,43 m/s.
- Tempo no ar t = 2v/g = 2 x 2,43 / 9,81 = **0,49 s** (para h = 0,5 m: v = 3,13 m/s, t = 0,64 s; para h = 0,2 m: t = 0,40 s). [F16, F18]
- Pouso: a mesma v = 2,43 m/s (~9 km/h), igual a um degrau alto de 30 cm.

**C. Energia total do pulo.**
- E = m·g·h = 5,08e11 x 9,81 x 0,30 = **1,5e12 J** (1,5 terajoules). Com h = 0,5 m: 2,5e12 J. Com h = 0,2 m: 1,0e12 J.
- Gasto muscular real maior (eficiência ~25%, ordem de ~6e12 J), mas mantemos 1,5e12 como "energia útil do pulo".

**D. Comparações.**
- TNT: 1,5e12 / 4,184e9 = **~360 toneladas** de TNT. [F21]
- Hiroshima: 15 kt = 6,3e13 J (sem URL verificada, F22) -> 1,5e12 / 6,3e13 = 2,4%, ~1/40 de Hiroshima.
- Terremoto: M6 = 10^(5,24 + 1,44 x 6) = 7,6e13 J; M5 = 2,8e12 J. O pulo = 2% de um M6 ou ~metade de um M5 (1,5e12 / 2,8e12 = 0,54). [F19, F23]
- Consumo mundial: 620 EJ/ano = 6,2e20 J -> 1,5e12 / 6,2e20 = 2,4e-9. Em segundos: 6,2e20 / 3,15e7 s = 1,97e13 W; 1,5e12 / 1,97e13 = **0,08 s** de consumo do mundo. [F24]
- Estádio (comparação): 50.000 x 70 kg x 9,81 x 0,3 = 1,0e7 J por pulo de todos; uma multidão de estádio faz ~0,009 mm de chão no show de Utah. [F26]

**E. Empurrão na Terra (conservação do momento).**
- Momento das pessoas na saída: p = M_h · v = 5,08e11 x 2,43 = **1,23e12 kg·m/s** (para cima).
- A Terra recebe o mesmo momento para baixo: v_T = p / M_T = 1,23e12 / 5,97e24 = **2,1e-13 m/s** (Allain: 2,6e-13; ordem igual). [F15]
- Deslocamento enquanto os pés ficam no ar (~0,5 s): x = 2,1e-13 x 0,49 / 2 ~ **5 x 10^-14 m** (dá ~1e-13 m se ficar a viagem toda). Um átomo tem ~1e-10 m, então é ~2.000 vezes menor que um átomo. Um próton tem ~1e-15 m: são dezenas de prótons. [F12]
- Razão de massas: 5,97e24 / 5,08e11 = 1,2e13 (12 trilhões). [F13]
- Contra a órbita: Δv/v = 2,1e-13 m/s / 29.780 m/s = 7e-18. Nada. [F11]
- Depois do pouso o momento total volta a zero: nada fica deslocado. [F33]

**F. "Todos juntos" vs "espalhados"; fusos.**
- Espalhados: cada pulo empurra a Terra radialmente para longe do pulador; em pontos opostos do globo os vetores se cancelam, o empurrão líquido tende a 0. [F32]
- Num só local (cenário Munroe/Allain): é o pior caso, e dá os 5e-14 m acima. [F12, F15]
- Fusos: 24 fusos de 15°, ~1.670 km cada no equador (40.075 / 24). Metade do mundo está de noite; "ao mesmo tempo" só existe como "no mesmo instante, em qualquer lugar". [F30, F31]
- Tempo: o pulo todo dura ~0,5 s no ar + ~0,3 s de impulso + ~0,2 s de pouso: ~1 s no total.

## 3. O que NÃO afirmar

- Que a Terra "sairia da órbita", "tremeria" ou "mudaria de rotação": o efeito é ~5e-14 m. Mito. Se a plateia perguntar, dizer "menos que um átomo".
- Que daria um terremoto: só uma vibração local de segundos, comparável a um show. M5 de energia no máximo, mas espalhada pelo mundo todo, não localizada.
- Número de feridos ou taxa de lesão: não temos fonte (F35).
- "Todos cabem em Los Angeles" sem avisar que fica a ~7 por m² (apertadíssimo); Rhode Island é a conta confortável.
- Hiroshima = 15 kt sem ressalva (F22 sem URL; use "uma bomba atômica pequena" ou cite "estimativas" se usar).
- A altura de 0,3 m como fato medido: é premissa ilustrativa (F16 mostra 21-49 cm por idade/sexo).
- A massa de 62 kg para todos: só adultos, dados de 2005 (F3).
- Que o pulo "é instantâneo": ~1 s e depende de fuso e hora.

## 4. Ganchos sugeridos (3)

1. "Se 8 bilhões de pessoas pularem juntas, a Terra se move... menos que um átomo." [F12, F15, F13]
2. "Todo mundo cabe em Rhode Island. Agora todo mundo PULA." [F8, F9, F34]
3. "A energia desse pulo é só 2% de um terremoto M6. E 0,08 segundo do consumo do mundo." [F23, F24]

## 5. Linha do tempo em etapas (mes = número da etapa)

0. **Gancho** (0-6 s): a Terra de brinquedo, a pergunta e o número chocante (menos que um átomo).
1. **Contagem / premissa**: "todos, no mesmo instante, ~30 cm" (8,2 bi, 62 kg). Massa total 5e11 kg. [F1, F3]
2. **Todo mundo junto**: juntar a humanidade em Rhode Island (3/m²) ou Los Angeles (7/m²). [F8, F9, F34]
3. **O pulo**: 0,5 s no ar; energia de 1,5e12 J ~ 360 t de TNT, 2% de M6, 2,4% de Hiroshima. [F18, F20-F23]
4. **A Terra reage**: conservação do momento, 12 trilhões de vezes mais pesada; ~5e-14 m; sem efeito na órbita. [F10-F13, F15]
5. **Pouso e realidade**: vibração local de segundos (shows no sismógrafo); espalhados, os pulos se cancelam; fusos diferentes. [F25-F33]
6. **Gatilho**: convite para o próximo "e se".

## 6. Lacunas

- Hiroshima (F22), lesões (F35) e fração na Ásia (F36) sem URL verificada.
- Média global do pulo vertical (não há norma mundial; só faixas por idade/sexo).
- Fontes lidas só por trechos de busca; Munroe/Allain/NASA não abertos na íntegra.

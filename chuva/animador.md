# Animador do boneco — relatório

Arquivos: `modules/host.js`, `modules/host_ajustes.json`, `modules/host_test.html`, `modules/timeline_rascunho_host.json`, `modules/host_medir.js|.py`, `modules/host_amostras/*.jpg`.

## Como funciona
- `createHost({root, posesUrl, envUrl, timeline, wordsUrl?})` lê poses, `env.json`, `words.json` (opcional) e a timeline em tempo de execução; nenhum tempo fixo no código.
- Agenda montada uma vez na criação (função pura dos dados) e `update(t)` só consulta: determinístico.
- Prioridade: `timeline.gestos` (oficiais) > auto-gesto. Gestos iguais em sequência são fundidos; gesto > 2,6 s é subdividido (parte extra escolhida automaticamente). Último gesto `tchau` da timeline define o aceno final (senão, últimos 2,2 s).
- Auto-gesto: `derivarEventos` (frases, `?`, números, léxico de susto/CTA, cues da timeline) -> intenção (voce, pergunta, fato_forte, numero_grande, aprovacao, susto, explicacao, cta, pensamento, comemoracao, despedida) -> `escolherPose` (pura; pontua tags de `poses.json`, evita repetir as últimas 5, bônus para pares naturais). Janelas de 1,5–2,5 s, troca ~0,12 s antes da palavra de ênfase.
- Transição: TROCA SECA (sem crossfade, nunca dois bonecos): anticipação de 0,06 s na pose antiga encolhendo a 0,93 (squash), depois a pose nova entra com overshoot ~1,05 amortecido + chute de rotação. Idle: respiração, balanço/inclinação do tronco (pivô na base da camisa), "bob" pela voz e energia do `env.json`; `tchau` acena, `joinha/hang_loose/punhos_*` têm movimento próprio. Entrada deslizando com pop (0,8 s). Efeitos (lâmpada, faíscas) pulsam.
- Layout: busto escalado 1,15x (`escala_busto`) e base da camisa prolongada (última linha do PNG esticada) até y>1920: sem faixa de fundo no rodapé (conferido).
- Boca: 3 níveis empilhados com opacidade contínua (ataque rápido, liberação ~80 ms), nível 1 menor (0,74x), limiar de silêncio. Ajuste por pose em `host_ajustes.json` (`escala, dx, dy, rot, ampl`): poses de cabeça virada com escala 0,78 e amplitude 0,62; hang_loose/bracos_cruzados_a/punhos_a subidas 3 px. `punhos_b` sem lip-sync, só 1 s como "comemoração" (palavra "recorde").
- Figurino pela timeline: `cenas[].figurino`, `timeline.figurino` ou cue `{tipo:"figurino", nome, dur}`. `capa_amarela` = capuz/chapéu amarelo sobre o cabelo (ficou bom). `guarda_chuva` = guarda-chuva atrás da cabeça (aceitável, simples; a cúpula chega a y≈1200, invadindo a faixa da legenda). Desligar por pose: `figurino_off`.

## Prova (30 s, 900 quadros, região 620x690 do boneco)
- Timeline oficial + env oficial: 18 trocas de pose, 10 poses distintas, máx 2,37 s na mesma pose (média 1,58 s); variação média de pixel 4,9/255 por quadro, 20,3 a cada 0,5 s (mínimo 1,0, nunca parado), 12,6% dos pixels mudam >8 por quadro.
- Sem gestos (só auto): 17 trocas, 11 poses, máx 2,43 s, variação 4,7.
- Reprodução: `python3 -m http.server 8780` na raiz; `node modules/host_medir.js oficial <dir> 0 30` e `python3 modules/host_medir.py <dir>`. Teste: `host_test.html?tl=oficial|vazio|rascunho|figs&fig=capa_amarela`.

## Limitações
- Poses cortadas no cartão (joinha, etc.) mostram borda vertical reta no ombro/braço; é da arte.
- `corpo_inteiro` não é usado (escala própria). Boca de poses viradas é aproximada (rotação estimada).

## Troca seca (revisão QA)
Prova: `node modules/host_troca.js <dir> 12.6,4.18,55.8` renderiza 12 quadros (1/30 s) ao redor de cada troca (`host_amostras/troca_*.jpg`: sentado->indicador_cima, indicador_cima->joinha, maos_abertas->tchau) e varre 0..57,2 s contando poses visíveis: 0 quadros com mais de uma pose (máx. 1). Quadros vistos: 1 pose por quadro, squash e pop visíveis.

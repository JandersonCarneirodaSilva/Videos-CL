# Boneco cartoon — guia dos ativos

Origem: `folha_poses.png` (não alterada). Tudo gerado por recorte de cartões + preenchimento do fundo branco a partir das bordas (sem modelo de segmentação: o fundo é liso e o contorno escuro do desenho dá borda limpa). Pixels de borda foram "des-misturados" do branco (sem halo). Branco interno (olhos, dentes, tênis) foi preservado; bolsões brancos entre braço e corpo foram removidos.

## Arquivos
- `poses/<nome>.png` — RGBA, 22 nomes canônicos. Busto cortado reto embaixo (como na folha).
- `efeitos/` — `lampada.png` (pose `ideia`), `faiscas_joinha`, `faiscas_hang_loose`, `faiscas_punhos_b_esq/dir`, `faiscas_oculos_escuros`. Em `poses.json > efeitos` há `pose`, posição no PNG da pose e `offset_do_centro_do_rosto` (dx,dy do centro do efeito ao centro do rosto) para reposicionar com a pose.
- `boca/aberta_1..3.png` — bocas cartoon opacas (contorno escuro, interior vinho, língua, dentes de cima). Metadados em `poses.json > boca`.
- `poses.json` — contrato (`poses`, `nomes_canonicos`) + `efeitos`, `normalizacao`, `boca`.
- `preview_poses.png` (fundo azul, para ver halos), `preview_ancoras.png` (rosto verde, boca magenta), `preview_boca.png` (original x nível 3).

## Normalização
Todas as poses de busto têm **cabeça com tamanho unificado**: `(rosto.w + rosto.h)/2 = 210 px` (rosto = orelha a orelha x linha do cabelo ao queixo, medido a olho sobre grade e conferido em `preview_ancoras.png`). Fator por pose em `escala_aplicada` (2.09 a 3.04 sobre a folha). `corpo_inteiro` mantém escala própria: fator **1.25** (para cabeça unificada seria `escala_para_cabeca_unificada` = 1.94). Rostos ficam ~210x210 px; centro do rosto em `centro_do_rosto` (px do PNG) — o animador alinha esse ponto a (300,1440).
Atenção ao layout: com centro do rosto em y=1440, o busto (h≈ 540-590) chega a y≈1830-1860, não até 1920; o host deve escalar ~1.1-1.2x ou prolongar a base (camisa preta) para fechar a faixa inferior.

## Boca
Escala = `pose.boca.w * fator_cobertura(1.2) / largura_ref(200)`; âncora do PNG (meio da borda superior, `ancora` x,y) colocada em `(boca.cx, boca.cy - 0.04*boca.w)`. O PNG é opaco, então cobre a boca original (sorriso, bigode e dentes). Níveis: 1 ≈ entreaberta, 2 ≈ fala, 3 ≈ grito/risada. Troca por `env.json` em 3 faixas.

## Poses: o que transmitem e combinações
- Aprovação/CTA: `joinha`, `hang_loose` (piscando), `oculos_escuros` (calor/confiança), `continencia`.
- Chamar atenção/pergunta: `apontando_camera` (você!), `indicador_cima` (curiosidade, "olha só"), `ideia` (insight; lâmpada em efeitos), `pare` (alerta/perigo).
- Explicar: `maos_abertas`, `apresentando`, `bracos_cruzados_a/b`, `sentado`, `caneca`, `laptop`, `celular_apontando`.
- Dúvida/surpresa: `pensando`, `encolhe_ombros`; energia: `punhos_a`, `punhos_b` (celebração).
- Abertura/fechamento: `tchau`; `corpo_inteiro` só para apresentação (escala diferente).
- Combinam sem "pulo" (mesmo tamanho de cabeça, cabeça centrada): todas as de busto entre si. Pares naturais: `bracos_cruzados_a` ↔ `maos_abertas` ↔ `apresentando` (explicação); `pensando` → `ideia` → `joinha`; `encolhe_ombros` → `indicador_cima`; `pare` → `bracos_cruzados_b`.

## Limitações
- Resolução de origem baixa: busto ampliado 2.0-3.0x (suave, sem aliasing visível); `sentado` (3.04x), `indicador_cima` (2.86x) e `encolhe_ombros` (2.6x) são os mais macios.
- Bocas dos poses com cabeça virada/inclinada (`pensando`, `pare`, `encolhe_ombros`, `indicador_cima`, `bracos_cruzados_b`) ficam levemente desalinhadas (boca horizontal sobre sorriso inclinado); em `hang_loose`, `bracos_cruzados_a`, `punhos_a` um canto do bigode original pode aparecer acima da boca nova.
- `punhos_b` já tem boca aberta na arte; a boca aberta cobre ok, mas troca para fechada não é possível (não há boca fechada pintada limpa).
- `oculos_escuros`, `pensando`: mão/óculos sobre o rosto — boca cobre só a região da boca.
- Poses cortadas nas bordas do cartão (braços em `tchau`, `pare`, `maos_abertas`, `encolhe_ombros`) têm extremidades retas.
- Efeitos de `punhos_b`: duas faíscas (esq/dir) separadas.

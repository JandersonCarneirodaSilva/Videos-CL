# Contrato da equipe — vídeo "E se a humanidade sumisse por 1000 anos?"

Todos os agentes trabalham em `/home/user/Videos-CL` e **só escrevem na sua própria pasta de entrega** (abaixo). O diretor (eu) integra. Idioma: português do Brasil. Vídeo: vertical **1080×1920, 30 fps, **≤ 140 s (alvo 125–135 s)****, série "E se…" (continuação do vídeo da neve em `neve/`).

## Fluxo e dependências

```
pesquisador ─► roteirista ─► locutor ─► editor-cortes ─┬─► legendista
modelador-personagem ──────────────────► animador-personagem ─┤
                                         cenografo-3d ◄───────┤ (timeline.json)
                                         sonoplasta ◄─────────┘
                     (diretor integra em mil/scene.html e renderiza)
                     revisor-qa ─► social-media
```

## Pastas e arquivos (quem escreve o quê)

| Agente | Entrega (somente aqui) |
|---|---|
| pesquisador | `mil/pesquisa/pesquisa.md`, `mil/pesquisa/fatos.json` |
| roteirista | `mil/roteiro/roteiro.md`, `mil/roteiro/script.json` |
| locutor | `mil/voz/` → `voz_completa.mp3`, `linhas/*.mp3`, `words.json`, `env.json`, `voz.md` |
| modelador-personagem | `assets/personagem/poses/*.png`, `assets/personagem/poses.json`, `assets/personagem/boca/*.png`, `assets/personagem/PERSONAGEM.md`, previews |
| animador-personagem | `mil/modules/host.js`, `mil/modules/host_test.html`, `mil/animador.md` |
| cenografo-3d | `mil/modules/world.js`, `mil/modules/world_test.html`, `mil/cenografo.md` |
| legendista | `mil/modules/captions.js`, `mil/legendas/legendas.json`, `mil/legendista.md` |
| editor-cortes | `mil/timeline.json`, `mil/edicao.md`, `mil/teaser/teaser.json` |
| sonoplasta | `mil/audio/audio_mix.py`, `mil/audio/final.wav`, `mil/audio/audio.md` |
| revisor-qa | `mil/qa/relatorio_qa.md` (+ scripts em `mil/qa/`) |
| social-media | `mil/publicacao/notas_de_postagem.md` |

Ninguém edita arquivo de outro agente. Se precisar de mudança no arquivo de outro, escreva o pedido em `mil/pedidos/<de>_para_<para>.md` e termine o seu relatório contando isso.

## Zonas de layout (coordenadas de UI 1080×1920)

- **HUD**: y 40–200 (pílula do mês no canto superior direito; medidores no esquerdo).
- **Mundo 3D**: tela inteira ao fundo; assunto principal centrado em y≈640 (câmera usa `setViewOffset` 0,2·H).
- **Legenda**: faixa y 1118–1268, centrada, fonte Inter Black 84 px, contorno escuro 14 px, palavra falada em amarelo `#FFE500`.
- **Boneco**: canto inferior esquerdo, x 0–620, y 1230–1920 (busto ancorado embaixo). O **centro do rosto fica fixo** em (300, 1440) ao trocar de pose (a pose se ajusta ao redor dele).
- **Adesivos / textos grandes**: x 500–1060, y 1280–1860 (à direita do boneco) e títulos curtos em y 300–560.

## Linguagem visual (herdada do vídeo da neve)

Mundo 3D de brinquedo (formas arredondadas, cores chapadas, sombras suaves), legenda palavra por palavra, contador "MÊS n/12", adesivos emoji com contorno branco, partículas em bolinhas ("pontilhados"). Estilo copiado só visualmente; **nunca** marca/@ de terceiros. Boneco agora é **cartoon** (ver `assets/personagem/`).

## Esquemas de dados

### `mil/roteiro/script.json`
```json
{"titulo":"E se a humanidade sumisse por 1000 anos?","duracao_alvo_s":130,
 "gancho":"frase dos 3 primeiros segundos",
 "linhas":[{"id":"L0","cena":"hook","mes":0,"texto":"...","fatos":["F1","F3"]}],
 "gatilho_final":"frase do convite pro próximo vídeo"}
```
Cada linha ≤ 130 caracteres; total ≤ 2600 caracteres, em blocos de voz ≤ 1000 caracteres. `fatos` referenciam ids de `fatos.json`.

### `mil/pesquisa/fatos.json`
```json
[{"id":"F1","afirmacao":"...","valor":"...","fonte":"https://...","confianca":"alta|media|baixa","observacao":"..."}]
```

### `mil/voz/words.json`  e  `env.json`
`words.json`: `[{"w":"palavra","t0":1.23,"t1":1.58}]` (segundos, relativo ao início do vídeo). `env.json`: envelope de volume 0..1, **um valor por quadro a 30 fps**.

### `assets/personagem/poses.json`
```json
{"poses":{"joinha":{"arquivo":"poses/joinha.png","w":600,"h":700,
   "rosto":{"cx":300,"cy":230,"w":210,"h":250},
   "boca":{"cx":300,"cy":300,"w":70},"ancora_corpo":"busto","tags":["aprovacao","cta"]}},
 "nomes_canonicos":["corpo_inteiro","joinha","apontando_camera","bracos_cruzados_a","tchau","hang_loose","maos_abertas","pensando","apresentando","punhos_a","bracos_cruzados_b","sentado","laptop","celular_apontando","ideia","pare","encolhe_ombros","indicador_cima","continencia","caneca","punhos_b","oculos_escuros"]}
```
Coordenadas em pixels do próprio PNG. Os nomes canônicos são obrigatórios.

### `mil/timeline.json` (editor-cortes → todos)
```json
{"duracao":61.5,"fps":30,
 "cenas":[{"id":"hook","t0":0,"t1":5.9,"mes":0,
   "camera":{"de":{"pos":[46,26,52],"olhar":[0,4,-3],"fov":46},"para":{"pos":[38,20,43],"olhar":[0,5,-3],"fov":46}},
   "luz":{"ceu":"#a9dcff","hemi":1.1,"sol":2.3,"neblina":[70,150]},
   "clima":{"chuva":0.0,"agua_m":0.0,"relampago":false},
   "hud":{"pilula":"UM ANO DE CHUVA","medidores":true}}],
 "cues":[{"t":4.3,"tipo":"adesivo","emoji":"🌧️","texto":"...","cor":"blue|yellow|red|white|green","x":780,"y":1500,"dur":2.2},
         {"t":4.3,"tipo":"numero_grande","texto":"26 m","dur":2.2},
         {"t":15.6,"tipo":"sfx","nome":"trovao"}],
 "gestos":[{"t0":0,"t1":2.4,"pose":"apontando_camera"}],
 "transicoes":[{"t":5.9,"tipo":"flash"}]}
```

## APIs dos módulos (JS ES modules, todos **determinísticos: função pura de t**, sem estado acumulado)

Cada módulo roda em uma página servida por `python3 -m http.server 8765` na raiz do repositório (paths relativos à raiz, ex. `/assets/personagem/poses.json`).

- `host.js`: `export async function createHost({root, posesUrl, envUrl, timeline, W:1080, H:1920})` → `{ update(t) }`. Desenha o boneco no elemento `root` (DOM absoluto 1080×1920 em coordenadas de UI). Troca de pose pelos `gestos` da timeline e **gesticula sozinho** entre eles; animação contínua (respiração, balanço, inclinação), *squash & stretch* nas trocas, boca sincronizada com `env.json`.
- `captions.js`: `export function createCaptions({root, words, style})` → `{ update(t) }`.
- `world.js`: `export async function createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline})` → `{ render(t) }` (câmera, luz, clima, partículas, água, HUD 3D). Nada de DOM de UI.
- `mil/scene.html` (diretor): importa os três, expõe `window.renderAt(t)` e `window.__ready`; renderização por Playwright (`neve/render.js` serve de modelo, parametrizável).

## Regras de qualidade (valem para todos)

1. **Meça, não suponha**: cada agente prova a entrega com checagem objetiva (script, medição ou quadros de amostra vistos) e a descreve no seu relatório.
2. Determinismo: `update(t)`/`render(t)` com o mesmo `t` devolvem o mesmo quadro (os quadros são renderizados em processos paralelos).
3. Nada de rede além do que o ambiente já libera. Não instalar pacotes pesados sem necessidade. Não commitar arquivos grandes (`*.mp4`, `*.wav` grandes, `node_modules`).
4. Dados de fatos: **nenhum número no vídeo sem fonte** em `fatos.json`.
5. Relatório final curto (≤ 25 linhas): o que entregou, onde está, como verificou, limitações, pedidos a outros agentes.

## ADAPTAÇÕES DESTE VÍDEO (valem mais que o texto acima)

- Tema (pedido do usuário): **"E se toda a humanidade desaparecesse por 1000 anos e voltasse no mesmo lugar onde desapareceu?"** Pasta `mil/`. Vídeo **explicativo e detalhado, 2:00–2:15 (alvo ≈130 s, máx. 140 s)**: o que acontece com a Terra, as cidades, os animais, as construções, a energia/usinas, a água, o clima, o lixo/plástico, as plantas, o que sobraria depois de mil anos e como seria o reencontro. Série "E se…": neve → chuva → pulo → este.
- Base: copie e adapte os módulos de `pulo/modules/` (host.js, captions.js, overlay.js, world.js), `pulo/audio/audio_mix.py`, `pulo/render.js` (já serve os arquivos sem servidor HTTP, via Playwright route em http://render.local), `pulo/scene.html`. Não edite os de `pulo/` nem `chuva/`.
- Estrutura narrativa: **épocas** em vez de meses/etapas. O campo `mes` guarda o número da época (0..N) e `hud.pilula` traz o texto (ex.: "ANO 1", "ANO 10", "ANO 100", "ANO 1000"); o HUD pode mostrar um **relógio/ano** que corre. Cenas mais curtas que ~4 s só com razão; nenhuma cena maior que ~12 s sem troca de câmera/visual; ≥14 cenas no total para sustentar 2 min.
- Mundo 3D: cidade de brinquedo que **envelhece de verdade** por época (luzes apagam, vegetação cresce sobre ruas e prédios, rachaduras, telhados caem, pontes e prédios desabam, rios e alagamentos de subsolos/metrô, incêndios sem bombeiros, animais domésticos e selvagens voltando, florestas), usina/ barragem, céu noturno sem poluição luminosa, depois o reencontro no mesmo lugar. Câmeras variadas (aérea, rua, zoom em detalhes).
- Fatos: ancore tudo em fontes (World Without Us/Weisman, estudos de decomposição de asfalto/concreto/aço, usinas nucleares, barragens, metrô alagando, plantas que racham calçadas, repovoamento animal: Chernobyl/DMZ coreana, tempo de decomposição de plástico, CO2 caindo, luz noturna, cidades abandonadas reais como Pripyat, Varosha, Hashima). Marque confiança. **Cada número dito ou mostrado precisa de fato com fonte** (F-id). Premissas explícitas (ex.: 'humanos somem, tudo o mais fica'; animais domésticos e de criação são o que muda mais).
- Lições do QA anteriores: nada de número dito de duas formas; adesivos x≥830 (fora da mão do boneco), sem colidir com legenda (y1118–1268); número grande no centro y≈430 não pode cobrir elemento didático; as cenas não podem ficar vazias; tempos de palavra por alinhamento real; voz inteligível sob SFX (música/ambiente com ducking forte); todo cue de adesivo/número no t0 da palavra correspondente.
- Voz Will (vidIQ): ≤ 1000 caracteres por geração, ~14 créditos cada; saldo ~59 → no máximo 3 gerações (≈ 2.700 caracteres). Mantenha o texto total ≤ 2.600 caracteres.
- O boneco apresentador gesticula o vídeo inteiro (troca de pose ≤ 2,4 s), reage a momentos-chave.
- Gatilho final: o reencontro (o que a humanidade acharia ao voltar) + convite ao próximo "e se" (calor, ou outro).

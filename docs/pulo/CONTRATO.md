# Contrato da equipe — vídeo "E se todo mundo pulasse ao mesmo tempo?"

Todos os agentes trabalham em `/home/user/Videos-CL` e **só escrevem na sua própria pasta de entrega** (abaixo). O diretor (eu) integra. Idioma: português do Brasil. Vídeo: vertical **1080×1920, 30 fps, ≤ 62 s**, série "E se…" (continuação do vídeo da neve em `neve/`).

## Fluxo e dependências

```
pesquisador ─► roteirista ─► locutor ─► editor-cortes ─┬─► legendista
modelador-personagem ──────────────────► animador-personagem ─┤
                                         cenografo-3d ◄───────┤ (timeline.json)
                                         sonoplasta ◄─────────┘
                     (diretor integra em pulo/scene.html e renderiza)
                     revisor-qa ─► social-media
```

## Pastas e arquivos (quem escreve o quê)

| Agente | Entrega (somente aqui) |
|---|---|
| pesquisador | `pulo/pesquisa/pesquisa.md`, `pulo/pesquisa/fatos.json` |
| roteirista | `pulo/roteiro/roteiro.md`, `pulo/roteiro/script.json` |
| locutor | `pulo/voz/` → `voz_completa.mp3`, `linhas/*.mp3`, `words.json`, `env.json`, `voz.md` |
| modelador-personagem | `assets/personagem/poses/*.png`, `assets/personagem/poses.json`, `assets/personagem/boca/*.png`, `assets/personagem/PERSONAGEM.md`, previews |
| animador-personagem | `pulo/modules/host.js`, `pulo/modules/host_test.html`, `pulo/animador.md` |
| cenografo-3d | `pulo/modules/world.js`, `pulo/modules/world_test.html`, `pulo/cenografo.md` |
| legendista | `pulo/modules/captions.js`, `pulo/legendas/legendas.json`, `pulo/legendista.md` |
| editor-cortes | `pulo/timeline.json`, `pulo/edicao.md`, `pulo/teaser/teaser.json` |
| sonoplasta | `pulo/audio/audio_mix.py`, `pulo/audio/final.wav`, `pulo/audio/audio.md` |
| revisor-qa | `pulo/qa/relatorio_qa.md` (+ scripts em `pulo/qa/`) |
| social-media | `pulo/publicacao/notas_de_postagem.md` |

Ninguém edita arquivo de outro agente. Se precisar de mudança no arquivo de outro, escreva o pedido em `pulo/pedidos/<de>_para_<para>.md` e termine o seu relatório contando isso.

## Zonas de layout (coordenadas de UI 1080×1920)

- **HUD**: y 40–200 (pílula do mês no canto superior direito; medidores no esquerdo).
- **Mundo 3D**: tela inteira ao fundo; assunto principal centrado em y≈640 (câmera usa `setViewOffset` 0,2·H).
- **Legenda**: faixa y 1118–1268, centrada, fonte Inter Black 84 px, contorno escuro 14 px, palavra falada em amarelo `#FFE500`.
- **Boneco**: canto inferior esquerdo, x 0–620, y 1230–1920 (busto ancorado embaixo). O **centro do rosto fica fixo** em (300, 1440) ao trocar de pose (a pose se ajusta ao redor dele).
- **Adesivos / textos grandes**: x 500–1060, y 1280–1860 (à direita do boneco) e títulos curtos em y 300–560.

## Linguagem visual (herdada do vídeo da neve)

Mundo 3D de brinquedo (formas arredondadas, cores chapadas, sombras suaves), legenda palavra por palavra, contador "MÊS n/12", adesivos emoji com contorno branco, partículas em bolinhas ("pontilhados"). Estilo copiado só visualmente; **nunca** marca/@ de terceiros. Boneco agora é **cartoon** (ver `assets/personagem/`).

## Esquemas de dados

### `pulo/roteiro/script.json`
```json
{"titulo":"E se todo mundo pulasse ao mesmo tempo?","duracao_alvo_s":60,
 "gancho":"frase dos 3 primeiros segundos",
 "linhas":[{"id":"L0","cena":"hook","mes":0,"texto":"...","fatos":["F1","F3"]}],
 "gatilho_final":"frase do convite pro próximo vídeo"}
```
Cada linha ≤ 130 caracteres; total ≤ 950 caracteres (custo de voz). `fatos` referenciam ids de `fatos.json`.

### `pulo/pesquisa/fatos.json`
```json
[{"id":"F1","afirmacao":"...","valor":"...","fonte":"https://...","confianca":"alta|media|baixa","observacao":"..."}]
```

### `pulo/voz/words.json`  e  `env.json`
`words.json`: `[{"w":"palavra","t0":1.23,"t1":1.58}]` (segundos, relativo ao início do vídeo). `env.json`: envelope de volume 0..1, **um valor por quadro a 30 fps**.

### `assets/personagem/poses.json`
```json
{"poses":{"joinha":{"arquivo":"poses/joinha.png","w":600,"h":700,
   "rosto":{"cx":300,"cy":230,"w":210,"h":250},
   "boca":{"cx":300,"cy":300,"w":70},"ancora_corpo":"busto","tags":["aprovacao","cta"]}},
 "nomes_canonicos":["corpo_inteiro","joinha","apontando_camera","bracos_cruzados_a","tchau","hang_loose","maos_abertas","pensando","apresentando","punhos_a","bracos_cruzados_b","sentado","laptop","celular_apontando","ideia","pare","encolhe_ombros","indicador_cima","continencia","caneca","punhos_b","oculos_escuros"]}
```
Coordenadas em pixels do próprio PNG. Os nomes canônicos são obrigatórios.

### `pulo/timeline.json` (editor-cortes → todos)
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
- `pulo/scene.html` (diretor): importa os três, expõe `window.renderAt(t)` e `window.__ready`; renderização por Playwright (`neve/render.js` serve de modelo, parametrizável).

## Regras de qualidade (valem para todos)

1. **Meça, não suponha**: cada agente prova a entrega com checagem objetiva (script, medição ou quadros de amostra vistos) e a descreve no seu relatório.
2. Determinismo: `update(t)`/`render(t)` com o mesmo `t` devolvem o mesmo quadro (os quadros são renderizados em processos paralelos).
3. Nada de rede além do que o ambiente já libera. Não instalar pacotes pesados sem necessidade. Não commitar arquivos grandes (`*.mp4`, `*.wav` grandes, `node_modules`).
4. Dados de fatos: **nenhum número no vídeo sem fonte** em `fatos.json`.
5. Relatório final curto (≤ 25 linhas): o que entregou, onde está, como verificou, limitações, pedidos a outros agentes.

## ADAPTAÇÕES DESTE VÍDEO (valem mais que o texto acima)

- Tema: **"E se todo mundo da Terra pulasse ao mesmo tempo?"** (pasta `pulo/`). Série "E se…": neve → chuva → pulo. Todos os módulos de `chuva/modules/` (host.js, captions.js, overlay.js, world.js) e `chuva/audio/audio_mix.py`, `chuva/render.js`, `chuva/scene.html` são a **base: copie e adapte** para `pulo/` (não edite os de `chuva/`). Pastas de entrega iguais às da tabela, trocando `chuva/` por `pulo/`.
- Estrutura narrativa: em vez de "meses", use **etapas** (ex.: "contagem", "pulo", "no ar", "pouso", "realidade"). Nos JSONs o campo `mes` guarda o **número da etapa** (0..N) e `hud.pilula` traz o texto (ex.: "ETAPA 2/4" ou "O PULO"). `clima` vira os efeitos da cena: `clima.chuva` pode ficar 0; o cenografo pode acrescentar campos (ex. `clima.pulo` 0..1, `clima.multidao`), documentando em `pulo/cenografo.md`.
- Mundo 3D: Terra e/ou multidão de bonequinhos de brinquedo em escala de cena (planeta, país, cidade, pessoa), câmeras que fazem zoom entre escalas.
- Dimensão fixa do boneco apresentador, zonas de layout, legenda e módulos: como no contrato. O boneco **gesticula o vídeo inteiro**.
- Fatos: o pesquisador deve ancorar em ciência verificável (população ~8 bilhões, massa/ área, energia do pulo, tamanho de uma área onde cabe todo mundo, efeito sobre a Terra ~ desprezível, etc.), marcar confiança e **dar números cuja conta o roteirista possa explicar em fala**. Premissa deve ser clara no roteiro (ex.: "todos, no mesmo instante").
- Gatilho final: convidar para o próximo "e se" (a definir pelo roteirista; mencionar neve e chuva como já feitos pode virar adesivo).
- Duração ≤ 60 s; texto total ≤ 950 caracteres; voz Will (vidIQ), gastar no máximo ~3 gerações (≈42 créditos).

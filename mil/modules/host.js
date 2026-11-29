// host.js — boneco cartoon animado ("E se a humanidade sumisse por 1000 anos?") — base: pulo/modules/host.js
// API: createHost({root, posesUrl, envUrl, timeline, W:1080, H:1920, wordsUrl?, ajustesUrl?}) -> { update(t), debug(t), agenda, ... }
// Tudo é função pura de t (sem estado acumulado entre quadros): a agenda de gestos é montada uma única vez
// na criação a partir de (timeline, words, duração, seed fixa) e update(t) só consulta a agenda e calcula o movimento.

export const PIVO = { x: 300, y: 1920 };      // pivô do tronco (base da camisa): inclinação/respiração partem daqui
export const ROSTO = { x: 300, y: 1440 };     // centro do rosto fixo (contrato)

// ---------- utilidades puras ----------
export function rnd(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeInOut = x => { x = clamp(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const easeOutBack = x => { x = clamp(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const TAU = Math.PI * 2;

// ---------- intenções da fala -> tags das poses ----------
export const INTENCOES = {
  voce:          ['voce', 'apontar', 'cta'],
  pergunta:      ['pergunta', 'curiosidade', 'duvida', 'pensando', 'apontar'],
  fato_forte:    ['apontar', 'apresentar', 'alerta', 'voce'],
  numero_grande: ['empolgacao', 'surpresa', 'ideia', 'insight', 'apresentar', 'animacao'],
  aprovacao:     ['aprovacao', 'positivo', 'confiante', 'estilo', 'descontraido'],
  susto:         ['alerta', 'perigo', 'pare', 'surpresa', 'nao_sei', 'duvida'],
  explicacao:    ['explicando', 'neutro', 'relaxado', 'narracao', 'tecnologia', 'pausa', 'pesquisa', 'acolhedor'],
  cta:           ['cta', 'voce', 'apontar', 'dica', 'aprovacao'],
  pensamento:    ['pensando', 'duvida', 'insight', 'ideia', 'curiosidade'],
  comemoracao:   ['celebracao', 'vitoria', 'empolgacao'],
  despedida:     ['despedida', 'saudacao'],
};
const SEM_USO = new Set(['corpo_inteiro']);               // escala própria: fora do layout de busto
const SO_COMEMORACAO = new Set(['punhos_b']);             // boca pintada: só como "comemoração" (~1 s), sem lip-sync
const PARES = { // transições naturais (PERSONAGEM.md)
  bracos_cruzados_a: ['maos_abertas'], maos_abertas: ['bracos_cruzados_a', 'apresentando'], apresentando: ['maos_abertas', 'bracos_cruzados_a'],
  pensando: ['ideia'], ideia: ['joinha', 'apresentando'], encolhe_ombros: ['indicador_cima'], pare: ['bracos_cruzados_b'],
};

// Escolhe uma pose para uma janela [t0,t1) com a intenção dada. Pura: depende só dos argumentos.
export function escolherPose({ t0, t1, intencao, anteriores = [], poses, seed = 1, excluir = [] }) {
  const tags = INTENCOES[intencao] || INTENCOES.explicacao;
  const r = rnd(Math.floor(t0 * 100) * 7919 + seed)();
  const ult = anteriores[anteriores.length - 1];
  let best = null, bestS = -1e9;
  for (const nome of Object.keys(poses)) {
    if (SEM_USO.has(nome) || excluir.includes(nome)) continue;
    if (SO_COMEMORACAO.has(nome) && intencao !== 'comemoracao') continue;
    if (nome === 'tchau' && intencao !== 'despedida') continue;
    const pt = poses[nome].tags || [];
    let s = 0;
    tags.forEach((tg, i) => { if (pt.includes(tg)) s += 1 + (tags.length - i) / tags.length; });
    if (s === 0 && intencao !== 'explicacao') s = -0.5;                 // fora da intenção: só em último caso
    const idx = anteriores.lastIndexOf(nome);
    if (idx >= 0) s -= 6 - Math.min(5, anteriores.length - 1 - idx);     // recente: penaliza forte
    if (ult && (PARES[ult] || []).includes(nome)) s += 1.2;
    if (nome === 'tchau') s -= 3;
    // desempate determinístico por nome+janela
    const h = rnd((nome.length * 131 + nome.charCodeAt(0) * 17 + Math.floor(t0 * 100) + seed))();
    s += h * 1.6 + r * 0.01;
    if (s > bestS) { bestS = s; best = nome; }
  }
  return best || 'maos_abertas';
}

// ---------- eventos de fala (intenção por instante) ----------
const RE_NUM = /^(dois|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|quarenta|cem|mil|milh[õo]es|metade|\d+[.,]?\d*)$/i;
const LEX = {
  susto: ['desaparecer', 'desabam', 'desmoronam', 'desmorona', 'incêndio', 'incendio', 'alagam', 'inundam', 'colapsam', 'colapso', 'pulo', 'impacto', 'encharca', 'enchem', 'deslizam', 'afundam', 'perdem', 'doenças', 'doencas', 'impossível', 'impossivel', 'alagadas', 'risco'],
  fato_forte: ['recorde', 'só', 'so', 'real', 'saturado'],
  cta: ['comenta', 'comente', 'inscreva', 'siga'],
};
const norm = s => s.toLowerCase().replace(/[.,!?:;"”“]/g, '');

export function derivarEventos({ words = [], timeline = {}, duracao = 60 }) {
  const ev = [];
  const add = (t, intencao, forca = 1, origem = '') => { if (t >= 0 && t < duracao) ev.push({ t, intencao, forca, origem }); };
  add(0, 'voce', 1, 'abertura');
  // frases: terminam em . ? ! :
  let ini = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const fim = /[.?!:]$/.test(w.w) || i === words.length - 1;
    const bruto = norm(w.w);
    const prevNum = i > 0 && (RE_NUM.test(norm(words[i - 1].w)) || (norm(words[i - 1].w) === 'e' && i > 1 && RE_NUM.test(norm(words[i - 2].w))));
    if (RE_NUM.test(bruto) && !prevNum) add(w.t0, 'numero_grande', 1.5, 'numero:' + w.w);
    else if (LEX.susto.includes(bruto)) add(w.t0, 'susto', 1.3, 'lex:' + w.w);
    else if (LEX.cta.includes(bruto)) add(w.t0, 'cta', 1.6, 'lex:' + w.w);
    else if (LEX.fato_forte.includes(bruto)) add(w.t0, 'fato_forte', 1.2, 'lex:' + w.w);
    if (bruto === 'vocês' || bruto === 'voces') add(w.t0, 'voce', 1.4, 'voce');
    if (bruto === 'então' || bruto === 'entao') add(w.t0, 'aprovacao', 1.1, 'entao');
    if (bruto === 'mas' && (i === 0 || /[.?!:]$/.test(words[i - 1].w))) add(w.t0, 'susto', 1.4, 'mas');
    if (fim) {
      const frase = words.slice(ini, i + 1);
      const q = /\?$/.test(w.w), t0 = frase[0].t0;
      // base da frase (só se não houver evento mais forte colado no início)
      add(t0, q ? 'pergunta' : 'explicacao', q ? 1.4 : 0.6, q ? 'frase?' : 'frase');
      if (frase.length >= 8) add(frase[Math.floor(frase.length * 0.55)].t0, 'explicacao', 0.5, 'meio-frase');
      ini = i + 1;
    }
  }
  // cues da timeline
  for (const c of (timeline.cues || [])) {
    if (c.tipo === 'numero_grande') add(c.t, 'numero_grande', 1.6, 'cue');
    else if (c.tipo === 'adesivo') add(c.t, c.cor === 'red' ? 'susto' : 'fato_forte', 1.2, 'cue');
    else if (c.tipo === 'sfx' && /trov|raio|rel[aâ]mpago/i.test(c.nome || '')) add(c.t, 'susto', 1.7, 'cue');
  }
  // comemoração (1 s): só se existir momento de "recorde" ou, na falta, o primeiro número da cena final
  const rec = words.find(w => norm(w.w) === 'recorde');
  if (rec) add(rec.t0, 'comemoracao', 2, 'recorde');
  ev.sort((a, b) => a.t - b.t || b.forca - a.forca);
  return ev;
}

// ---------- agenda: gestos da timeline + preenchimento automático ----------
export function montarAgenda({ duracao, gestos = [], eventos = [], poses, seed = 20240611, maxHold = 2.3, dwellMin = 1.0, tchauDur = 2.2, tchauFinal = false, reacoes = [], janelaVar = 10, maxRun = 2.4 }) {
  const segs = [];
  const gs = (gestos || []).filter(g => poses[g.pose] && !SEM_USO.has(g.pose) && g.t1 > g.t0).map(g => ({ ...g, t0: clamp(g.t0, 0, duracao), t1: clamp(g.t1, 0, duracao) })).sort((a, b) => a.t0 - b.t0);
  for (let i = gs.length - 1; i > 0; i--) if (gs[i].pose === gs[i - 1].pose && gs[i].t0 - gs[i - 1].t1 < 0.05) { gs[i - 1].t1 = gs[i].t1; gs.splice(i, 1); } // mesma pose em sequência = um só gesto
  const hist = [];
  const evNo = (a, b) => eventos.filter(e => e.t >= a && e.t < b);
  const ambient = t => { let cur = 'explicacao'; for (const e of eventos) { if (e.t <= t) cur = e.intencao; else break; } return cur; };
  const pick = (t0, t1, intencao, fonte, forcada) => {
    const pose = forcada || escolherPose({ t0, t1, intencao, anteriores: hist.slice(-5), poses, seed });
    hist.push(pose); segs.push({ t0, t1, pose, intencao, fonte });
  };
  function preencher(a, b) {
    let c = a;
    while (b - c > 0.04) {
      const rest = b - c;
      if (rest <= maxHold) { // última janela do vão
        const es = evNo(c + 0.3, b - 0.5);
        if (es.length && rest > 2 * dwellMin + 0.2) { const e = es[0]; const cut = clamp(e.t - 0.12, c + dwellMin, b - dwellMin); pick(c, cut, ambient(c), 'auto'); c = cut; continue; }
        const e0 = eventos.filter(e => e.t >= c - 0.25 && e.t < b).sort((x, y) => y.forca - x.forca)[0];
        pick(c, b, e0 ? e0.intencao : ambient(c), 'auto'); break;
      }
      const dur = 1.55 + rnd(Math.floor(c * 100) + seed)() * 0.9;        // 1,55–2,45 s
      // próximo evento forte logo à frente? alinha a troca um pouco antes dele
      const prox = eventos.find(e => e.t > c + 0.5 && e.t < c + maxHold && e.forca >= 1);
      let fim = c + dur;
      if (prox && prox.t - 0.12 - c >= dwellMin && prox.t - 0.12 < fim + 0.4) fim = prox.t - 0.12;
      if (b - fim < dwellMin) fim = b;
      const noInicio = eventos.filter(e => e.t >= c - 0.25 && e.t < c + 0.45).sort((x, y) => y.forca - x.forca)[0];
      if (fim - c > maxHold) fim = c + maxHold;
      const intencao = noInicio ? noInicio.intencao : ambient(c);
      const forcada = (intencao === 'comemoracao') ? 'punhos_b' : null;
      if (forcada) fim = Math.min(c + 1.0, b);
      pick(c, fim, intencao, 'auto', forcada);
      c = fim;
    }
  }
  // 1) despedida no fim
  let tTchau = tchauFinal ? Math.max(0, duracao - tchauDur) : duracao + 1; // aceno final só se pedido ou se a timeline tiver `tchau`
  const ult = gs[gs.length - 1];
  if (ult && ult.pose === 'tchau' && ult.t0 > duracao - 4) { tTchau = ult.t0; gs.pop(); } // timeline já define o aceno final
  const lim = gs;
  let cur = 0;
  for (let g of lim) {
    if (g.t0 > cur + 0.04) { if (g.t0 - cur <= 0.5 && g.t1 - cur <= maxRun && cur > 0) g = { ...g, t0: cur }; else preencher(cur, Math.min(g.t0, tTchau)); }  // vão curto (gesto 'corpo_inteiro' descartado): o gesto seguinte começa antes
    const a = Math.max(g.t0, cur), b = Math.min(g.t1, tTchau);
    if (b - a > 0.04) {
      const n = Math.max(1, Math.ceil((b - a) / (maxRun - 0.001) - 0.001));   // gesto da timeline <= maxRun passa intacto
      for (let i = 0; i < n; i++) {
        const sa = a + (b - a) * i / n, sb = a + (b - a) * (i + 1) / n;
        if (i === 0) { hist.push(g.pose); segs.push({ t0: sa, t1: sb, pose: g.pose, intencao: 'timeline', fonte: 'timeline' }); }
        else pick(sa, sb, ambient(sa), 'timeline-subdividido');            // gesto longo: parte extra auto (maxHold)
      }
    }
    cur = Math.max(cur, g.t1);
    if (cur >= tTchau) break;
  }
  if (cur < tTchau) preencher(cur, tTchau);
  if (tTchau < duracao && duracao - tTchau > 0.04) segs.push({ t0: tTchau, t1: duracao, pose: 'tchau', intencao: 'despedida', fonte: 'auto' });
  // normaliza: ordena, funde repetidas consecutivas só quando a mesma pose (sem troca)
  segs.sort((a, b) => a.t0 - b.t0);
  const out = [];
  for (const s of segs) {
    const u = out[out.length - 1];
    if (u && u.pose === s.pose && s.fonte !== 'timeline') { u.t1 = s.t1; continue; }
    if (u && Math.abs(u.t1 - s.t0) > 0.001) u.t1 = s.t0;
    out.push({ ...s });
  }
  // 2) reações a cues sfx: poses forçadas (cortam a agenda)
  for (const r of reacoes) {
    if (!poses[r.pose]) continue;
    let a = r.t0, b = Math.min(duracao, r.t1);
    const hs = out.find(u => u.t0 <= a && a < u.t1);
    if (hs && a - hs.t0 < 0.2) a = hs.t0;                      // sobra de cabeça curta demais: absorve
    const ts = out.find(u => u.t0 < b && b <= u.t1);
    if (ts && ts.t1 - b < 0.2) b = ts.t1;
    const novo = [];
    for (const u of out) {
      if (u.t1 <= a || u.t0 >= b) { novo.push(u); continue; }
      if (u.t0 < a) novo.push({ ...u, t1: a });
      if (u.t1 > b) novo.push({ ...u, t0: b });
    }
    novo.push({ t0: a, t1: b, pose: r.pose, intencao: 'reacao', fonte: 'cue:' + r.nome });
    novo.sort((x, y) => x.t0 - y.t0); out.length = 0; out.push(...novo);
  }
  // 3) variedade: nunca a mesma pose em segmentos consecutivos nem 3x numa janela de `janelaVar` s
  const amb = t => { let cur = 'explicacao'; for (const e of eventos) { if (e.t <= t) cur = e.intencao; else break; } return cur; };
  const fixo = s => String(s.fonte).startsWith('cue:') || s.pose === 'tchau' || s.pose === 'punhos_b';
  const viola = (i, p) => {                                   // p no lugar do segmento i: vizinho igual ou 3 ocorrências em < janelaVar s
    if ((out[i - 1] && out[i - 1].pose === p) || (out[i + 1] && out[i + 1].pose === p)) return true;
    const ts = out.map((u, j) => (j === i ? p : u.pose) === p ? u.t0 : null).filter(x => x !== null);
    for (let k = 0; k + 2 < ts.length; k++) if (ts[k + 2] - ts[k] < janelaVar && ts[k] <= out[i].t0 && out[i].t0 <= ts[k + 2]) return true;
    return false;
  };
  for (let i = 0; i < out.length; i++) {
    const s = out[i];
    if (fixo(s) || !viola(i, s.pose)) continue;
    const exc = Object.keys(poses).filter(p => viola(i, p));
    const hist = out.slice(Math.max(0, i - 5), i).map(u => u.pose);
    const intencao = s.intencao === 'timeline' || s.intencao === 'reacao' ? amb(s.t0) : s.intencao;
    const nova = escolherPose({ t0: s.t0, t1: s.t1, intencao, anteriores: hist, poses, seed: seed + 77, excluir: exc });
    out[i] = { ...s, pose: nova, fonte: s.fonte + '+variado', original: s.pose };
  }
  return out;
}

// ---------- figurino (por cena) ----------
export function figurinoEm(t, timeline = {}) {
  let nome = timeline.figurino || null;
  for (const c of (timeline.cenas || [])) if (t >= c.t0 && t < c.t1 && 'figurino' in c) nome = c.figurino;
  for (const c of (timeline.cues || [])) if (c.tipo === 'figurino' && t >= c.t && t < c.t + (c.dur || 3)) nome = c.nome || c.figurino || nome;
  return nome;
}

// ---------- SVG dos figurinos (coordenadas relativas ao centro do rosto, unidades de tela) ----------
const CONTORNO = '#1a1a1a';
function svgCapa(k) { // capa amarela: capuz-chapéu de chuva sobre o cabelo + gola curta
  const R = 105 * k;
  const by = -0.80 * R;            // linha da aba (testa)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="-450 -450 900 900" style="overflow:visible">
  <path fill="#FFD21F" stroke="${CONTORNO}" stroke-width="6" stroke-linejoin="round"
    d="M ${-1.12 * R} ${by + 0.05 * R} C ${-1.25 * R} ${-1.75 * R} ${1.25 * R} ${-1.75 * R} ${1.12 * R} ${by + 0.05 * R} Q 0 ${by + 0.28 * R} ${-1.12 * R} ${by + 0.05 * R} Z"/>
  <path fill="#FFD21F" stroke="${CONTORNO}" stroke-width="6" stroke-linejoin="round"
    d="M ${-1.22 * R} ${by + 0.10 * R} Q 0 ${by - 0.12 * R} ${1.22 * R} ${by + 0.10 * R} Q ${1.30 * R} ${by + 0.34 * R} ${1.0 * R} ${by + 0.36 * R} Q 0 ${by + 0.14 * R} ${-1.0 * R} ${by + 0.36 * R} Q ${-1.30 * R} ${by + 0.34 * R} ${-1.22 * R} ${by + 0.10 * R} Z"/>
  <path fill="none" stroke="#E0A400" stroke-width="8" stroke-linecap="round" d="M ${-0.9 * R} ${by - 0.12 * R} Q 0 ${by - 0.34 * R} ${0.9 * R} ${by - 0.12 * R}"/>
  <path fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6" d="M ${-0.6 * R} ${-1.12 * R} q ${0.15 * R} ${-0.2 * R} ${0.5 * R} ${-0.24 * R}"/>
</svg>`;
}
function svgGuardaChuva(k) {
  const R = 105 * k;
  const w = 1.85 * R, topo = -2.05 * R, borda = -1.45 * R, ry = borda - topo;
  const n = 6, cunhas = [], bordas = [];
  for (let i = 0; i < n; i++) {
    const x0 = -w + 2 * w * i / n, x1 = -w + 2 * w * (i + 1) / n, cor = i % 2 ? '#2F7DF6' : '#FF4D4D';
    if (i % 2 === 0) cunhas.push(`<path d="M 0 ${topo} L ${x0 * 3} ${topo + (borda - topo) * 3} L ${x1 * 3} ${topo + (borda - topo) * 3} Z" fill="#FF4D4D"/>`);
    bordas.push(`Q ${(x0 + x1) / 2} ${borda + 0.28 * R} ${x1} ${borda}`);
  }
  const dome = `M ${-w} ${borda} A ${w} ${-ry} 0 0 1 ${w} ${borda}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="-450 -450 900 900" style="overflow:visible">
  <defs><clipPath id="dm"><path d="${dome} Z"/></clipPath></defs>
  <path d="M ${0.55 * R} ${borda} L ${0.55 * R} ${1.6 * R}" stroke="${CONTORNO}" stroke-width="15" stroke-linecap="round"/>
  <path d="M ${0.55 * R} ${borda} L ${0.55 * R} ${1.6 * R}" stroke="#9aa3ad" stroke-width="7" stroke-linecap="round"/>
  <g clip-path="url(#dm)"><rect x="-450" y="-450" width="900" height="900" fill="#2F7DF6"/>${cunhas.join('')}</g>
  <path d="${dome} Z" fill="none" stroke="${CONTORNO}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M ${-w} ${borda} ${[...Array(n)].map((_, i) => { const x0 = -w + 2 * w * i / n, x1 = -w + 2 * w * (i + 1) / n; return `Q ${(x0 + x1) / 2} ${borda + 0.28 * R} ${x1} ${borda}`; }).join(' ')}" fill="none" stroke="${CONTORNO}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="0" cy="${topo}" r="${0.09 * R}" fill="#9aa3ad" stroke="${CONTORNO}" stroke-width="4"/>
</svg>`;
}

// ---------- remendo do polegar cortado de 'pare' (a arte termina em x=w com o polegar aberto) ----------
// Fecha a ponta do polegar com um arco arredondado (pele + contorno escuro), amostrando as cores da borda original.
function remendarPolegar(g, w, r) {
  const x0 = w - 1, y0 = r.y0, y1 = r.y1, L = r.extW;                  // faixa da borda onde o polegar sai do cartão
  const px = (y) => g.getImageData(x0 - 2, Math.round(y), 1, 1).data;
  const cor = g.createLinearGradient(0, y0, 0, y1);                      // gradiente vertical amostrado da coluna da borda (casa o tom da pele)
  for (let i = 0; i <= 5; i++) { const y = y0 + 3 + (y1 - y0 - 8) * i / 5, c = px(y); cor.addColorStop(i / 5, `rgb(${c[0]},${c[1]},${c[2]})`); }
  const k = r.contorno || 5;
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'round';
  const ym = (y0 + y1) / 2, h = (y1 - y0) / 2;
  g.beginPath(); g.moveTo(x0 - 1, y0 - 1);
  g.bezierCurveTo(x0 + L * 0.7, y0 - 3, x0 + L, ym - h * 0.55, x0 + L, ym);
  g.bezierCurveTo(x0 + L, ym + h * 0.65, x0 + L * 0.7, y1 + 1, x0 - 1, y1 + 1);
  g.fillStyle = cor; g.fill();                                          // fill fecha o caminho sozinho; o traço só percorre o arco (sem linha na emenda)
  g.strokeStyle = '#0b0b0d'; g.lineWidth = k; g.stroke();
  // reabre a emenda: repinta a pele sobre o contorno que cruza a borda original
  g.fillStyle = cor; g.fillRect(x0 - 3, y0 + k + 1, 4, y1 - y0 - 2 * k - 2);
  g.restore();
}

// ---------- criação ----------
const AJUSTES_PADRAO = {
  escala_busto: 1.15,
  boca_global: { escala: 0.9, niveis: [0.74, 0.9, 1.0], limiar: 0.07, ganho: 3.1 },
  boca_por_pose: {}, sem_lipsync: ['punhos_b'], figurino_off: [],
};

const carregarImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + src)); i.src = src; });
const fetchJson = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };

export async function createHost({ root, posesUrl = '/assets/personagem/poses.json', envUrl = '/mil/voz/env.json', timeline = {}, W = 1080, H = 1920, wordsUrl = '/mil/voz/words.json', ajustesUrl, seed = 20240611, tchauFinal = false } = {}) {
  const base = posesUrl.replace(/[^/]*$/, '');
  const meta = await fetchJson(posesUrl);
  const aj = Object.assign({}, AJUSTES_PADRAO);
  try { Object.assign(aj, await fetchJson(ajustesUrl || new URL('./host_ajustes.json', import.meta.url).href)); } catch (e) { /* usa padrão */ }
  aj.boca_global = Object.assign({}, AJUSTES_PADRAO.boca_global, aj.boca_global || {});
  const K = aj.escala_busto;
  let env = null, words = [];
  try { env = await fetchJson(envUrl); } catch (e) { env = null; }
  try { words = await fetchJson(wordsUrl); } catch (e) { words = []; }
  timeline = timeline || {};
  const duracao = timeline.duracao || (env ? env.length / 30 : 0) || (words.length ? words[words.length - 1].t1 + 0.6 : 60);
  const poses = meta.poses;
  const nomes = Object.keys(poses).filter(n => !SEM_USO.has(n));

  // agenda (uma vez, a partir de dados lidos em runtime)
  const eventos = derivarEventos({ words, timeline, duracao });
  const cuesSfx = (timeline.cues || []).filter(c => c.tipo === 'sfx');
  const REACAO_POSE = { desmoronar: { pose: 'pare', pre: 0.06, dur: 1.3 }, lobo: { pose: 'encolhe_ombros', pre: 0.0, dur: 1.2 } };
  const reacoes = cuesSfx.filter(c => REACAO_POSE[c.nome]).map(c => { const r = REACAO_POSE[c.nome]; return { nome: c.nome, pose: r.pose, t0: Math.max(0, c.t - r.pre), t1: c.t + r.dur }; });
  const agenda = montarAgenda({ duracao, gestos: timeline.gestos || [], eventos, poses, seed, tchauFinal, reacoes });

  // ---- DOM ----
  const stage = document.createElement('div');
  Object.assign(stage.style, { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', pointerEvents: 'none', clipPath: 'inset(1100px 0 0 0)', overflow: 'hidden' });
  root.appendChild(stage);
  const mov = document.createElement('div');
  Object.assign(mov.style, { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', transformOrigin: `${PIVO.x}px ${PIVO.y}px`, willChange: 'transform' });
  stage.appendChild(mov);

  const figAtras = document.createElement('div'), figFrente = document.createElement('div');
  for (const f of [figAtras, figFrente]) Object.assign(f.style, { position: 'absolute', left: (ROSTO.x - 450) + 'px', top: (ROSTO.y - 450) + 'px', width: '900px', height: '900px', opacity: '0', transformOrigin: '450px 450px' });
  figAtras.innerHTML = svgGuardaChuva(K);
  figFrente.innerHTML = svgCapa(K); figFrente.style.zIndex = 5; figAtras.style.zIndex = 0;
  mov.appendChild(figAtras);

  // boca
  const bocaDef = meta.boca, bocaImgs = {};
  for (const n of [1, 2, 3]) bocaImgs[n] = await carregarImg(base + bocaDef.niveis['aberta_' + n].arquivo);
  const efeitoImgs = {};
  for (const [nome, e] of Object.entries(meta.efeitos || {})) efeitoImgs[nome] = await carregarImg(base + e.arquivo);

  const layers = {};
  for (const nome of nomes) {
    const p = poses[nome];
    const img = await carregarImg(base + p.arquivo);
    const cx = p.centro_do_rosto?.x ?? p.rosto.cx, cy = p.centro_do_rosto?.y ?? p.rosto.cy;
    const fundo = ROSTO.y + (p.h - cy) * K;
    const ext = Math.max(0, Math.ceil((H + 80 - fundo) / K));                   // prolonga a base (camisa) até passar do rodapé
    const rem = (aj.remendos || {})[nome];                                       // remendo de arte cortada na borda (ex.: polegar de 'pare')
    const extW = rem ? rem.extW : 0;
    const cv = document.createElement('canvas'); cv.width = p.w + extW; cv.height = p.h + ext;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    if (rem) remendarPolegar(g, p.w, rem);
    if (ext > 0) g.drawImage(img, 0, p.h - 1, p.w, 1, 0, p.h, p.w, ext);
    const el = document.createElement('div');
    Object.assign(el.style, { position: 'absolute', left: (ROSTO.x - cx * K) + 'px', top: (ROSTO.y - cy * K) + 'px', width: (p.w + extW) + 'px', height: (p.h + ext) + 'px', transform: `scale(${K})`, transformOrigin: '0 0', display: 'none' });
    cv.style.cssText = 'position:absolute;left:0;top:0;';
    el.appendChild(cv);
    // efeitos (lâmpada, faíscas) — posicionados no PNG da pose
    const efs = [];
    for (const [en, e] of Object.entries(meta.efeitos || {})) if (e.pose === nome) {
      const ei = efeitoImgs[en].cloneNode(); ei.style.cssText = `position:absolute;left:${e.pos_no_png_da_pose.x}px;top:${e.pos_no_png_da_pose.y}px;width:${e.w}px;height:${e.h}px;transform-origin:50% 50%;`;
      el.appendChild(ei); efs.push(ei);
    }
    // boca (3 níveis empilhados, âncora no meio da borda superior)
    const sem = (aj.sem_lipsync || []).includes(nome);
    const bpp = Object.assign({ escala: aj.boca_global.escala, dx: 0, dy: 0, rot: 0, ampl: 1 }, aj.boca_por_pose?.[nome] || {});
    const bocas = [];
    if (!sem) for (const n of [1, 2, 3]) {
      const bi = bocaImgs[n].cloneNode();
      bi.style.cssText = `position:absolute;left:0;top:0;width:${bocaDef.niveis['aberta_' + n].w}px;height:${bocaDef.niveis['aberta_' + n].h}px;transform-origin:0 0;opacity:0;`;
      const m = p.boca.w * bocaDef.fator_cobertura / bocaDef.largura_ref * bpp.escala * aj.boca_global.niveis[n - 1];
      const an = bocaDef.niveis['aberta_' + n].ancora;
      const X = p.boca.cx + bpp.dx, Y = p.boca.cy - 0.04 * p.boca.w + bpp.dy;
      bi.style.transform = `translate(${X}px,${Y}px) rotate(${bpp.rot}deg) scale(${m}) translate(${-an.x}px,${-an.y}px)`;
      el.appendChild(bi); bocas.push(bi);
    }
    mov.appendChild(el);
    layers[nome] = { el, bocas, efs, sem, bpp };
  }
  mov.appendChild(figFrente);

  // ---- helpers de tempo ----
  const nEnv = env ? env.length : 0;
  const envAt = t => { if (!nEnv) return 0; const f = clamp(t * 30, 0, nEnv - 1), i = Math.floor(f), a = env[i], b = env[Math.min(nEnv - 1, i + 1)]; return a + (b - a) * (f - i); };
  // volume suavizado: ataque rápido (média 2 quadros) + liberação (meia-vida ~80 ms) — sem estado: janela para trás
  const vozAt = t => { let m = 0; for (let j = 0; j < 9; j++) { const e = envAt(t - j / 30) * Math.pow(0.5, j / 2.4); if (e > m) m = e; } return Math.max(m, (envAt(t) + envAt(t - 1 / 30)) / 2 * 0.9); };
  const energiaAt = t => { let s = 0; for (let j = 0; j < 16; j++) s += envAt(t - j / 30 + 0.2); return s / 16; };

  const idxAgenda = t => { let lo = 0, hi = agenda.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (agenda[m].t0 <= t) lo = m; else hi = m - 1; } return lo; };

  const ativos = new Set();
  function setLayer(nome, op, tf, v, t, local) {
    const L = layers[nome];
    L.el.style.display = op > 0.001 ? 'block' : 'none';
    if (op <= 0.001) { ativos.delete(nome); return; }
    ativos.add(nome);
    L.el.style.opacity = op.toFixed(3);
    // boca
    if (!L.sem) {
      const x = clamp((v * L.bpp.ampl - aj.boca_global.limiar) * aj.boca_global.ganho, 0, 3);
      L.bocas[0].style.opacity = clamp(x / 0.5).toFixed(3);
      L.bocas[1].style.opacity = clamp(x - 0.6).toFixed(3);
      L.bocas[2].style.opacity = clamp(x - 1.7).toFixed(3);
    }
    for (let i = 0; i < L.efs.length; i++) { const pulso = 0.78 + 0.22 * Math.sin(TAU * (t * 1.7 + i * 0.37)); L.efs[i].style.opacity = (pulso * sstep(0.12, 0.4, local)).toFixed(3); L.efs[i].style.transform = `scale(${(0.92 + 0.12 * pulso).toFixed(3)}) rotate(${(5 * Math.sin(TAU * (t * 0.8 + i * .5))).toFixed(2)}deg)`; }
  }

  function estado(t) {
    const i = idxAgenda(t), seg = agenda[i], prev = i > 0 ? agenda[i - 1] : null;
    const tau = t - seg.t0;
    const D = 0.06;                                             // anticipação (squash) antes da troca seca
    const emT = prev && tau < D;
    return { i, seg, prev, tau, D, emT, mix: emT ? 0 : 1 };
  }

  // ---- reações aos cues sfx da timeline (funções puras de t): apagao, desmoronar, lobo, agua ----
  const tc = nome => cuesSfx.filter(c => c.nome === nome).map(c => c.t);
  const T_APAGAO = tc('apagao'), T_DESM = tc('desmoronar'), T_LOBO = tc('lobo'), T_AGUA = tc('agua');
  function acaoCue(t) { // -> {dy, sy, dx, rot}
    let dy = 0, sy = 1, dx = 0, rot = 0;
    for (const t0 of T_APAGAO) { // susto/piscada breve: "tranco" para cima (stretch) + volta com leve squash, ~0,5 s
      const u = t - t0; if (u < -0.04 || u > 0.7) continue;
      const a = u < 0 ? sstep(-0.04, 0, u) * 0.4 : 1, w = Math.max(0, u);
      const k = u < 0.09 ? sstep(0, 0.09, w) : Math.exp(-7 * (w - 0.09));
      dy += -5 * a * k; sy *= 1 + 0.04 * a * k - 0.025 * Math.exp(-5 * w) * Math.sin(TAU * 2.4 * w) * (u > 0.09 ? 1 : 0); rot += 0.8 * a * Math.exp(-6 * w) * Math.sin(TAU * 6 * w);
    }
    for (const t0 of T_DESM) { // recuo (para trás/esquerda + inclina) e volta devagar; a pose vira 'pare' pela agenda
      const u = t - t0; if (u < -0.06 || u > 1.5) continue;
      const k = (u < 0 ? sstep(-0.06, 0, u) * 0.3 : sstep(0, 0.14, u)) * (1 - sstep(0.7, 1.5, u));
      dx += -6 * k; rot += -0.7 * k; dy += 2 * k; sy *= 1 - 0.03 * k;
    }
    for (const t0 of T_LOBO) { // olha pro lado (vira o tronco para a direita) e encolhe
      const u = t - t0; if (u < 0 || u > 1.5) continue;
      const k = sstep(0, 0.2, u) * (1 - sstep(0.85, 1.35, u));
      dx += 5 * k; rot += 0.8 * k; sy *= 1 - 0.03 * k; dy += 2 * k;
    }
    for (const t0 of T_AGUA) { // balanço leve de ondas
      const u = t - t0; if (u < 0 || u > 1.3) continue;
      const e = sstep(0, 0.15, u) * (1 - sstep(0.65, 1.3, u));
      rot += 1.0 * e * Math.sin(TAU * 1.5 * u); dx += 4 * e * Math.sin(TAU * 1.5 * u + 0.6); dy += 2 * e * Math.sin(TAU * 3 * u);
    }
    return { dy, sy, dx, rot };
  }

  function update(t, force) {
    if (!(t >= 0)) t = 0;
    let st = estado(t), pose = st.seg.pose, prevPose = st.prev ? st.prev.pose : null, mix = st.mix, tau = st.tau;
    if (force && force.pose) { pose = force.pose; prevPose = null; mix = 1; tau = 9; st = { ...st, emT: false }; }
    const v = (force && force.v != null) ? force.v : vozAt(t);
    const E = energiaAt(t);
    // entrada
    const ent = clamp(t / 0.8);
    const entX = force ? 0 : -470 * (1 - easeOutBack(ent));
    // movimento contínuo do tronco (respiração, balanço, inclinação), energia pela voz
    const respira = 1 + 0.011 * Math.sin(TAU * t / 3.3) + 0.004 * Math.sin(TAU * t / 1.37 + 1);
    const lean = 0.62 * ((1.2 + 1.6 * E) * Math.sin(TAU * t / 4.3) + (0.5 + 0.9 * E) * Math.sin(TAU * t / 1.9 + 1.3));   // x0,62: rosto não passa de ~30 px do repouso
    const sway = 4.5 * Math.sin(TAU * t / 5.1) + 2.5 * Math.sin(TAU * t / 2.3 + 2);
    const bob = -5.5 * v - 2.2 * Math.abs(Math.sin(TAU * t / 0.9)) * (0.4 + E);
    let extraRot = 0, extraBob = 0;
    const dom = (st.emT && prevPose && prevPose !== pose) ? prevPose : pose;
    if (dom === 'tchau') extraRot = 4.2 * Math.sin(TAU * t * 2.7);
    if (dom === 'punhos_a' || dom === 'punhos_b') extraBob = -5 * Math.abs(Math.sin(TAU * t * 2.2));
    if (dom === 'joinha' || dom === 'hang_loose') extraRot = 1.6 * Math.sin(TAU * t * 1.9);
    const ac = force ? { dy: 0, sy: 1, dx: 0, rot: 0 } : acaoCue(t);
    mov.style.transform = `translate(${(sway + entX + ac.dx).toFixed(2)}px,${(bob + extraBob + ac.dy).toFixed(2)}px) rotate(${(lean + extraRot + ac.rot).toFixed(3)}deg) scale(${(1 / Math.sqrt(respira * ac.sy)).toFixed(4)},${(respira * ac.sy).toFixed(4)})`;
    mov.style.opacity = force ? 1 : sstep(0, 0.12, t).toFixed(3);

    // camadas de pose: TROCA SECA (nunca duas poses visíveis no mesmo quadro)
    const mostra = (st.emT && prevPose && prevPose !== pose) ? prevPose : pose;   // anticipação: ainda a pose antiga
    for (const n of nomes) if (n !== mostra) { layers[n].el.style.display = 'none'; ativos.delete(n); }
    layers[mostra].el.style.zIndex = 2;
    setLayer(mostra, 1, null, v, t, tau + 0.5);
    // squash & stretch: encolhe ~0,93 em 0,06 s (pose antiga) e, na pose nova, overshoot ~1,05 amortecido
    let sy = 1, rotKick = 0, dyPop = 0;
    if (!force && st.prev && st.prev.pose !== st.seg.pose && tau < 0.8) {
      const A = st.D, u = tau - A, sg = rnd(st.i * 31 + seed)() > .5 ? 1 : -1;
      if (tau < A) { sy = 1 - 0.045 * easeInOut(tau / A); }
      else {
        sy = 1 + 0.035 * Math.exp(-8 * u) * Math.cos(TAU * 2.8 * u);
        rotKick = 1.4 * Math.exp(-7 * u) * Math.sin(TAU * 2.2 * u) * sg;
        dyPop = -8 * Math.exp(-9 * u) * Math.sin(TAU * 2.9 * u);
      }
    }
    const sx = 1 / Math.sqrt(sy);
    mov.style.transform += ` translate(0px,${dyPop.toFixed(2)}px) rotate(${rotKick.toFixed(3)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;

    // figurino
    const fn = (force && force.figurino !== undefined) ? force.figurino : figurinoEm(t, timeline);
    const off = (aj.figurino_off || []).includes(dom);
    const fa = (fn && !off) ? (force ? 1 : Math.min(sstep(0, 0.3, 1), 1)) : 0;
    figAtras.style.opacity = (fn === 'guarda_chuva' ? fa : 0).toFixed(3);
    figFrente.style.opacity = (fn === 'capa_amarela' ? fa : 0).toFixed(3);
    if (fn === 'guarda_chuva') figAtras.style.transform = `rotate(${(-7 + 3 * Math.sin(TAU * t / 2.6)).toFixed(2)}deg)`;
    return { pose, prevPose, mix, v };
  }

  const PF = { x: ROSTO.x, y: ROSTO.y }, PB = { x: 300, y: 1700 };
  function desloc(t, ponto = PF) { // deslocamento (px) de um ponto fixo do boneco em relação ao repouso, via a matriz atual
    update(t); const m = new DOMMatrix(mov.style.transform); const dx = ponto.x - PIVO.x, dy = ponto.y - PIVO.y;
    const x = PIVO.x + m.a * dx + m.c * dy + m.e, y = PIVO.y + m.b * dx + m.d * dy + m.f; return Math.hypot(x - ponto.x, y - ponto.y);
  }
  function debug(t) { const st = estado(t); return { pose: st.seg.pose, prev: st.prev && st.prev.pose, emTransicao: st.emT, intencao: st.seg.intencao, figurino: figurinoEm(t, timeline), voz: vozAt(t), dominante: st.emT && st.prev ? st.prev.pose : st.seg.pose }; }

  return { update, debug, desloc, acaoCue, agenda, eventos, duracao, poses: nomes, ajustes: aj, K };
}

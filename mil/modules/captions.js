// captions.js — legendas dinâmicas palavra por palavra ("E se a humanidade sumisse por 1000 anos?")
// API: createCaptions({root, words, style, timeline?}) -> { update(t), groups, collisions }
// update(t) é função pura de t (o DOM só é reescrito quando muda o grupo/palavra ativa; a escala do "pop" é recalculada a cada chamada).
export const STYLE = {
  font: '900 84px Inter, "Inter Black", sans-serif', fontSize: 84, top: 1118, height: 150, width: 1080,
  stroke: 14, maxW: 855, maxWords: 3, maxChars: 19, gap: 0.45,
  yellow: '#FFE500', blue: '#7fd6ff', outline: '#0b1220', pop: 0.18, lead: 0.02, hold: 0.25,
};
const KEYS = new Set(['metrô', 'reatores', 'pripyat', 'chernobyl', 'plástico', 'plutônio', 'césio', 'estrôncio', 'rushmore', 'humanidade', 'terra', 'via', 'láctea', 'radioativos']);
const UNITS = new Set(['dias', 'anos', 'piscinas', 'mm', '%']);
const norm = s => s.toLowerCase().replace(/[.,:;!?]+$/g, '');
const punct = s => /[.,:;!?]$/.test(s);
const strong = s => /[.!?]$/.test(s);
const show = s => s.replace(/[.,:;]+$/g, '');
const tail = s => (/[.,:;!?]$/.test(s) ? s.slice(-1) : '');
// padrões multi-palavra -> dígitos (só quando a fala coincide); [palavras faladas, texto, próxima palavra exigida]
const PATS = [
  ['mil novecentos e oitenta e seis', '1986'], ['zero vírgula um por cento', '0,1%'], ['noventa e sete por cento', '97%'],
  ['dois mil e três', '2003'], ['dois milímetros e meio', '2,5 mm'],
  ['quatrocentos', '400'], ['trezentos', '300', 'anos'], ['quarenta', '40', 'anos'], ['cem', '100', 'anos'], ['vinte', '20', 'piscinas'], ['dois', '2', 'dias'],
].map(([p, d, nx]) => ({p: p.split(' '), d, nx}));

// 1) palavras do roteiro -> tokens de exibição
export function buildTokens(words) {
  const out = []; let i = 0;
  while (i < words.length) {
    const hit = PATS.find(q => q.p.every((x, k) => words[i + k] && norm(words[i + k].w) === x) && (!q.nx || (words[i + q.p.length] && norm(words[i + q.p.length].w) === q.nx)));
    if (hit) { const n = hit.p.length, f = words[i], l = words[i + n - 1]; out.push({w: hit.d + tail(l.w), t0: f.t0, t1: l.t1, key: true, num: true}); i += n; continue; }
    const w = words[i], n = norm(w.w), nx = words[i + 1] ? norm(words[i + 1].w) : '';
    out.push({w: w.w, t0: w.t0, t1: w.t1, key: KEYS.has(n) || (n === 'mil' && nx === 'anos') || (n === 'anos' && i > 0 && norm(words[i - 1].w) === 'mil')}); i++;
  }
  for (let k = 1; k < out.length; k++) if (out[k - 1].num && UNITS.has(norm(out[k].w))) out[k].key = true;
  return out;
}

const FUNC = new Set(['é', 'pelo', 'aí', 'e', 'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'num', 'numa', 'se', 'que', 'ou', 'até', 'só', 'por', 'com', 'sem', 'ao', 'mas', 'uns', 'pelo', 'é', 'qual', 'mais']);
const isF = x => FUNC.has(norm(x.w));
const len = ws => ws.map(x => show(x.w)).join(' ').length;
// custo de um grupo ws; last = último grupo da frase (pontuação/pausa faz a quebra natural)
function cost(ws, last, st, multi) {
  const n = ws.length; let c = [0, 3, 0.5, 0, 1.5][n];
  if (n === 1 && isF(ws[0])) c += 8;
  if (n === 1 && multi) c += 12;                                            // sem palavra solta no meio/fim de frase (órfão)
  if (!last && isF(ws[n - 1]) && norm(ws[n - 1].w) !== 'mais') c += 6;      // não termina em artigo/preposição/conjunção
  if (!last && norm(ws[n - 1].w) === 'mais') c += 2;
  if (!last && (ws[n - 1].num || ['via', 'nova', 'monte'].includes(norm(ws[n - 1].w)))) c += 6; // número/nome composto fica junto                                      // número fica junto da unidade
  if (n === 2 && last && isF(ws[0]) && isF(ws[1])) c += 1;
  return c;
}
// 2) grupos: frases (pontuação / pausa > 0,45 s) particionadas por programação dinâmica
export function buildGroups(words, st = STYLE) {
  const toks = buildTokens(words), g = []; let seg = [];
  const flush = () => {
    const n = seg.length; if (!n) return;
    const best = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(0); best[0] = 0;
    for (let j = 1; j <= n; j++) for (let k = Math.max(0, j - 4); k < j; k++) {
      const ws = seg.slice(k, j); if (ws.length > st.maxWords && !(ws.length === 4 && len(ws) <= st.maxChars && len(ws) <= 19)) continue;
      if (len(ws) > st.maxChars + 3 || (len(ws) > st.maxChars && ws.length !== 3)) continue;
      let c = best[k] + cost(ws, j === n, st, n > 1) + (len(ws) > st.maxChars ? 5 : 0); for (let m = 0; m < ws.length - 1; m++) if (punct(ws[m].w) || ws[m + 1].t0 - ws[m].t1 > st.gap) c += 2.5; if (c < best[j]) { best[j] = c; from[j] = k; }
    }
    const parts = []; for (let j = n; j > 0; j = from[j]) parts.unshift(seg.slice(from[j], j));
    g.push(...parts); seg = [];
  };
  for (let k = 0; k < toks.length; k++) {
    const w = toks[k];
    if (seg.length) { const gp = w.t0 - seg[seg.length - 1].t1, p = seg[seg.length - 1].w; if (gp > 0.8 && seg.length > 1) flush(); }
    seg.push(w);
    if (strong(w.w)) flush();      // vírgula/dois-pontos após palavra solta não quebra (evita grupo órfão)
  }
  flush();
  const gs = g.map(ws => ({words: ws, text: ws.map(x => show(x.w)).join(' ')}));
  // janelas de exibição: sem sobreposição, nunca antes de t0-0,02 s, nunca some antes do t1 da última palavra
  gs.forEach((G, i) => {
    const nxt = gs[i + 1], last = G.words[G.words.length - 1];
    G.end = Math.max(last.t1, Math.min(last.t1 + st.hold, nxt ? nxt.words[0].t0 - st.lead : Infinity));
  });
  gs.forEach((G, i) => { G.start = Math.max(G.words[0].t0 - st.lead, i ? gs[i - 1].end : 0); });
  return gs;
}

const eb = x => { x = Math.min(1, Math.max(0, x)); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }; // easeOutBack

export function createCaptions({root, words, style = {}, timeline = null}) {
  const st = {...STYLE, ...style};
  const G = buildGroups(words, st);
  if (!document.getElementById('cap-css')) {
    const css = document.createElement('style'); css.id = 'cap-css';
    css.textContent = `.cap-box{position:absolute;left:0;top:${st.top}px;width:${st.width}px;height:${st.height}px;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:50}
.cap-in{display:flex;align-items:center;justify-content:center;white-space:nowrap;transform-origin:50% 50%}
.cap-in span{display:inline-block;white-space:nowrap;font:${st.font};letter-spacing:-1px;margin:0 12px;color:#fff;-webkit-text-stroke:${st.stroke}px ${st.outline};paint-order:stroke fill;text-shadow:0 8px 0 rgba(0,0,0,.28);transform-origin:50% 55%}
.cap-in span.key{color:${st.blue}}.cap-in span.on{color:${st.yellow}}.cap-in span.key.on{color:${st.blue}}`;
    document.head.appendChild(css);
  }
  const box = document.createElement('div'); box.className = 'cap-box'; root.appendChild(box);
  const inn = document.createElement('div'); inn.className = 'cap-in'; box.appendChild(inn);
  let sig = '-';
  // colisão com cues da timeline (adesivo/numero_grande): só informa; a legenda fica sempre na faixa oficial
  const collisions = [];
  if (timeline && timeline.cues) for (const c of timeline.cues) {
    if ((c.tipo === 'adesivo' || c.tipo === 'numero_grande') && c.y != null && Math.abs(c.y - (st.top + st.height / 2)) < 200 + 75)
      collisions.push({t: c.t, dur: c.dur, tipo: c.tipo, y: c.y});
  }
  function find(t) { let lo = 0, hi = G.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (t < G[m].start) hi = m - 1; else if (t >= G[m].end) lo = m + 1; else return m; } return -1; }
  function update(t) {
    const gi = find(t);
    if (gi < 0) { if (sig !== '-') { inn.innerHTML = ''; sig = '-'; } return {gi: -1}; }
    const g = G[gi];
    let act = -1; for (let i = 0; i < g.words.length; i++) if (t >= g.words[i].t0) act = i;
    const s = gi + ':' + act;
    if (s !== sig) {
      sig = s;
      inn.innerHTML = g.words.map((w, i) => `<span class="${(w.key ? 'key ' : '') + (i === act ? 'on' : '')}">${show(w.w)}</span>`).join('');
      inn.style.transform = 'none';
      const wd = inn.scrollWidth; const lim = st.maxW - 2 * 0; if (wd + st.stroke > lim) inn.style.transform = `scale(${(lim / (wd + st.stroke)).toFixed(4)})`;
    }
    if (act >= 0) { const w = g.words[act], sp = inn.children[act]; const p = eb((t - w.t0) / st.pop); const big = w.key ? 0.2 : 0.15; if (sp) sp.style.transform = `scale(${(1 - big + big * p).toFixed(4)})`; }
    return {gi, act};
  }
  return {update, groups: G, collisions, style: st};
}

// captions.js — legendas dinâmicas palavra por palavra ("E se chovesse por um ano?")
// API: createCaptions({root, words, style, timeline?}) -> { update(t), groups, collisions }
// update(t) é função pura de t (o DOM só é reescrito quando muda o grupo/palavra ativa; a escala do "pop" é recalculada a cada chamada).
export const STYLE = {
  font: '900 84px Inter, "Inter Black", sans-serif', fontSize: 84, top: 1118, height: 150, width: 1080,
  stroke: 14, maxW: 1000, maxWords: 3, maxChars: 19, gap: 0.45,
  yellow: '#FFE500', blue: '#7fd6ff', outline: '#0b1220', pop: 0.18, lead: 0.02, hold: 0.25,
};
const NUM = {seis: 26, sete: 27};
const KEYS = new Set(['chuva', 'metros', 'metro', 'impossível', 'doenças', 'safra', 'sol']);
const UNITS = new Set(['metros', 'dias', 'vezes']);
const norm = s => s.toLowerCase().replace(/[.,:;!?]+$/g, '');
const punct = s => /[.,:;!?]$/.test(s);
const show = s => s.replace(/[.,:;]+$/g, '');

// 1) palavras do roteiro -> tokens de exibição (dígitos quando melhora a leitura)
export function buildTokens(words) {
  const out = []; let i = 0;
  while (i < words.length) {
    const w = words[i], n = norm(w.w), nx = words[i + 1], nx2 = words[i + 2];
    if (n === 'vinte' && nx && norm(nx.w) === 'e' && nx2 && NUM[norm(nx2.w)]) {      // vinte e seis/sete -> 26/27
      out.push({w: String(NUM[norm(nx2.w)]) + (/[.,:;!?]$/.test(nx2.w) ? nx2.w.slice(-1) : ''), t0: w.t0, t1: nx2.t1, key: true, num: true}); i += 3; continue;
    }
    const digit = {nove: ['9', 'dias'], cinco: ['5', 'vezes'], dois: ['2', 'metros']}[n];
    if (digit && nx && norm(nx.w) === digit[1]) { out.push({w: digit[0], t0: w.t0, t1: w.t1, key: true, num: true}); i++; continue; }
    out.push({w: w.w, t0: w.t0, t1: w.t1, key: KEYS.has(n)}); i++;
  }
  for (let k = 1; k < out.length; k++) if (out[k - 1].num && UNITS.has(norm(out[k].w))) out[k].key = true; // unidade após número
  return out;
}

// 2) grupos: <=3 palavras, <=19 caracteres, quebra em pontuação e em pausas > 0,45 s
export function buildGroups(words, st = STYLE) {
  const toks = buildTokens(words), g = []; let cur = [];
  for (const w of toks) {
    const txt = [...cur, w].map(x => show(x.w)).join(' ');
    if (cur.length && (txt.length > st.maxChars || cur.length >= st.maxWords || w.t0 - cur[cur.length - 1].t1 > st.gap)) { g.push(cur); cur = []; }
    cur.push(w);
    if (punct(w.w)) { g.push(cur); cur = []; }
  }
  if (cur.length) g.push(cur);
  // órfãs: grupo de 1 palavra na mesma frase que o anterior (3 palavras) -> reequilibra puxando a última palavra do anterior
  for (let i = 1; i < g.length; i++) {
    const a = g[i - 1], b = g[i];
    if (b.length === 1 && a.length === 3 && !punct(a[2].w) && b[0].t0 - a[2].t1 <= st.gap) {
      const na = a.slice(0, 2), nb = [a[2], b[0]];
      if (na.map(x => show(x.w)).join(' ').length <= st.maxChars && nb.map(x => show(x.w)).join(' ').length <= st.maxChars) { g[i - 1] = na; g[i] = nb; }
    }
  }
  // janelas de exibição: sem sobreposição, nunca antes de t0-0,02 s, nunca some antes do t1 da última palavra
  const gs = g.map(ws => ({words: ws, text: ws.map(x => show(x.w)).join(' ')}));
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

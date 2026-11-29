// Sobreposicoes de UI do diretor: HUD (pilula do mes + medidor de chuva), adesivos, numeros grandes e flashes de transicao.
// Funcao pura de t, coordenadas de UI 1080x1920. Le tudo da timeline.json (cenas, cues, transicoes).
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const eb = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const CSS = `
.ov-abs{position:absolute;transform-origin:50% 50%;font-family:'Inter',sans-serif;font-weight:900;color:#fff}
.ov-pill{right:36px;top:64px;background:rgba(14,22,38,.84);border:6px solid #fff;border-radius:44px;padding:12px 34px 14px;font-size:54px;letter-spacing:-1px;box-shadow:0 10px 24px rgba(0,0,0,.35);white-space:nowrap}
.ov-pill b{color:#7fd6ff}
.ov-gauge{left:36px;top:64px;width:420px;background:rgba(14,22,38,.84);border:6px solid #fff;border-radius:30px;padding:16px 22px 20px;box-shadow:0 10px 24px rgba(0,0,0,.35)}
.ov-gl{font-size:24px;letter-spacing:1px;opacity:.92;margin-bottom:6px;display:flex;justify-content:space-between}
.ov-bar{height:26px;border-radius:13px;background:rgba(255,255,255,.18);overflow:hidden}
.ov-fill{height:100%;border-radius:13px;background:linear-gradient(90deg,#7fd6ff,#2f8fff)}
.ov-stk{white-space:nowrap}
.ov-stk .em{font-family:'Noto Color Emoji',sans-serif;font-size:150px;line-height:1;display:block;text-align:center;
  filter:drop-shadow(8px 0 0 #fff) drop-shadow(-8px 0 0 #fff) drop-shadow(0 8px 0 #fff) drop-shadow(0 -8px 0 #fff) drop-shadow(0 14px 16px rgba(0,0,0,.4))}
.ov-stk .pl{display:block;margin:-10px auto 0;width:fit-content;background:#FFE500;color:#111;border:7px solid #111;border-radius:26px;padding:10px 30px 12px;font-size:56px;letter-spacing:-1px;box-shadow:0 10px 0 rgba(0,0,0,.35);text-transform:uppercase}
.ov-stk .pl.blue{background:#7fd6ff}.ov-stk .pl.red{background:#ff4d4d;color:#fff}.ov-stk .pl.white{background:#fff}.ov-stk .pl.green{background:#46e07c}.ov-stk .pl.yellow{background:#FFE500}
.ov-big{text-align:center;white-space:nowrap;-webkit-text-stroke:16px #0b1220;paint-order:stroke fill;text-shadow:0 12px 0 rgba(0,0,0,.3)}
.ov-flash{left:0;top:0;width:1080px;height:1920px;background:#fff;opacity:0}
`;

export function createOverlay({ root, timeline }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const mk = (cls, html = '') => { const d = document.createElement('div'); d.className = 'ov-abs ' + cls; d.innerHTML = html; root.appendChild(d); return d; };
  const pill = mk('ov-pill'), gauge = mk('ov-gauge', '<div class="ov-gl"><span>CHUVA ACUMULADA</span><span id="ov-gv">0 m</span></div><div class="ov-bar"><div class="ov-fill" id="ov-gf"></div></div><div class="ov-gl" style="margin:8px 0 0;font-size:19px;opacity:.7"><span>NO RITMO DO RECORDE</span></div>');
  const gv = gauge.querySelector('#ov-gv'), gf = gauge.querySelector('#ov-gf');
  const flash = mk('ov-flash');
  const cenas = timeline.cenas;
  const sceneAt = t => cenas.find(c => t >= c.t0 && t < c.t1) || cenas[cenas.length - 1];
  // medidor: ritmo do recorde = 26,461 m / 12 meses (fatos F4/F31) ~ 2,2 m por mes. Segura o valor do mes da cena
  // (coerente com a pilula 'MES n/12'), com tween de 0,9 s a partir do mes da cena anterior.
  const monthAt = t => {
    const i = Math.max(0, cenas.findIndex(c => t >= c.t0 && t < c.t1)), c = cenas[i] || cenas[cenas.length - 1];
    const prev = i > 0 ? (cenas[i - 1].mes || 0) : 0;
    return prev + ((c.mes || 0) - prev) * sm((t - c.t0) / 0.9);
  };
  const stk = timeline.cues.filter(c => c.tipo === 'adesivo').map(c => {
    const d = mk('ov-stk', `<span class="em">${c.emoji}</span><span class="pl ${c.cor || ''}">${c.texto}</span>`); d.style.opacity = 0; return { c, d };
  });
  const bigs = timeline.cues.filter(c => c.tipo === 'numero_grande').map(c => {
    const d = mk('ov-big', c.texto); d.style.opacity = 0;
    const size = c.texto.length > 6 ? 150 : (c.texto.length > 4 ? 190 : 250); d.style.fontSize = size + 'px';
    d.style.color = /x$/i.test(c.texto) ? '#FFE500' : (/dias|m$/i.test(c.texto) ? '#ffffff' : '#7fd6ff');
    return { c, d };
  });
  const trans = timeline.transicoes || [];
  let lastPill = '';
  return {
    update(t) {
      const sc = sceneAt(t);
      const html = (sc.id === 'gatilho' ? '👇 ' : '🌧️ ') + sc.hud.pilula.replace(/(\d+)\/12/, '<b>$1</b>/12');
      if (html !== lastPill) { pill.innerHTML = html; lastPill = html; }
      pill.style.transform = `scale(${eb((t - sc.t0 - .05) / .35)})`;
      const m = monthAt(t), show = sc.hud.medidores && sc.mes >= 1 && /^mes/.test(sc.id);
      gauge.style.opacity = show ? 1 : 0;
      if (show) { gv.textContent = (m * 26.461 / 12).toFixed(1).replace('.', ',') + ' m'; gf.style.width = (m / 12 * 100) + '%'; }
      for (const { c, d } of stk) {
        const vis = t >= c.t && t < c.t + c.dur; d.style.opacity = vis ? 1 : 0; if (!vis) continue;
        const a = eb((t - c.t) / .32), o = clamp(1 - (t - (c.t + c.dur - .22)) / .22);
        const fit = Math.min(1, 540 / (d.offsetWidth * .9));                       // cabe na zona x 500-1060
        const cx = Math.min(1060 - d.offsetWidth * .9 * fit / 2, Math.max(500 + d.offsetWidth * .9 * fit / 2, c.x));
        d.style.left = (cx - d.offsetWidth / 2) + 'px'; d.style.top = (c.y - d.offsetHeight / 2) + 'px';
        d.style.transform = `scale(${a * (.6 + .4 * o) * .9 * fit}) rotate(${-3 + Math.sin(t * 4 + c.t) * 1.6}deg)`;
      }
      for (const { c, d } of bigs) {
        const vis = t >= c.t && t < c.t + c.dur; d.style.opacity = vis ? 1 : 0; if (!vis) continue;
        const a = eb((t - c.t) / .3), o = clamp(1 - (t - (c.t + c.dur - .25)) / .25);
        d.style.left = (540 - d.offsetWidth / 2) + 'px'; d.style.top = (430 - d.offsetHeight / 2) + 'px';
        d.style.transform = `scale(${a * (.7 + .3 * o)}) rotate(${-3 + Math.sin(t * 3) * 1.5}deg)`;
      }
      let near = 9; for (const x of trans) near = Math.min(near, Math.abs(t - x.t));
      flash.style.opacity = clamp(1 - near / .16) * .85;
    },
  };
}

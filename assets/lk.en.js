/* 자물쇠와 열쇠 연구실 — 실험 위젯·퀴즈·복사 (외부 라이브러리 없음, 입력값은 서버로 보내지 않음) */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (v, d = 1) => {
  if (!isFinite(v)) return '∞';
  const a = Math.abs(v);
  if (a >= 1e12) return v.toExponential(2).replace('e+', '×10^');
  if (a >= 1000) return Math.round(v).toLocaleString('ko-KR');
  return (+v.toFixed(d)).toLocaleString('ko-KR');
};
const sci = v => { if (!isFinite(v) || v <= 0) return String(v); const e = Math.floor(Math.log10(v)); const m = v / 10 ** e; return e < 4 ? nf(v, 2) : `${m.toFixed(1)}×10<sup>${e}</sup>`; };
// 사람이 읽는 시간
const dur = s => {
  if (!isFinite(s)) return 'Practically forever';
  const Y = 31557600;
  if (s < 1) return 'Under 1 second';
  if (s < 60) return `${nf(s, 1)} sec`;
  if (s < 3600) return `${nf(s / 60, 1)} min`;
  if (s < 86400) return `${nf(s / 3600, 1)} hours`;
  if (s < Y) return `${nf(s / 86400, 1)} days`;
  const y = s / Y;
  if (y < 1e4) return `About ${nf(y, 1)} years`;
  if (y < 1e8) return `About ${nf(y / 1e4, 1)}×10⁴ years`;
  if (y < 1e12) return `About ${nf(y / 1e8, 1)}×10⁸ years`;
  return `About ${sci(y)} years`;
};

function sliders(box, defs, onchange) {
  const vals = {}, res = el('div', 'res');
  defs.forEach(([k, label, min, max, step, val, unit, fmt]) => {
    const row = el('div', 'ctl');
    const id = (box.id || 'w') + '-' + k + '-' + Math.random().toString(36).slice(2, 6);
    row.innerHTML = `<label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output for="${id}"></output>`;
    box.appendChild(row);
    const inp = $('input', row), out = $('output', row);
    const upd = () => { vals[k] = +inp.value; out.innerHTML = fmt ? fmt(+inp.value) : inp.value + (unit || ''); };
    inp.addEventListener('input', () => { upd(); onchange(vals, res); });
    upd();
  });
  box.appendChild(res);
  onchange(vals, res);
  res.vals = vals;
  return res;
}
function select(box, label, opts, cb) {
  const row = el('div', 'ctl sel');
  const id = 'sel' + Math.random().toString(36).slice(2, 7);
  row.innerHTML = `<label for="${id}">${label}</label><select id="${id}">${opts.map((o, i) => `<option value="${i}">${esc(o)}</option>`).join('')}</select><span></span>`;
  box.appendChild(row);
  const s = $('select', row); s.addEventListener('change', () => cb(+s.value));
  return s;
}
// 막대(로그 축 선택)
function bars(items, { log = false, unit = '', max } = {}) {
  const W = 460, h = 24, H = items.length * (h + 12) + 12;
  const tr = v => log ? Math.log10(Math.max(v, 1)) : v;
  const m = max != null ? tr(max) : Math.max(...items.map(i => tr(Math.abs(i[1]))), 1e-9);
  return `<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">` + items.map(([lab, v, col, txt], i) => {
    const w = Math.max(2, tr(Math.abs(v)) / m * (W - 290));
    const y = 12 + i * (h + 12);
    return `<text x="6" y="${y + 17}" font-size="13" fill="#3b4450">${esc(String(lab).length > 12 ? String(lab).slice(0, 12) + "…" : lab)}<title>${esc(lab)}</title></text><rect x="150" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3d63c9'}"/><text x="${156 + w}" y="${y + 17}" font-size="12.5" fill="#1d2430">${txt != null ? esc(txt) : nf(v) + unit}</text>`;
  }).join('') + '</svg>';
}

/* ---------- 3D 산Point도(캔버스, 끌어서 돌리기) ---------- */
function view3d(box, cfg) {
  const wrap = el('div', 'v3');
  const cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cfg.aria || '3D coordinate plot');
  wrap.appendChild(cv);
  const legend = el('div', 'v3l mute', 'Drag to rotate. Click a point to see its name.' + (cfg.mock !== false ? ' · Coordinates are mock values for illustration.' : ''));
  box.appendChild(wrap); box.appendChild(legend);
  const info = el('div', 'v3i'); box.appendChild(info);
  const st = { yaw: -0.7, pitch: 0.45, pts: cfg.pts || [], sel: -1 };
  const R = cfg.range || [[0, 5], [0, 5], [0, 5]];
  const norm = (v, i) => ((v - R[i][0]) / (R[i][1] - R[i][0] || 1)) - 0.5;
  let W = 0, H = 0, dpr = 1;
  function size() { dpr = window.devicePixelRatio || 1; W = wrap.clientWidth || 600; H = Math.min(440, Math.max(300, W * 0.62)); cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; }
  function proj(x, y, z) {
    const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const X = x * cy - y * sy, Y0 = x * sy + y * cy;
    const Yz = z * cp - Y0 * sp, D = Y0 * cp + z * sp;
    const s = Math.min(W, H) * 0.95, f = 2.6 / (2.6 + D);
    return [W / 2 + X * s * f, H / 2 - Yz * s * f + 10, D];
  }
  function draw() {
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.font = '12px Pretendard, "Noto Sans KR", sans-serif';
    const L = (a, b, col, wd) => { const p = proj(...a), q = proj(...b); c.strokeStyle = col; c.lineWidth = wd || 1; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); };
    const h = 0.5;
    [[-h, -h, -h, h, -h, -h], [-h, -h, -h, -h, h, -h], [-h, -h, -h, -h, -h, h], [h, -h, -h, h, h, -h], [-h, h, -h, h, h, -h], [h, -h, -h, h, -h, h], [-h, h, -h, -h, h, h], [-h, -h, h, h, -h, h], [-h, -h, h, -h, h, h]].forEach(a => L(a.slice(0, 3), a.slice(3), '#d6dce4'));
    L([-h, -h, -h], [h, -h, -h], '#d6453d', 2); L([-h, -h, -h], [-h, h, -h], '#1f8a5b', 2); L([-h, -h, -h], [-h, -h, h], '#3d63c9', 2);
    const ax = cfg.axes || ['x', 'y', 'z'];
    const lab = (p, t, col) => { const q = proj(...p); c.fillStyle = col; c.fillText(t, q[0] + 4, q[1] - 4); };
    lab([h, -h, -h], ax[0], '#d6453d'); lab([-h, h, -h], ax[1], '#1f8a5b'); lab([-h, -h, h], ax[2], '#3d63c9');
    if (cfg.mesh) {
      const f = cfg.meshFn || (cfg.meshFn = new Function('x', 'y', 'return ' + cfg.mesh));
      c.globalAlpha = 0.55;
      for (let i = 0; i <= 8; i++) for (let j = 0; j < 8; j++) {
        const a = R[0][0] + (R[0][1] - R[0][0]) * i / 8, b0 = R[1][0] + (R[1][1] - R[1][0]) * j / 8, b1 = R[1][0] + (R[1][1] - R[1][0]) * (j + 1) / 8;
        const z0 = f(a, b0), z1 = f(a, b1);
        if (z0 > R[2][1] || z1 > R[2][1] || z0 < R[2][0] || z1 < R[2][0]) continue;
        L([norm(a, 0), norm(b0, 1), norm(z0, 2)], [norm(a, 0), norm(b1, 1), norm(z1, 2)], '#c98318');
        const a2 = R[1][0] + (R[1][1] - R[1][0]) * i / 8, x0 = R[0][0] + (R[0][1] - R[0][0]) * j / 8, x1 = R[0][0] + (R[0][1] - R[0][0]) * (j + 1) / 8;
        const w0 = f(x0, a2), w1 = f(x1, a2);
        if (w0 > R[2][1] || w1 > R[2][1] || w0 < R[2][0] || w1 < R[2][0]) continue;
        L([norm(x0, 0), norm(a2, 1), norm(w0, 2)], [norm(x1, 0), norm(a2, 1), norm(w1, 2)], '#c98318');
      }
      c.globalAlpha = 1;
      if (cfg.meshLabel) { c.fillStyle = '#a86a0f'; c.fillText(cfg.meshLabel, 10, 18); }
    }
    const P = st.pts.map((p, i) => { const q = proj(norm(p.x, 0), norm(p.y, 1), norm(p.z, 2)); return { i, p, q }; }).sort((a, b) => b.q[2] - a.q[2]);
    st.screen = P;
    P.forEach(({ i, p, q }) => {
      const r = p.r || (st.pts.length > 300 ? 2.2 : 6);
      c.fillStyle = p.c || '#3d63c9'; c.globalAlpha = p.a || 0.9;
      c.beginPath(); c.arc(q[0], q[1], i === st.sel ? r + 3 : r, 0, 7); c.fill(); c.globalAlpha = 1;
      if (p.l && (st.pts.length <= 24 || i === st.sel)) { c.fillStyle = '#1d2430'; c.fillText(p.l, q[0] + r + 3, q[1] + 4); }
    });
  }
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, st.yaw, st.pitch, false]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) > 3) drag[4] = true; st.yaw = drag[2] + dx * 0.01; st.pitch = Math.max(-1.4, Math.min(1.4, drag[3] + dy * 0.01)); draw(); });
  cv.addEventListener('pointerup', e => {
    const moved = drag && drag[4]; drag = null; if (moved) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = 400;
    (st.screen || []).forEach(({ i, q }) => { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < bd) { bd = d; best = i; } });
    st.sel = best; draw();
    if (best >= 0) { const p = st.pts[best]; info.innerHTML = `<b>${esc(p.l || 'Point')}</b> · ${esc(ax3(cfg.axes, p))}${p.n ? '<br>' + esc(p.n) : ''}`; }
  });
  const ax3 = (a, p) => `${a ? a[0] : 'x'} ${nf(p.x, 2)}, ${a ? a[1] : 'y'} ${nf(p.y, 2)}, ${a ? a[2] : 'z'} ${nf(p.z, 2)}`;
  const alt = el('details', 'v3t'); box.appendChild(alt);
  const fillAlt = () => { const named = st.pts.length > 60 ? [] : st.pts.filter(p => p.l); alt.innerHTML = `<summary>View points as a table (${named.length || st.pts.length})</summary>` + (named.length ? `<table class="parts"><tr><th>Point</th><th>${esc((cfg.axes||['x'])[0])}</th><th>${esc((cfg.axes||['','y'])[1])}</th><th>${esc((cfg.axes||['','','z'])[2])}</th><th>Description</th></tr>` + named.map(p => `<tr><td>${esc(p.l)}</td><td>${nf(p.x, 2)}</td><td>${nf(p.y, 2)}</td><td>${nf(p.z, 2)}</td><td>${esc(p.n || '')}</td></tr>`).join('') + '</table>' : '<p class="mute">This plot uses unnamed points to show a shape.</p>') + (cfg.meshLabel ? `<p class="mute">${esc(cfg.meshLabel)}</p>` : ''); };
  fillAlt();
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(wrap);
  size(); draw();
  return { set(pts) { st.pts = pts; st.sel = -1; draw(); fillAlt(); }, draw, st };
}

const W = {};

/* 공통: 3D 산Point도 */
W.scatter3d = (box, cfg) => view3d(box, cfg);

/* 공통: 분류 실습 */
W.classify = (box, cfg) => {
  let ok = 0, done = 0;
  const score = el('div', 'res');
  cfg.items.forEach(it => {
    const row = el('div', 'cls');
    row.innerHTML = `<div class="ct2">${esc(it.t)}</div>`;
    const bt = el('div', 'clsb');
    cfg.opts.forEach((o, k) => {
      const b = el('button', null, esc(o)); b.type = 'button';
      b.onclick = () => {
        if (row.dataset.done) return; row.dataset.done = 1; done++;
        const right = k === it.a; if (right) ok++;
        b.classList.add(right ? 'ok' : 'no');
        if (!right) bt.children[it.a].classList.add('ok');
        row.appendChild(el('div', 'ex', (right ? '<b>Correct.</b> ' : '<b>Take another look:</b> ') + esc(it.why)));
        score.innerHTML = `You answered ${done}/${cfg.items.length} and got ${ok} right.`;
      };
      bt.appendChild(b);
    });
    row.appendChild(bt); box.appendChild(row);
  });
  box.appendChild(score);
};

/* 공통: 막대 */
W.bars = (box, cfg) => {
  box.insertAdjacentHTML('beforeend', bars(cfg.items, cfg));
  if (cfg.note) box.appendChild(el('p', 'mute', esc(cfg.note)));
};

/* 공통: 날짜 슬라이더 타임라인 */
W.timeline = (box, cfg) => {
  const ev = cfg.ev.map(e => ({ ...e, t0: Date.parse(e.d) })).sort((a, b) => a.t0 - b.t0);
  const t0 = Date.parse(cfg.start), t1 = Date.parse(cfg.end);
  const lanes = cfg.lanes;
  const Wd = 620, lh = 38, H = lanes.length * lh + 40;
  const svgBox = el('div'); box.appendChild(svgBox);
  const list = el('div', 'tll');
  const X = t => 120 + (t - t0) / (t1 - t0) * (Wd - 140);
  const days = Math.round((t1 - t0) / 864e5);
  const step = cfg.step || 1;
  const sl = sliders(box, [['d', 'Move the reference date', 0, days, step, days, '', v => new Date(t0 + v * 864e5).toISOString().slice(0, 10)]], v => {
    const cur = t0 + v.d * 864e5;
    let s = `<svg class="g" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Timeline">`;
    lanes.forEach((l, i) => { const y = 24 + i * lh; s += `<text x="6" y="${y + 5}" font-size="12.5" fill="#4a5562">${esc(l)}</text><line x1="120" x2="${Wd - 20}" y1="${y}" y2="${y}" stroke="#e3e8ee"/>`; });
    (cfg.ticks || []).forEach(tk => { const x = X(Date.parse(tk)); s += `<line x1="${x}" x2="${x}" y1="10" y2="${H - 22}" stroke="#eef1f5"/><text x="${x}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#7a8492">${tk.slice(2, cfg.tickLen || 10)}</text>`; });
    ev.forEach((e, k) => { const y = 24 + lanes.indexOf(e.lane) * lh, x = X(e.t0), on = e.t0 <= cur; s += `<circle cx="${x}" cy="${y}" r="${on ? 7 : 4}" fill="${on ? (e.c || '#3d63c9') : '#cfd6df'}"><title>${esc((e.dl || e.d) + ' ' + e.t)}</title></circle>`; });
    const xc = X(cur); s += `<line x1="${xc}" x2="${xc}" y1="8" y2="${H - 20}" stroke="#d6453d" stroke-dasharray="4 3"/>`;
    svgBox.innerHTML = s + '</svg>';
    const shown = ev.filter(e => e.t0 <= cur);
    list.innerHTML = shown.slice().reverse().map(e => `<div class="tle"><b>${esc(e.dl || e.d)}</b> <span class="lane">${esc(e.lane)}</span> ${esc(e.t)}${e.g ? ` <span class="badge g${e.g[0]}">${esc(e.g)}</span>` : ''}${e.n ? `<div class="mute">${esc(e.n)}</div>` : ''}</div>`).join('') || '<div class="mute">No events up to this date.</div>';
  });
  box.appendChild(list);
};

/* 0·11장: 2^n 크기 비교 */
W.pow2 = (box) => {
  const ref = [['World population (about 8.2 billion)', Math.log2(8.2e9)], ['Age of the universe (seconds, about 4.4×10^17)', Math.log2(4.35e17)], ['Atoms in the universe (about 10^80)', 80 * Math.log2(10)], ['Common standard 2^128', 128]];
  sliders(box, [['n', 'Exponent n (2 to the power n)', 16, 1000, 1, 128]], (v, res) => {
    const d10 = v.n * Math.log10(2);
    res.innerHTML = `2<sup>${v.n}</sup> ≈ 10<sup>${nf(d10, 1)}</sup> (about ${Math.floor(d10) + 1} digits)` +
      bars(ref.map(([l, b]) => [l, b, '#9aa3ad', `2^${nf(b, 1)}`]).concat([[`Your pick: 2^${v.n}`, v.n, '#d6453d', `2^${v.n}`]]), { max: 1000 }) +
      `<p class="mute">Bar length shows the exponent (n). Each step of 1 in length doubles the actual size. 2^1000 is about 10 to the power ${nf((1000 - 128) * Math.log10(2), 0)} times bigger than 2^128.</p>`;
  });
};

/* 1장: 한 글자 바꿔 해시 비교 */
async function sha256hex(s) {
  if (!(window.crypto && crypto.subtle)) return null;
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
}
W.hashcmp = (box, cfg) => {
  const a = el('input'), b = el('input'); a.value = cfg.a || 'sunflower2026'; b.value = cfg.b || 'sunflower2027';
  [a, b].forEach((i, k) => { i.type = 'text'; i.className = 'txtin'; i.setAttribute('aria-label', `Input ${k + 1}`); i.autocomplete = 'off'; });
  box.appendChild(el('p', 'mute', 'Don\'t enter a real password. Everything is computed in this browser and sent nowhere.'));
  box.append(a, b);
  const res = el('div', 'res'); box.appendChild(res);
  const run = async () => {
    const [x, y] = await Promise.all([sha256hex(a.value), sha256hex(b.value)]);
    if (!x) { res.textContent = 'This browser doesn\'t support hash calculation.'; return; }
    let diff = 0; for (let i = 0; i < 64; i++) { const d = parseInt(x[i], 16) ^ parseInt(y[i], 16); diff += (d & 1) + (d >> 1 & 1) + (d >> 2 & 1) + (d >> 3 & 1); }
    const mark = (h, o) => h.split('').map((ch, i) => ch === o[i] ? `<span>${ch}</span>` : `<span class="hd">${ch}</span>`).join('');
    res.innerHTML = `<div class="hx">${mark(x, y)}</div><div class="hx">${mark(y, x)}</div><span class="big">${diff} bits</span> of 256 differ (128 on average if random). No matter the input length, the output is always 64 characters.`;
  };
  a.addEventListener('input', run); b.addEventListener('input', run); run();
};

/* 1장: 솔트 전후 산Point도 */
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
W.salt = (box) => {
  const pw = ['123456', 'password', '123456', 'qwerty', '123456', 'iloveyou', 'password', '123456', 'sunshine', 'qwerty', '123456', 'princess', 'password', 'dragon', '123456', 'monkey'];
  const users = pw.map((p, i) => ({ u: `Member ${i + 1}`, p, s: (fnv('salt' + i) % 4096) }));
  const row = el('div', 'chk', '<label><input type="checkbox"> Turn on salt (a different 12-bit salt per member)</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area);
  const res = el('div', 'res'); box.appendChild(res);
  const colors = { '123456': '#d6453d', password: '#3d63c9', qwerty: '#1f8a5b', iloveyou: '#c98318', sunshine: '#7a5bd1', princess: '#e0679c', dragon: '#20a39e', monkey: '#6b7a8f' };
  const draw = on => {
    const W0 = 560, H0 = 300;
    const pts = users.map(x => { const h = fnv(on ? x.s + ':' + x.p : x.p); return { x: 30 + (h & 0xffff) / 65535 * (W0 - 60), y: 20 + (h >>> 16) / 65535 * (H0 - 40), c: colors[x.p], l: x.p }; });
    const uniq = new Set(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y))).size;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Hash scatter plot">` + pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${p.c}" fill-opacity=".55"><title>${p.l}</title></circle>`).join('') + '</svg>';
    res.innerHTML = on ? `16 members → ${uniq} points. Even identical passwords are all scattered. Precomputed answer sheets become useless, and the attacker has to compute each member separately.` : `16 members but only ${uniq} points. The 5 people who used '123456' overlap on one point, so cracking one cracks all five.`;
  };
  $('input', row).addEventListener('change', e => draw(e.target.checked)); draw(false);
  box.appendChild(el('p', 'mute', 'The axes are coordinates made by splitting the start of the hash into two numbers (an analogy), and the hash is a simplified function for illustration.'));
};

/* 1장: 다 푸는 데 걸리는 시간 계산기 */
W.crack = (box, cfg) => {
  const sets = [['Lowercase (26)', 26], ['Lowercase + digits (36)', 36], ['Upper/lowercase + digits (62)', 62], ['Keyboard characters (95)', 95]];
  const meth = [['MD5 (fast hash)', 219.5e9], ['SHA-256 (fast hash)', 27.7e9], ['bcrypt cost 5', 304.8e3], ['bcrypt cost 12', 304.8e3 / 128], ['Argon2id (2GiB, model)', 15]];
  let ci = 1, mi = 0;
  const s1 = select(box, 'Character set', sets.map(s => s[0]), v => { ci = v; go(); });
  const s2 = select(box, 'Service\'s storage method', meth.map(m => m[0]), v => { mi = v; go(); }); s1.value = 1;
  let vals, res;
  const go = () => {
    const N = Math.pow(sets[ci][1], vals.L), rate = meth[mi][1] * vals.G, t = N / rate;
    res.innerHTML = `${sci(N)} possible passwords · ${sci(rate)} guesses per second<br>Time to try every possibility: <span class="big ${t > 3.15e9 ? 'neg' : 'pos'}">${dur(t)}</span> (half that on average)` +
      bars(meth.map(([l, r]) => [l, N / (r * vals.G), l === meth[mi][0] ? '#d6453d' : '#9aa3ad', dur(N / (r * vals.G))]), { log: true }) +
      '<p class="mute">This is an upper bound for randomly chosen passwords. Passwords people choose fall much faster because of leaked dictionaries. Argon2id speed is a model value that varies greatly with memory settings.</p>';
  };
  res = sliders(box, [['L', 'Password length', 4, 20, 1, 8, 'chars'], ['G', 'Number of GPUs', 1, 1000, 1, 1, 'GPUs']], v => { vals = v; if (res) go(); });
  go();
};

/* 2장: 전화번호 해시 되돌리기 */
W.phonehash = (box) => {
  const m = [['SHA-256 (no salt)', 27.7e9], ['bcrypt cost 12', 304.8e3 / 128], ['Hash mixed with a secret key (pepper)', 0]];
  let mi = 0, vals, res;
  select(box, 'Processing method', m.map(x => x[0]), v => { mi = v; go(); });
  const go = () => {
    const N = vals.N * 1e6;
    if (m[mi][1] === 0) { res.innerHTML = `Even hashing all ${nf(N)} candidates, <span class="big neg">no match possible</span><br>Without the secret key, you can't produce the same hash. But if the key leaks too, you're back to the first row.`; return; }
    const t = N / (m[mi][1] * vals.G);
    res.innerHTML = `${nf(N)} candidates → computing them all takes <span class="big pos">${dur(t)}</span><br>${t < 86400 ? 'Done within a day. Values with few candidates cannot be hidden by hashing alone.' : 'It takes time, but it gets shorter as the technology gets cheaper.'}`;
  };
  res = sliders(box, [['N', 'Candidates (millions)', 1, 1000, 1, 100, 'million'], ['G', 'Number of GPUs', 1, 100, 1, 1, 'GPUs']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '8 digits after 010 = 100 million. Speed uses a hashcat benchmark on a single RTX 5090 (SHA-256 about 27.7 billion/sec).'));
};

/* 2장: 차이니스 월 시뮬레이터 */
W.cwall = (box) => {
  const sets = [['Bank conflict set', ['Bank A', 'Bank B', 'Bank C']], ['Telecom conflict set', ['Telecom D', 'Telecom E', 'Telecom F']]];
  const seen = new Set();
  const grid = el('div', 'cw'); box.appendChild(grid);
  const res = el('div', 'res'); box.appendChild(res);
  const reset = el('button', 'copy', 'Start over'); reset.type = 'button'; reset.onclick = () => { seen.clear(); draw('Employee Kim has started work. Open any file.'); }; box.appendChild(reset);
  const allowed = co => { const set = sets.find(s => s[1].includes(co))[1]; const viewed = set.filter(c => seen.has(c)); return viewed.length === 0 || viewed.includes(co); };
  function draw(msg) {
    grid.innerHTML = '';
    sets.forEach(([name, cos]) => {
      const col = el('div', 'cwc', `<b>${name}</b>`);
      cos.forEach(co => {
        const ok = allowed(co), b = el('button', ok ? (seen.has(co) ? 'seen' : '') : 'deny', `${co} file ${seen.has(co) ? '(viewed)' : ok ? '' : '(blocked)'}`);
        b.type = 'button';
        b.onclick = () => { if (!allowed(co)) { draw(`<span class="pos">Denied</span> — You've already seen another company's file in the same conflict set, so you can't open the ${co} file.`); return; } seen.add(co); draw(`<span class="neg">Allowed</span> — You opened the ${co} file. Other companies' files in ${name} are now closed.`); };
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
    res.innerHTML = msg;
  }
  draw('Employee Kim has started work. Open any file.');
  box.appendChild(el('p', 'mute', 'Mock data. The key to this model is that the rules change based on "what you\'ve seen so far" (Brewer & Nash 1989).'));
};

/* 2장: 3D 사람 상자 */
W.peoplebox = (box) => {
  const v3 = view3d(box, { axes: ['Age group (10)', 'Province (17)', 'Sex (2)'], range: [[0, 9], [0, 16], [0, 1]], aria: 'Mock population 3D box' });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sliders(box, [['N', 'Mock population size', 100, 3000, 100, 600, 'people']], (v, res) => {
    seed = 7;
    const cells = new Map(), pts = [];
    for (let i = 0; i < v.N; i++) { const a = Math.min(9, Math.floor(-Math.log(1 - rnd() * 0.99) * 3)), r = Math.floor(Math.pow(rnd(), 1.8) * 17), s = rnd() < .5 ? 0 : 1; const k = a + ',' + r + ',' + s; cells.set(k, (cells.get(k) || 0) + 1); pts.push([a, r, s, k]); }
    let solo = 0;
    const P = pts.map(([a, r, s, k]) => { const one = cells.get(k) === 1; if (one) solo++; return { x: a + (rnd() - .5) * .6, y: r + (rnd() - .5) * .6, z: s + (rnd() - .5) * .3, c: one ? '#d6453d' : '#9aa3ad', r: one ? 4 : 2.2, l: one ? 'Lone boxes' : '' }; });
    v3.set(P);
    res.innerHTML = `${nf(v.N)} people in 340 boxes → people alone in a box: <span class="big pos">${nf(solo)} (${nf(solo / v.N * 100, 1)}%)</span><br>Red dots are people identifiable from just these three facts. Add one more attribute and the number of boxes multiplies, so red dots surge.`;
  });
};

/* 3장: 30초 장난감 OTP */
W.otp = (box) => {
  const res = el('div', 'res'); box.appendChild(res);
  let key = 734921;
  sliders(box, [['k', 'Secret key shared by phone and server', 100000, 999999, 1, key]], v => { key = v.k; tick(); });
  function tick() {
    const now = Math.floor(Date.now() / 1000), slot = Math.floor(now / 30), left = 30 - now % 30;
    const code = Number((BigInt(key) * BigInt(slot)) % 1000000n).toString().padStart(6, '0');
    res.innerHTML = `Time window number = current seconds ÷ 30 (quotient) = <b>${slot.toLocaleString()}</b><br>Toy code = (key × window number) mod 1,000,000 = <span class="big">${code}</span> · changes in ${left} sec` +
      `<div class="bar"><i style="width:${left / 30 * 100}%"></i></div>`;
  }
  tick(); setInterval(tick, 1000);
  box.appendChild(el('p', 'mute', 'Real TOTP uses HMAC (a hash with a secret key), not multiplication (RFC 6238). This toy only shares the principle.'));
};

/* 3장: 쿠키 수 people 타임라인 */
W.cookie = (box) => {
  sliders(box, [['S', 'Session length', 1, 720, 1, 168, 'hours'], ['R', 'Re-auth interval (0 = none)', 0, 168, 1, 0, 'hours'], ['T', 'Cookie stolen at', 0, 720, 1, 24, 'hours in']], (v, res) => {
    const end = v.R > 0 ? Math.min(v.S, (Math.floor(v.T / v.R) + 1) * v.R) : v.S;
    const win = Math.max(0, end - v.T);
    const Wd = 560, sc = x => 20 + x / 720 * (Wd - 40);
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 80" role="img" aria-label="Cookie lifetime bar"><rect x="${sc(0)}" y="18" width="${sc(v.S) - sc(0)}" height="20" fill="#cfe0ff"/><rect x="${sc(v.T)}" y="18" width="${Math.max(0, sc(v.T + win) - sc(v.T))}" height="20" fill="#d6453d"/><line x1="${sc(v.T)}" x2="${sc(v.T)}" y1="10" y2="46" stroke="#2b2b33"/><text x="${sc(0)}" y="62" font-size="12">Login</text><text x="${Math.min(sc(v.T), Wd - 80)}" y="62" font-size="12" fill="#d6453d">Theft</text><text x="${Math.min(sc(v.S), Wd - 60)}" y="76" font-size="12">Session ends</text></svg>` +
      (v.T >= v.S ? 'The session had already ended at the time of theft. <span class="neg big">Usable time: 0</span>' : `Time an attacker can pose as you without a password or OTP: <span class="big pos">${nf(win, 0)} hours</span>`) +
      '<p class="mute">Short sessions and re-checks before important actions make a stolen cookie worth less. Attack techniques aren\'t covered.</p>';
  });
};

/* 4장: 몇 비트 계산기 */
W.bits = (box) => {
  const A = [['Birth year (about 80 options)', 80], ['Birthday (month/day, 365 options)', 365], ['Sex (2 options)', 2], ['City/district (about 250)', 250], ['Occupation group (about 20, uneven)', 12], ['School attended (about 2,000, uneven)', 600], ['Favorite neighborhood café', 50]];
  const box2 = el('div', 'chk'); box.appendChild(box2);
  const res = el('div', 'res'); box.appendChild(res);
  const on = new Set([0, 2, 3]);
  A.forEach(([l], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; box2.appendChild(lb); });
  const go = () => {
    const POP = 51.7e6, need = Math.log2(POP);
    let b = 0; on.forEach(i => b += Math.log2(A[i][1]));
    const left = POP / Math.pow(2, b);
    res.innerHTML = `Info gathered: <span class="big">${nf(b, 1)} bits</span> / info needed: about ${nf(need, 1)} bits<br>Remaining candidates: ${left < 1 ? '<span class="pos big">1 or fewer — identified</span>' : `about <b>${nf(left, 0)}</b> people`}` +
      bars([['Population of Korea', POP, '#9aa3ad', '51.7 million'], ['Remaining candidates', Math.max(1, left), left < 1 ? '#d6453d' : '#3d63c9', left < 1 ? '1 person' : nf(left, 0) + 'people']], { log: true });
  };
  go();
  box.appendChild(el('p', 'mute', 'Approximation assuming attributes are independent and evenly spread. Inputs aren\'t stored.'));
};

/* 4장: 베이지안 위험 Point수 */
W.bayes = (box) => {
  const clues = [['Unfamiliar device', 0.2], ['Overseas IP', 0.1], ['3 a.m. login', 0.4], ['Unusually large transfer', 0.25], ['Usual device and location', 3]];
  let res;
  const on = new Set([0]);
  const chk = el('div', 'chk'); box.appendChild(chk);
  clues.forEach(([l, lr], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l} (likelihood ratio ×${lr})`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; chk.appendChild(lb); });
  let vals;
  const go = () => {
    let odds = vals.p / (100 - vals.p); on.forEach(i => odds *= clues[i][1]);
    const post = odds / (1 + odds) * 100;
    res.innerHTML = `Chance this login is really you: <span class="big ${post < 50 ? 'pos' : 'neg'}">${nf(post, 1)}%</span> → ${post < 20 ? 'Ask for extra checks (re-authentication, phone call)' : post < 60 ? 'Send an alert and watch' : 'Let it through'}` +
      bars([['Prior probability', vals.p, '#9aa3ad', nf(vals.p, 1) + '%'], ['Posterior probability', post, post < 50 ? '#d6453d' : '#1f8a5b', nf(post, 1) + '%']], { max: 100 });
  };
  res = sliders(box, [['p', 'Chance it\'s you before clues (prior)', 50, 99.9, 0.1, 99, '%']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', 'Likelihood ratios are mock values. Real fraud detection uses hundreds of clues together.'));
};

/* 4장: 3D 속성 공간 */
W.attr3d = (box) => {
  const v3 = view3d(box, { axes: ['Birth year', 'Region code', 'Occupation code'], range: [[1950, 2010], [0, 250], [0, 20]], aria: 'Mock population point cloud' });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < 4000; i++) P.push([1950 + Math.floor(rnd() * 60), Math.floor(Math.pow(rnd(), 1.5) * 250), Math.floor(Math.pow(rnd(), 1.3) * 20)]);
  P.push([1982, 131, 7]);
  sliders(box, [['y', 'Birth year range (± years)', 0, 30, 1, 30, 'years'], ['r', 'Region range (± code)', 0, 125, 1, 125], ['j', 'Occupation range (± code)', 0, 10, 1, 10]], (v, res) => {
    const T = [1982, 131, 7];
    const inn = p => Math.abs(p[0] - T[0]) <= v.y && Math.abs(p[1] - T[1]) <= v.r && Math.abs(p[2] - T[2]) <= v.j;
    let n = 0; const pts = P.map((p, i) => { const k = inn(p); if (k) n++; return { x: p[0], y: p[1], z: p[2], c: i === P.length - 1 ? '#d6453d' : k ? '#3d63c9' : '#dde2e8', r: i === P.length - 1 ? 6 : 2, l: i === P.length - 1 ? 'Target person' : '' }; });
    v3.set(pts);
    res.innerHTML = `People left inside the condition box: <span class="big ${n <= 1 ? 'pos' : ''}">${nf(n, 0)}</span>${n <= 1 ? ' — only one person is left.' : ''}`;
  });
};

/* 5장: 비트 수와 소수 */
W.primes = (box) => {
  sliders(box, [['b', 'Number size (bits)', 64, 4096, 64, 1024, 'bits']], (v, res) => {
    const ln = v.b * Math.LN2, d = (v.b - 1) * Math.log10(2) - Math.log10(ln) + Math.log10(1);
    res.innerHTML = `Pick a number of this size and the chance it's prime ≈ 1/${nf(ln, 0)} (1/${nf(ln / 2, 0)} if you pick only odd numbers)<br>Primes of this size ≈ <span class="big">10<sup>${nf(d, 0)}</sup></span> · 10<sup>${nf(d - 80, 0)}</sup> times the 10<sup>80</sup> atoms in the universe`;
  });
};
/* 5장: 울람 나선 */
W.ulam = (box) => {
  const cv = el('canvas'); cv.className = 'ulam'; box.appendChild(cv);
  sliders(box, [['n', 'Side length', 41, 301, 20, 161, '']], (v, res) => {
    const n = v.n, N = n * n, sieve = new Uint8Array(N + 2).fill(1); sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = 0;
    const px = Math.max(1, Math.floor(480 / n)); cv.width = cv.height = n * px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#7a5bd1';
    let x = (n - 1) >> 1, y = x, dx = 1, dy = 0, len = 1, k = 1, cnt = 0;
    outer: while (true) { for (let r = 0; r < 2; r++) { for (let s = 0; s < len; s++) { if (k > N) break outer; if (sieve[k]) { c.fillRect(x * px, y * px, px, px); cnt++; } x += dx; y += dy; k++; } [dx, dy] = [-dy, dx]; } len++; }
    res.innerHTML = `From 1 to ${nf(N)}: ${nf(cnt)} primes (${nf(cnt / N * 100, 1)}%) · prime number theorem predicts ${nf(N / Math.log(N), 0)}`;
  });
};
/* 5장: 나쁜 난수와 겹침 */
W.birthday = (box) => {
  sliders(box, [['P', 'Number of possible primes (power of 10)', 2, 300, 1, 150, '', v => '10^' + v], ['M', 'Devices generating keys (power of 10)', 1, 9, 0.1, 6, '', v => '10^' + v]], (v, res) => {
    const lx = 2 * v.M * Math.LN10 - Math.log(2) - v.P * Math.LN10; // ln(M^2/2P)
    const x = Math.exp(lx), p = x > 50 ? 1 : 1 - Math.exp(-x);
    res.innerHTML = `Chance two devices pick the same prime ≈ <span class="big ${p > 0.01 ? 'pos' : 'neg'}">${p < 1e-6 ? '10^' + nf(lx / Math.LN10, 0) + '  level (practically 0)' : nf(p * 100, 2) + '%'}</span><br>${p > 0.01 ? 'With too little randomness, the candidate pool shrinks sharply and collisions become real (the 2012 case).' : 'With good randomness, a collision practically never happens.'}`;
  });
  box.appendChild(el('p', 'mute', 'Birthday problem approximation 1−e^(−M²/2P). A device short on randomness right after booting is like having a smaller P.'));
};
/* 5장: 공유 소수 최대공about수(장난감 수) */
W.gcd = (box) => {
  const pr = [101, 103, 107, 109, 113, 127, 131, 137];
  let a, b;
  const res = el('div', 'res'); const bt = el('button', 'copy', 'Make two new keys (sharing one prime)'); bt.type = 'button'; box.append(bt, res);
  const g = (x, y, s) => { while (y) { s.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } return x; };
  bt.onclick = () => { const sh = pr[Math.floor(Math.random() * pr.length)]; let p = sh, q = sh; while (p === sh) p = pr[Math.floor(Math.random() * pr.length)]; while (q === sh || q === p) q = pr[Math.floor(Math.random() * pr.length)]; a = sh * p; b = sh * q; const s = []; const d = g(a, b, s); res.innerHTML = `Public keys n₁ = <b>${a}</b>, n₂ = <b>${b}</b><br>Euclidean algorithm: ${s.join(' → ')}<br>Greatest common divisor = <span class="big pos">${d}</span> → n₁ = ${d} × ${a / d}, n₂ = ${d} × ${b / d}. Both keys cracked at once.`; };
  bt.onclick();
  box.appendChild(el('p', 'mute', 'Only three-digit toy numbers are used. No real keys.'));
};

/* 6장: 시저 암호와 빈도 */
W.caesar = (box) => {
  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, .15, .77, 4.0, 2.4, 6.7, 7.5, 1.9, .095, 6.0, 6.3, 9.1, 2.8, .98, 2.4, .15, 2.0, .074];
  const ta = el('textarea', 'txtin'); ta.rows = 3; ta.value = cfgText; box.appendChild(ta);
  const out = el('div', 'hx'); const fq = el('div');
  let sh = 3;
  sliders(box, [['s', 'Shift amount (key)', 0, 25, 1, 3]], v => { sh = v.s; go(); });
  box.append(out, fq);
  function go() {
    const t = ta.value.toLowerCase().replace(/[^a-z ]/g, '');
    const c = t.replace(/[a-z]/g, ch => String.fromCharCode((ch.charCodeAt(0) - 97 + sh) % 26 + 97));
    out.textContent = c.toUpperCase();
    const cnt = new Array(26).fill(0); let tot = 0; for (const ch of c) if (ch >= 'a' && ch <= 'z') { cnt[ch.charCodeAt(0) - 97]++; tot++; }
    const W0 = 560, H0 = 150, bw = (W0 - 20) / 26;
    let s = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Letter frequency">`;
    for (let i = 0; i < 26; i++) { const e = EN[i] / 13 * 100, o = tot ? cnt[i] / tot * 100 / 13 * 100 : 0; s += `<rect x="${10 + i * bw}" y="${120 - e}" width="${bw * .45}" height="${e}" fill="#c9d1db"/><rect x="${10 + i * bw + bw * .45}" y="${120 - o}" width="${bw * .45}" height="${o}" fill="#d6453d"/><text x="${10 + i * bw + bw / 2}" y="138" font-size="10" text-anchor="middle">${String.fromCharCode(65 + i)}</text>`; }
    fq.innerHTML = s + '</svg><p class="mute">Gray: standard English frequency · Red: ciphertext frequency. See how many places you shift the red bar pattern left to match the gray, and you have the key.</p>';
  }
  ta.addEventListener('input', go); go();
};
const cfgText = 'meet me at the old library after the evening lecture and bring the second notebook';

/* 6장: 색 섞기 디피·헬먼 */
W.dh = (box) => {
  const mix = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const css = c => `rgb(${c.map(Math.round).join(',')})`;
  sliders(box, [['a', 'Alice\'s secret color', 0, 359, 1, 20, '°'], ['b', 'Bob\'s secret color', 0, 359, 1, 200, '°'], ['x', 'Small number: Alice\'s secret a', 2, 20, 1, 6], ['y', 'Small number: Bob\'s secret b', 2, 20, 1, 15]], (v, res) => {
    const pub = [235, 200, 60], A = mix(pub, hue(v.a)), B = mix(pub, hue(v.b)), KA = mix(B, hue(v.a)), KB = mix(A, hue(v.b));
    const sw = (c, t) => `<div class="sw"><i style="background:${css(c)}"></i>${t}</div>`;
    const p = 23, g = 5, mp = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = r * b % p; return r; };
    const ga = mp(g, v.x), gb = mp(g, v.y);
    res.innerHTML = `<div class="sws">${sw(pub, 'Public color (everyone sees)')}${sw(A, 'Color Alice sent')}${sw(B, 'Color Bob sent')}${sw(KA, 'Alice’s secret color')}${sw(KB, 'Bob’s secret color')}</div>` +
      `<p>An eavesdropper only sees the public color and the colors the two send. Their final colors are the same.</p>` +
      `<p><b>The same thing with numbers</b> (p=23, g=5): Alice publishes 5<sup>${v.x}</sup> mod 23 = <b>${ga}</b>, Bob publishes 5<sup>${v.y}</sup> mod 23 = <b>${gb}</b>. Alice computes ${gb}<sup>${v.x}</sup> mod 23 = <b>${mp(gb, v.x)}</b>, Bob computes ${ga}<sup>${v.y}</sup> mod 23 = <b>${mp(ga, v.y)}</b> → the same secret number.</p>`;
  });
  box.appendChild(el('p', 'mute', 'Limits of the paint analogy: real security comes not from "colors are hard to unmix" but from the computational difficulty of the discrete logarithm.'));
};

/* 6장: 작은 수 RSA */
W.rsa = (box) => {
  const p = 61, q = 53, n = p * q, phi = (p - 1) * (q - 1), e = 17, d = 2753;
  const mp = (b, x, m) => { let r = 1n, B = BigInt(b) % BigInt(m), X = BigInt(x); const M = BigInt(m); while (X > 0n) { if (X & 1n) r = r * B % M; B = B * B % M; X >>= 1n; } return Number(r); };
  sliders(box, [['m', 'Message to send (number)', 2, 3000, 1, 65]], (v, res) => {
    const c = mp(v.m, e, n), back = mp(c, d, n);
    res.innerHTML = `<table class="parts"><tr><th>Step</th><th>Calculation</th><th>Result</th></tr><tr><td>Make keys</td><td>p=61, q=53 → n=p×q, φ=(p−1)(q−1)=${phi}</td><td>Public key (n=${n}, e=${e}) · private key d=${d}</td></tr><tr><td>Lock (anyone)</td><td>c = ${v.m}<sup>17</sup> mod ${n}</td><td><b>${c}</b></td></tr><tr><td>Unlock (private key owner only)</td><td>m = ${c}<sup>2753</sup> mod ${n}</td><td><b class="neg">${back}</b></td></tr></table>` +
      `An attacker must factor n=${n} into 61×53 to learn d. This size factors instantly, but no known method can factor an n of over 600 digits (Chapter 7).`;
  });
};

/* 6장: 일회용 패드 재사용 */
W.otpad = (box) => {
  const m1 = 'ATTACK AT DAWN', m2 = 'RETREAT AT TEN';
  const pad = Array.from({ length: 14 }, (_, i) => (fnv('pad' + i) % 256));
  const hx = a => a.map(x => x.toString(16).padStart(2, '0')).join(' ');
  const b = s => Array.from(s).map(c => c.charCodeAt(0));
  const c1 = b(m1).map((x, i) => x ^ pad[i]), c2 = b(m2).map((x, i) => x ^ pad[i]), x12 = c1.map((x, i) => x ^ c2[i]), mm = b(m1).map((x, i) => x ^ b(m2)[i]);
  box.insertAdjacentHTML('beforeend', `<table class="parts"><tr><td>Ciphertext 1</td><td class="hx">${hx(c1)}</td></tr><tr><td>Ciphertext 2</td><td class="hx">${hx(c2)}</td></tr><tr><td>Ciphertext 1 XOR ciphertext 2</td><td class="hx">${hx(x12)}</td></tr><tr><td>Plaintext 1 XOR plaintext 2</td><td class="hx">${hx(mm)}</td></tr></table><p>The bottom two rows are identical. Use the same pad twice and the pad cancels out, leaving only the relationship between the two plaintexts, so guessing one reveals the other. The Venona project exploited this gap.</p>`);
};

/* 7장: 유한체 위 타원곡선 Point 덧셈 */
W.ecc = (box) => {
  const p = 97, A = 2, B = 3, pts = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x * x * x + A * x + B)) % p === 0) pts.push([x, y]);
  const mod = (a) => ((a % p) + p) % p, inv = a => { let r = 1, b = mod(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
  const add = (P, Q) => { if (!P) return Q; if (!Q) return P; if (P[0] === Q[0] && mod(P[1] + Q[1]) === 0) return null; const l = P[0] === Q[0] ? mod((3 * P[0] * P[0] + A) * inv(2 * P[1])) : mod((Q[1] - P[1]) * inv(Q[0] - P[0])); const x = mod(l * l - P[0] - Q[0]); return [x, mod(l * (P[0] - x) - P[1])]; };
  const area = el('div'); box.appendChild(area);
  let G = pts[3];
  sliders(box, [['k', 'How many times to add point G (k)', 1, 40, 1, 7]], (v, res) => {
    let Q = null; const path = []; for (let i = 0; i < v.k; i++) { Q = add(Q, G); path.push(Q); }
    const W0 = 420, s = W0 / p;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${W0}" style="max-width:420px" role="img" aria-label="Elliptic curve points over a finite field">` + pts.map(([x, y]) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="2.3" fill="#9aa3ad"/>`).join('') +
      path.filter(Boolean).map(([x, y], i) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="${i === path.length - 1 ? 6 : 3.4}" fill="${i === path.length - 1 ? '#d6453d' : '#f0a59f'}"/>`).join('') + `<circle cx="${G[0] * s + 2}" cy="${W0 - G[1] * s - 2}" r="6" fill="none" stroke="#3d63c9" stroke-width="2"/></svg>`;
    res.innerHTML = `${pts.length} points on the curve y² = x³ + 2x + 3 (mod 97). Adding G = (${G[0]}, ${G[1]}) ${v.k} times gives Q = ${Q ? `(${Q[0]}, ${Q[1]})` : 'point at infinity'}<br>Watch the points jump around. Finding k backward from Q alone is the 'elliptic curve discrete logarithm' problem.`;
  });
};

/* 7장: 좋은 기저와 나쁜 기저 */
W.lattice = (box) => {
  const good = [[1, 0], [0, 1]], bad = [[7, 5], [11, 8]]; // det = 1, same lattice
  let useBad = false;
  const row = el('div', 'chk', '<label><input type="checkbox"> Switch to bad basis vectors (public key)</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area); const res = el('div', 'res'); box.appendChild(res);
  let tgt = [3.38, 2.71];
  const draw = () => {
    const Bs = useBad ? bad : good, det = Bs[0][0] * Bs[1][1] - Bs[0][1] * Bs[1][0];
    const ix = [Bs[1][1] / det, -Bs[1][0] / det], iy = [-Bs[0][1] / det, Bs[0][0] / det];
    const c0 = Math.round(tgt[0] * ix[0] + tgt[1] * iy[0]), c1 = Math.round(tgt[0] * ix[1] + tgt[1] * iy[1]);
    const found = [c0 * Bs[0][0] + c1 * Bs[1][0], c0 * Bs[0][1] + c1 * Bs[1][1]], truth = [Math.round(tgt[0]), Math.round(tgt[1])];
    const S = 40, O = [40, 280], P = (x, y) => [O[0] + x * S, O[1] - y * S];
    let s = '<svg class="g" viewBox="0 0 420 320" style="max-width:520px" role="img" aria-label="2D lattice">';
    for (let x = -1; x <= 9; x++) for (let y = -1; y <= 7; y++) { const [a, b] = P(x, y); s += `<circle cx="${a}" cy="${b}" r="3" fill="#9aa3ad"/>`; }
    Bs.forEach((v, i) => { const [a, b] = P(v[0], v[1]); s += `<line x1="${O[0]}" y1="${O[1]}" x2="${a}" y2="${b}" stroke="${i ? '#1f8a5b' : '#3d63c9'}" stroke-width="3"/>`; });
    const [tx, ty] = P(...tgt), [fx, fy] = P(...found); s += `<circle cx="${tx}" cy="${ty}" r="6" fill="#c98318"/><circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#d6453d" stroke-width="3"/>`;
    area.innerHTML = s + '</svg>';
    const ok = found[0] === truth[0] && found[1] === truth[1];
    res.innerHTML = `The lattice point closest to the orange point (target) is (${truth}). The point found by rounding with the current basis vectors is (${found}) → ${ok ? '<span class="neg">correct</span>' : '<span class="pos">Wrong — wrong point</span>'}<br>${useBad ? 'With the same lattice, a long, slanted basis gives the wrong point. That happens even in 2D; in hundreds of dimensions finding it becomes practically impossible.' : 'With a neat basis (the secret key), simple rounding gives the right answer.'}`;
  };
  $('input', row).onchange = e => { useBad = e.target.checked; draw(); };
  area.addEventListener('click', e => { const r = area.firstChild.getBoundingClientRect(); const sx = 420 / r.width; tgt = [((e.clientX - r.left) * sx - 40) / 40, (280 - (e.clientY - r.top) * sx) / 40]; draw(); });
  draw();
  box.appendChild(el('p', 'mute', 'Click the plot to move the target point. Both sets of basis vectors make the same lattice (determinant 1).'));
};

/* 8장: 해시 사슬 놀이터 */
W.chain = (box) => {
  const txt = ['Genesis block: Moa → Sia 3 coins', 'Haru → Doctor 1 coin', 'Sia → AbaBot 2 coins', 'Doctor → Moa 5 coins', 'Fruit Fly → Haru 1 coin'];
  const rows = [], orig = [];
  const wrap = el('div', 'chain'); box.appendChild(wrap);
  txt.forEach((t, i) => { const r = el('div', 'blk', `<b>Block ${i}</b><input class="txtin" type="text" value="${esc(t)}" aria-label="Block ${i} contents"><div class="ph"></div><div class="mh"></div>`); wrap.appendChild(r); rows.push(r); });
  const res = el('div', 'res'); box.appendChild(res);
  const go = async (init) => {
    let prev = '0'.repeat(16), broken = -1;
    for (let i = 0; i < rows.length; i++) {
      const v = $('input', rows[i]).value, h = (await sha256hex(prev + '|' + v) || fnv(prev + v).toString(16)).slice(0, 16);
      if (init) orig[i] = { prev, h };
      const okPrev = prev === orig[i].prev;
      if (!okPrev && broken < 0) broken = i;
      $('.ph', rows[i]).innerHTML = `Previous block fingerprint: <code>${prev}</code>`; $('.mh', rows[i]).innerHTML = `My fingerprint: <code>${h}</code>`;
      rows[i].classList.toggle('bad', h !== orig[i].h);
      prev = h;
    }
    res.innerHTML = rows.some(r => r.classList.contains('bad')) ? '<span class="pos">Tampering exposed.</span> Every fingerprint from the changed block onward no longer matches the ledger. Hiding it means recomputing every later block, and proof of work makes that expensive.' : 'All fingerprints match. Try changing one character in any block.';
  };
  rows.forEach(r => $('input', r).addEventListener('input', () => go(false)));
  go(true);
};
/* 8장: 비슷한 입력의 해시가 흩어지는 3D */
W.avalanche3d = async (box, cfg) => {
  const ins = cfg.inputs || ['abc', 'abd', 'abe', 'abf', 'abg', 'abh', 'acc', 'bbc'];
  const pts = [];
  for (const s of ins) { const h = await sha256hex(s); if (!h) break; pts.push({ x: parseInt(h.slice(0, 2), 16), y: parseInt(h.slice(2, 4), 16), z: parseInt(h.slice(4, 6), 16), l: `"${s}"`, n: 'Start of SHA-256 ' + h.slice(0, 12) }); }
  view3d(box, { axes: ['Hash byte 1', 'Hash byte 2', 'Hash byte 3'], range: [[0, 255], [0, 255], [0, 255]], pts, mock: false, aria: 'Hash positions of similar inputs' });
  box.appendChild(el('p', 'mute', 'The inputs differ by just one character, yet the points scatter all over the box. The function is deliberately designed to be non-continuous.'));
};
/* 8장: 주소 앞자리로 유형 알아보기 */
W.addr = (box) => {
  const T = [['1', 'P2PKH (legacy)', 'Hidden while only receiving · exposed once you send'], ['3', 'P2SH (script)', 'Exposed when sending'], ['bc1q', 'P2WPKH (SegWit)', 'Hidden while only receiving · exposed once you send'], ['bc1p', 'P2TR (Taproot)', 'Exposed from the start (public key in the address)']];
  const inp = el('input', 'txtin'); inp.placeholder = 'Enter only the first 4 characters (e.g., bc1q)'; inp.maxLength = 4; inp.setAttribute('aria-label', 'Address prefix'); box.appendChild(inp);
  const res = el('div', 'res'); box.appendChild(res);
  const tb = '<table class="parts"><tr><th>Prefix</th><th>Type</th><th>Public key exposure</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '<tr><td>(Proposed)</td><td>P2MR(BIP-360)</td><td>New quantum-resistant output type</td></tr></table>';
  const go = () => { const v = inp.value.trim().toLowerCase(); const m = T.slice().reverse().find(r => v.startsWith(r[0])); res.innerHTML = (v ? (m ? `<b>${m[1]}</b> — ${m[2]}` : 'Unknown prefix.') : 'Enter a prefix to see its type.') + tb; };
  inp.addEventListener('input', go); go();
  box.appendChild(el('p', 'mute', 'Don\'t enter a full address. Only the first 4 characters are read, and nothing is stored.'));
};

/* 9장: 서 people 크기와 수수료 */
W.sigfee = (box) => {
  const S = [['Schnorr (64 bytes)', 64], ['ML-DSA-44 (2,420 bytes)', 2420], ['SLH-DSA-128s (7,856 bytes)', 7856]];
  let si = 0, vals, res;
  select(box, 'Signature scheme', S.map(s => s[0]), v => { si = v; go(); });
  const go = () => {
    const base = 120 + 40 * vals.i; const size = i => base + S[i][1] * vals.i;
    const per = i => Math.floor(vals.B * 1e6 / size(i));
    res.innerHTML = `One transaction ≈ ${nf(size(si))} bytes → <span class="big">${nf(per(si))} transactions</span> per block (${nf(per(si) / per(0) * 100, 1)}% of Schnorr)<br>With the same block space, fees per transaction rise roughly ${nf(size(si) / size(0), 1)}× (model).` +
      bars(S.map((s, i) => [s[0].split('(')[0], per(i), i === si ? '#d6453d' : '#9aa3ad', nf(per(i)) + 'txs']));
  };
  res = sliders(box, [['i', 'Transaction inputs (signatures)', 1, 10, 1, 2, 'inputs'], ['B', 'Block space', 1, 4, 0.5, 1, 'MB']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', 'Signature sizes are standard values (BIP-340, FIPS 204·205); other transaction sizes and the fee relationship are a simplified model.'));
};
/* 9장: 합의 기간과 양자 도래 */
W.consensus = (box) => {
  sliders(box, [['s', 'Consensus starts', 2026, 2032, 1, 2027], ['c', 'Time to reach consensus', 1, 8, 1, 3, 'years'], ['m', 'Actual migration time after consensus', 1, 10, 1, 7, 'years'], ['q', 'Quantum computer (CRQC) arrival year', 2028, 2045, 1, 2035]], (v, res) => {
    const end = v.s + v.c + v.m, Wd = 560, x = y => 20 + (y - 2026) / 24 * (Wd - 40);
    const over = end > v.q;
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 90" role="img" aria-label="Consensus and quantum timeline"><rect x="${x(v.s)}" y="16" width="${x(v.s + v.c) - x(v.s)}" height="18" fill="#c98318"/><rect x="${x(v.s + v.c)}" y="16" width="${x(end) - x(v.s + v.c)}" height="18" fill="#3d63c9"/>${over ? `<rect x="${x(v.q)}" y="40" width="${x(Math.min(end, 2050)) - x(v.q)}" height="12" fill="#d6453d"/>` : ''}<line x1="${x(v.q)}" x2="${x(v.q)}" y1="8" y2="58" stroke="#d6453d" stroke-width="2"/><text x="${x(v.q) + 4}" y="70" font-size="12" fill="#d6453d">Quantum arrives ${v.q}</text><text x="${x(v.s)}" y="86" font-size="11">Consensus (orange) · migration (blue)</text></svg>` +
      (over ? `Migration finishes (${end}) <span class="pos big">${end - v.q} years after</span> quantum arrives. During the red band, unmigrated coins are at risk.` : `Migration finishes <span class="neg big">${v.q - end} years before</span> quantum arrives.`);
  });
  box.appendChild(el('p', 'mute', '"About 7 years after consensus" is an estimate from a single analysis article (grade B). Use the sliders to try other assumptions.'));
};
/* 9장: 관문 계층 지도 */
W.layers = (box) => {
  const L = ['① Protocol (consensus and signature rules)', '② Wallet software', '③ Multisig and custody services', '④ Exchanges', '⑤ Bank accounts and ID checks'];
  const C = [['Bybit 2025', 2, 'A multisig service developer\'s computer was infected and the interface code signers saw was altered. The math held; the screen and the people were breached.'], ['Brain wallets drained', 1, 'The weakness of wallets that use a human-chosen phrase as the key. The password problem (Chapter 1) came right back.'], ['Forged remote account opening', 4, 'When the cost of forging ID photos, faces and data together drops, identity checks at the gate start to wobble (Chapter 4).'], ['Quantum attack (hypothetical)', 0, 'A primary risk that targets the signature math itself. Not yet real; the response is a protocol upgrade (Chapters 8 and 10).'], ['Exchange withdrawal impersonation', 3, 'A scam that poses as customer support to get withdrawals approved. The exchange\'s verification process is the gate.']];
  const area = el('div', 'lay'); box.appendChild(area);
  const btns = el('div', 'clsb'); box.appendChild(btns); const res = el('div', 'res'); box.appendChild(res);
  const draw = k => { area.innerHTML = L.map((l, i) => `<div class="${k != null && C[k][1] === i ? 'on' : ''}">${l}</div>`).join(''); };
  C.forEach((c, k) => { const b = el('button', null, esc(c[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = `<b>${c[0]}</b> → ${L[c[1]]}<br>${c[2]}`; }; btns.appendChild(b); });
  draw(null); res.textContent = 'Click an incident card to see which layer failed. The lower you go, the more people and companies get involved and the easier attacks become.';
};

/* 10장: 모스카 계산기 */
W.mosca = (box) => {
  const pre = [['Shopping history', 1], ['Financial transactions', 7], ['Medical records', 10], ['State secrets', 30]];
  const wrap = el('div', 'clsb'); box.appendChild(wrap);
  let set, res;
  res = sliders(box, [['x', 'x: How long it must stay secret', 0, 50, 1, 10, 'years'], ['y', 'y: Time needed to migrate', 0, 15, 1, 5, 'years'], ['z', 'z: Time until a CRQC appears', 1, 40, 1, 12, 'years']], v => {
    set = v; if (!res) return;
    const gap = v.x + v.y - v.z;
    res.innerHTML = `x + y = ${v.x + v.y} years, z = ${v.z} years → ${gap > 0 ? `<span class="pos big">already ${gap} years late</span><br>If someone stores today’s ciphertext, it may be broken before the secrecy period ends.` : `<span class="neg big">margin ${-gap} years</span><br>Still, nobody knows z. What I can shrink is x and y.`}`;
  });
  pre.forEach(([l, x]) => { const b = el('button', null, `${l} (x=${x} years)`); b.type = 'button'; b.onclick = () => { const i = $$('input', box)[0]; i.value = x; i.dispatchEvent(new Event('input')); }; wrap.appendChild(b); });
  $$('input', box)[0].dispatchEvent(new Event('input'));
};

/* 13장: 베커 계산서 */
W.becker = (box) => {
  sliders(box, [['pi', 'π Chance of success', 0.1, 100, 0.1, 10, '%'], ['g', 'g Gain if successful', 100, 100000, 100, 10000, 'dollars'], ['p', 'p Chance of arrest', 0, 50, 0.5, 1, '%'], ['f', 'f Penalty (in money)', 0, 1000000, 10000, 100000, 'dollars'], ['c', 'c Preparation cost', 0, 20000, 100, 500, 'dollars']], (v, res) => {
    const E = x => x.pi / 100 * x.g - x.p / 100 * x.f - x.c;
    const e0 = E(v);
    const sens = [['Lower π by 10%', { ...v, pi: v.pi * .9 }], ['Lower g by 10%', { ...v, g: v.g * .9 }], ['Raise p by 10%', { ...v, p: v.p * 1.1 }], ['Raise f by 10%', { ...v, f: v.f * 1.1 }], ['Raise c by 10%', { ...v, c: v.c * 1.1 }]].map(([l, x]) => [l, e0 - E(x), '#3d63c9', '−' + nf(e0 - E(x)) + 'dollars']);
    res.innerHTML = `Expected profit = π·g − p·f − c = <span class="big ${e0 > 0 ? 'pos' : 'neg'}">$${nf(e0)}</span> → ${e0 > 0 ? 'AbaBot alert: criminals will choose this path.' : 'It doesn’t pay, so they drop this path.'}` +
      '<h4 style="margin:12px 0 4px">Sensitivity — which knob, turned 10%, cuts expected profit the most?</h4>' + bars(sens);
  });
  box.appendChild(el('p', 'mute', 'Mock values. See how doubling the penalty f barely cuts expected profit when p is 1%.'));
};

/* 14장: 증폭 고리 */
W.amp = (box) => {
  const nodes = ['Technical paper', 'News coverage', 'Fear', 'Price drop', 'Bait for scam texts', 'Damage', 'Regulatory debate'];
  sliders(box, [['k', 'Amplification factor per loop', 0.5, 1.5, 0.05, 1.1]], (v, res) => {
    const R = 110, cx = 150, cy = 130;
    let s = '<svg class="g" viewBox="0 0 560 270" role="img" aria-label="Amplification loop">';
    nodes.forEach((n, i) => { const a = -Math.PI / 2 + i / nodes.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += `<circle cx="${x}" cy="${y}" r="7" fill="#d6453d"/><text x="${x + (Math.cos(a) > 0 ? 10 : -10)}" y="${y + 4}" font-size="12" text-anchor="${Math.cos(a) > 0 ? 'start' : 'end'}">${n}</text>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e3a29d" stroke-dasharray="5 4"/>`;
    const r = [1, v.k, v.k ** 2, v.k ** 3];
    r.forEach((x, i) => { const h = Math.min(200, x * 60); s += `<rect x="${330 + i * 55}" y="${240 - h}" width="36" height="${h}" fill="${v.k > 1 ? '#d6453d' : '#1f8a5b'}"/><text x="${348 + i * 55}" y="258" font-size="11" text-anchor="middle">Loop ${i}</text>`; });
    res.innerHTML = s + '</svg>' + `Size after three loops ×${nf(v.k ** 3, 2)} — ${v.k > 1 ? '<span class="pos">spreads.</span> Fact-checking, tighter gates, and official deadlines are the devices that pull the factor below 1.' : '<span class="neg">dies down.</span>'}`;
  });
  box.appendChild(el('p', 'mute', 'Illustrative mock. This series doesn\'t cite any study measuring the amplification factor of the whole loop.'));
};

/* 14장: 층별 지표 계기판 + 시나리오 */
W.gauges = (box, cfg) => {
  const grid = el('div', 'gg'); box.appendChild(grid);
  const btn = el('div', 'clsb'); box.appendChild(btn);
  const res = el('div', 'res'); box.appendChild(res);
  const draw = sc => {
    grid.innerHTML = cfg.layers.map(L => `<div class="ggl"><b>${esc(L.name)}</b>${L.items.map(it => `<div class="gi ${sc != null && it.s && it.s.includes(sc) ? 'on' : ''}"><span>${esc(it.t)}</span><em>${esc(it.v)}</em><small>${esc(it.d)} · <span class="badge g${(it.g || 'D')[0]}">${esc(it.g || 'not secured')}</span></small></div>`).join('')}</div>`).join('');
  };
  cfg.sc.forEach((s, k) => { const b = el('button', null, esc(s[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = esc(s[1]); }; btn.appendChild(b); });
  draw(null); res.textContent = 'Click a scenario button to highlight the indicators that move first when things tilt toward that scenario.';
};

/* 종장: 나의 열쇠 Point검표 */
W.checklist = (box, cfg) => {
  const K = 'lk-checklist-v1';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  const list = el('div', 'chk col'); box.appendChild(list);
  const res = el('div', 'res'); box.appendChild(res);
  const go = () => { const n = cfg.items.filter((_, i) => st[i]).length; res.innerHTML = `<span class="big">${n}</span> of ${cfg.items.length} answered 'yes'` + `<div class="bar"><i style="width:${n / cfg.items.length * 100}%"></i></div>` + (n < cfg.items.length ? 'Try changing just one more today.' : 'All done. Recommend it to your family too.'); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } };
  cfg.items.forEach((t, i) => { const lb = el('label', null, `<input type="checkbox" ${st[i] ? 'checked' : ''}> ${esc(t)}`); $('input', lb).onchange = e => { st[i] = e.target.checked; go(); }; list.appendChild(lb); });
  go();
  box.appendChild(el('p', 'mute', 'Results stay only in this browser and are sent nowhere.'));
};

/* ---------- 퀴즈·복사·부팅 ---------- */
function boot() {
  $$('[data-w]').forEach(b => { const f = W[b.dataset.w]; if (!f) return; let cfg = {}; try { cfg = JSON.parse(b.dataset.c || '{}'); } catch (e) { } try { f(b, cfg); } catch (e) { b.innerHTML = '<p class="mute">This experiment couldn\'t open in this browser.</p>'; console.error(e); } });
  $$('.quiz').forEach(q => {
    const a = +q.dataset.a, bs = $$('button', q), ex = $('.ex', q);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (q.dataset.done) return; q.dataset.done = 1;
      b.classList.add(i === a ? 'ok' : 'no'); if (i !== a) bs[a].classList.add('ok');
      $('b', ex).textContent = i === a ? 'Correct. ' : 'Take another look: '; ex.hidden = false;
    }));
  });
  $$('.copy[data-t]').forEach(b => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.t).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500); }).catch(() => { b.textContent = 'Select and copy it manually'; });
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

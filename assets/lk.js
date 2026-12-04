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
  if (!isFinite(s)) return '사실상 끝없음';
  const Y = 31557600;
  if (s < 1) return '1초 미만';
  if (s < 60) return `${nf(s, 1)}초`;
  if (s < 3600) return `${nf(s / 60, 1)}분`;
  if (s < 86400) return `${nf(s / 3600, 1)}시간`;
  if (s < Y) return `${nf(s / 86400, 1)}일`;
  const y = s / Y;
  if (y < 1e4) return `약 ${nf(y, 1)}년`;
  if (y < 1e8) return `약 ${nf(y / 1e4, 1)}만 년`;
  if (y < 1e12) return `약 ${nf(y / 1e8, 1)}억 년`;
  return `약 ${sci(y)}년`;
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
  return `<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="막대 그래프">` + items.map(([lab, v, col, txt], i) => {
    const w = Math.max(2, tr(Math.abs(v)) / m * (W - 290));
    const y = 12 + i * (h + 12);
    return `<text x="6" y="${y + 17}" font-size="13" fill="#3b4450">${esc(String(lab).length > 12 ? String(lab).slice(0, 12) + "…" : lab)}<title>${esc(lab)}</title></text><rect x="150" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3d63c9'}"/><text x="${156 + w}" y="${y + 17}" font-size="12.5" fill="#1d2430">${txt != null ? esc(txt) : nf(v) + unit}</text>`;
  }).join('') + '</svg>';
}

/* ---------- 3D 산점도(캔버스, 끌어서 돌리기) ---------- */
function view3d(box, cfg) {
  const wrap = el('div', 'v3');
  const cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cfg.aria || '3D 좌표 그림');
  wrap.appendChild(cv);
  const legend = el('div', 'v3l mute', '끌어서 돌려 보세요. 점을 누르면 이름이 나옵니다.' + (cfg.mock !== false ? ' · 좌표는 설명용 모의값입니다.' : ''));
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
    if (best >= 0) { const p = st.pts[best]; info.innerHTML = `<b>${esc(p.l || '점')}</b> · ${esc(ax3(cfg.axes, p))}${p.n ? '<br>' + esc(p.n) : ''}`; }
  });
  const ax3 = (a, p) => `${a ? a[0] : 'x'} ${nf(p.x, 2)}, ${a ? a[1] : 'y'} ${nf(p.y, 2)}, ${a ? a[2] : 'z'} ${nf(p.z, 2)}`;
  const alt = el('details', 'v3t'); box.appendChild(alt);
  const fillAlt = () => { const named = st.pts.length > 60 ? [] : st.pts.filter(p => p.l); alt.innerHTML = `<summary>점 목록을 표로 보기(${named.length || st.pts.length}개)</summary>` + (named.length ? `<table class="parts"><tr><th>점</th><th>${esc((cfg.axes||['x'])[0])}</th><th>${esc((cfg.axes||['','y'])[1])}</th><th>${esc((cfg.axes||['','','z'])[2])}</th><th>설명</th></tr>` + named.map(p => `<tr><td>${esc(p.l)}</td><td>${nf(p.x, 2)}</td><td>${nf(p.y, 2)}</td><td>${nf(p.z, 2)}</td><td>${esc(p.n || '')}</td></tr>`).join('') + '</table>' : '<p class="mute">이름 없는 점들로 모양을 보여 주는 그림입니다.</p>') + (cfg.meshLabel ? `<p class="mute">${esc(cfg.meshLabel)}</p>` : ''); };
  fillAlt();
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(wrap);
  size(); draw();
  return { set(pts) { st.pts = pts; st.sel = -1; draw(); fillAlt(); }, draw, st };
}

const W = {};

/* 공통: 3D 산점도 */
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
        row.appendChild(el('div', 'ex', (right ? '<b>맞아요.</b> ' : '<b>다시 보면</b> ') + esc(it.why)));
        score.innerHTML = `${done}/${cfg.items.length}개 풀었고 ${ok}개 맞혔어요.`;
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
  const sl = sliders(box, [['d', '기준일 옮기기', 0, days, step, days, '', v => new Date(t0 + v * 864e5).toISOString().slice(0, 10)]], v => {
    const cur = t0 + v.d * 864e5;
    let s = `<svg class="g" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="연표">`;
    lanes.forEach((l, i) => { const y = 24 + i * lh; s += `<text x="6" y="${y + 5}" font-size="12.5" fill="#4a5562">${esc(l)}</text><line x1="120" x2="${Wd - 20}" y1="${y}" y2="${y}" stroke="#e3e8ee"/>`; });
    (cfg.ticks || []).forEach(tk => { const x = X(Date.parse(tk)); s += `<line x1="${x}" x2="${x}" y1="10" y2="${H - 22}" stroke="#eef1f5"/><text x="${x}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#7a8492">${tk.slice(2, cfg.tickLen || 10)}</text>`; });
    ev.forEach((e, k) => { const y = 24 + lanes.indexOf(e.lane) * lh, x = X(e.t0), on = e.t0 <= cur; s += `<circle cx="${x}" cy="${y}" r="${on ? 7 : 4}" fill="${on ? (e.c || '#3d63c9') : '#cfd6df'}"><title>${esc((e.dl || e.d) + ' ' + e.t)}</title></circle>`; });
    const xc = X(cur); s += `<line x1="${xc}" x2="${xc}" y1="8" y2="${H - 20}" stroke="#d6453d" stroke-dasharray="4 3"/>`;
    svgBox.innerHTML = s + '</svg>';
    const shown = ev.filter(e => e.t0 <= cur);
    list.innerHTML = shown.slice().reverse().map(e => `<div class="tle"><b>${esc(e.dl || e.d)}</b> <span class="lane">${esc(e.lane)}</span> ${esc(e.t)}${e.g ? ` <span class="badge g${e.g[0]}">${esc(e.g)}</span>` : ''}${e.n ? `<div class="mute">${esc(e.n)}</div>` : ''}</div>`).join('') || '<div class="mute">이 날짜까지는 사건이 없어요.</div>';
  });
  box.appendChild(list);
};

/* 0·11장: 2^n 크기 비교 */
W.pow2 = (box) => {
  const ref = [['세계 인구(약 82억)', Math.log2(8.2e9)], ['우주 나이(초, 약 4.4×10^17)', Math.log2(4.35e17)], ['우주 원자 수(약 10^80)', 80 * Math.log2(10)], ['관용 기준 2^128', 128]];
  sliders(box, [['n', '지수 n (2의 n제곱)', 16, 1000, 1, 128]], (v, res) => {
    const d10 = v.n * Math.log10(2);
    res.innerHTML = `2<sup>${v.n}</sup> ≈ 10<sup>${nf(d10, 1)}</sup> (자릿수 약 ${Math.floor(d10) + 1}개)` +
      bars(ref.map(([l, b]) => [l, b, '#9aa3ad', `2^${nf(b, 1)}`]).concat([[`지금 고른 2^${v.n}`, v.n, '#d6453d', `2^${v.n}`]]), { max: 1000 }) +
      `<p class="mute">막대 길이는 지수(n)입니다. 막대가 1만큼 길어져도 실제 크기는 두 배가 됩니다. 2^1000은 2^128보다 10의 약 ${nf((1000 - 128) * Math.log10(2), 0)}제곱 배 큽니다.</p>`;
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
  [a, b].forEach((i, k) => { i.type = 'text'; i.className = 'txtin'; i.setAttribute('aria-label', `입력 ${k + 1}`); i.autocomplete = 'off'; });
  box.appendChild(el('p', 'mute', '진짜 비밀번호는 넣지 마세요. 계산은 이 브라우저 안에서만 하고 어디에도 보내지 않습니다.'));
  box.append(a, b);
  const res = el('div', 'res'); box.appendChild(res);
  const run = async () => {
    const [x, y] = await Promise.all([sha256hex(a.value), sha256hex(b.value)]);
    if (!x) { res.textContent = '이 브라우저는 해시 계산을 지원하지 않아요.'; return; }
    let diff = 0; for (let i = 0; i < 64; i++) { const d = parseInt(x[i], 16) ^ parseInt(y[i], 16); diff += (d & 1) + (d >> 1 & 1) + (d >> 2 & 1) + (d >> 3 & 1); }
    const mark = (h, o) => h.split('').map((ch, i) => ch === o[i] ? `<span>${ch}</span>` : `<span class="hd">${ch}</span>`).join('');
    res.innerHTML = `<div class="hx">${mark(x, y)}</div><div class="hx">${mark(y, x)}</div>256비트 중 <span class="big">${diff}비트</span>가 다릅니다(무작위라면 평균 128비트). 입력 길이와 상관없이 출력은 늘 64글자예요.`;
  };
  a.addEventListener('input', run); b.addEventListener('input', run); run();
};

/* 1장: 솔트 전후 산점도 */
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
W.salt = (box) => {
  const pw = ['123456', 'password', '123456', 'qwerty', '123456', 'iloveyou', 'password', '123456', 'sunshine', 'qwerty', '123456', 'princess', 'password', 'dragon', '123456', 'monkey'];
  const users = pw.map((p, i) => ({ u: `회원${i + 1}`, p, s: (fnv('salt' + i) % 4096) }));
  const row = el('div', 'chk', '<label><input type="checkbox"> 솔트 켜기(회원마다 다른 12비트 소금)</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area);
  const res = el('div', 'res'); box.appendChild(res);
  const colors = { '123456': '#d6453d', password: '#3d63c9', qwerty: '#1f8a5b', iloveyou: '#c98318', sunshine: '#7a5bd1', princess: '#e0679c', dragon: '#20a39e', monkey: '#6b7a8f' };
  const draw = on => {
    const W0 = 560, H0 = 300;
    const pts = users.map(x => { const h = fnv(on ? x.s + ':' + x.p : x.p); return { x: 30 + (h & 0xffff) / 65535 * (W0 - 60), y: 20 + (h >>> 16) / 65535 * (H0 - 40), c: colors[x.p], l: x.p }; });
    const uniq = new Set(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y))).size;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="해시 산점도">` + pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${p.c}" fill-opacity=".55"><title>${p.l}</title></circle>`).join('') + '</svg>';
    res.innerHTML = on ? `회원 16명 → 점 ${uniq}개. 같은 비밀번호도 모두 흩어졌어요. 미리 만들어 둔 답안지는 쓸모가 없어지고, 공격자는 회원마다 따로 계산해야 합니다.` : `회원 16명인데 점은 ${uniq}개뿐이에요. '123456'을 쓴 5명이 한 점에 겹쳐 있어서, 하나를 풀면 다섯이 함께 풀립니다.`;
  };
  $('input', row).addEventListener('change', e => draw(e.target.checked)); draw(false);
  box.appendChild(el('p', 'mute', '축은 해시값 앞부분을 두 수로 나눈 좌표(비유)이고, 해시는 설명용 간이 함수입니다.'));
};

/* 1장: 다 푸는 데 걸리는 시간 계산기 */
W.crack = (box, cfg) => {
  const sets = [['소문자 26종', 26], ['소문자+숫자 36종', 36], ['대소문자+숫자 62종', 62], ['키보드 글자 95종', 95]];
  const meth = [['MD5(빠른 해시)', 219.5e9], ['SHA-256(빠른 해시)', 27.7e9], ['bcrypt 비용 5', 304.8e3], ['bcrypt 비용 12', 304.8e3 / 128], ['Argon2id(2GiB, 모형)', 15]];
  let ci = 1, mi = 0;
  const s1 = select(box, '글자 종류', sets.map(s => s[0]), v => { ci = v; go(); });
  const s2 = select(box, '서비스의 저장 방식', meth.map(m => m[0]), v => { mi = v; go(); }); s1.value = 1;
  let vals, res;
  const go = () => {
    const N = Math.pow(sets[ci][1], vals.L), rate = meth[mi][1] * vals.G, t = N / rate;
    res.innerHTML = `가능한 비밀번호 수 ${sci(N)}개 · 초당 ${sci(rate)}번 맞춰 봄<br>모든 경우를 다 맞춰 보는 시간 <span class="big ${t > 3.15e9 ? 'neg' : 'pos'}">${dur(t)}</span> (평균은 그 절반)` +
      bars(meth.map(([l, r]) => [l, N / (r * vals.G), l === meth[mi][0] ? '#d6453d' : '#9aa3ad', dur(N / (r * vals.G))]), { log: true }) +
      '<p class="mute">무작위로 고른 비밀번호 기준의 상한입니다. 사람이 고른 비밀번호는 유출 사전 때문에 훨씬 빨리 풀립니다. Argon2id 속도는 메모리 설정에 따라 크게 달라지는 모형값입니다.</p>';
  };
  res = sliders(box, [['L', '비밀번호 길이', 4, 20, 1, 8, '자'], ['G', 'GPU 대수', 1, 1000, 1, 1, '대']], v => { vals = v; if (res) go(); });
  go();
};

/* 2장: 전화번호 해시 되돌리기 */
W.phonehash = (box) => {
  const m = [['SHA-256(솔트 없음)', 27.7e9], ['bcrypt 비용 12', 304.8e3 / 128], ['비밀 키(페퍼)를 섞은 해시', 0]];
  let mi = 0, vals, res;
  select(box, '처리 방식', m.map(x => x[0]), v => { mi = v; go(); });
  const go = () => {
    const N = vals.N * 1e6;
    if (m[mi][1] === 0) { res.innerHTML = `후보 ${nf(N)}개를 다 해시해도 <span class="big neg">맞춰 볼 수 없음</span><br>비밀 키를 모르면 같은 해시를 만들 수 없기 때문입니다. 단, 키가 함께 새면 첫 줄로 돌아갑니다.`; return; }
    const t = N / (m[mi][1] * vals.G);
    res.innerHTML = `후보 ${nf(N)}개 → 전부 계산하는 데 <span class="big pos">${dur(t)}</span><br>${t < 86400 ? '하루 안에 끝납니다. 후보가 적은 값은 해시만으로 숨길 수 없어요.' : '시간은 걸리지만, 기술이 싸질수록 짧아집니다.'}`;
  };
  res = sliders(box, [['N', '후보 수(백만 개)', 1, 1000, 1, 100, '백만'], ['G', 'GPU 대수', 1, 100, 1, 1, '대']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '010 뒤 8자리 = 1억 개. 속도는 RTX 5090 한 장의 hashcat 측정값(SHA-256 약 277억/초)을 썼습니다.'));
};

/* 2장: 차이니스 월 시뮬레이터 */
W.cwall = (box) => {
  const sets = [['은행 충돌 집합', ['A은행', 'B은행', 'C은행']], ['통신 충돌 집합', ['D통신', 'E통신', 'F통신']]];
  const seen = new Set();
  const grid = el('div', 'cw'); box.appendChild(grid);
  const res = el('div', 'res'); box.appendChild(res);
  const reset = el('button', 'copy', '처음부터'); reset.type = 'button'; reset.onclick = () => { seen.clear(); draw('직원 김OO가 일을 시작했어요. 아무 자료나 열어 보세요.'); }; box.appendChild(reset);
  const allowed = co => { const set = sets.find(s => s[1].includes(co))[1]; const viewed = set.filter(c => seen.has(c)); return viewed.length === 0 || viewed.includes(co); };
  function draw(msg) {
    grid.innerHTML = '';
    sets.forEach(([name, cos]) => {
      const col = el('div', 'cwc', `<b>${name}</b>`);
      cos.forEach(co => {
        const ok = allowed(co), b = el('button', ok ? (seen.has(co) ? 'seen' : '') : 'deny', `${co} 자료 ${seen.has(co) ? '(열람함)' : ok ? '' : '(차단)'}`);
        b.type = 'button';
        b.onclick = () => { if (!allowed(co)) { draw(`<span class="pos">거부</span> — 이미 같은 충돌 집합의 다른 회사 자료를 봤기 때문에 ${co} 자료는 열 수 없어요.`); return; } seen.add(co); draw(`<span class="neg">허용</span> — ${co} 자료를 열었어요. 이제 ${name}의 다른 회사 자료는 닫힙니다.`); };
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
    res.innerHTML = msg;
  }
  draw('직원 김OO가 일을 시작했어요. 아무 자료나 열어 보세요.');
  box.appendChild(el('p', 'mute', '모의 데이터. 규칙이 "지금까지 본 것"에 따라 바뀌는 것이 이 모형의 핵심입니다(Brewer·Nash 1989).'));
};

/* 2장: 3D 사람 상자 */
W.peoplebox = (box) => {
  const v3 = view3d(box, { axes: ['나이대(10)', '시도(17)', '성별(2)'], range: [[0, 9], [0, 16], [0, 1]], aria: '모의 인구 3D 상자' });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sliders(box, [['N', '모의 인구 수', 100, 3000, 100, 600, '명']], (v, res) => {
    seed = 7;
    const cells = new Map(), pts = [];
    for (let i = 0; i < v.N; i++) { const a = Math.min(9, Math.floor(-Math.log(1 - rnd() * 0.99) * 3)), r = Math.floor(Math.pow(rnd(), 1.8) * 17), s = rnd() < .5 ? 0 : 1; const k = a + ',' + r + ',' + s; cells.set(k, (cells.get(k) || 0) + 1); pts.push([a, r, s, k]); }
    let solo = 0;
    const P = pts.map(([a, r, s, k]) => { const one = cells.get(k) === 1; if (one) solo++; return { x: a + (rnd() - .5) * .6, y: r + (rnd() - .5) * .6, z: s + (rnd() - .5) * .3, c: one ? '#d6453d' : '#9aa3ad', r: one ? 4 : 2.2, l: one ? '혼자인 상자' : '' }; });
    v3.set(P);
    res.innerHTML = `상자 340개에 ${nf(v.N)}명 → 혼자인 상자에 있는 사람 <span class="big pos">${nf(solo)}명(${nf(solo / v.N * 100, 1)}%)</span><br>빨간 점은 이 세 가지 정보만으로 특정되는 사람입니다. 속성이 하나 더 붙으면 상자 수는 곱셈으로 늘어 빨간 점이 급격히 많아져요.`;
  });
};

/* 3장: 30초 장난감 OTP */
W.otp = (box) => {
  const res = el('div', 'res'); box.appendChild(res);
  let key = 734921;
  sliders(box, [['k', '휴대폰과 서버가 나눠 가진 비밀 키', 100000, 999999, 1, key]], v => { key = v.k; tick(); });
  function tick() {
    const now = Math.floor(Date.now() / 1000), slot = Math.floor(now / 30), left = 30 - now % 30;
    const code = Number((BigInt(key) * BigInt(slot)) % 1000000n).toString().padStart(6, '0');
    res.innerHTML = `시각 구간 번호 = 현재 초 ÷ 30의 몫 = <b>${slot.toLocaleString()}</b><br>장난감 코드 = (키 × 구간 번호) mod 1,000,000 = <span class="big">${code}</span> · ${left}초 뒤 바뀜` +
      `<div class="bar"><i style="width:${left / 30 * 100}%"></i></div>`;
  }
  tick(); setInterval(tick, 1000);
  box.appendChild(el('p', 'mute', '실제 TOTP는 곱셈이 아니라 HMAC(비밀 키를 넣는 해시)을 씁니다(RFC 6238). 원리만 같은 장난감입니다.'));
};

/* 3장: 쿠키 수명 타임라인 */
W.cookie = (box) => {
  sliders(box, [['S', '세션 유지 시간', 1, 720, 1, 168, '시간'], ['R', '재인증 주기(0=없음)', 0, 168, 1, 0, '시간'], ['T', '쿠키를 도난당한 시점', 0, 720, 1, 24, '시간 뒤']], (v, res) => {
    const end = v.R > 0 ? Math.min(v.S, (Math.floor(v.T / v.R) + 1) * v.R) : v.S;
    const win = Math.max(0, end - v.T);
    const Wd = 560, sc = x => 20 + x / 720 * (Wd - 40);
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 80" role="img" aria-label="쿠키 수명 막대"><rect x="${sc(0)}" y="18" width="${sc(v.S) - sc(0)}" height="20" fill="#cfe0ff"/><rect x="${sc(v.T)}" y="18" width="${Math.max(0, sc(v.T + win) - sc(v.T))}" height="20" fill="#d6453d"/><line x1="${sc(v.T)}" x2="${sc(v.T)}" y1="10" y2="46" stroke="#2b2b33"/><text x="${sc(0)}" y="62" font-size="12">로그인</text><text x="${Math.min(sc(v.T), Wd - 80)}" y="62" font-size="12" fill="#d6453d">도난</text><text x="${Math.min(sc(v.S), Wd - 60)}" y="76" font-size="12">세션 만료</text></svg>` +
      (v.T >= v.S ? '도난 시점에 세션이 이미 끝났어요. <span class="neg big">쓸 수 있는 시간 0</span>' : `공격자가 비밀번호·OTP 없이 '나'로 행세할 수 있는 시간 <span class="big pos">${nf(win, 0)}시간</span>`) +
      '<p class="mute">세션을 짧게, 중요한 일 앞에서 다시 확인하게 하면 훔친 쿠키의 값이 떨어집니다. 공격 수법은 다루지 않습니다.</p>';
  });
};

/* 4장: 몇 비트 계산기 */
W.bits = (box) => {
  const A = [['출생연도(약 80가지)', 80], ['생일(월·일, 365가지)', 365], ['성별(2가지)', 2], ['시·군·구(약 250곳)', 250], ['직업군(약 20가지, 고르지 않음)', 12], ['출신 학교(약 2천 곳, 고르지 않음)', 600], ['자주 가는 동네 카페', 50]];
  const box2 = el('div', 'chk'); box.appendChild(box2);
  const res = el('div', 'res'); box.appendChild(res);
  const on = new Set([0, 2, 3]);
  A.forEach(([l], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; box2.appendChild(lb); });
  const go = () => {
    const POP = 51.7e6, need = Math.log2(POP);
    let b = 0; on.forEach(i => b += Math.log2(A[i][1]));
    const left = POP / Math.pow(2, b);
    res.innerHTML = `모은 정보 <span class="big">${nf(b, 1)}비트</span> / 필요한 정보 약 ${nf(need, 1)}비트<br>남은 후보 ${left < 1 ? '<span class="pos big">1명 이하 — 특정됨</span>' : `약 <b>${nf(left, 0)}</b>명`}` +
      bars([['한국 인구', POP, '#9aa3ad', '5,170만 명'], ['남은 후보', Math.max(1, left), left < 1 ? '#d6453d' : '#3d63c9', left < 1 ? '1명' : nf(left, 0) + '명']], { log: true });
  };
  go();
  box.appendChild(el('p', 'mute', '속성이 서로 독립이고 고르게 퍼져 있다는 가정의 근사입니다. 입력은 저장하지 않습니다.'));
};

/* 4장: 베이지안 위험 점수 */
W.bayes = (box) => {
  const clues = [['처음 보는 기기', 0.2], ['해외 IP', 0.1], ['새벽 3시 접속', 0.4], ['평소와 다른 큰 송금', 0.25], ['평소 쓰던 기기·위치', 3]];
  let res;
  const on = new Set([0]);
  const chk = el('div', 'chk'); box.appendChild(chk);
  clues.forEach(([l, lr], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l} (가능도비 ×${lr})`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; chk.appendChild(lb); });
  let vals;
  const go = () => {
    let odds = vals.p / (100 - vals.p); on.forEach(i => odds *= clues[i][1]);
    const post = odds / (1 + odds) * 100;
    res.innerHTML = `이 로그인이 본인일 확률 <span class="big ${post < 50 ? 'pos' : 'neg'}">${nf(post, 1)}%</span> → ${post < 20 ? '추가 확인(재인증·전화 확인) 요구' : post < 60 ? '알림을 보내고 지켜봄' : '그대로 통과'}` +
      bars([['사전확률', vals.p, '#9aa3ad', nf(vals.p, 1) + '%'], ['사후확률', post, post < 50 ? '#d6453d' : '#1f8a5b', nf(post, 1) + '%']], { max: 100 });
  };
  res = sliders(box, [['p', '단서 보기 전 본인일 확률(사전)', 50, 99.9, 0.1, 99, '%']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '가능도비는 모의값입니다. 실제 이상거래 탐지는 수백 개의 단서를 함께 씁니다.'));
};

/* 4장: 3D 속성 공간 */
W.attr3d = (box) => {
  const v3 = view3d(box, { axes: ['출생연도', '지역 코드', '직업 코드'], range: [[1950, 2010], [0, 250], [0, 20]], aria: '모의 인구 점구름' });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < 4000; i++) P.push([1950 + Math.floor(rnd() * 60), Math.floor(Math.pow(rnd(), 1.5) * 250), Math.floor(Math.pow(rnd(), 1.3) * 20)]);
  P.push([1982, 131, 7]);
  sliders(box, [['y', '출생연도 범위(±년)', 0, 30, 1, 30, '년'], ['r', '지역 범위(±코드)', 0, 125, 1, 125], ['j', '직업 범위(±코드)', 0, 10, 1, 10]], (v, res) => {
    const T = [1982, 131, 7];
    const inn = p => Math.abs(p[0] - T[0]) <= v.y && Math.abs(p[1] - T[1]) <= v.r && Math.abs(p[2] - T[2]) <= v.j;
    let n = 0; const pts = P.map((p, i) => { const k = inn(p); if (k) n++; return { x: p[0], y: p[1], z: p[2], c: i === P.length - 1 ? '#d6453d' : k ? '#3d63c9' : '#dde2e8', r: i === P.length - 1 ? 6 : 2, l: i === P.length - 1 ? '찾는 사람' : '' }; });
    v3.set(pts);
    res.innerHTML = `조건 상자 안에 남은 사람 <span class="big ${n <= 1 ? 'pos' : ''}">${nf(n, 0)}명</span>${n <= 1 ? ' — 한 사람만 남았어요.' : ''}`;
  });
};

/* 5장: 비트 수와 소수 */
W.primes = (box) => {
  sliders(box, [['b', '수의 크기(비트)', 64, 4096, 64, 1024, '비트']], (v, res) => {
    const ln = v.b * Math.LN2, d = (v.b - 1) * Math.log10(2) - Math.log10(ln) + Math.log10(1);
    res.innerHTML = `이 크기에서 수를 하나 고르면 소수일 확률 ≈ 1/${nf(ln, 0)} (홀수만 고르면 1/${nf(ln / 2, 0)})<br>이 크기의 소수 개수 ≈ <span class="big">10<sup>${nf(d, 0)}</sup>개</span> · 우주 원자 수 10<sup>80</sup>의 10<sup>${nf(d - 80, 0)}</sup>배`;
  });
};
/* 5장: 울람 나선 */
W.ulam = (box) => {
  const cv = el('canvas'); cv.className = 'ulam'; box.appendChild(cv);
  sliders(box, [['n', '한 변의 크기', 41, 301, 20, 161, '']], (v, res) => {
    const n = v.n, N = n * n, sieve = new Uint8Array(N + 2).fill(1); sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = 0;
    const px = Math.max(1, Math.floor(480 / n)); cv.width = cv.height = n * px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#7a5bd1';
    let x = (n - 1) >> 1, y = x, dx = 1, dy = 0, len = 1, k = 1, cnt = 0;
    outer: while (true) { for (let r = 0; r < 2; r++) { for (let s = 0; s < len; s++) { if (k > N) break outer; if (sieve[k]) { c.fillRect(x * px, y * px, px, px); cnt++; } x += dx; y += dy; k++; } [dx, dy] = [-dy, dx]; } len++; }
    res.innerHTML = `1부터 ${nf(N)}까지 소수 ${nf(cnt)}개(${nf(cnt / N * 100, 1)}%) · 소수 정리 예상 ${nf(N / Math.log(N), 0)}개`;
  });
};
/* 5장: 나쁜 난수와 겹침 */
W.birthday = (box) => {
  sliders(box, [['P', '뽑을 수 있는 소수 개수(10의 지수)', 2, 300, 1, 150, '', v => '10^' + v], ['M', '키를 만드는 기기 수(10의 지수)', 1, 9, 0.1, 6, '', v => '10^' + v]], (v, res) => {
    const lx = 2 * v.M * Math.LN10 - Math.log(2) - v.P * Math.LN10; // ln(M^2/2P)
    const x = Math.exp(lx), p = x > 50 ? 1 : 1 - Math.exp(-x);
    res.innerHTML = `두 기기가 같은 소수를 뽑을 확률 ≈ <span class="big ${p > 0.01 ? 'pos' : 'neg'}">${p < 1e-6 ? '10^' + nf(lx / Math.LN10, 0) + ' 수준(사실상 0)' : nf(p * 100, 2) + '%'}</span><br>${p > 0.01 ? '난수가 부족하면 후보 수가 확 줄어 겹침이 현실이 됩니다(2012년 사례).' : '좋은 난수라면 겹칠 일은 사실상 없습니다.'}`;
  });
  box.appendChild(el('p', 'mute', '생일 문제 근사 1−e^(−M²/2P). 부팅 직후 난수가 부족한 기기는 P가 작아진 것과 같습니다.'));
};
/* 5장: 공유 소수 최대공약수(장난감 수) */
W.gcd = (box) => {
  const pr = [101, 103, 107, 109, 113, 127, 131, 137];
  let a, b;
  const res = el('div', 'res'); const bt = el('button', 'copy', '키 두 개 새로 만들기(소수 하나 공유)'); bt.type = 'button'; box.append(bt, res);
  const g = (x, y, s) => { while (y) { s.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } return x; };
  bt.onclick = () => { const sh = pr[Math.floor(Math.random() * pr.length)]; let p = sh, q = sh; while (p === sh) p = pr[Math.floor(Math.random() * pr.length)]; while (q === sh || q === p) q = pr[Math.floor(Math.random() * pr.length)]; a = sh * p; b = sh * q; const s = []; const d = g(a, b, s); res.innerHTML = `공개키 n₁ = <b>${a}</b>, n₂ = <b>${b}</b><br>유클리드 호제법: ${s.join(' → ')}<br>최대공약수 = <span class="big pos">${d}</span> → n₁ = ${d} × ${a / d}, n₂ = ${d} × ${b / d}. 두 키가 한꺼번에 풀렸습니다.`; };
  bt.onclick();
  box.appendChild(el('p', 'mute', '세 자리 장난감 수만 씁니다. 실제 키는 쓰지 않습니다.'));
};

/* 6장: 시저 암호와 빈도 */
W.caesar = (box) => {
  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, .15, .77, 4.0, 2.4, 6.7, 7.5, 1.9, .095, 6.0, 6.3, 9.1, 2.8, .98, 2.4, .15, 2.0, .074];
  const ta = el('textarea', 'txtin'); ta.rows = 3; ta.value = cfgText; box.appendChild(ta);
  const out = el('div', 'hx'); const fq = el('div');
  let sh = 3;
  sliders(box, [['s', '밀어 쓰는 자리 수(열쇠)', 0, 25, 1, 3]], v => { sh = v.s; go(); });
  box.append(out, fq);
  function go() {
    const t = ta.value.toLowerCase().replace(/[^a-z ]/g, '');
    const c = t.replace(/[a-z]/g, ch => String.fromCharCode((ch.charCodeAt(0) - 97 + sh) % 26 + 97));
    out.textContent = c.toUpperCase();
    const cnt = new Array(26).fill(0); let tot = 0; for (const ch of c) if (ch >= 'a' && ch <= 'z') { cnt[ch.charCodeAt(0) - 97]++; tot++; }
    const W0 = 560, H0 = 150, bw = (W0 - 20) / 26;
    let s = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="글자 빈도">`;
    for (let i = 0; i < 26; i++) { const e = EN[i] / 13 * 100, o = tot ? cnt[i] / tot * 100 / 13 * 100 : 0; s += `<rect x="${10 + i * bw}" y="${120 - e}" width="${bw * .45}" height="${e}" fill="#c9d1db"/><rect x="${10 + i * bw + bw * .45}" y="${120 - o}" width="${bw * .45}" height="${o}" fill="#d6453d"/><text x="${10 + i * bw + bw / 2}" y="138" font-size="10" text-anchor="middle">${String.fromCharCode(65 + i)}</text>`; }
    fq.innerHTML = s + '</svg><p class="mute">회색: 영어 표준 빈도 · 빨강: 암호문 빈도. 빨간 막대 무늬를 왼쪽으로 몇 자리 옮기면 회색과 겹치는지 보면 열쇠가 나옵니다.</p>';
  }
  ta.addEventListener('input', go); go();
};
const cfgText = 'meet me at the old library after the evening lecture and bring the second notebook';

/* 6장: 색 섞기 디피·헬먼 */
W.dh = (box) => {
  const mix = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const css = c => `rgb(${c.map(Math.round).join(',')})`;
  sliders(box, [['a', '엘리스의 비밀 색', 0, 359, 1, 20, '°'], ['b', '밥의 비밀 색', 0, 359, 1, 200, '°'], ['x', '작은 수: 엘리스 비밀 a', 2, 20, 1, 6], ['y', '작은 수: 밥 비밀 b', 2, 20, 1, 15]], (v, res) => {
    const pub = [235, 200, 60], A = mix(pub, hue(v.a)), B = mix(pub, hue(v.b)), KA = mix(B, hue(v.a)), KB = mix(A, hue(v.b));
    const sw = (c, t) => `<div class="sw"><i style="background:${css(c)}"></i>${t}</div>`;
    const p = 23, g = 5, mp = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = r * b % p; return r; };
    const ga = mp(g, v.x), gb = mp(g, v.y);
    res.innerHTML = `<div class="sws">${sw(pub, '공개 색(모두 봄)')}${sw(A, '엘리스가 보낸 색')}${sw(B, '밥이 보낸 색')}${sw(KA, '엘리스가 만든 비밀 색')}${sw(KB, '밥이 만든 비밀 색')}</div>` +
      `<p>도청자는 공개 색과 두 사람이 보낸 색만 봅니다. 두 사람의 최종 색은 같아요.</p>` +
      `<p><b>같은 일을 수로</b>(p=23, g=5): 엘리스는 5<sup>${v.x}</sup> mod 23 = <b>${ga}</b>, 밥은 5<sup>${v.y}</sup> mod 23 = <b>${gb}</b>를 공개합니다. 엘리스는 ${gb}<sup>${v.x}</sup> mod 23 = <b>${mp(gb, v.x)}</b>, 밥은 ${ga}<sup>${v.y}</sup> mod 23 = <b>${mp(ga, v.y)}</b> → 같은 비밀 수.</p>`;
  });
  box.appendChild(el('p', 'mute', '물감 비유의 한계: 실제 안전성은 "색을 빼기 어렵다"가 아니라 이산로그를 구하기 어렵다는 계산 문제에서 옵니다.'));
};

/* 6장: 작은 수 RSA */
W.rsa = (box) => {
  const p = 61, q = 53, n = p * q, phi = (p - 1) * (q - 1), e = 17, d = 2753;
  const mp = (b, x, m) => { let r = 1n, B = BigInt(b) % BigInt(m), X = BigInt(x); const M = BigInt(m); while (X > 0n) { if (X & 1n) r = r * B % M; B = B * B % M; X >>= 1n; } return Number(r); };
  sliders(box, [['m', '보낼 메시지(숫자)', 2, 3000, 1, 65]], (v, res) => {
    const c = mp(v.m, e, n), back = mp(c, d, n);
    res.innerHTML = `<table class="parts"><tr><th>단계</th><th>계산</th><th>결과</th></tr><tr><td>열쇠 만들기</td><td>p=61, q=53 → n=p×q, φ=(p−1)(q−1)=${phi}</td><td>공개키 (n=${n}, e=${e}) · 비밀키 d=${d}</td></tr><tr><td>잠그기(누구나)</td><td>c = ${v.m}<sup>17</sup> mod ${n}</td><td><b>${c}</b></td></tr><tr><td>열기(비밀키 주인만)</td><td>m = ${c}<sup>2753</sup> mod ${n}</td><td><b class="neg">${back}</b></td></tr></table>` +
      `공격자는 n=${n}을 61×53으로 나눠야 d를 알 수 있습니다. 이 크기는 바로 나뉘지만, 600자리 넘는 n은 나눌 방법이 알려지지 않았어요(7장).`;
  });
};

/* 6장: 일회용 패드 재사용 */
W.otpad = (box) => {
  const m1 = 'ATTACK AT DAWN', m2 = 'RETREAT AT TEN';
  const pad = Array.from({ length: 14 }, (_, i) => (fnv('pad' + i) % 256));
  const hx = a => a.map(x => x.toString(16).padStart(2, '0')).join(' ');
  const b = s => Array.from(s).map(c => c.charCodeAt(0));
  const c1 = b(m1).map((x, i) => x ^ pad[i]), c2 = b(m2).map((x, i) => x ^ pad[i]), x12 = c1.map((x, i) => x ^ c2[i]), mm = b(m1).map((x, i) => x ^ b(m2)[i]);
  box.insertAdjacentHTML('beforeend', `<table class="parts"><tr><td>암호문 1</td><td class="hx">${hx(c1)}</td></tr><tr><td>암호문 2</td><td class="hx">${hx(c2)}</td></tr><tr><td>암호문1 XOR 암호문2</td><td class="hx">${hx(x12)}</td></tr><tr><td>평문1 XOR 평문2</td><td class="hx">${hx(mm)}</td></tr></table><p>아래 두 줄이 똑같습니다. 같은 패드를 두 번 쓰면 패드가 지워지고 두 평문의 관계만 남아, 한쪽을 추측하면 다른 쪽이 풀립니다. 베노나 프로젝트가 이 틈을 이용했습니다.</p>`);
};

/* 7장: 유한체 위 타원곡선 점 덧셈 */
W.ecc = (box) => {
  const p = 97, A = 2, B = 3, pts = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x * x * x + A * x + B)) % p === 0) pts.push([x, y]);
  const mod = (a) => ((a % p) + p) % p, inv = a => { let r = 1, b = mod(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
  const add = (P, Q) => { if (!P) return Q; if (!Q) return P; if (P[0] === Q[0] && mod(P[1] + Q[1]) === 0) return null; const l = P[0] === Q[0] ? mod((3 * P[0] * P[0] + A) * inv(2 * P[1])) : mod((Q[1] - P[1]) * inv(Q[0] - P[0])); const x = mod(l * l - P[0] - Q[0]); return [x, mod(l * (P[0] - x) - P[1])]; };
  const area = el('div'); box.appendChild(area);
  let G = pts[3];
  sliders(box, [['k', '점 G를 몇 번 더할까(k)', 1, 40, 1, 7]], (v, res) => {
    let Q = null; const path = []; for (let i = 0; i < v.k; i++) { Q = add(Q, G); path.push(Q); }
    const W0 = 420, s = W0 / p;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${W0}" style="max-width:420px" role="img" aria-label="유한체 위 타원곡선 점">` + pts.map(([x, y]) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="2.3" fill="#9aa3ad"/>`).join('') +
      path.filter(Boolean).map(([x, y], i) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="${i === path.length - 1 ? 6 : 3.4}" fill="${i === path.length - 1 ? '#d6453d' : '#f0a59f'}"/>`).join('') + `<circle cx="${G[0] * s + 2}" cy="${W0 - G[1] * s - 2}" r="6" fill="none" stroke="#3d63c9" stroke-width="2"/></svg>`;
    res.innerHTML = `곡선 y² = x³ + 2x + 3 (mod 97) 위의 점 ${pts.length}개. G = (${G[0]}, ${G[1]})를 ${v.k}번 더한 점 Q = ${Q ? `(${Q[0]}, ${Q[1]})` : '무한원점'}<br>점이 흩어져 뛰어다니는 것을 보세요. Q만 보고 k를 거꾸로 찾는 것이 '타원곡선 이산로그' 문제입니다.`;
  });
};

/* 7장: 좋은 기저와 나쁜 기저 */
W.lattice = (box) => {
  const good = [[1, 0], [0, 1]], bad = [[7, 5], [11, 8]]; // det = 1, 같은 격자
  let useBad = false;
  const row = el('div', 'chk', '<label><input type="checkbox"> 나쁜 기준 벡터(공개키)로 바꾸기</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area); const res = el('div', 'res'); box.appendChild(res);
  let tgt = [3.38, 2.71];
  const draw = () => {
    const Bs = useBad ? bad : good, det = Bs[0][0] * Bs[1][1] - Bs[0][1] * Bs[1][0];
    const ix = [Bs[1][1] / det, -Bs[1][0] / det], iy = [-Bs[0][1] / det, Bs[0][0] / det];
    const c0 = Math.round(tgt[0] * ix[0] + tgt[1] * iy[0]), c1 = Math.round(tgt[0] * ix[1] + tgt[1] * iy[1]);
    const found = [c0 * Bs[0][0] + c1 * Bs[1][0], c0 * Bs[0][1] + c1 * Bs[1][1]], truth = [Math.round(tgt[0]), Math.round(tgt[1])];
    const S = 40, O = [40, 280], P = (x, y) => [O[0] + x * S, O[1] - y * S];
    let s = '<svg class="g" viewBox="0 0 420 320" style="max-width:520px" role="img" aria-label="2차원 격자">';
    for (let x = -1; x <= 9; x++) for (let y = -1; y <= 7; y++) { const [a, b] = P(x, y); s += `<circle cx="${a}" cy="${b}" r="3" fill="#9aa3ad"/>`; }
    Bs.forEach((v, i) => { const [a, b] = P(v[0], v[1]); s += `<line x1="${O[0]}" y1="${O[1]}" x2="${a}" y2="${b}" stroke="${i ? '#1f8a5b' : '#3d63c9'}" stroke-width="3"/>`; });
    const [tx, ty] = P(...tgt), [fx, fy] = P(...found); s += `<circle cx="${tx}" cy="${ty}" r="6" fill="#c98318"/><circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#d6453d" stroke-width="3"/>`;
    area.innerHTML = s + '</svg>';
    const ok = found[0] === truth[0] && found[1] === truth[1];
    res.innerHTML = `주황 점(목표)에 가장 가까운 격자점은 (${truth}). 지금 기준 벡터로 반올림해서 찾은 점은 (${found}) → ${ok ? '<span class="neg">맞음</span>' : '<span class="pos">틀림 — 엉뚱한 점</span>'}<br>${useBad ? '같은 격자인데 길고 기울어진 기준 벡터로는 엉뚱한 점이 나옵니다. 2차원에서도 이렇고, 수백 차원이면 찾기가 사실상 불가능해집니다.' : '반듯한 기준 벡터(비밀 키)로는 반올림만 해도 정답이 나옵니다.'}`;
  };
  $('input', row).onchange = e => { useBad = e.target.checked; draw(); };
  area.addEventListener('click', e => { const r = area.firstChild.getBoundingClientRect(); const sx = 420 / r.width; tgt = [((e.clientX - r.left) * sx - 40) / 40, (280 - (e.clientY - r.top) * sx) / 40]; draw(); });
  draw();
  box.appendChild(el('p', 'mute', '그림을 누르면 목표점이 옮겨집니다. 두 기준 벡터 세트는 같은 격자를 만듭니다(행렬식 1).'));
};

/* 8장: 해시 사슬 놀이터 */
W.chain = (box) => {
  const txt = ['처음 블록: 모아 → 시아 3코인', '하루 → 박사 1코인', '시아 → 주판봇 2코인', '박사 → 모아 5코인', '초파리 → 하루 1코인'];
  const rows = [], orig = [];
  const wrap = el('div', 'chain'); box.appendChild(wrap);
  txt.forEach((t, i) => { const r = el('div', 'blk', `<b>블록 ${i}</b><input class="txtin" type="text" value="${esc(t)}" aria-label="블록 ${i} 내용"><div class="ph"></div><div class="mh"></div>`); wrap.appendChild(r); rows.push(r); });
  const res = el('div', 'res'); box.appendChild(res);
  const go = async (init) => {
    let prev = '0'.repeat(16), broken = -1;
    for (let i = 0; i < rows.length; i++) {
      const v = $('input', rows[i]).value, h = (await sha256hex(prev + '|' + v) || fnv(prev + v).toString(16)).slice(0, 16);
      if (init) orig[i] = { prev, h };
      const okPrev = prev === orig[i].prev;
      if (!okPrev && broken < 0) broken = i;
      $('.ph', rows[i]).innerHTML = `앞 블록 지문: <code>${prev}</code>`; $('.mh', rows[i]).innerHTML = `내 지문: <code>${h}</code>`;
      rows[i].classList.toggle('bad', h !== orig[i].h);
      prev = h;
    }
    res.innerHTML = rows.some(r => r.classList.contains('bad')) ? '<span class="pos">조작이 드러났어요.</span> 바꾼 블록부터 뒤의 모든 지문이 장부에 적힌 값과 달라졌습니다. 숨기려면 뒤 블록을 모두 다시 계산해야 하고, 작업증명은 그 비용을 비싸게 만듭니다.' : '모든 지문이 맞습니다. 아무 블록에서나 글자 하나를 바꿔 보세요.';
  };
  rows.forEach(r => $('input', r).addEventListener('input', () => go(false)));
  go(true);
};
/* 8장: 비슷한 입력의 해시가 흩어지는 3D */
W.avalanche3d = async (box, cfg) => {
  const ins = cfg.inputs || ['abc', 'abd', 'abe', 'abf', 'abg', 'abh', 'acc', 'bbc'];
  const pts = [];
  for (const s of ins) { const h = await sha256hex(s); if (!h) break; pts.push({ x: parseInt(h.slice(0, 2), 16), y: parseInt(h.slice(2, 4), 16), z: parseInt(h.slice(4, 6), 16), l: `"${s}"`, n: 'SHA-256 앞부분 ' + h.slice(0, 12) }); }
  view3d(box, { axes: ['해시 1바이트', '해시 2바이트', '해시 3바이트'], range: [[0, 255], [0, 255], [0, 255]], pts, mock: false, aria: '비슷한 입력의 해시 위치' });
  box.appendChild(el('p', 'mute', '입력은 한 글자씩만 다른데 점은 상자 여기저기로 흩어집니다. 일부러 연속이 아니게 만든 함수입니다.'));
};
/* 8장: 주소 앞자리로 유형 알아보기 */
W.addr = (box) => {
  const T = [['1', 'P2PKH(예전형)', '받기만 했을 때 숨음 · 한 번 보내면 드러남'], ['3', 'P2SH(스크립트)', '보낼 때 드러남'], ['bc1q', 'P2WPKH(세그윗)', '받기만 했을 때 숨음 · 한 번 보내면 드러남'], ['bc1p', 'P2TR(탭루트)', '처음부터 드러남(주소 안에 공개키)']];
  const inp = el('input', 'txtin'); inp.placeholder = '주소 앞 4글자만 입력(예: bc1q)'; inp.maxLength = 4; inp.setAttribute('aria-label', '주소 앞자리'); box.appendChild(inp);
  const res = el('div', 'res'); box.appendChild(res);
  const tb = '<table class="parts"><tr><th>앞자리</th><th>유형</th><th>공개키 노출</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '<tr><td>(제안)</td><td>P2MR(BIP-360)</td><td>양자에 강한 새 출력 형식</td></tr></table>';
  const go = () => { const v = inp.value.trim().toLowerCase(); const m = T.slice().reverse().find(r => v.startsWith(r[0])); res.innerHTML = (v ? (m ? `<b>${m[1]}</b> — ${m[2]}` : '알 수 없는 앞자리예요.') : '앞자리를 넣으면 유형을 알려 줍니다.') + tb; };
  inp.addEventListener('input', go); go();
  box.appendChild(el('p', 'mute', '전체 주소는 넣지 마세요. 앞 4글자만 읽고 아무것도 저장하지 않습니다.'));
};

/* 9장: 서명 크기와 수수료 */
W.sigfee = (box) => {
  const S = [['슨노르(64바이트)', 64], ['ML-DSA-44(2,420바이트)', 2420], ['SLH-DSA-128s(7,856바이트)', 7856]];
  let si = 0, vals, res;
  select(box, '서명 방식', S.map(s => s[0]), v => { si = v; go(); });
  const go = () => {
    const base = 120 + 40 * vals.i; const size = i => base + S[i][1] * vals.i;
    const per = i => Math.floor(vals.B * 1e6 / size(i));
    res.innerHTML = `거래 1건 크기 약 ${nf(size(si))}바이트 → 블록 하나에 <span class="big">${nf(per(si))}건</span>(슨노르 대비 ${nf(per(si) / per(0) * 100, 1)}%)<br>블록 공간이 같으면 1건당 수수료는 대략 ${nf(size(si) / size(0), 1)}배가 됩니다(모형).` +
      bars(S.map((s, i) => [s[0].split('(')[0], per(i), i === si ? '#d6453d' : '#9aa3ad', nf(per(i)) + '건']));
  };
  res = sliders(box, [['i', '거래 입력 수(서명 개수)', 1, 10, 1, 2, '개'], ['B', '블록 공간', 1, 4, 0.5, 1, 'MB']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '서명 크기는 표준 문서 값(BIP-340, FIPS 204·205), 그 밖의 거래 크기와 수수료 관계는 단순화한 모형입니다.'));
};
/* 9장: 합의 기간과 양자 도래 */
W.consensus = (box) => {
  sliders(box, [['s', '합의 시작', 2026, 2032, 1, 2027], ['c', '합의에 걸리는 기간', 1, 8, 1, 3, '년'], ['m', '합의 후 실제 전환 기간', 1, 10, 1, 7, '년'], ['q', '양자컴퓨터(CRQC) 도래 연도', 2028, 2045, 1, 2035]], (v, res) => {
    const end = v.s + v.c + v.m, Wd = 560, x = y => 20 + (y - 2026) / 24 * (Wd - 40);
    const over = end > v.q;
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 90" role="img" aria-label="합의와 양자 연표"><rect x="${x(v.s)}" y="16" width="${x(v.s + v.c) - x(v.s)}" height="18" fill="#c98318"/><rect x="${x(v.s + v.c)}" y="16" width="${x(end) - x(v.s + v.c)}" height="18" fill="#3d63c9"/>${over ? `<rect x="${x(v.q)}" y="40" width="${x(Math.min(end, 2050)) - x(v.q)}" height="12" fill="#d6453d"/>` : ''}<line x1="${x(v.q)}" x2="${x(v.q)}" y1="8" y2="58" stroke="#d6453d" stroke-width="2"/><text x="${x(v.q) + 4}" y="70" font-size="12" fill="#d6453d">양자 도래 ${v.q}</text><text x="${x(v.s)}" y="86" font-size="11">합의(주황)·전환(파랑)</text></svg>` +
      (over ? `전환 완료(${end}년)가 양자 도래보다 <span class="pos big">${end - v.q}년 늦어요</span>. 빨간 띠 동안 미전환 코인은 위험합니다.` : `전환이 양자 도래보다 <span class="neg big">${v.q - end}년 먼저</span> 끝납니다.`);
  });
  box.appendChild(el('p', 'mute', '"합의 후 약 7년"은 분석 기사 한 곳의 추정(B등급)입니다. 슬라이더로 다른 가정을 넣어 보세요.'));
};
/* 9장: 관문 계층 지도 */
W.layers = (box) => {
  const L = ['① 프로토콜(합의·서명 규칙)', '② 지갑 소프트웨어', '③ 다중서명·수탁 서비스', '④ 거래소', '⑤ 은행 계좌·본인 확인'];
  const C = [['바이비트 2025', 2, '다중서명 서비스 개발자의 컴퓨터가 감염되고 서명자들이 보는 화면 코드가 바뀌었다. 수학은 그대로였고 화면과 사람이 뚫렸다.'], ['브레인 월렛 털림', 1, '사람이 고른 문장을 열쇠로 쓴 지갑 방식의 약점. 비밀번호 문제(1장)가 그대로 돌아왔다.'], ['비대면 계좌 개설 위조', 4, '신분증 사진·얼굴·정보를 함께 위조하는 비용이 내려가면 관문의 신원 확인이 흔들린다(4장).'], ['양자 공격(가정)', 0, '서명 수학 자체를 노리는 1차 위험. 아직 현실이 아니고, 대응은 프로토콜 업그레이드다(8·10장).'], ['거래소 출금 사칭', 3, '고객 지원을 사칭해 출금 승인을 받아 내는 사기. 거래소의 확인 절차가 관문이다.']];
  const area = el('div', 'lay'); box.appendChild(area);
  const btns = el('div', 'clsb'); box.appendChild(btns); const res = el('div', 'res'); box.appendChild(res);
  const draw = k => { area.innerHTML = L.map((l, i) => `<div class="${k != null && C[k][1] === i ? 'on' : ''}">${l}</div>`).join(''); };
  C.forEach((c, k) => { const b = el('button', null, esc(c[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = `<b>${c[0]}</b> → ${L[c[1]]}<br>${c[2]}`; }; btns.appendChild(b); });
  draw(null); res.textContent = '사고 카드를 눌러 어느 층이 무너졌는지 보세요. 아래로 갈수록 사람과 회사가 끼어들고 공격이 쉬워집니다.';
};

/* 10장: 모스카 계산기 */
W.mosca = (box) => {
  const pre = [['쇼핑 기록', 1], ['금융 거래', 7], ['의료 기록', 10], ['국가 기밀', 30]];
  const wrap = el('div', 'clsb'); box.appendChild(wrap);
  let set, res;
  res = sliders(box, [['x', 'x: 비밀로 지켜야 하는 기간', 0, 50, 1, 10, '년'], ['y', 'y: 전환에 걸리는 기간', 0, 15, 1, 5, '년'], ['z', 'z: CRQC가 나올 때까지', 1, 40, 1, 12, '년']], v => {
    set = v; if (!res) return;
    const gap = v.x + v.y - v.z;
    res.innerHTML = `x + y = ${v.x + v.y}년, z = ${v.z}년 → ${gap > 0 ? `<span class="pos big">이미 ${gap}년 늦음</span><br>지금 오가는 암호문을 누가 저장해 두면, 비밀 유지 기간이 끝나기 전에 풀릴 수 있습니다.` : `<span class="neg big">여유 ${-gap}년</span><br>그래도 z는 아무도 모릅니다. 내가 줄일 수 있는 것은 x와 y입니다.`}`;
  });
  pre.forEach(([l, x]) => { const b = el('button', null, `${l}(x=${x}년)`); b.type = 'button'; b.onclick = () => { const i = $$('input', box)[0]; i.value = x; i.dispatchEvent(new Event('input')); }; wrap.appendChild(b); });
  $$('input', box)[0].dispatchEvent(new Event('input'));
};

/* 13장: 베커 계산서 */
W.becker = (box) => {
  sliders(box, [['pi', 'π 성공 확률', 0.1, 100, 0.1, 10, '%'], ['g', 'g 성공 시 이득', 100, 100000, 100, 10000, '달러'], ['p', 'p 검거 확률', 0, 50, 0.5, 1, '%'], ['f', 'f 처벌(금전 환산)', 0, 1000000, 10000, 100000, '달러'], ['c', 'c 준비 비용', 0, 20000, 100, 500, '달러']], (v, res) => {
    const E = x => x.pi / 100 * x.g - x.p / 100 * x.f - x.c;
    const e0 = E(v);
    const sens = [['π 10% 낮춤', { ...v, pi: v.pi * .9 }], ['g 10% 낮춤', { ...v, g: v.g * .9 }], ['p 10% 높임', { ...v, p: v.p * 1.1 }], ['f 10% 높임', { ...v, f: v.f * 1.1 }], ['c 10% 높임', { ...v, c: v.c * 1.1 }]].map(([l, x]) => [l, e0 - E(x), '#3d63c9', '−' + nf(e0 - E(x)) + '달러']);
    res.innerHTML = `기대이익 = π·g − p·f − c = <span class="big ${e0 > 0 ? 'pos' : 'neg'}">${nf(e0)}달러</span> → ${e0 > 0 ? '주판봇 경보: 범죄자는 이 길을 고릅니다.' : '수지가 맞지 않아 이 길을 접습니다.'}` +
      '<h4 style="margin:12px 0 4px">민감도 — 어느 손잡이를 10% 돌릴 때 기대이익이 가장 많이 줄까?</h4>' + bars(sens);
  });
  box.appendChild(el('p', 'mute', '모의값입니다. 처벌 f를 두 배로 해도 p가 1%면 기대이익이 거의 줄지 않는 것을 확인해 보세요.'));
};

/* 14장: 증폭 고리 */
W.amp = (box) => {
  const nodes = ['기술 논문', '보도', '공포', '가격 하락', '사기 문자의 미끼', '피해', '규제 논의'];
  sliders(box, [['k', '한 바퀴 증폭 계수', 0.5, 1.5, 0.05, 1.1]], (v, res) => {
    const R = 110, cx = 150, cy = 130;
    let s = '<svg class="g" viewBox="0 0 560 270" role="img" aria-label="증폭 고리">';
    nodes.forEach((n, i) => { const a = -Math.PI / 2 + i / nodes.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += `<circle cx="${x}" cy="${y}" r="7" fill="#d6453d"/><text x="${x + (Math.cos(a) > 0 ? 10 : -10)}" y="${y + 4}" font-size="12" text-anchor="${Math.cos(a) > 0 ? 'start' : 'end'}">${n}</text>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e3a29d" stroke-dasharray="5 4"/>`;
    const r = [1, v.k, v.k ** 2, v.k ** 3];
    r.forEach((x, i) => { const h = Math.min(200, x * 60); s += `<rect x="${330 + i * 55}" y="${240 - h}" width="36" height="${h}" fill="${v.k > 1 ? '#d6453d' : '#1f8a5b'}"/><text x="${348 + i * 55}" y="258" font-size="11" text-anchor="middle">${i}바퀴</text>`; });
    res.innerHTML = s + '</svg>' + `세 바퀴 뒤 크기 ×${nf(v.k ** 3, 2)} — ${v.k > 1 ? '<span class="pos">번집니다.</span> 사실 확인·관문 강화·공식 마감이 계수를 1 아래로 끌어내리는 장치예요.' : '<span class="neg">잦아듭니다.</span>'}`;
  });
  box.appendChild(el('p', 'mute', '모의 그림입니다. 고리 전체의 증폭 계수를 잰 연구는 이 시리즈가 인용하지 않습니다.'));
};

/* 14장: 층별 지표 계기판 + 시나리오 */
W.gauges = (box, cfg) => {
  const grid = el('div', 'gg'); box.appendChild(grid);
  const btn = el('div', 'clsb'); box.appendChild(btn);
  const res = el('div', 'res'); box.appendChild(res);
  const draw = sc => {
    grid.innerHTML = cfg.layers.map(L => `<div class="ggl"><b>${esc(L.name)}</b>${L.items.map(it => `<div class="gi ${sc != null && it.s && it.s.includes(sc) ? 'on' : ''}"><span>${esc(it.t)}</span><em>${esc(it.v)}</em><small>${esc(it.d)} · <span class="badge g${(it.g || 'D')[0]}">${esc(it.g || '미확보')}</span></small></div>`).join('')}</div>`).join('');
  };
  cfg.sc.forEach((s, k) => { const b = el('button', null, esc(s[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = esc(s[1]); }; btn.appendChild(b); });
  draw(null); res.textContent = '시나리오 단추를 누르면 그 시나리오로 기울 때 먼저 움직이는 지표가 강조됩니다.';
};

/* 종장: 나의 열쇠 점검표 */
W.checklist = (box, cfg) => {
  const K = 'lk-checklist-v1';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  const list = el('div', 'chk col'); box.appendChild(list);
  const res = el('div', 'res'); box.appendChild(res);
  const go = () => { const n = cfg.items.filter((_, i) => st[i]).length; res.innerHTML = `${cfg.items.length}개 중 <span class="big">${n}개</span> '예'` + `<div class="bar"><i style="width:${n / cfg.items.length * 100}%"></i></div>` + (n < cfg.items.length ? '오늘 하나만 더 바꿔 보세요.' : '모두 했어요. 가족에게도 권해 보세요.'); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } };
  cfg.items.forEach((t, i) => { const lb = el('label', null, `<input type="checkbox" ${st[i] ? 'checked' : ''}> ${esc(t)}`); $('input', lb).onchange = e => { st[i] = e.target.checked; go(); }; list.appendChild(lb); });
  go();
  box.appendChild(el('p', 'mute', '결과는 이 브라우저에만 남고 어디로도 보내지 않습니다.'));
};

/* ---------- 퀴즈·복사·부팅 ---------- */
function boot() {
  $$('[data-w]').forEach(b => { const f = W[b.dataset.w]; if (!f) return; let cfg = {}; try { cfg = JSON.parse(b.dataset.c || '{}'); } catch (e) { } try { f(b, cfg); } catch (e) { b.innerHTML = '<p class="mute">이 실험은 이 브라우저에서 열리지 않았어요.</p>'; console.error(e); } });
  $$('.quiz').forEach(q => {
    const a = +q.dataset.a, bs = $$('button', q), ex = $('.ex', q);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (q.dataset.done) return; q.dataset.done = 1;
      b.classList.add(i === a ? 'ok' : 'no'); if (i !== a) bs[a].classList.add('ok');
      $('b', ex).textContent = i === a ? '맞아요. ' : '다시 보면 '; ex.hidden = false;
    }));
  });
  $$('.copy[data-t]').forEach(b => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.t).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = '복사됨'; setTimeout(() => b.textContent = '복사', 1500); }).catch(() => { b.textContent = '직접 선택해 복사하세요'; });
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

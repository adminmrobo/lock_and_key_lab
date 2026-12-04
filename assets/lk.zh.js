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
  if (!isFinite(s)) return '几乎无穷无尽';
  const Y = 31557600;
  if (s < 1) return '不到1秒';
  if (s < 60) return `${nf(s, 1)}秒`;
  if (s < 3600) return `${nf(s / 60, 1)}分钟`;
  if (s < 86400) return `${nf(s / 3600, 1)}小时`;
  if (s < Y) return `${nf(s / 86400, 1)}天`;
  const y = s / Y;
  if (y < 1e4) return `约${nf(y, 1)}年`;
  if (y < 1e8) return `约${nf(y / 1e4, 1)}万年`;
  if (y < 1e12) return `约${nf(y / 1e8, 1)}亿年`;
  return `约${sci(y)}年`;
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
  return `<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="柱状图">` + items.map(([lab, v, col, txt], i) => {
    const w = Math.max(2, tr(Math.abs(v)) / m * (W - 290));
    const y = 12 + i * (h + 12);
    return `<text x="6" y="${y + 17}" font-size="13" fill="#3b4450">${esc(String(lab).length > 12 ? String(lab).slice(0, 12) + "…" : lab)}<title>${esc(lab)}</title></text><rect x="150" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3d63c9'}"/><text x="${156 + w}" y="${y + 17}" font-size="12.5" fill="#1d2430">${txt != null ? esc(txt) : nf(v) + unit}</text>`;
  }).join('') + '</svg>';
}

/* ---------- 3D 산点도(캔버스, 끌어서 돌리기) ---------- */
function view3d(box, cfg) {
  const wrap = el('div', 'v3');
  const cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cfg.aria || '3D坐标图');
  wrap.appendChild(cv);
  const legend = el('div', 'v3l mute', '拖动可旋转。点击点会显示名称。' + (cfg.mock !== false ? ' · 坐标为说明用的模拟值。' : ''));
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
    if (best >= 0) { const p = st.pts[best]; info.innerHTML = `<b>${esc(p.l || '点')}</b> · ${esc(ax3(cfg.axes, p))}${p.n ? '<br>' + esc(p.n) : ''}`; }
  });
  const ax3 = (a, p) => `${a ? a[0] : 'x'} ${nf(p.x, 2)}, ${a ? a[1] : 'y'} ${nf(p.y, 2)}, ${a ? a[2] : 'z'} ${nf(p.z, 2)}`;
  const alt = el('details', 'v3t'); box.appendChild(alt);
  const fillAlt = () => { const named = st.pts.length > 60 ? [] : st.pts.filter(p => p.l); alt.innerHTML = `<summary>以表格查看点列表（${named.length || st.pts.length}个）</summary>` + (named.length ? `<table class="parts"><tr><th>点</th><th>${esc((cfg.axes||['x'])[0])}</th><th>${esc((cfg.axes||['','y'])[1])}</th><th>${esc((cfg.axes||['','','z'])[2])}</th><th>说明</th></tr>` + named.map(p => `<tr><td>${esc(p.l)}</td><td>${nf(p.x, 2)}</td><td>${nf(p.y, 2)}</td><td>${nf(p.z, 2)}</td><td>${esc(p.n || '')}</td></tr>`).join('') + '</table>' : '<p class="mute">这张图用无名的点展示形状。</p>') + (cfg.meshLabel ? `<p class="mute">${esc(cfg.meshLabel)}</p>` : ''); };
  fillAlt();
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(wrap);
  size(); draw();
  return { set(pts) { st.pts = pts; st.sel = -1; draw(); fillAlt(); }, draw, st };
}

const W = {};

/* 공통: 3D 산点도 */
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
        row.appendChild(el('div', 'ex', (right ? '<b>答对了。</b> ' : '<b>再看一下</b> ') + esc(it.why)));
        score.innerHTML = `已答${done}/${cfg.items.length}题，答对${ok}题。`;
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
  const sl = sliders(box, [['d', '移动基准日', 0, days, step, days, '', v => new Date(t0 + v * 864e5).toISOString().slice(0, 10)]], v => {
    const cur = t0 + v.d * 864e5;
    let s = `<svg class="g" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="年表">`;
    lanes.forEach((l, i) => { const y = 24 + i * lh; s += `<text x="6" y="${y + 5}" font-size="12.5" fill="#4a5562">${esc(l)}</text><line x1="120" x2="${Wd - 20}" y1="${y}" y2="${y}" stroke="#e3e8ee"/>`; });
    (cfg.ticks || []).forEach(tk => { const x = X(Date.parse(tk)); s += `<line x1="${x}" x2="${x}" y1="10" y2="${H - 22}" stroke="#eef1f5"/><text x="${x}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#7a8492">${tk.slice(2, cfg.tickLen || 10)}</text>`; });
    ev.forEach((e, k) => { const y = 24 + lanes.indexOf(e.lane) * lh, x = X(e.t0), on = e.t0 <= cur; s += `<circle cx="${x}" cy="${y}" r="${on ? 7 : 4}" fill="${on ? (e.c || '#3d63c9') : '#cfd6df'}"><title>${esc((e.dl || e.d) + ' ' + e.t)}</title></circle>`; });
    const xc = X(cur); s += `<line x1="${xc}" x2="${xc}" y1="8" y2="${H - 20}" stroke="#d6453d" stroke-dasharray="4 3"/>`;
    svgBox.innerHTML = s + '</svg>';
    const shown = ev.filter(e => e.t0 <= cur);
    list.innerHTML = shown.slice().reverse().map(e => `<div class="tle"><b>${esc(e.dl || e.d)}</b> <span class="lane">${esc(e.lane)}</span> ${esc(e.t)}${e.g ? ` <span class="badge g${e.g[0]}">${esc(e.g)}</span>` : ''}${e.n ? `<div class="mute">${esc(e.n)}</div>` : ''}</div>`).join('') || '<div class="mute">到这个日期为止还没有事件。</div>';
  });
  box.appendChild(list);
};

/* 0·11장: 2^n 크기 비교 */
W.pow2 = (box) => {
  const ref = [['世界人口（约82亿）', Math.log2(8.2e9)], ['宇宙年龄（秒，约4.4×10^17）', Math.log2(4.35e17)], ['宇宙原子数（约10^80）', 80 * Math.log2(10)], ['惯用标准 2^128', 128]];
  sliders(box, [['n', '指数 n（2的n次方）', 16, 1000, 1, 128]], (v, res) => {
    const d10 = v.n * Math.log10(2);
    res.innerHTML = `2<sup>${v.n}</sup> ≈ 10<sup>${nf(d10, 1)}</sup>（约${Math.floor(d10) + 1}位数）` +
      bars(ref.map(([l, b]) => [l, b, '#9aa3ad', `2^${nf(b, 1)}`]).concat([[`当前选择的 2^${v.n}`, v.n, '#d6453d', `2^${v.n}`]]), { max: 1000 }) +
      `<p class="mute">柱长表示指数(n)。柱子每长1，实际大小就翻一倍。2^1000比2^128大约10的${nf((1000 - 128) * Math.log10(2), 0)}次方倍。</p>`;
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
  [a, b].forEach((i, k) => { i.type = 'text'; i.className = 'txtin'; i.setAttribute('aria-label', `输入 ${k + 1}`); i.autocomplete = 'off'; });
  box.appendChild(el('p', 'mute', '请不要输入真实密码。计算只在本浏览器内进行，不会发送到任何地方。'));
  box.append(a, b);
  const res = el('div', 'res'); box.appendChild(res);
  const run = async () => {
    const [x, y] = await Promise.all([sha256hex(a.value), sha256hex(b.value)]);
    if (!x) { res.textContent = '此浏览器不支持哈希计算。'; return; }
    let diff = 0; for (let i = 0; i < 64; i++) { const d = parseInt(x[i], 16) ^ parseInt(y[i], 16); diff += (d & 1) + (d >> 1 & 1) + (d >> 2 & 1) + (d >> 3 & 1); }
    const mark = (h, o) => h.split('').map((ch, i) => ch === o[i] ? `<span>${ch}</span>` : `<span class="hd">${ch}</span>`).join('');
    res.innerHTML = `<div class="hx">${mark(x, y)}</div><div class="hx">${mark(y, x)}</div>256位中有<span class="big">${diff}位</span>不同（若随机，平均128位）。无论输入多长，输出总是64个字符。`;
  };
  a.addEventListener('input', run); b.addEventListener('input', run); run();
};

/* 1장: 솔트 전후 산点도 */
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
W.salt = (box) => {
  const pw = ['123456', 'password', '123456', 'qwerty', '123456', 'iloveyou', 'password', '123456', 'sunshine', 'qwerty', '123456', 'princess', 'password', 'dragon', '123456', 'monkey'];
  const users = pw.map((p, i) => ({ u: `会员${i + 1}`, p, s: (fnv('salt' + i) % 4096) }));
  const row = el('div', 'chk', '<label><input type="checkbox"> 开启加盐（每位会员不同的12位盐）</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area);
  const res = el('div', 'res'); box.appendChild(res);
  const colors = { '123456': '#d6453d', password: '#3d63c9', qwerty: '#1f8a5b', iloveyou: '#c98318', sunshine: '#7a5bd1', princess: '#e0679c', dragon: '#20a39e', monkey: '#6b7a8f' };
  const draw = on => {
    const W0 = 560, H0 = 300;
    const pts = users.map(x => { const h = fnv(on ? x.s + ':' + x.p : x.p); return { x: 30 + (h & 0xffff) / 65535 * (W0 - 60), y: 20 + (h >>> 16) / 65535 * (H0 - 40), c: colors[x.p], l: x.p }; });
    const uniq = new Set(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y))).size;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="哈希散点图">` + pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${p.c}" fill-opacity=".55"><title>${p.l}</title></circle>`).join('') + '</svg>';
    res.innerHTML = on ? `16位会员 → ${uniq}个点。相同的密码也全部分散了。事先做好的答案表失去作用，攻击者必须为每位会员单独计算。` : `16位会员却只有${uniq}个点。用“123456”的5个人重叠在同一个点上，破解一个，五个一起被破解。`;
  };
  $('input', row).addEventListener('change', e => draw(e.target.checked)); draw(false);
  box.appendChild(el('p', 'mute', '坐标轴是把哈希值前段分成两个数得到的坐标（比喻），哈希是说明用的简易函数。'));
};

/* 1장: 다 푸는 데 걸리는 시간 계산기 */
W.crack = (box, cfg) => {
  const sets = [['小写字母 26种', 26], ['小写+数字 36种', 36], ['大小写+数字 62种', 62], ['键盘字符 95种', 95]];
  const meth = [['MD5（快速哈希）', 219.5e9], ['SHA-256（快速哈希）', 27.7e9], ['bcrypt 成本 5', 304.8e3], ['bcrypt 成本 12', 304.8e3 / 128], ['Argon2id（2GiB，模型）', 15]];
  let ci = 1, mi = 0;
  const s1 = select(box, '字符种类', sets.map(s => s[0]), v => { ci = v; go(); });
  const s2 = select(box, '服务的存储方式', meth.map(m => m[0]), v => { mi = v; go(); }); s1.value = 1;
  let vals, res;
  const go = () => {
    const N = Math.pow(sets[ci][1], vals.L), rate = meth[mi][1] * vals.G, t = N / rate;
    res.innerHTML = `可能的密码数 ${sci(N)}个 · 每秒尝试${sci(rate)}次<br>试遍所有情况所需时间 <span class="big ${t > 3.15e9 ? 'neg' : 'pos'}">${dur(t)}</span>（平均为其一半）` +
      bars(meth.map(([l, r]) => [l, N / (r * vals.G), l === meth[mi][0] ? '#d6453d' : '#9aa3ad', dur(N / (r * vals.G))]), { log: true }) +
      '<p class="mute">这是以随机选择的密码为准的上限。人选的密码因泄露字典会被快得多地破解。Argon2id 的速度是随内存设置大幅变化的模型值。</p>';
  };
  res = sliders(box, [['L', '密码长度', 4, 20, 1, 8, '位'], ['G', 'GPU数量', 1, 1000, 1, 1, '台']], v => { vals = v; if (res) go(); });
  go();
};

/* 2장: 전화번호 해시 되돌리기 */
W.phonehash = (box) => {
  const m = [['SHA-256（无盐）', 27.7e9], ['bcrypt 成本 12', 304.8e3 / 128], ['混入密钥（胡椒）的哈希', 0]];
  let mi = 0, vals, res;
  select(box, '处理方式', m.map(x => x[0]), v => { mi = v; go(); });
  const go = () => {
    const N = vals.N * 1e6;
    if (m[mi][1] === 0) { res.innerHTML = `即使把${nf(N)}个候选全部哈希，也<span class="big neg">无法比对</span><br>因为不知道密钥就无法生成相同的哈希。但如果密钥一起泄露，就回到第一行。`; return; }
    const t = N / (m[mi][1] * vals.G);
    res.innerHTML = `候选${nf(N)}个 → 全部计算需要 <span class="big pos">${dur(t)}</span><br>${t < 86400 ? '一天之内就能完成。候选很少的值，仅靠哈希藏不住。' : '虽然需要时间，但技术越便宜，时间就越短。'}`;
  };
  res = sliders(box, [['N', '候选数（百万个）', 1, 1000, 1, 100, '百万'], ['G', 'GPU数量', 1, 100, 1, 1, '台']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '010后8位 = 100,000,000个。速度采用单张 RTX 5090 的 hashcat 实测值（SHA-256 约277亿次/秒）。'));
};

/* 2장: 차이니스 월 시뮬레이터 */
W.cwall = (box) => {
  const sets = [['银行冲突集', ['A银行', 'B银行', 'C银行']], ['通信冲突集', ['D通信', 'E通信', 'F通信']]];
  const seen = new Set();
  const grid = el('div', 'cw'); box.appendChild(grid);
  const res = el('div', 'res'); box.appendChild(res);
  const reset = el('button', 'copy', '从头开始'); reset.type = 'button'; reset.onclick = () => { seen.clear(); draw('员工小金开始工作了。随便打开一份资料吧。'); }; box.appendChild(reset);
  const allowed = co => { const set = sets.find(s => s[1].includes(co))[1]; const viewed = set.filter(c => seen.has(c)); return viewed.length === 0 || viewed.includes(co); };
  function draw(msg) {
    grid.innerHTML = '';
    sets.forEach(([name, cos]) => {
      const col = el('div', 'cwc', `<b>${name}</b>`);
      cos.forEach(co => {
        const ok = allowed(co), b = el('button', ok ? (seen.has(co) ? 'seen' : '') : 'deny', `${co} 资料 ${seen.has(co) ? '（已查看）' : ok ? '' : '（已拦截）'}`);
        b.type = 'button';
        b.onclick = () => { if (!allowed(co)) { draw(`<span class="pos">拒绝</span> — 已经看过同一冲突集中另一家公司的资料，所以不能打开${co}的资料。`); return; } seen.add(co); draw(`<span class="neg">允许</span> — 已打开${co}的资料。现在${name}中其他公司的资料将被关闭。`); };
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
    res.innerHTML = msg;
  }
  draw('员工小金开始工作了。随便打开一份资料吧。');
  box.appendChild(el('p', 'mute', '模拟数据。规则随“至今看过的内容”而改变，是这个模型的核心（Brewer·Nash 1989）。'));
};

/* 2장: 3D 사람 상자 */
W.peoplebox = (box) => {
  const v3 = view3d(box, { axes: ['年龄段(10)', '省市(17)', '性别(2)'], range: [[0, 9], [0, 16], [0, 1]], aria: '模拟人口3D盒子' });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sliders(box, [['N', '模拟人口数', 100, 3000, 100, 600, '人']], (v, res) => {
    seed = 7;
    const cells = new Map(), pts = [];
    for (let i = 0; i < v.N; i++) { const a = Math.min(9, Math.floor(-Math.log(1 - rnd() * 0.99) * 3)), r = Math.floor(Math.pow(rnd(), 1.8) * 17), s = rnd() < .5 ? 0 : 1; const k = a + ',' + r + ',' + s; cells.set(k, (cells.get(k) || 0) + 1); pts.push([a, r, s, k]); }
    let solo = 0;
    const P = pts.map(([a, r, s, k]) => { const one = cells.get(k) === 1; if (one) solo++; return { x: a + (rnd() - .5) * .6, y: r + (rnd() - .5) * .6, z: s + (rnd() - .5) * .3, c: one ? '#d6453d' : '#9aa3ad', r: one ? 4 : 2.2, l: one ? '独占的盒子' : '' }; });
    v3.set(P);
    res.innerHTML = `340个盒子里有${nf(v.N)}人 → 独占一个盒子的人 <span class="big pos">${nf(solo)}人（${nf(solo / v.N * 100, 1)}%）</span><br>红点是仅凭这三项信息就能锁定的人。再加一个属性，盒子数按乘法增加，红点会急剧增多。`;
  });
};

/* 3장: 30초 장난감 OTP */
W.otp = (box) => {
  const res = el('div', 'res'); box.appendChild(res);
  let key = 734921;
  sliders(box, [['k', '手机和服务器共享的密钥', 100000, 999999, 1, key]], v => { key = v.k; tick(); });
  function tick() {
    const now = Math.floor(Date.now() / 1000), slot = Math.floor(now / 30), left = 30 - now % 30;
    const code = Number((BigInt(key) * BigInt(slot)) % 1000000n).toString().padStart(6, '0');
    res.innerHTML = `时间段编号 = 当前秒数 ÷ 30 的商 = <b>${slot.toLocaleString()}</b><br>玩具代码 = (密钥 × 时间段编号) mod 1,000,000 = <span class="big">${code}</span> · ${left}秒后变化` +
      `<div class="bar"><i style="width:${left / 30 * 100}%"></i></div>`;
  }
  tick(); setInterval(tick, 1000);
  box.appendChild(el('p', 'mute', '真正的 TOTP 用的不是乘法，而是 HMAC（放入密钥的哈希）（RFC 6238）。这只是原理相同的玩具。'));
};

/* 3장: 쿠키 수人 타임라인 */
W.cookie = (box) => {
  sliders(box, [['S', '会话保持时间', 1, 720, 1, 168, '小时'], ['R', '重新认证周期（0=无）', 0, 168, 1, 0, '小时'], ['T', 'Cookie 被盗的时间点', 0, 720, 1, 24, '小时后']], (v, res) => {
    const end = v.R > 0 ? Math.min(v.S, (Math.floor(v.T / v.R) + 1) * v.R) : v.S;
    const win = Math.max(0, end - v.T);
    const Wd = 560, sc = x => 20 + x / 720 * (Wd - 40);
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 80" role="img" aria-label="Cookie 寿命条"><rect x="${sc(0)}" y="18" width="${sc(v.S) - sc(0)}" height="20" fill="#cfe0ff"/><rect x="${sc(v.T)}" y="18" width="${Math.max(0, sc(v.T + win) - sc(v.T))}" height="20" fill="#d6453d"/><line x1="${sc(v.T)}" x2="${sc(v.T)}" y1="10" y2="46" stroke="#2b2b33"/><text x="${sc(0)}" y="62" font-size="12">登录</text><text x="${Math.min(sc(v.T), Wd - 80)}" y="62" font-size="12" fill="#d6453d">被盗</text><text x="${Math.min(sc(v.S), Wd - 60)}" y="76" font-size="12">会话过期</text></svg>` +
      (v.T >= v.S ? '被盗时会话已经结束。<span class="neg big">可用时间 0</span>' : `攻击者无需密码·OTP就能冒充“我”的时间 <span class="big pos">${nf(win, 0)}小时</span>`) +
      '<p class="mute">缩短会话、在重要操作前再次确认，被盗 Cookie 的价值就会下降。本文不涉及攻击手法。</p>';
  });
};

/* 4장: 몇 비트 계산기 */
W.bits = (box) => {
  const A = [['出生年份（约80种）', 80], ['生日（月·日，365种）', 365], ['性别（2种）', 2], ['市·郡·区（约250个）', 250], ['职业类别（约20种，分布不均）', 12], ['毕业学校（约2,000所，分布不均）', 600], ['常去的街区咖啡馆', 50]];
  const box2 = el('div', 'chk'); box.appendChild(box2);
  const res = el('div', 'res'); box.appendChild(res);
  const on = new Set([0, 2, 3]);
  A.forEach(([l], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; box2.appendChild(lb); });
  const go = () => {
    const POP = 51.7e6, need = Math.log2(POP);
    let b = 0; on.forEach(i => b += Math.log2(A[i][1]));
    const left = POP / Math.pow(2, b);
    res.innerHTML = `已收集信息 <span class="big">${nf(b, 1)}位</span> / 所需信息约${nf(need, 1)}位<br>剩余候选 ${left < 1 ? '<span class="pos big">1人以下——已锁定</span>' : `约 <b>${nf(left, 0)}</b>人`}` +
      bars([['韩国人口', POP, '#9aa3ad', '5,170万人'], ['剩余候选', Math.max(1, left), left < 1 ? '#d6453d' : '#3d63c9', left < 1 ? '1人' : nf(left, 0) + '人']], { log: true });
  };
  go();
  box.appendChild(el('p', 'mute', '这是假设各属性相互独立且分布均匀的近似。输入内容不会被保存。'));
};

/* 4장: 베이지안 위험 点수 */
W.bayes = (box) => {
  const clues = [['首次出现的设备', 0.2], ['海外IP', 0.1], ['凌晨3点登录', 0.4], ['异于平时的大额转账', 0.25], ['平时常用的设备·位置', 3]];
  let res;
  const on = new Set([0]);
  const chk = el('div', 'chk'); box.appendChild(chk);
  clues.forEach(([l, lr], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}（似然比 ×${lr}）`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; chk.appendChild(lb); });
  let vals;
  const go = () => {
    let odds = vals.p / (100 - vals.p); on.forEach(i => odds *= clues[i][1]);
    const post = odds / (1 + odds) * 100;
    res.innerHTML = `这次登录是本人的概率 <span class="big ${post < 50 ? 'pos' : 'neg'}">${nf(post, 1)}%</span> → ${post < 20 ? '要求追加确认（重新认证·电话确认）' : post < 60 ? '发送提醒并观察' : '直接通过'}` +
      bars([['先验概率', vals.p, '#9aa3ad', nf(vals.p, 1) + '%'], ['后验概率', post, post < 50 ? '#d6453d' : '#1f8a5b', nf(post, 1) + '%']], { max: 100 });
  };
  res = sliders(box, [['p', '看线索前是本人的概率（先验）', 50, 99.9, 0.1, 99, '%']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '似然比为模拟值。实际的异常交易检测会同时使用数百条线索。'));
};

/* 4장: 3D 속성 공간 */
W.attr3d = (box) => {
  const v3 = view3d(box, { axes: ['出生年份', '地区代码', '职业代码'], range: [[1950, 2010], [0, 250], [0, 20]], aria: '模拟人口点云' });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < 4000; i++) P.push([1950 + Math.floor(rnd() * 60), Math.floor(Math.pow(rnd(), 1.5) * 250), Math.floor(Math.pow(rnd(), 1.3) * 20)]);
  P.push([1982, 131, 7]);
  sliders(box, [['y', '出生年份范围（±年）', 0, 30, 1, 30, '年'], ['r', '地区范围（±代码）', 0, 125, 1, 125], ['j', '职业范围（±代码）', 0, 10, 1, 10]], (v, res) => {
    const T = [1982, 131, 7];
    const inn = p => Math.abs(p[0] - T[0]) <= v.y && Math.abs(p[1] - T[1]) <= v.r && Math.abs(p[2] - T[2]) <= v.j;
    let n = 0; const pts = P.map((p, i) => { const k = inn(p); if (k) n++; return { x: p[0], y: p[1], z: p[2], c: i === P.length - 1 ? '#d6453d' : k ? '#3d63c9' : '#dde2e8', r: i === P.length - 1 ? 6 : 2, l: i === P.length - 1 ? '要找的人' : '' }; });
    v3.set(pts);
    res.innerHTML = `条件盒子内剩下的人 <span class="big ${n <= 1 ? 'pos' : ''}">${nf(n, 0)}人</span>${n <= 1 ? ' ——只剩一个人了。' : ''}`;
  });
};

/* 5장: 비트 수와 소수 */
W.primes = (box) => {
  sliders(box, [['b', '数的大小（位）', 64, 4096, 64, 1024, '位']], (v, res) => {
    const ln = v.b * Math.LN2, d = (v.b - 1) * Math.log10(2) - Math.log10(ln) + Math.log10(1);
    res.innerHTML = `在这个大小中任选一个数是素数的概率 ≈ 1/${nf(ln, 0)}（只选奇数则为1/${nf(ln / 2, 0)}）<br>这个大小的素数个数 ≈ <span class="big">10<sup>${nf(d, 0)}</sup>个</span> · 是宇宙原子数10<sup>80</sup>的10<sup>${nf(d - 80, 0)}</sup>倍`;
  });
};
/* 5장: 울람 나선 */
W.ulam = (box) => {
  const cv = el('canvas'); cv.className = 'ulam'; box.appendChild(cv);
  sliders(box, [['n', '一边的大小', 41, 301, 20, 161, '']], (v, res) => {
    const n = v.n, N = n * n, sieve = new Uint8Array(N + 2).fill(1); sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = 0;
    const px = Math.max(1, Math.floor(480 / n)); cv.width = cv.height = n * px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#7a5bd1';
    let x = (n - 1) >> 1, y = x, dx = 1, dy = 0, len = 1, k = 1, cnt = 0;
    outer: while (true) { for (let r = 0; r < 2; r++) { for (let s = 0; s < len; s++) { if (k > N) break outer; if (sieve[k]) { c.fillRect(x * px, y * px, px, px); cnt++; } x += dx; y += dy; k++; } [dx, dy] = [-dy, dx]; } len++; }
    res.innerHTML = `1到${nf(N)}中有素数${nf(cnt)}个（${nf(cnt / N * 100, 1)}%）· 素数定理预测${nf(N / Math.log(N), 0)}个`;
  });
};
/* 5장: 나쁜 난수와 겹침 */
W.birthday = (box) => {
  sliders(box, [['P', '可选素数的个数（10的指数）', 2, 300, 1, 150, '', v => '10^' + v], ['M', '生成密钥的设备数（10的指数）', 1, 9, 0.1, 6, '', v => '10^' + v]], (v, res) => {
    const lx = 2 * v.M * Math.LN10 - Math.log(2) - v.P * Math.LN10; // ln(M^2/2P)
    const x = Math.exp(lx), p = x > 50 ? 1 : 1 - Math.exp(-x);
    res.innerHTML = `两台设备选中同一素数的概率 ≈ <span class="big ${p > 0.01 ? 'pos' : 'neg'}">${p < 1e-6 ? '10^' + nf(lx / Math.LN10, 0) + ' 级别（几乎为0）' : nf(p * 100, 2) + '%'}</span><br>${p > 0.01 ? '随机数不足时，候选数量骤减，碰撞就成了现实（2012年的案例）。' : '如果是好的随机数，几乎不会发生碰撞。'}`;
  });
  box.appendChild(el('p', 'mute', '生日问题近似 1−e^(−M²/2P)。刚开机时随机数不足的设备，相当于P变小了。'));
};
/* 5장: 공유 소수 최대공约수(장난감 수) */
W.gcd = (box) => {
  const pr = [101, 103, 107, 109, 113, 127, 131, 137];
  let a, b;
  const res = el('div', 'res'); const bt = el('button', 'copy', '新生成两把密钥（共用一个素数）'); bt.type = 'button'; box.append(bt, res);
  const g = (x, y, s) => { while (y) { s.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } return x; };
  bt.onclick = () => { const sh = pr[Math.floor(Math.random() * pr.length)]; let p = sh, q = sh; while (p === sh) p = pr[Math.floor(Math.random() * pr.length)]; while (q === sh || q === p) q = pr[Math.floor(Math.random() * pr.length)]; a = sh * p; b = sh * q; const s = []; const d = g(a, b, s); res.innerHTML = `公钥 n₁ = <b>${a}</b>，n₂ = <b>${b}</b><br>辗转相除法：${s.join(' → ')}<br>最大公约数 = <span class="big pos">${d}</span> → n₁ = ${d} × ${a / d}，n₂ = ${d} × ${b / d}。两把密钥一下子都被破解了。`; };
  bt.onclick();
  box.appendChild(el('p', 'mute', '只用三位数的玩具数字，不使用真实密钥。'));
};

/* 6장: 시저 암호와 빈도 */
W.caesar = (box) => {
  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, .15, .77, 4.0, 2.4, 6.7, 7.5, 1.9, .095, 6.0, 6.3, 9.1, 2.8, .98, 2.4, .15, 2.0, .074];
  const ta = el('textarea', 'txtin'); ta.rows = 3; ta.value = cfgText; box.appendChild(ta);
  const out = el('div', 'hx'); const fq = el('div');
  let sh = 3;
  sliders(box, [['s', '移位数（密钥）', 0, 25, 1, 3]], v => { sh = v.s; go(); });
  box.append(out, fq);
  function go() {
    const t = ta.value.toLowerCase().replace(/[^a-z ]/g, '');
    const c = t.replace(/[a-z]/g, ch => String.fromCharCode((ch.charCodeAt(0) - 97 + sh) % 26 + 97));
    out.textContent = c.toUpperCase();
    const cnt = new Array(26).fill(0); let tot = 0; for (const ch of c) if (ch >= 'a' && ch <= 'z') { cnt[ch.charCodeAt(0) - 97]++; tot++; }
    const W0 = 560, H0 = 150, bw = (W0 - 20) / 26;
    let s = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="字母频率">`;
    for (let i = 0; i < 26; i++) { const e = EN[i] / 13 * 100, o = tot ? cnt[i] / tot * 100 / 13 * 100 : 0; s += `<rect x="${10 + i * bw}" y="${120 - e}" width="${bw * .45}" height="${e}" fill="#c9d1db"/><rect x="${10 + i * bw + bw * .45}" y="${120 - o}" width="${bw * .45}" height="${o}" fill="#d6453d"/><text x="${10 + i * bw + bw / 2}" y="138" font-size="10" text-anchor="middle">${String.fromCharCode(65 + i)}</text>`; }
    fq.innerHTML = s + '</svg><p class="mute">灰色：英语标准频率 · 红色：密文频率。看红色柱的图案向左移几位能与灰色重合，就能找出密钥。</p>';
  }
  ta.addEventListener('input', go); go();
};
const cfgText = 'meet me at the old library after the evening lecture and bring the second notebook';

/* 6장: 색 섞기 디피·헬먼 */
W.dh = (box) => {
  const mix = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const css = c => `rgb(${c.map(Math.round).join(',')})`;
  sliders(box, [['a', '爱丽丝的秘密颜色', 0, 359, 1, 20, '°'], ['b', '鲍勃的秘密颜色', 0, 359, 1, 200, '°'], ['x', '小数字：爱丽丝的秘密 a', 2, 20, 1, 6], ['y', '小数字：鲍勃的秘密 b', 2, 20, 1, 15]], (v, res) => {
    const pub = [235, 200, 60], A = mix(pub, hue(v.a)), B = mix(pub, hue(v.b)), KA = mix(B, hue(v.a)), KB = mix(A, hue(v.b));
    const sw = (c, t) => `<div class="sw"><i style="background:${css(c)}"></i>${t}</div>`;
    const p = 23, g = 5, mp = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = r * b % p; return r; };
    const ga = mp(g, v.x), gb = mp(g, v.y);
    res.innerHTML = `<div class="sws">${sw(pub, '公开颜色（所有人可见）')}${sw(A, '爱丽丝发送的颜色')}${sw(B, '鲍勃发送的颜色')}${sw(KA, '爱丽丝生成的秘密颜色')}${sw(KB, '鲍勃生成的秘密颜色')}</div>` +
      `<p>窃听者只能看到公开颜色和两人发送的颜色。两人最终的颜色相同。</p>` +
      `<p><b>用数字做同样的事</b>（p=23，g=5）：爱丽丝公开 5<sup>${v.x}</sup> mod 23 = <b>${ga}</b>，鲍勃公开 5<sup>${v.y}</sup> mod 23 = <b>${gb}</b>。爱丽丝算 ${gb}<sup>${v.x}</sup> mod 23 = <b>${mp(gb, v.x)}</b>，鲍勃算 ${ga}<sup>${v.y}</sup> mod 23 = <b>${mp(ga, v.y)}</b> → 相同的秘密数。</p>`;
  });
  box.appendChild(el('p', 'mute', '颜料比喻的局限：真正的安全性并非来自“颜色难以分离”，而是来自求离散对数很难这一计算问题。'));
};

/* 6장: 작은 수 RSA */
W.rsa = (box) => {
  const p = 61, q = 53, n = p * q, phi = (p - 1) * (q - 1), e = 17, d = 2753;
  const mp = (b, x, m) => { let r = 1n, B = BigInt(b) % BigInt(m), X = BigInt(x); const M = BigInt(m); while (X > 0n) { if (X & 1n) r = r * B % M; B = B * B % M; X >>= 1n; } return Number(r); };
  sliders(box, [['m', '要发送的消息（数字）', 2, 3000, 1, 65]], (v, res) => {
    const c = mp(v.m, e, n), back = mp(c, d, n);
    res.innerHTML = `<table class="parts"><tr><th>步骤</th><th>计算</th><th>结果</th></tr><tr><td>生成密钥</td><td>p=61, q=53 → n=p×q, φ=(p−1)(q−1)=${phi}</td><td>公钥 (n=${n}, e=${e}) · 私钥 d=${d}</td></tr><tr><td>上锁（任何人）</td><td>c = ${v.m}<sup>17</sup> mod ${n}</td><td><b>${c}</b></td></tr><tr><td>开锁（仅私钥持有者）</td><td>m = ${c}<sup>2753</sup> mod ${n}</td><td><b class="neg">${back}</b></td></tr></table>` +
      `攻击者必须把 n=${n} 分解为 61×53 才能知道 d。这个大小马上就能分解，但超过600位的 n 目前还没有已知的分解方法（第7章）。`;
  });
};

/* 6장: 일회용 패드 재사용 */
W.otpad = (box) => {
  const m1 = 'ATTACK AT DAWN', m2 = 'RETREAT AT TEN';
  const pad = Array.from({ length: 14 }, (_, i) => (fnv('pad' + i) % 256));
  const hx = a => a.map(x => x.toString(16).padStart(2, '0')).join(' ');
  const b = s => Array.from(s).map(c => c.charCodeAt(0));
  const c1 = b(m1).map((x, i) => x ^ pad[i]), c2 = b(m2).map((x, i) => x ^ pad[i]), x12 = c1.map((x, i) => x ^ c2[i]), mm = b(m1).map((x, i) => x ^ b(m2)[i]);
  box.insertAdjacentHTML('beforeend', `<table class="parts"><tr><td>密文 1</td><td class="hx">${hx(c1)}</td></tr><tr><td>密文 2</td><td class="hx">${hx(c2)}</td></tr><tr><td>密文1 XOR 密文2</td><td class="hx">${hx(x12)}</td></tr><tr><td>明文1 XOR 明文2</td><td class="hx">${hx(mm)}</td></tr></table><p>下面两行完全相同。同一个密码本用两次，密码本就被抵消，只剩下两段明文的关系，猜出一方就能解开另一方。维诺那计划正是利用了这个漏洞。</p>`);
};

/* 7장: 유한체 위 타원곡선 点 덧셈 */
W.ecc = (box) => {
  const p = 97, A = 2, B = 3, pts = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x * x * x + A * x + B)) % p === 0) pts.push([x, y]);
  const mod = (a) => ((a % p) + p) % p, inv = a => { let r = 1, b = mod(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
  const add = (P, Q) => { if (!P) return Q; if (!Q) return P; if (P[0] === Q[0] && mod(P[1] + Q[1]) === 0) return null; const l = P[0] === Q[0] ? mod((3 * P[0] * P[0] + A) * inv(2 * P[1])) : mod((Q[1] - P[1]) * inv(Q[0] - P[0])); const x = mod(l * l - P[0] - Q[0]); return [x, mod(l * (P[0] - x) - P[1])]; };
  const area = el('div'); box.appendChild(area);
  let G = pts[3];
  sliders(box, [['k', '点 G 加几次（k）', 1, 40, 1, 7]], (v, res) => {
    let Q = null; const path = []; for (let i = 0; i < v.k; i++) { Q = add(Q, G); path.push(Q); }
    const W0 = 420, s = W0 / p;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${W0}" style="max-width:420px" role="img" aria-label="有限域上的椭圆曲线点">` + pts.map(([x, y]) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="2.3" fill="#9aa3ad"/>`).join('') +
      path.filter(Boolean).map(([x, y], i) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="${i === path.length - 1 ? 6 : 3.4}" fill="${i === path.length - 1 ? '#d6453d' : '#f0a59f'}"/>`).join('') + `<circle cx="${G[0] * s + 2}" cy="${W0 - G[1] * s - 2}" r="6" fill="none" stroke="#3d63c9" stroke-width="2"/></svg>`;
    res.innerHTML = `曲线 y² = x³ + 2x + 3 (mod 97) 上的${pts.length}个点。G = (${G[0]}, ${G[1]}) 加${v.k}次得到的点 Q = ${Q ? `(${Q[0]}, ${Q[1]})` : '无穷远点'}<br>看看点是如何四处跳动的。只看 Q 反推 k，就是“椭圆曲线离散对数”问题。`;
  });
};

/* 7장: 좋은 기저와 나쁜 기저 */
W.lattice = (box) => {
  const good = [[1, 0], [0, 1]], bad = [[7, 5], [11, 8]]; // det = 1，同一个格
  let useBad = false;
  const row = el('div', 'chk', '<label><input type="checkbox"> 换成坏的基向量（公钥）</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area); const res = el('div', 'res'); box.appendChild(res);
  let tgt = [3.38, 2.71];
  const draw = () => {
    const Bs = useBad ? bad : good, det = Bs[0][0] * Bs[1][1] - Bs[0][1] * Bs[1][0];
    const ix = [Bs[1][1] / det, -Bs[1][0] / det], iy = [-Bs[0][1] / det, Bs[0][0] / det];
    const c0 = Math.round(tgt[0] * ix[0] + tgt[1] * iy[0]), c1 = Math.round(tgt[0] * ix[1] + tgt[1] * iy[1]);
    const found = [c0 * Bs[0][0] + c1 * Bs[1][0], c0 * Bs[0][1] + c1 * Bs[1][1]], truth = [Math.round(tgt[0]), Math.round(tgt[1])];
    const S = 40, O = [40, 280], P = (x, y) => [O[0] + x * S, O[1] - y * S];
    let s = '<svg class="g" viewBox="0 0 420 320" style="max-width:520px" role="img" aria-label="二维格">';
    for (let x = -1; x <= 9; x++) for (let y = -1; y <= 7; y++) { const [a, b] = P(x, y); s += `<circle cx="${a}" cy="${b}" r="3" fill="#9aa3ad"/>`; }
    Bs.forEach((v, i) => { const [a, b] = P(v[0], v[1]); s += `<line x1="${O[0]}" y1="${O[1]}" x2="${a}" y2="${b}" stroke="${i ? '#1f8a5b' : '#3d63c9'}" stroke-width="3"/>`; });
    const [tx, ty] = P(...tgt), [fx, fy] = P(...found); s += `<circle cx="${tx}" cy="${ty}" r="6" fill="#c98318"/><circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#d6453d" stroke-width="3"/>`;
    area.innerHTML = s + '</svg>';
    const ok = found[0] === truth[0] && found[1] === truth[1];
    res.innerHTML = `离橙色点（目标）最近的格点是 (${truth})。用当前基向量取整找到的点是 (${found}) → ${ok ? '<span class="neg">正确</span>' : '<span class="pos">错误——错误的点</span>'}<br>${useBad ? '同一个格，用又长又斜的基向量就会得到错误的点。二维尚且如此，到了数百维就几乎不可能找到。' : '用规整的基向量（私钥），只需四舍五入就能得到正确答案。'}`;
  };
  $('input', row).onchange = e => { useBad = e.target.checked; draw(); };
  area.addEventListener('click', e => { const r = area.firstChild.getBoundingClientRect(); const sx = 420 / r.width; tgt = [((e.clientX - r.left) * sx - 40) / 40, (280 - (e.clientY - r.top) * sx) / 40]; draw(); });
  draw();
  box.appendChild(el('p', 'mute', '点击图片可移动目标点。两组基向量生成同一个格（行列式为1）。'));
};

/* 8장: 해시 사슬 놀이터 */
W.chain = (box) => {
  const txt = ['初始区块：茉雅 → 西娅 3币', 'Haru → 博士 1币', '西娅 → 算盘宝 2币', '博士 → 茉雅 5币', '果蝇 → Haru 1币'];
  const rows = [], orig = [];
  const wrap = el('div', 'chain'); box.appendChild(wrap);
  txt.forEach((t, i) => { const r = el('div', 'blk', `<b>区块 ${i}</b><input class="txtin" type="text" value="${esc(t)}" aria-label="区块 ${i} 内容"><div class="ph"></div><div class="mh"></div>`); wrap.appendChild(r); rows.push(r); });
  const res = el('div', 'res'); box.appendChild(res);
  const go = async (init) => {
    let prev = '0'.repeat(16), broken = -1;
    for (let i = 0; i < rows.length; i++) {
      const v = $('input', rows[i]).value, h = (await sha256hex(prev + '|' + v) || fnv(prev + v).toString(16)).slice(0, 16);
      if (init) orig[i] = { prev, h };
      const okPrev = prev === orig[i].prev;
      if (!okPrev && broken < 0) broken = i;
      $('.ph', rows[i]).innerHTML = `前一区块指纹：<code>${prev}</code>`; $('.mh', rows[i]).innerHTML = `我的指纹：<code>${h}</code>`;
      rows[i].classList.toggle('bad', h !== orig[i].h);
      prev = h;
    }
    res.innerHTML = rows.some(r => r.classList.contains('bad')) ? '<span class="pos">篡改暴露了。</span>从被改的区块起，后面所有指纹都与账本记录的值不同。要隐瞒就得重新计算后面所有区块，而工作量证明让这个代价变得很高。' : '所有指纹都对得上。试着在任意区块改一个字。';
  };
  rows.forEach(r => $('input', r).addEventListener('input', () => go(false)));
  go(true);
};
/* 8장: 비슷한 입력의 해시가 흩어지는 3D */
W.avalanche3d = async (box, cfg) => {
  const ins = cfg.inputs || ['abc', 'abd', 'abe', 'abf', 'abg', 'abh', 'acc', 'bbc'];
  const pts = [];
  for (const s of ins) { const h = await sha256hex(s); if (!h) break; pts.push({ x: parseInt(h.slice(0, 2), 16), y: parseInt(h.slice(2, 4), 16), z: parseInt(h.slice(4, 6), 16), l: `"${s}"`, n: 'SHA-256 前段 ' + h.slice(0, 12) }); }
  view3d(box, { axes: ['哈希第1字节', '哈希第2字节', '哈希第3字节'], range: [[0, 255], [0, 255], [0, 255]], pts, mock: false, aria: '相似输入的哈希位置' });
  box.appendChild(el('p', 'mute', '输入只差一个字，点却散落在盒子各处。这是有意做成不连续的函数。'));
};
/* 8장: 주소 앞자리로 유형 알아보기 */
W.addr = (box) => {
  const T = [['1', 'P2PKH（旧式）', '只收款时隐藏 · 一旦转出即暴露'], ['3', 'P2SH（脚本）', '转出时暴露'], ['bc1q', 'P2WPKH（隔离见证）', '只收款时隐藏 · 一旦转出即暴露'], ['bc1p', 'P2TR（Taproot）', '一开始就暴露（地址中含公钥）']];
  const inp = el('input', 'txtin'); inp.placeholder = '只输入地址前4个字符（例：bc1q）'; inp.maxLength = 4; inp.setAttribute('aria-label', '地址前缀'); box.appendChild(inp);
  const res = el('div', 'res'); box.appendChild(res);
  const tb = '<table class="parts"><tr><th>前缀</th><th>类型</th><th>公钥暴露</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '<tr><td>（提案）</td><td>P2MR(BIP-360)</td><td>抗量子的新输出格式</td></tr></table>';
  const go = () => { const v = inp.value.trim().toLowerCase(); const m = T.slice().reverse().find(r => v.startsWith(r[0])); res.innerHTML = (v ? (m ? `<b>${m[1]}</b> — ${m[2]}` : '未知的前缀。') : '输入前缀即可显示类型。') + tb; };
  inp.addEventListener('input', go); go();
  box.appendChild(el('p', 'mute', '请不要输入完整地址。只读取前4个字符，不保存任何内容。'));
};

/* 9장: 서人 크기와 수수료 */
W.sigfee = (box) => {
  const S = [['Schnorr（64字节）', 64], ['ML-DSA-44（2,420字节）', 2420], ['SLH-DSA-128s（7,856字节）', 7856]];
  let si = 0, vals, res;
  select(box, '签名方式', S.map(s => s[0]), v => { si = v; go(); });
  const go = () => {
    const base = 120 + 40 * vals.i; const size = i => base + S[i][1] * vals.i;
    const per = i => Math.floor(vals.B * 1e6 / size(i));
    res.innerHTML = `每笔交易约${nf(size(si))}字节 → 每个区块 <span class="big">${nf(per(si))}笔</span>（相当于 Schnorr 的${nf(per(si) / per(0) * 100, 1)}%）<br>区块空间不变时，每笔手续费大约变为${nf(size(si) / size(0), 1)}倍（模型）。` +
      bars(S.map((s, i) => [s[0].split('(')[0], per(i), i === si ? '#d6453d' : '#9aa3ad', nf(per(i)) + '笔']));
  };
  res = sliders(box, [['i', '交易输入数（签名个数）', 1, 10, 1, 2, '个'], ['B', '区块空间', 1, 4, 0.5, 1, 'MB']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '签名大小采用标准文档值（BIP-340，FIPS 204·205），其余交易大小与手续费关系为简化模型。'));
};
/* 9장: 합의 기간과 양자 도래 */
W.consensus = (box) => {
  sliders(box, [['s', '开始达成共识', 2026, 2032, 1, 2027], ['c', '达成共识所需时间', 1, 8, 1, 3, '年'], ['m', '共识后实际迁移时间', 1, 10, 1, 7, '年'], ['q', '量子计算机（CRQC）到来年份', 2028, 2045, 1, 2035]], (v, res) => {
    const end = v.s + v.c + v.m, Wd = 560, x = y => 20 + (y - 2026) / 24 * (Wd - 40);
    const over = end > v.q;
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 90" role="img" aria-label="共识与量子年表"><rect x="${x(v.s)}" y="16" width="${x(v.s + v.c) - x(v.s)}" height="18" fill="#c98318"/><rect x="${x(v.s + v.c)}" y="16" width="${x(end) - x(v.s + v.c)}" height="18" fill="#3d63c9"/>${over ? `<rect x="${x(v.q)}" y="40" width="${x(Math.min(end, 2050)) - x(v.q)}" height="12" fill="#d6453d"/>` : ''}<line x1="${x(v.q)}" x2="${x(v.q)}" y1="8" y2="58" stroke="#d6453d" stroke-width="2"/><text x="${x(v.q) + 4}" y="70" font-size="12" fill="#d6453d">量子到来 ${v.q}</text><text x="${x(v.s)}" y="86" font-size="11">共识（橙）·迁移（蓝）</text></svg>` +
      (over ? `迁移完成（${end}年）比量子到来<span class="pos big">晚${end - v.q}年</span>。红色区间内未迁移的币处于危险中。` : `迁移比量子到来<span class="neg big">早${v.q - end}年</span>完成。`);
  });
  box.appendChild(el('p', 'mute', '“共识后约7年”是一篇分析文章的估计（B级）。用滑块试试其他假设。'));
};
/* 9장: 관문 계층 지도 */
W.layers = (box) => {
  const L = ['① 协议（共识·签名规则）', '② 钱包软件', '③ 多签·托管服务', '④ 交易所', '⑤ 银行账户·身份验证'];
  const C = [['Bybit 2025', 2, '多签服务开发者的电脑被感染，签名者看到的界面代码被篡改。数学没变，被攻破的是界面和人。'], ['脑钱包被盗', 1, '用人选的句子当密钥的钱包方式的弱点。密码问题（第1章）原样回来了。'], ['远程开户伪造', 4, '当同时伪造证件照片·面孔·信息的成本下降，入口处的身份验证就会动摇（第4章）。'], ['量子攻击（假设）', 0, '直接针对签名数学的第一层风险。目前尚未成为现实，应对方法是协议升级（第8·10章）。'], ['冒充交易所提币', 3, '冒充客服骗取提币授权的诈骗。交易所的确认流程就是关口。']];
  const area = el('div', 'lay'); box.appendChild(area);
  const btns = el('div', 'clsb'); box.appendChild(btns); const res = el('div', 'res'); box.appendChild(res);
  const draw = k => { area.innerHTML = L.map((l, i) => `<div class="${k != null && C[k][1] === i ? 'on' : ''}">${l}</div>`).join(''); };
  C.forEach((c, k) => { const b = el('button', null, esc(c[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = `<b>${c[0]}</b> → ${L[c[1]]}<br>${c[2]}`; }; btns.appendChild(b); });
  draw(null); res.textContent = '点击事故卡片，看看哪一层崩溃了。越往下，人和公司介入越多，攻击也越容易。';
};

/* 10장: 모스카 계산기 */
W.mosca = (box) => {
  const pre = [['购物记录', 1], ['金融交易', 7], ['医疗记录', 10], ['国家机密', 30]];
  const wrap = el('div', 'clsb'); box.appendChild(wrap);
  let set, res;
  res = sliders(box, [['x', 'x：需要保密的期限', 0, 50, 1, 10, '年'], ['y', 'y：迁移所需时间', 0, 15, 1, 5, '年'], ['z', 'z：距 CRQC 出现', 1, 40, 1, 12, '年']], v => {
    set = v; if (!res) return;
    const gap = v.x + v.y - v.z;
    res.innerHTML = `x + y = ${v.x + v.y}年，z = ${v.z}年 → ${gap > 0 ? `<span class="pos big">已经晚了 ${gap}年</span><br>如果有人把现在传输的密文存起来，可能在保密期结束前就被破解。` : `<span class="neg big">余量 ${-gap}年</span><br>但仍然没人知道z。我能缩短的是x和y。`}`;
  });
  pre.forEach(([l, x]) => { const b = el('button', null, `${l}（x=${x}年）`); b.type = 'button'; b.onclick = () => { const i = $$('input', box)[0]; i.value = x; i.dispatchEvent(new Event('input')); }; wrap.appendChild(b); });
  $$('input', box)[0].dispatchEvent(new Event('input'));
};

/* 13장: 베커 계산서 */
W.becker = (box) => {
  sliders(box, [['pi', 'π 成功概率', 0.1, 100, 0.1, 10, '%'], ['g', 'g 成功收益', 100, 100000, 100, 10000, '美元'], ['p', 'p 抓获概率', 0, 50, 0.5, 1, '%'], ['f', 'f 处罚（折算金额）', 0, 1000000, 10000, 100000, '美元'], ['c', 'c 准备成本', 0, 20000, 100, 500, '美元']], (v, res) => {
    const E = x => x.pi / 100 * x.g - x.p / 100 * x.f - x.c;
    const e0 = E(v);
    const sens = [['π 降低10%', { ...v, pi: v.pi * .9 }], ['g 降低10%', { ...v, g: v.g * .9 }], ['p 提高10%', { ...v, p: v.p * 1.1 }], ['f 提高10%', { ...v, f: v.f * 1.1 }], ['c 提高10%', { ...v, c: v.c * 1.1 }]].map(([l, x]) => [l, e0 - E(x), '#3d63c9', '−' + nf(e0 - E(x)) + '美元']);
    res.innerHTML = `期望收益 = π·g − p·f − c = <span class="big ${e0 > 0 ? 'pos' : 'neg'}">${nf(e0)}美元</span> → ${e0 > 0 ? '算盘宝警报：罪犯会选择这条路。' : '得不偿失，于是放弃这条路。'}` +
      '<h4 style="margin:12px 0 4px">敏感度 — 把哪个旋钮调10%，期望收益下降最多？</h4>' + bars(sens);
  });
  box.appendChild(el('p', 'mute', '均为模拟值。确认一下：即使把处罚 f 加倍，只要 p 是1%，期望收益几乎不会减少。'));
};

/* 14장: 증폭 고리 */
W.amp = (box) => {
  const nodes = ['技术论文', '报道', '恐慌', '价格下跌', '诈骗短信的诱饵', '受害', '监管讨论'];
  sliders(box, [['k', '每圈放大系数', 0.5, 1.5, 0.05, 1.1]], (v, res) => {
    const R = 110, cx = 150, cy = 130;
    let s = '<svg class="g" viewBox="0 0 560 270" role="img" aria-label="放大循环">';
    nodes.forEach((n, i) => { const a = -Math.PI / 2 + i / nodes.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += `<circle cx="${x}" cy="${y}" r="7" fill="#d6453d"/><text x="${x + (Math.cos(a) > 0 ? 10 : -10)}" y="${y + 4}" font-size="12" text-anchor="${Math.cos(a) > 0 ? 'start' : 'end'}">${n}</text>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e3a29d" stroke-dasharray="5 4"/>`;
    const r = [1, v.k, v.k ** 2, v.k ** 3];
    r.forEach((x, i) => { const h = Math.min(200, x * 60); s += `<rect x="${330 + i * 55}" y="${240 - h}" width="36" height="${h}" fill="${v.k > 1 ? '#d6453d' : '#1f8a5b'}"/><text x="${348 + i * 55}" y="258" font-size="11" text-anchor="middle">第${i}圈</text>`; });
    res.innerHTML = s + '</svg>' + `三圈后规模 ×${nf(v.k ** 3, 2)} — ${v.k > 1 ? '<span class="pos">扩散开来。</span> 事实核查、加强关口、官方截止是把系数压到1以下的装置。' : '<span class="neg">逐渐平息。</span>'}`;
  });
  box.appendChild(el('p', 'mute', '这是模拟图。本系列未引用测量整个循环放大系数的研究。'));
};

/* 14장: 층별 지표 계기판 + 시나리오 */
W.gauges = (box, cfg) => {
  const grid = el('div', 'gg'); box.appendChild(grid);
  const btn = el('div', 'clsb'); box.appendChild(btn);
  const res = el('div', 'res'); box.appendChild(res);
  const draw = sc => {
    grid.innerHTML = cfg.layers.map(L => `<div class="ggl"><b>${esc(L.name)}</b>${L.items.map(it => `<div class="gi ${sc != null && it.s && it.s.includes(sc) ? 'on' : ''}"><span>${esc(it.t)}</span><em>${esc(it.v)}</em><small>${esc(it.d)} · <span class="badge g${(it.g || 'D')[0]}">${esc(it.g || '未确保')}</span></small></div>`).join('')}</div>`).join('');
  };
  cfg.sc.forEach((s, k) => { const b = el('button', null, esc(s[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = esc(s[1]); }; btn.appendChild(b); });
  draw(null); res.textContent = '点击情景按钮，会突出显示倾向该情景时最先变动的指标。';
};

/* 종장: 나의 열쇠 点검표 */
W.checklist = (box, cfg) => {
  const K = 'lk-checklist-v1';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  const list = el('div', 'chk col'); box.appendChild(list);
  const res = el('div', 'res'); box.appendChild(res);
  const go = () => { const n = cfg.items.filter((_, i) => st[i]).length; res.innerHTML = `${cfg.items.length}项中 <span class="big">${n}项</span>“是”` + `<div class="bar"><i style="width:${n / cfg.items.length * 100}%"></i></div>` + (n < cfg.items.length ? '今天再改一项试试。' : '全部做到了。也推荐给家人吧。'); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } };
  cfg.items.forEach((t, i) => { const lb = el('label', null, `<input type="checkbox" ${st[i] ? 'checked' : ''}> ${esc(t)}`); $('input', lb).onchange = e => { st[i] = e.target.checked; go(); }; list.appendChild(lb); });
  go();
  box.appendChild(el('p', 'mute', '结果只保留在本浏览器中，不会发送到任何地方。'));
};

/* ---------- 퀴즈·복사·부팅 ---------- */
function boot() {
  $$('[data-w]').forEach(b => { const f = W[b.dataset.w]; if (!f) return; let cfg = {}; try { cfg = JSON.parse(b.dataset.c || '{}'); } catch (e) { } try { f(b, cfg); } catch (e) { b.innerHTML = '<p class="mute">此实验无法在本浏览器中打开。</p>'; console.error(e); } });
  $$('.quiz').forEach(q => {
    const a = +q.dataset.a, bs = $$('button', q), ex = $('.ex', q);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (q.dataset.done) return; q.dataset.done = 1;
      b.classList.add(i === a ? 'ok' : 'no'); if (i !== a) bs[a].classList.add('ok');
      $('b', ex).textContent = i === a ? '答对了。 ' : '再看一下 '; ex.hidden = false;
    }));
  });
  $$('.copy[data-t]').forEach(b => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.t).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = '已复制'; setTimeout(() => b.textContent = '复制', 1500); }).catch(() => { b.textContent = '请手动选择并复制'; });
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

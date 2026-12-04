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
  if (!isFinite(s)) return '事実上終わりなし';
  const Y = 31557600;
  if (s < 1) return '1秒未満';
  if (s < 60) return `${nf(s, 1)}秒`;
  if (s < 3600) return `${nf(s / 60, 1)}分`;
  if (s < 86400) return `${nf(s / 3600, 1)}時間`;
  if (s < Y) return `${nf(s / 86400, 1)}日`;
  const y = s / Y;
  if (y < 1e4) return `約${nf(y, 1)}年`;
  if (y < 1e8) return `約${nf(y / 1e4, 1)}万年`;
  if (y < 1e12) return `約${nf(y / 1e8, 1)}億年`;
  return `約${sci(y)}年`;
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
  return `<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="棒グラフ">` + items.map(([lab, v, col, txt], i) => {
    const w = Math.max(2, tr(Math.abs(v)) / m * (W - 290));
    const y = 12 + i * (h + 12);
    return `<text x="6" y="${y + 17}" font-size="13" fill="#3b4450">${esc(String(lab).length > 12 ? String(lab).slice(0, 12) + "…" : lab)}<title>${esc(lab)}</title></text><rect x="150" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3d63c9'}"/><text x="${156 + w}" y="${y + 17}" font-size="12.5" fill="#1d2430">${txt != null ? esc(txt) : nf(v) + unit}</text>`;
  }).join('') + '</svg>';
}

/* ---------- 3D 산点도(캔버스, 끌어서 돌리기) ---------- */
function view3d(box, cfg) {
  const wrap = el('div', 'v3');
  const cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cfg.aria || '3D座標図');
  wrap.appendChild(cv);
  const legend = el('div', 'v3l mute', 'ドラッグして回してみてください。点を押すと名前が出ます。' + (cfg.mock !== false ? ' ・座標は説明用の模擬値です。' : ''));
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
  const fillAlt = () => { const named = st.pts.length > 60 ? [] : st.pts.filter(p => p.l); alt.innerHTML = `<summary>点の一覧を表で見る（${named.length || st.pts.length}個）</summary>` + (named.length ? `<table class="parts"><tr><th>点</th><th>${esc((cfg.axes||['x'])[0])}</th><th>${esc((cfg.axes||['','y'])[1])}</th><th>${esc((cfg.axes||['','','z'])[2])}</th><th>説明</th></tr>` + named.map(p => `<tr><td>${esc(p.l)}</td><td>${nf(p.x, 2)}</td><td>${nf(p.y, 2)}</td><td>${nf(p.z, 2)}</td><td>${esc(p.n || '')}</td></tr>`).join('') + '</table>' : '<p class="mute">名前のない点で形を見せる図です。</p>') + (cfg.meshLabel ? `<p class="mute">${esc(cfg.meshLabel)}</p>` : ''); };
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
        row.appendChild(el('div', 'ex', (right ? '<b>正解です。</b> ' : '<b>見直すと</b> ') + esc(it.why)));
        score.innerHTML = `${done}/${cfg.items.length}問解いて、${ok}問正解しました。`;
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
  const sl = sliders(box, [['d', '基準日を動かす', 0, days, step, days, '', v => new Date(t0 + v * 864e5).toISOString().slice(0, 10)]], v => {
    const cur = t0 + v.d * 864e5;
    let s = `<svg class="g" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="年表">`;
    lanes.forEach((l, i) => { const y = 24 + i * lh; s += `<text x="6" y="${y + 5}" font-size="12.5" fill="#4a5562">${esc(l)}</text><line x1="120" x2="${Wd - 20}" y1="${y}" y2="${y}" stroke="#e3e8ee"/>`; });
    (cfg.ticks || []).forEach(tk => { const x = X(Date.parse(tk)); s += `<line x1="${x}" x2="${x}" y1="10" y2="${H - 22}" stroke="#eef1f5"/><text x="${x}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#7a8492">${tk.slice(2, cfg.tickLen || 10)}</text>`; });
    ev.forEach((e, k) => { const y = 24 + lanes.indexOf(e.lane) * lh, x = X(e.t0), on = e.t0 <= cur; s += `<circle cx="${x}" cy="${y}" r="${on ? 7 : 4}" fill="${on ? (e.c || '#3d63c9') : '#cfd6df'}"><title>${esc((e.dl || e.d) + ' ' + e.t)}</title></circle>`; });
    const xc = X(cur); s += `<line x1="${xc}" x2="${xc}" y1="8" y2="${H - 20}" stroke="#d6453d" stroke-dasharray="4 3"/>`;
    svgBox.innerHTML = s + '</svg>';
    const shown = ev.filter(e => e.t0 <= cur);
    list.innerHTML = shown.slice().reverse().map(e => `<div class="tle"><b>${esc(e.dl || e.d)}</b> <span class="lane">${esc(e.lane)}</span> ${esc(e.t)}${e.g ? ` <span class="badge g${e.g[0]}">${esc(e.g)}</span>` : ''}${e.n ? `<div class="mute">${esc(e.n)}</div>` : ''}</div>`).join('') || '<div class="mute">この日付までは出来事がありません。</div>';
  });
  box.appendChild(list);
};

/* 0·11장: 2^n 크기 비교 */
W.pow2 = (box) => {
  const ref = [['世界人口（約82億）', Math.log2(8.2e9)], ['宇宙の年齢（秒、約4.4×10^17）', Math.log2(4.35e17)], ['宇宙の原子の数（約10^80）', 80 * Math.log2(10)], ['慣用の基準 2^128', 128]];
  sliders(box, [['n', '指数 n（2のn乗）', 16, 1000, 1, 128]], (v, res) => {
    const d10 = v.n * Math.log10(2);
    res.innerHTML = `2<sup>${v.n}</sup> ≈ 10<sup>${nf(d10, 1)}</sup>（桁数 約${Math.floor(d10) + 1}桁）` +
      bars(ref.map(([l, b]) => [l, b, '#9aa3ad', `2^${nf(b, 1)}`]).concat([[`いま選んだ 2^${v.n}`, v.n, '#d6453d', `2^${v.n}`]]), { max: 1000 }) +
      `<p class="mute">棒の長さは指数（n）です。棒が1伸びるだけで、実際の大きさは2倍になります。2^1000は2^128より10の約${nf((1000 - 128) * Math.log10(2), 0)}乗倍大きいです。</p>`;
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
  [a, b].forEach((i, k) => { i.type = 'text'; i.className = 'txtin'; i.setAttribute('aria-label', `入力 ${k + 1}`); i.autocomplete = 'off'; });
  box.appendChild(el('p', 'mute', '本物のパスワードは入れないでください。計算はこのブラウザの中だけで行い、どこにも送りません。'));
  box.append(a, b);
  const res = el('div', 'res'); box.appendChild(res);
  const run = async () => {
    const [x, y] = await Promise.all([sha256hex(a.value), sha256hex(b.value)]);
    if (!x) { res.textContent = 'このブラウザはハッシュ計算に対応していません。'; return; }
    let diff = 0; for (let i = 0; i < 64; i++) { const d = parseInt(x[i], 16) ^ parseInt(y[i], 16); diff += (d & 1) + (d >> 1 & 1) + (d >> 2 & 1) + (d >> 3 & 1); }
    const mark = (h, o) => h.split('').map((ch, i) => ch === o[i] ? `<span>${ch}</span>` : `<span class="hd">${ch}</span>`).join('');
    res.innerHTML = `<div class="hx">${mark(x, y)}</div><div class="hx">${mark(y, x)}</div>256ビットのうち<span class="big">${diff}ビット</span>が違います（ランダムなら平均128ビット）。入力の長さに関係なく、出力はいつも64文字です。`;
  };
  a.addEventListener('input', run); b.addEventListener('input', run); run();
};

/* 1장: 솔트 전후 산点도 */
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
W.salt = (box) => {
  const pw = ['123456', 'password', '123456', 'qwerty', '123456', 'iloveyou', 'password', '123456', 'sunshine', 'qwerty', '123456', 'princess', 'password', 'dragon', '123456', 'monkey'];
  const users = pw.map((p, i) => ({ u: `会員${i + 1}`, p, s: (fnv('salt' + i) % 4096) }));
  const row = el('div', 'chk', '<label><input type="checkbox"> ソルトをオン（会員ごとに違う12ビットの塩）</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area);
  const res = el('div', 'res'); box.appendChild(res);
  const colors = { '123456': '#d6453d', password: '#3d63c9', qwerty: '#1f8a5b', iloveyou: '#c98318', sunshine: '#7a5bd1', princess: '#e0679c', dragon: '#20a39e', monkey: '#6b7a8f' };
  const draw = on => {
    const W0 = 560, H0 = 300;
    const pts = users.map(x => { const h = fnv(on ? x.s + ':' + x.p : x.p); return { x: 30 + (h & 0xffff) / 65535 * (W0 - 60), y: 20 + (h >>> 16) / 65535 * (H0 - 40), c: colors[x.p], l: x.p }; });
    const uniq = new Set(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y))).size;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="ハッシュ散布図">` + pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${p.c}" fill-opacity=".55"><title>${p.l}</title></circle>`).join('') + '</svg>';
    res.innerHTML = on ? `会員16人 → 点${uniq}個。同じパスワードもすべてばらばらになりました。事前に作った答案集は役に立たなくなり、攻撃者は会員ごとに別々に計算しなければなりません。` : `会員16人なのに点は${uniq}個だけです。「123456」を使った5人が1つの点に重なっていて、1つ解けば5人が一緒に解けます。`;
  };
  $('input', row).addEventListener('change', e => draw(e.target.checked)); draw(false);
  box.appendChild(el('p', 'mute', '軸はハッシュ値の先頭部分を2つの数に分けた座標（たとえ）で、ハッシュは説明用の簡易関数です。'));
};

/* 1장: 다 푸는 데 걸리는 시간 계산기 */
W.crack = (box, cfg) => {
  const sets = [['小文字26種', 26], ['小文字+数字36種', 36], ['大文字小文字+数字62種', 62], ['キーボード文字95種', 95]];
  const meth = [['MD5（高速ハッシュ）', 219.5e9], ['SHA-256（高速ハッシュ）', 27.7e9], ['bcrypt コスト5', 304.8e3], ['bcrypt コスト12', 304.8e3 / 128], ['Argon2id（2GiB、模型）', 15]];
  let ci = 1, mi = 0;
  const s1 = select(box, '文字の種類', sets.map(s => s[0]), v => { ci = v; go(); });
  const s2 = select(box, 'サービスの保存方式', meth.map(m => m[0]), v => { mi = v; go(); }); s1.value = 1;
  let vals, res;
  const go = () => {
    const N = Math.pow(sets[ci][1], vals.L), rate = meth[mi][1] * vals.G, t = N / rate;
    res.innerHTML = `ありうるパスワードの数 ${sci(N)}個 ・毎秒${sci(rate)}回照合<br>すべての場合を照合する時間 <span class="big ${t > 3.15e9 ? 'neg' : 'pos'}">${dur(t)}</span>（平均はその半分）` +
      bars(meth.map(([l, r]) => [l, N / (r * vals.G), l === meth[mi][0] ? '#d6453d' : '#9aa3ad', dur(N / (r * vals.G))]), { log: true }) +
      '<p class="mute">ランダムに選んだパスワードを基準にした上限です。人が選んだパスワードは流出辞書のせいでずっと早く解かれます。Argon2idの速度はメモリ設定によって大きく変わる模型値です。</p>';
  };
  res = sliders(box, [['L', 'パスワードの長さ', 4, 20, 1, 8, '文字'], ['G', 'GPUの台数', 1, 1000, 1, 1, '台']], v => { vals = v; if (res) go(); });
  go();
};

/* 2장: 전화번호 해시 되돌리기 */
W.phonehash = (box) => {
  const m = [['SHA-256（ソルトなし）', 27.7e9], ['bcrypt コスト12', 304.8e3 / 128], ['秘密鍵（ペッパー）を混ぜたハッシュ', 0]];
  let mi = 0, vals, res;
  select(box, '処理方式', m.map(x => x[0]), v => { mi = v; go(); });
  const go = () => {
    const N = vals.N * 1e6;
    if (m[mi][1] === 0) { res.innerHTML = `候補${nf(N)}個をすべてハッシュしても<span class="big neg">照合できません</span><br>秘密鍵を知らなければ同じハッシュを作れないからです。ただし、鍵も一緒に漏れれば1行目に戻ります。`; return; }
    const t = N / (m[mi][1] * vals.G);
    res.innerHTML = `候補${nf(N)}個 → すべて計算するのに<span class="big pos">${dur(t)}</span><br>${t < 86400 ? '1日以内に終わります。候補が少ない値はハッシュだけでは隠せません。' : '時間はかかりますが、技術が安くなるほど短くなります。'}`;
  };
  res = sliders(box, [['N', '候補の数（百万個）', 1, 1000, 1, 100, '百万'], ['G', 'GPUの台数', 1, 100, 1, 1, '台']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '010の後ろ8桁 = 1億通り。速度はRTX 5090 1枚でのhashcat測定値（SHA-256 約277億/秒）を使いました。'));
};

/* 2장: 차이니스 월 시뮬레이터 */
W.cwall = (box) => {
  const sets = [['銀行の競合集合', ['A銀行', 'B銀行', 'C銀行']], ['通信の競合集合', ['D通信', 'E通信', 'F通信']]];
  const seen = new Set();
  const grid = el('div', 'cw'); box.appendChild(grid);
  const res = el('div', 'res'); box.appendChild(res);
  const reset = el('button', 'copy', '最初から'); reset.type = 'button'; reset.onclick = () => { seen.clear(); draw('社員のキムさんが仕事を始めました。どの資料でも開いてみてください。'); }; box.appendChild(reset);
  const allowed = co => { const set = sets.find(s => s[1].includes(co))[1]; const viewed = set.filter(c => seen.has(c)); return viewed.length === 0 || viewed.includes(co); };
  function draw(msg) {
    grid.innerHTML = '';
    sets.forEach(([name, cos]) => {
      const col = el('div', 'cwc', `<b>${name}</b>`);
      cos.forEach(co => {
        const ok = allowed(co), b = el('button', ok ? (seen.has(co) ? 'seen' : '') : 'deny', `${co} 資料 ${seen.has(co) ? '（閲覧済み）' : ok ? '' : '（遮断）'}`);
        b.type = 'button';
        b.onclick = () => { if (!allowed(co)) { draw(`<span class="pos">拒否</span> — すでに同じ競合集合の別の会社の資料を見たので、${co}の資料は開けません。`); return; } seen.add(co); draw(`<span class="neg">許可</span> — ${co}の資料を開きました。これで${name}の別の会社の資料は閉じられます。`); };
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
    res.innerHTML = msg;
  }
  draw('社員のキムさんが仕事を始めました。どの資料でも開いてみてください。');
  box.appendChild(el('p', 'mute', '模擬データ。ルールが「これまでに見たもの」によって変わるのが、このモデルの核心です（Brewer・Nash 1989）。'));
};

/* 2장: 3D 사람 상자 */
W.peoplebox = (box) => {
  const v3 = view3d(box, { axes: ['年齢層（10）', '広域自治体（17）', '性別（2）'], range: [[0, 9], [0, 16], [0, 1]], aria: '模擬人口の3D箱' });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sliders(box, [['N', '模擬人口の数', 100, 3000, 100, 600, '人']], (v, res) => {
    seed = 7;
    const cells = new Map(), pts = [];
    for (let i = 0; i < v.N; i++) { const a = Math.min(9, Math.floor(-Math.log(1 - rnd() * 0.99) * 3)), r = Math.floor(Math.pow(rnd(), 1.8) * 17), s = rnd() < .5 ? 0 : 1; const k = a + ',' + r + ',' + s; cells.set(k, (cells.get(k) || 0) + 1); pts.push([a, r, s, k]); }
    let solo = 0;
    const P = pts.map(([a, r, s, k]) => { const one = cells.get(k) === 1; if (one) solo++; return { x: a + (rnd() - .5) * .6, y: r + (rnd() - .5) * .6, z: s + (rnd() - .5) * .3, c: one ? '#d6453d' : '#9aa3ad', r: one ? 4 : 2.2, l: one ? '1人だけの箱' : '' }; });
    v3.set(P);
    res.innerHTML = `箱340個に${nf(v.N)}人 → 1人だけの箱にいる人 <span class="big pos">${nf(solo)}人（${nf(solo / v.N * 100, 1)}%）</span><br>赤い点は、この3つの情報だけで特定される人です。属性がもう1つ加わると箱の数は掛け算で増え、赤い点が急に多くなります。`;
  });
};

/* 3장: 30초 장난감 OTP */
W.otp = (box) => {
  const res = el('div', 'res'); box.appendChild(res);
  let key = 734921;
  sliders(box, [['k', 'スマホとサーバーが分け合った秘密鍵', 100000, 999999, 1, key]], v => { key = v.k; tick(); });
  function tick() {
    const now = Math.floor(Date.now() / 1000), slot = Math.floor(now / 30), left = 30 - now % 30;
    const code = Number((BigInt(key) * BigInt(slot)) % 1000000n).toString().padStart(6, '0');
    res.innerHTML = `時刻区間の番号 = 現在の秒 ÷ 30の商 = <b>${slot.toLocaleString()}</b><br>おもちゃのコード = （鍵 × 区間番号）mod 1,000,000 = <span class="big">${code}</span> ・${left}秒後に変わります` +
      `<div class="bar"><i style="width:${left / 30 * 100}%"></i></div>`;
  }
  tick(); setInterval(tick, 1000);
  box.appendChild(el('p', 'mute', '実際のTOTPは掛け算ではなくHMAC（秘密鍵を入れるハッシュ）を使います（RFC 6238）。原理だけ同じおもちゃです。'));
};

/* 3장: 쿠키 수人 타임라인 */
W.cookie = (box) => {
  sliders(box, [['S', 'セッション維持時間', 1, 720, 1, 168, '時間'], ['R', '再認証の周期（0=なし）', 0, 168, 1, 0, '時間'], ['T', 'クッキーを盗まれた時点', 0, 720, 1, 24, '時間後']], (v, res) => {
    const end = v.R > 0 ? Math.min(v.S, (Math.floor(v.T / v.R) + 1) * v.R) : v.S;
    const win = Math.max(0, end - v.T);
    const Wd = 560, sc = x => 20 + x / 720 * (Wd - 40);
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 80" role="img" aria-label="クッキー寿命の棒"><rect x="${sc(0)}" y="18" width="${sc(v.S) - sc(0)}" height="20" fill="#cfe0ff"/><rect x="${sc(v.T)}" y="18" width="${Math.max(0, sc(v.T + win) - sc(v.T))}" height="20" fill="#d6453d"/><line x1="${sc(v.T)}" x2="${sc(v.T)}" y1="10" y2="46" stroke="#2b2b33"/><text x="${sc(0)}" y="62" font-size="12">ログイン</text><text x="${Math.min(sc(v.T), Wd - 80)}" y="62" font-size="12" fill="#d6453d">盗難</text><text x="${Math.min(sc(v.S), Wd - 60)}" y="76" font-size="12">セッション切れ</text></svg>` +
      (v.T >= v.S ? '盗まれた時点でセッションはもう終わっていました。<span class="neg big">使える時間 0</span>' : `攻撃者がパスワードもOTPもなしに「私」になりすませる時間 <span class="big pos">${nf(win, 0)}時間</span>`) +
      '<p class="mute">セッションを短くし、重要な操作の前に再確認させれば、盗んだクッキーの価値は下がります。攻撃手口は扱いません。</p>';
  });
};

/* 4장: 몇 비트 계산기 */
W.bits = (box) => {
  const A = [['生まれ年（約80通り）', 80], ['誕生日（月・日、365通り）', 365], ['性別（2通り）', 2], ['市・郡・区（約250か所）', 250], ['職業群（約20通り、均等ではない）', 12], ['出身校（約2千校、均等ではない）', 600], ['よく行く近所のカフェ', 50]];
  const box2 = el('div', 'chk'); box.appendChild(box2);
  const res = el('div', 'res'); box.appendChild(res);
  const on = new Set([0, 2, 3]);
  A.forEach(([l], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; box2.appendChild(lb); });
  const go = () => {
    const POP = 51.7e6, need = Math.log2(POP);
    let b = 0; on.forEach(i => b += Math.log2(A[i][1]));
    const left = POP / Math.pow(2, b);
    res.innerHTML = `集めた情報 <span class="big">${nf(b, 1)}ビット</span> / 必要な情報 約${nf(need, 1)}ビット<br>残りの候補 ${left < 1 ? '<span class="pos big">1人以下 — 特定</span>' : `約 <b>${nf(left, 0)}</b>人`}` +
      bars([['韓国の人口', POP, '#9aa3ad', '5,170万人'], ['残りの候補', Math.max(1, left), left < 1 ? '#d6453d' : '#3d63c9', left < 1 ? '1人' : nf(left, 0) + '人']], { log: true });
  };
  go();
  box.appendChild(el('p', 'mute', '属性が互いに独立で均等に分布しているという仮定での近似です。入力は保存しません。'));
};

/* 4장: 베이지안 위험 点수 */
W.bayes = (box) => {
  const clues = [['初めて見る端末', 0.2], ['海外IP', 0.1], ['深夜3時のアクセス', 0.4], ['いつもと違う高額送金', 0.25], ['いつもの端末・場所', 3]];
  let res;
  const on = new Set([0]);
  const chk = el('div', 'chk'); box.appendChild(chk);
  clues.forEach(([l, lr], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}（尤度比 ×${lr}）`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; chk.appendChild(lb); });
  let vals;
  const go = () => {
    let odds = vals.p / (100 - vals.p); on.forEach(i => odds *= clues[i][1]);
    const post = odds / (1 + odds) * 100;
    res.innerHTML = `このログインが本人である確率 <span class="big ${post < 50 ? 'pos' : 'neg'}">${nf(post, 1)}%</span> → ${post < 20 ? '追加確認（再認証・電話確認）を要求' : post < 60 ? '通知を送って見守る' : 'そのまま通過'}` +
      bars([['事前確率', vals.p, '#9aa3ad', nf(vals.p, 1) + '%'], ['事後確率', post, post < 50 ? '#d6453d' : '#1f8a5b', nf(post, 1) + '%']], { max: 100 });
  };
  res = sliders(box, [['p', '手がかりを見る前の本人確率（事前）', 50, 99.9, 0.1, 99, '%']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '尤度比は模擬値です。実際の不正取引検知は数百の手がかりを一緒に使います。'));
};

/* 4장: 3D 속성 공간 */
W.attr3d = (box) => {
  const v3 = view3d(box, { axes: ['生まれ年', '地域コード', '職業コード'], range: [[1950, 2010], [0, 250], [0, 20]], aria: '模擬人口の点群' });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < 4000; i++) P.push([1950 + Math.floor(rnd() * 60), Math.floor(Math.pow(rnd(), 1.5) * 250), Math.floor(Math.pow(rnd(), 1.3) * 20)]);
  P.push([1982, 131, 7]);
  sliders(box, [['y', '生まれ年の範囲（±年）', 0, 30, 1, 30, '年'], ['r', '地域の範囲（±コード）', 0, 125, 1, 125], ['j', '職業の範囲（±コード）', 0, 10, 1, 10]], (v, res) => {
    const T = [1982, 131, 7];
    const inn = p => Math.abs(p[0] - T[0]) <= v.y && Math.abs(p[1] - T[1]) <= v.r && Math.abs(p[2] - T[2]) <= v.j;
    let n = 0; const pts = P.map((p, i) => { const k = inn(p); if (k) n++; return { x: p[0], y: p[1], z: p[2], c: i === P.length - 1 ? '#d6453d' : k ? '#3d63c9' : '#dde2e8', r: i === P.length - 1 ? 6 : 2, l: i === P.length - 1 ? '探している人' : '' }; });
    v3.set(pts);
    res.innerHTML = `条件の箱の中に残った人 <span class="big ${n <= 1 ? 'pos' : ''}">${nf(n, 0)}人</span>${n <= 1 ? ' — 1人だけ残りました。' : ''}`;
  });
};

/* 5장: 비트 수와 소수 */
W.primes = (box) => {
  sliders(box, [['b', '数の大きさ（ビット）', 64, 4096, 64, 1024, 'ビット']], (v, res) => {
    const ln = v.b * Math.LN2, d = (v.b - 1) * Math.log10(2) - Math.log10(ln) + Math.log10(1);
    res.innerHTML = `この大きさで数を1つ選ぶと素数である確率 ≈ 1/${nf(ln, 0)}（奇数だけ選ぶと1/${nf(ln / 2, 0)}）<br>この大きさの素数の個数 ≈ <span class="big">10<sup>${nf(d, 0)}</sup>個</span> ・宇宙の原子の数10<sup>80</sup>の10<sup>${nf(d - 80, 0)}</sup>倍`;
  });
};
/* 5장: 울람 나선 */
W.ulam = (box) => {
  const cv = el('canvas'); cv.className = 'ulam'; box.appendChild(cv);
  sliders(box, [['n', '一辺の大きさ', 41, 301, 20, 161, '']], (v, res) => {
    const n = v.n, N = n * n, sieve = new Uint8Array(N + 2).fill(1); sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = 0;
    const px = Math.max(1, Math.floor(480 / n)); cv.width = cv.height = n * px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#7a5bd1';
    let x = (n - 1) >> 1, y = x, dx = 1, dy = 0, len = 1, k = 1, cnt = 0;
    outer: while (true) { for (let r = 0; r < 2; r++) { for (let s = 0; s < len; s++) { if (k > N) break outer; if (sieve[k]) { c.fillRect(x * px, y * px, px, px); cnt++; } x += dx; y += dy; k++; } [dx, dy] = [-dy, dx]; } len++; }
    res.innerHTML = `1から${nf(N)}までの素数 ${nf(cnt)}個（${nf(cnt / N * 100, 1)}%） ・素数定理の予想 ${nf(N / Math.log(N), 0)}個`;
  });
};
/* 5장: 나쁜 난수와 겹침 */
W.birthday = (box) => {
  sliders(box, [['P', '選べる素数の個数（10の指数）', 2, 300, 1, 150, '', v => '10^' + v], ['M', '鍵を作る機器の数（10の指数）', 1, 9, 0.1, 6, '', v => '10^' + v]], (v, res) => {
    const lx = 2 * v.M * Math.LN10 - Math.log(2) - v.P * Math.LN10; // ln(M^2/2P)
    const x = Math.exp(lx), p = x > 50 ? 1 : 1 - Math.exp(-x);
    res.innerHTML = `2台の機器が同じ素数を選ぶ確率 ≈ <span class="big ${p > 0.01 ? 'pos' : 'neg'}">${p < 1e-6 ? '10^' + nf(lx / Math.LN10, 0) + ' 水準（事実上0）' : nf(p * 100, 2) + '%'}</span><br>${p > 0.01 ? '乱数が足りないと候補の数が一気に減り、重なりが現実になります（2012年の事例）。' : '良い乱数なら、重なることは事実上ありません。'}`;
  });
  box.appendChild(el('p', 'mute', '誕生日問題の近似 1−e^(−M²/2P)。起動直後で乱数が足りない機器は、Pが小さくなったのと同じです。'));
};
/* 5장: 공유 소수 최대공約수(장난감 수) */
W.gcd = (box) => {
  const pr = [101, 103, 107, 109, 113, 127, 131, 137];
  let a, b;
  const res = el('div', 'res'); const bt = el('button', 'copy', '鍵を2つ新しく作る（素数を1つ共有）'); bt.type = 'button'; box.append(bt, res);
  const g = (x, y, s) => { while (y) { s.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } return x; };
  bt.onclick = () => { const sh = pr[Math.floor(Math.random() * pr.length)]; let p = sh, q = sh; while (p === sh) p = pr[Math.floor(Math.random() * pr.length)]; while (q === sh || q === p) q = pr[Math.floor(Math.random() * pr.length)]; a = sh * p; b = sh * q; const s = []; const d = g(a, b, s); res.innerHTML = `公開鍵 n₁ = <b>${a}</b>、n₂ = <b>${b}</b><br>ユークリッドの互除法：${s.join(' → ')}<br>最大公約数 = <span class="big pos">${d}</span> → n₁ = ${d} × ${a / d}、n₂ = ${d} × ${b / d}。2つの鍵が一度に解けました。`; };
  bt.onclick();
  box.appendChild(el('p', 'mute', '3桁のおもちゃの数だけを使います。実際の鍵は使いません。'));
};

/* 6장: 시저 암호와 빈도 */
W.caesar = (box) => {
  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, .15, .77, 4.0, 2.4, 6.7, 7.5, 1.9, .095, 6.0, 6.3, 9.1, 2.8, .98, 2.4, .15, 2.0, .074];
  const ta = el('textarea', 'txtin'); ta.rows = 3; ta.value = cfgText; box.appendChild(ta);
  const out = el('div', 'hx'); const fq = el('div');
  let sh = 3;
  sliders(box, [['s', 'ずらす文字数（鍵）', 0, 25, 1, 3]], v => { sh = v.s; go(); });
  box.append(out, fq);
  function go() {
    const t = ta.value.toLowerCase().replace(/[^a-z ]/g, '');
    const c = t.replace(/[a-z]/g, ch => String.fromCharCode((ch.charCodeAt(0) - 97 + sh) % 26 + 97));
    out.textContent = c.toUpperCase();
    const cnt = new Array(26).fill(0); let tot = 0; for (const ch of c) if (ch >= 'a' && ch <= 'z') { cnt[ch.charCodeAt(0) - 97]++; tot++; }
    const W0 = 560, H0 = 150, bw = (W0 - 20) / 26;
    let s = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="文字の頻度">`;
    for (let i = 0; i < 26; i++) { const e = EN[i] / 13 * 100, o = tot ? cnt[i] / tot * 100 / 13 * 100 : 0; s += `<rect x="${10 + i * bw}" y="${120 - e}" width="${bw * .45}" height="${e}" fill="#c9d1db"/><rect x="${10 + i * bw + bw * .45}" y="${120 - o}" width="${bw * .45}" height="${o}" fill="#d6453d"/><text x="${10 + i * bw + bw / 2}" y="138" font-size="10" text-anchor="middle">${String.fromCharCode(65 + i)}</text>`; }
    fq.innerHTML = s + '</svg><p class="mute">灰色：英語の標準頻度 ・赤：暗号文の頻度。赤い棒の模様を左に何文字ずらすと灰色と重なるかを見れば、鍵がわかります。</p>';
  }
  ta.addEventListener('input', go); go();
};
const cfgText = 'meet me at the old library after the evening lecture and bring the second notebook';

/* 6장: 색 섞기 디피·헬먼 */
W.dh = (box) => {
  const mix = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const css = c => `rgb(${c.map(Math.round).join(',')})`;
  sliders(box, [['a', 'アリスの秘密の色', 0, 359, 1, 20, '°'], ['b', 'ボブの秘密の色', 0, 359, 1, 200, '°'], ['x', '小さな数：アリスの秘密 a', 2, 20, 1, 6], ['y', '小さな数：ボブの秘密 b', 2, 20, 1, 15]], (v, res) => {
    const pub = [235, 200, 60], A = mix(pub, hue(v.a)), B = mix(pub, hue(v.b)), KA = mix(B, hue(v.a)), KB = mix(A, hue(v.b));
    const sw = (c, t) => `<div class="sw"><i style="background:${css(c)}"></i>${t}</div>`;
    const p = 23, g = 5, mp = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = r * b % p; return r; };
    const ga = mp(g, v.x), gb = mp(g, v.y);
    res.innerHTML = `<div class="sws">${sw(pub, '公開の色（全員が見る）')}${sw(A, 'アリスが送った色')}${sw(B, 'ボブが送った色')}${sw(KA, 'アリスが作った秘密の色')}${sw(KB, 'ボブが作った秘密の色')}</div>` +
      `<p>盗聴者が見るのは、公開の色と2人が送った色だけです。2人の最終的な色は同じです。</p>` +
      `<p><b>同じことを数で</b>（p=23、g=5）：アリスは5<sup>${v.x}</sup> mod 23 = <b>${ga}</b>、ボブは5<sup>${v.y}</sup> mod 23 = <b>${gb}</b>を公開します。アリスは${gb}<sup>${v.x}</sup> mod 23 = <b>${mp(gb, v.x)}</b>、ボブは${ga}<sup>${v.y}</sup> mod 23 = <b>${mp(ga, v.y)}</b> → 同じ秘密の数。</p>`;
  });
  box.appendChild(el('p', 'mute', '絵の具のたとえの限界：実際の安全性は「色を抜き出しにくい」からではなく、離散対数を求めにくいという計算問題から来ます。'));
};

/* 6장: 작은 수 RSA */
W.rsa = (box) => {
  const p = 61, q = 53, n = p * q, phi = (p - 1) * (q - 1), e = 17, d = 2753;
  const mp = (b, x, m) => { let r = 1n, B = BigInt(b) % BigInt(m), X = BigInt(x); const M = BigInt(m); while (X > 0n) { if (X & 1n) r = r * B % M; B = B * B % M; X >>= 1n; } return Number(r); };
  sliders(box, [['m', '送るメッセージ（数字）', 2, 3000, 1, 65]], (v, res) => {
    const c = mp(v.m, e, n), back = mp(c, d, n);
    res.innerHTML = `<table class="parts"><tr><th>段階</th><th>計算</th><th>結果</th></tr><tr><td>鍵を作る</td><td>p=61, q=53 → n=p×q, φ=(p−1)(q−1)=${phi}</td><td>公開鍵 (n=${n}, e=${e}) ・秘密鍵 d=${d}</td></tr><tr><td>施錠（誰でも）</td><td>c = ${v.m}<sup>17</sup> mod ${n}</td><td><b>${c}</b></td></tr><tr><td>開錠（秘密鍵の持ち主だけ）</td><td>m = ${c}<sup>2753</sup> mod ${n}</td><td><b class="neg">${back}</b></td></tr></table>` +
      `攻撃者はn=${n}を61×53に分解しなければdがわかりません。この大きさならすぐ分解できますが、600桁を超えるnを分解する方法は知られていません（第7章）。`;
  });
};

/* 6장: 일회용 패드 재사용 */
W.otpad = (box) => {
  const m1 = 'ATTACK AT DAWN', m2 = 'RETREAT AT TEN';
  const pad = Array.from({ length: 14 }, (_, i) => (fnv('pad' + i) % 256));
  const hx = a => a.map(x => x.toString(16).padStart(2, '0')).join(' ');
  const b = s => Array.from(s).map(c => c.charCodeAt(0));
  const c1 = b(m1).map((x, i) => x ^ pad[i]), c2 = b(m2).map((x, i) => x ^ pad[i]), x12 = c1.map((x, i) => x ^ c2[i]), mm = b(m1).map((x, i) => x ^ b(m2)[i]);
  box.insertAdjacentHTML('beforeend', `<table class="parts"><tr><td>暗号文1</td><td class="hx">${hx(c1)}</td></tr><tr><td>暗号文2</td><td class="hx">${hx(c2)}</td></tr><tr><td>暗号文1 XOR 暗号文2</td><td class="hx">${hx(x12)}</td></tr><tr><td>平文1 XOR 平文2</td><td class="hx">${hx(mm)}</td></tr></table><p>下の2行がまったく同じです。同じパッドを2回使うとパッドが消え、2つの平文の関係だけが残るので、片方を推測するともう片方が解けます。ヴェノナ計画はこのすき間を利用しました。</p>`);
};

/* 7장: 유한체 위 타원곡선 点 덧셈 */
W.ecc = (box) => {
  const p = 97, A = 2, B = 3, pts = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x * x * x + A * x + B)) % p === 0) pts.push([x, y]);
  const mod = (a) => ((a % p) + p) % p, inv = a => { let r = 1, b = mod(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
  const add = (P, Q) => { if (!P) return Q; if (!Q) return P; if (P[0] === Q[0] && mod(P[1] + Q[1]) === 0) return null; const l = P[0] === Q[0] ? mod((3 * P[0] * P[0] + A) * inv(2 * P[1])) : mod((Q[1] - P[1]) * inv(Q[0] - P[0])); const x = mod(l * l - P[0] - Q[0]); return [x, mod(l * (P[0] - x) - P[1])]; };
  const area = el('div'); box.appendChild(area);
  let G = pts[3];
  sliders(box, [['k', '点Gを何回足すか（k）', 1, 40, 1, 7]], (v, res) => {
    let Q = null; const path = []; for (let i = 0; i < v.k; i++) { Q = add(Q, G); path.push(Q); }
    const W0 = 420, s = W0 / p;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${W0}" style="max-width:420px" role="img" aria-label="有限体上の楕円曲線の点">` + pts.map(([x, y]) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="2.3" fill="#9aa3ad"/>`).join('') +
      path.filter(Boolean).map(([x, y], i) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="${i === path.length - 1 ? 6 : 3.4}" fill="${i === path.length - 1 ? '#d6453d' : '#f0a59f'}"/>`).join('') + `<circle cx="${G[0] * s + 2}" cy="${W0 - G[1] * s - 2}" r="6" fill="none" stroke="#3d63c9" stroke-width="2"/></svg>`;
    res.innerHTML = `曲線 y² = x³ + 2x + 3 (mod 97) 上の点${pts.length}個。G = (${G[0]}, ${G[1]})を${v.k}回足した点 Q = ${Q ? `(${Q[0]}, ${Q[1]})` : '無限遠点'}<br>点が散らばって飛び回る様子を見てください。Qだけを見てkを逆に求めるのが「楕円曲線離散対数」問題です。`;
  });
};

/* 7장: 좋은 기저와 나쁜 기저 */
W.lattice = (box) => {
  const good = [[1, 0], [0, 1]], bad = [[7, 5], [11, 8]]; // det = 1、同じ格子
  let useBad = false;
  const row = el('div', 'chk', '<label><input type="checkbox"> 悪い基底ベクトル（公開鍵）に替える</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area); const res = el('div', 'res'); box.appendChild(res);
  let tgt = [3.38, 2.71];
  const draw = () => {
    const Bs = useBad ? bad : good, det = Bs[0][0] * Bs[1][1] - Bs[0][1] * Bs[1][0];
    const ix = [Bs[1][1] / det, -Bs[1][0] / det], iy = [-Bs[0][1] / det, Bs[0][0] / det];
    const c0 = Math.round(tgt[0] * ix[0] + tgt[1] * iy[0]), c1 = Math.round(tgt[0] * ix[1] + tgt[1] * iy[1]);
    const found = [c0 * Bs[0][0] + c1 * Bs[1][0], c0 * Bs[0][1] + c1 * Bs[1][1]], truth = [Math.round(tgt[0]), Math.round(tgt[1])];
    const S = 40, O = [40, 280], P = (x, y) => [O[0] + x * S, O[1] - y * S];
    let s = '<svg class="g" viewBox="0 0 420 320" style="max-width:520px" role="img" aria-label="2次元格子">';
    for (let x = -1; x <= 9; x++) for (let y = -1; y <= 7; y++) { const [a, b] = P(x, y); s += `<circle cx="${a}" cy="${b}" r="3" fill="#9aa3ad"/>`; }
    Bs.forEach((v, i) => { const [a, b] = P(v[0], v[1]); s += `<line x1="${O[0]}" y1="${O[1]}" x2="${a}" y2="${b}" stroke="${i ? '#1f8a5b' : '#3d63c9'}" stroke-width="3"/>`; });
    const [tx, ty] = P(...tgt), [fx, fy] = P(...found); s += `<circle cx="${tx}" cy="${ty}" r="6" fill="#c98318"/><circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#d6453d" stroke-width="3"/>`;
    area.innerHTML = s + '</svg>';
    const ok = found[0] === truth[0] && found[1] === truth[1];
    res.innerHTML = `オレンジの点（目標）に最も近い格子点は（${truth}）。いまの基底ベクトルで四捨五入して見つけた点は（${found}） → ${ok ? '<span class="neg">正解</span>' : '<span class="pos">誤り — 見当違いの点</span>'}<br>${useBad ? '同じ格子でも、長く傾いた基底ベクトルでは見当違いの点が出ます。2次元でもこうなので、数百次元では見つけることが事実上不可能になります。' : '整った基底ベクトル（秘密鍵）なら、四捨五入するだけで正解が出ます。'}`;
  };
  $('input', row).onchange = e => { useBad = e.target.checked; draw(); };
  area.addEventListener('click', e => { const r = area.firstChild.getBoundingClientRect(); const sx = 420 / r.width; tgt = [((e.clientX - r.left) * sx - 40) / 40, (280 - (e.clientY - r.top) * sx) / 40]; draw(); });
  draw();
  box.appendChild(el('p', 'mute', '図を押すと目標点が移ります。2組の基底ベクトルは同じ格子を作ります（行列式1）。'));
};

/* 8장: 해시 사슬 놀이터 */
W.chain = (box) => {
  const txt = ['最初のブロック：モア → シア 3コイン', 'ハル → 博士 1コイン', 'シア → アバボット 2コイン', '博士 → モア 5コイン', 'ショウジョウバエ → ハル 1コイン'];
  const rows = [], orig = [];
  const wrap = el('div', 'chain'); box.appendChild(wrap);
  txt.forEach((t, i) => { const r = el('div', 'blk', `<b>ブロック ${i}</b><input class="txtin" type="text" value="${esc(t)}" aria-label="ブロック ${i} の内容"><div class="ph"></div><div class="mh"></div>`); wrap.appendChild(r); rows.push(r); });
  const res = el('div', 'res'); box.appendChild(res);
  const go = async (init) => {
    let prev = '0'.repeat(16), broken = -1;
    for (let i = 0; i < rows.length; i++) {
      const v = $('input', rows[i]).value, h = (await sha256hex(prev + '|' + v) || fnv(prev + v).toString(16)).slice(0, 16);
      if (init) orig[i] = { prev, h };
      const okPrev = prev === orig[i].prev;
      if (!okPrev && broken < 0) broken = i;
      $('.ph', rows[i]).innerHTML = `前のブロックの指紋：<code>${prev}</code>`; $('.mh', rows[i]).innerHTML = `自分の指紋：<code>${h}</code>`;
      rows[i].classList.toggle('bad', h !== orig[i].h);
      prev = h;
    }
    res.innerHTML = rows.some(r => r.classList.contains('bad')) ? '<span class="pos">改ざんがばれました。</span> 書き換えたブロックから後ろのすべての指紋が、台帳に書かれた値と違ってしまいました。隠すには後ろのブロックをすべて計算し直さなければならず、プルーフ・オブ・ワークはそのコストを高くします。' : 'すべての指紋が一致しています。どのブロックでも1文字変えてみてください。';
  };
  rows.forEach(r => $('input', r).addEventListener('input', () => go(false)));
  go(true);
};
/* 8장: 비슷한 입력의 해시가 흩어지는 3D */
W.avalanche3d = async (box, cfg) => {
  const ins = cfg.inputs || ['abc', 'abd', 'abe', 'abf', 'abg', 'abh', 'acc', 'bbc'];
  const pts = [];
  for (const s of ins) { const h = await sha256hex(s); if (!h) break; pts.push({ x: parseInt(h.slice(0, 2), 16), y: parseInt(h.slice(2, 4), 16), z: parseInt(h.slice(4, 6), 16), l: `"${s}"`, n: 'SHA-256の先頭 ' + h.slice(0, 12) }); }
  view3d(box, { axes: ['ハッシュ1バイト目', 'ハッシュ2バイト目', 'ハッシュ3バイト目'], range: [[0, 255], [0, 255], [0, 255]], pts, mock: false, aria: '似た入力のハッシュの位置' });
  box.appendChild(el('p', 'mute', '入力は1文字ずつしか違わないのに、点は箱のあちこちに散らばります。わざと連続にならないよう作った関数です。'));
};
/* 8장: 주소 앞자리로 유형 알아보기 */
W.addr = (box) => {
  const T = [['1', 'P2PKH（旧型）', '受け取っただけなら隠れる ・一度送ると露出'], ['3', 'P2SH（スクリプト）', '送るときに露出'], ['bc1q', 'P2WPKH（SegWit）', '受け取っただけなら隠れる ・一度送ると露出'], ['bc1p', 'P2TR（Taproot）', '最初から露出（アドレス内に公開鍵）']];
  const inp = el('input', 'txtin'); inp.placeholder = 'アドレスの先頭4文字だけ入力（例：bc1q）'; inp.maxLength = 4; inp.setAttribute('aria-label', 'アドレスの先頭'); box.appendChild(inp);
  const res = el('div', 'res'); box.appendChild(res);
  const tb = '<table class="parts"><tr><th>先頭</th><th>種類</th><th>公開鍵の露出</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '<tr><td>（提案）</td><td>P2MR(BIP-360)</td><td>量子に強い新しい出力形式</td></tr></table>';
  const go = () => { const v = inp.value.trim().toLowerCase(); const m = T.slice().reverse().find(r => v.startsWith(r[0])); res.innerHTML = (v ? (m ? `<b>${m[1]}</b> — ${m[2]}` : 'わからない先頭です。') : '先頭を入れると種類を教えます。') + tb; };
  inp.addEventListener('input', go); go();
  box.appendChild(el('p', 'mute', 'アドレス全体は入れないでください。先頭4文字だけを読み、何も保存しません。'));
};

/* 9장: 서人 크기와 수수료 */
W.sigfee = (box) => {
  const S = [['シュノア（64バイト）', 64], ['ML-DSA-44（2,420バイト）', 2420], ['SLH-DSA-128s（7,856バイト）', 7856]];
  let si = 0, vals, res;
  select(box, '署名方式', S.map(s => s[0]), v => { si = v; go(); });
  const go = () => {
    const base = 120 + 40 * vals.i; const size = i => base + S[i][1] * vals.i;
    const per = i => Math.floor(vals.B * 1e6 / size(i));
    res.innerHTML = `取引1件のサイズ 約${nf(size(si))}バイト → 1ブロックに<span class="big">${nf(per(si))}件</span>（シュノア比${nf(per(si) / per(0) * 100, 1)}%）<br>ブロック容量が同じなら、1件あたりの手数料はおよそ${nf(size(si) / size(0), 1)}倍になります（模型）。` +
      bars(S.map((s, i) => [s[0].split('(')[0], per(i), i === si ? '#d6453d' : '#9aa3ad', nf(per(i)) + '件']));
  };
  res = sliders(box, [['i', '取引の入力数（署名の数）', 1, 10, 1, 2, '個'], ['B', 'ブロック容量', 1, 4, 0.5, 1, 'MB']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '署名サイズは標準文書の値（BIP-340、FIPS 204・205）、それ以外の取引サイズと手数料の関係は単純化した模型です。'));
};
/* 9장: 합의 기간과 양자 도래 */
W.consensus = (box) => {
  sliders(box, [['s', '合意の開始', 2026, 2032, 1, 2027], ['c', '合意にかかる期間', 1, 8, 1, 3, '年'], ['m', '合意後の実際の移行期間', 1, 10, 1, 7, '年'], ['q', '量子コンピュータ（CRQC）到来の年', 2028, 2045, 1, 2035]], (v, res) => {
    const end = v.s + v.c + v.m, Wd = 560, x = y => 20 + (y - 2026) / 24 * (Wd - 40);
    const over = end > v.q;
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 90" role="img" aria-label="合意と量子の年表"><rect x="${x(v.s)}" y="16" width="${x(v.s + v.c) - x(v.s)}" height="18" fill="#c98318"/><rect x="${x(v.s + v.c)}" y="16" width="${x(end) - x(v.s + v.c)}" height="18" fill="#3d63c9"/>${over ? `<rect x="${x(v.q)}" y="40" width="${x(Math.min(end, 2050)) - x(v.q)}" height="12" fill="#d6453d"/>` : ''}<line x1="${x(v.q)}" x2="${x(v.q)}" y1="8" y2="58" stroke="#d6453d" stroke-width="2"/><text x="${x(v.q) + 4}" y="70" font-size="12" fill="#d6453d">量子到来 ${v.q}</text><text x="${x(v.s)}" y="86" font-size="11">合意（オレンジ）・移行（青）</text></svg>` +
      (over ? `移行完了（${end}年）が量子到来より<span class="pos big">${end - v.q}年遅れます</span>。赤い帯の間、未移行のコインは危険です。` : `移行が量子到来より<span class="neg big">${v.q - end}年早く</span>終わります。`);
  });
  box.appendChild(el('p', 'mute', '「合意後約7年」は分析記事1件の推定（B等級）です。スライダーで別の仮定を入れてみてください。'));
};
/* 9장: 관문 계층 지도 */
W.layers = (box) => {
  const L = ['① プロトコル（合意・署名ルール）', '② ウォレットソフトウェア', '③ マルチシグ・カストディサービス', '④ 取引所', '⑤ 銀行口座・本人確認'];
  const C = [['Bybit 2025', 2, 'マルチシグサービス開発者のパソコンが感染し、署名者たちが見る画面のコードが書き換えられた。数学はそのままで、破られたのは画面と人だった。'], ['ブレインウォレットの盗難', 1, '人が選んだ文を鍵に使うウォレット方式の弱点。パスワードの問題（第1章）がそのまま戻ってきた。'], ['非対面口座開設の偽造', 4, '身分証の写真・顔・情報をまとめて偽造するコストが下がると、関門の本人確認が揺らぐ（第4章）。'], ['量子攻撃（仮定）', 0, '署名の数学そのものを狙う一次リスク。まだ現実ではなく、対策はプロトコルのアップグレードだ（第8・10章）。'], ['取引所の出金なりすまし', 3, 'カスタマーサポートを装って出金承認を引き出す詐欺。取引所の確認手続きが関門だ。']];
  const area = el('div', 'lay'); box.appendChild(area);
  const btns = el('div', 'clsb'); box.appendChild(btns); const res = el('div', 'res'); box.appendChild(res);
  const draw = k => { area.innerHTML = L.map((l, i) => `<div class="${k != null && C[k][1] === i ? 'on' : ''}">${l}</div>`).join(''); };
  C.forEach((c, k) => { const b = el('button', null, esc(c[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = `<b>${c[0]}</b> → ${L[c[1]]}<br>${c[2]}`; }; btns.appendChild(b); });
  draw(null); res.textContent = '事故カードを押して、どの層が崩れたか見てください。下に行くほど人と会社が関わり、攻撃が容易になります。';
};

/* 10장: 모스카 계산기 */
W.mosca = (box) => {
  const pre = [['買い物の記録', 1], ['金融取引', 7], ['医療記録', 10], ['国家機密', 30]];
  const wrap = el('div', 'clsb'); box.appendChild(wrap);
  let set, res;
  res = sliders(box, [['x', 'x：秘密を守るべき期間', 0, 50, 1, 10, '年'], ['y', 'y：移行にかかる期間', 0, 15, 1, 5, '年'], ['z', 'z：CRQCが現れるまで', 1, 40, 1, 12, '年']], v => {
    set = v; if (!res) return;
    const gap = v.x + v.y - v.z;
    res.innerHTML = `x + y = ${v.x + v.y}年、z = ${v.z}年 → ${gap > 0 ? `<span class="pos big">すでに ${gap}年遅れ</span><br>いまやり取りされている暗号文を誰かが保存しておけば、秘密保持期間が終わる前に解かれるおそれがあります。` : `<span class="neg big">余裕 ${-gap}年</span><br>それでもzは誰にもわかりません。自分で縮められるのはxとyです。`}`;
  });
  pre.forEach(([l, x]) => { const b = el('button', null, `${l}（x=${x}年）`); b.type = 'button'; b.onclick = () => { const i = $$('input', box)[0]; i.value = x; i.dispatchEvent(new Event('input')); }; wrap.appendChild(b); });
  $$('input', box)[0].dispatchEvent(new Event('input'));
};

/* 13장: 베커 계산서 */
W.becker = (box) => {
  sliders(box, [['pi', 'π 成功確率', 0.1, 100, 0.1, 10, '%'], ['g', 'g 成功時の利得', 100, 100000, 100, 10000, 'ドル'], ['p', 'p 検挙確率', 0, 50, 0.5, 1, '%'], ['f', 'f 処罰（金銭換算）', 0, 1000000, 10000, 100000, 'ドル'], ['c', 'c 準備コスト', 0, 20000, 100, 500, 'ドル']], (v, res) => {
    const E = x => x.pi / 100 * x.g - x.p / 100 * x.f - x.c;
    const e0 = E(v);
    const sens = [['π 10%下げる', { ...v, pi: v.pi * .9 }], ['g 10%下げる', { ...v, g: v.g * .9 }], ['p 10%上げる', { ...v, p: v.p * 1.1 }], ['f 10%上げる', { ...v, f: v.f * 1.1 }], ['c 10%上げる', { ...v, c: v.c * 1.1 }]].map(([l, x]) => [l, e0 - E(x), '#3d63c9', '−' + nf(e0 - E(x)) + 'ドル']);
    res.innerHTML = `期待利益 = π·g − p·f − c = <span class="big ${e0 > 0 ? 'pos' : 'neg'}">${nf(e0)}ドル</span> → ${e0 > 0 ? 'アバボット警報：犯罪者はこの道を選びます。' : '割に合わないので、この道をあきらめます。'}` +
      '<h4 style="margin:12px 0 4px">感度 — どのつまみを10%回すと期待利益が最も減るか？</h4>' + bars(sens);
  });
  box.appendChild(el('p', 'mute', '模擬値です。処罰fを2倍にしても、pが1%なら期待利益がほとんど減らないことを確かめてみてください。'));
};

/* 14장: 증폭 고리 */
W.amp = (box) => {
  const nodes = ['技術論文', '報道', '恐怖', '価格下落', '詐欺メッセージの餌', '被害', '規制の議論'];
  sliders(box, [['k', '1周の増幅係数', 0.5, 1.5, 0.05, 1.1]], (v, res) => {
    const R = 110, cx = 150, cy = 130;
    let s = '<svg class="g" viewBox="0 0 560 270" role="img" aria-label="増幅ループ">';
    nodes.forEach((n, i) => { const a = -Math.PI / 2 + i / nodes.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += `<circle cx="${x}" cy="${y}" r="7" fill="#d6453d"/><text x="${x + (Math.cos(a) > 0 ? 10 : -10)}" y="${y + 4}" font-size="12" text-anchor="${Math.cos(a) > 0 ? 'start' : 'end'}">${n}</text>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e3a29d" stroke-dasharray="5 4"/>`;
    const r = [1, v.k, v.k ** 2, v.k ** 3];
    r.forEach((x, i) => { const h = Math.min(200, x * 60); s += `<rect x="${330 + i * 55}" y="${240 - h}" width="36" height="${h}" fill="${v.k > 1 ? '#d6453d' : '#1f8a5b'}"/><text x="${348 + i * 55}" y="258" font-size="11" text-anchor="middle">${i}周</text>`; });
    res.innerHTML = s + '</svg>' + `3周後の大きさ ×${nf(v.k ** 3, 2)} — ${v.k > 1 ? '<span class="pos">広がります。</span> 事実確認・関門の強化・公式の締め切りが、係数を1未満に引き下げる仕組みです。' : '<span class="neg">収まります。</span>'}`;
  });
  box.appendChild(el('p', 'mute', '模擬図です。ループ全体の増幅係数を測った研究は、このシリーズでは引用していません。'));
};

/* 14장: 층별 지표 계기판 + 시나리오 */
W.gauges = (box, cfg) => {
  const grid = el('div', 'gg'); box.appendChild(grid);
  const btn = el('div', 'clsb'); box.appendChild(btn);
  const res = el('div', 'res'); box.appendChild(res);
  const draw = sc => {
    grid.innerHTML = cfg.layers.map(L => `<div class="ggl"><b>${esc(L.name)}</b>${L.items.map(it => `<div class="gi ${sc != null && it.s && it.s.includes(sc) ? 'on' : ''}"><span>${esc(it.t)}</span><em>${esc(it.v)}</em><small>${esc(it.d)} · <span class="badge g${(it.g || 'D')[0]}">${esc(it.g || '未確保')}</span></small></div>`).join('')}</div>`).join('');
  };
  cfg.sc.forEach((s, k) => { const b = el('button', null, esc(s[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = esc(s[1]); }; btn.appendChild(b); });
  draw(null); res.textContent = 'シナリオボタンを押すと、そのシナリオに傾くとき先に動く指標が強調されます。';
};

/* 종장: 나의 열쇠 点검표 */
W.checklist = (box, cfg) => {
  const K = 'lk-checklist-v1';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  const list = el('div', 'chk col'); box.appendChild(list);
  const res = el('div', 'res'); box.appendChild(res);
  const go = () => { const n = cfg.items.filter((_, i) => st[i]).length; res.innerHTML = `${cfg.items.length}個中<span class="big">${n}個</span>が「はい」` + `<div class="bar"><i style="width:${n / cfg.items.length * 100}%"></i></div>` + (n < cfg.items.length ? '今日もう1つだけ変えてみてください。' : '全部できました。家族にもすすめてみてください。'); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } };
  cfg.items.forEach((t, i) => { const lb = el('label', null, `<input type="checkbox" ${st[i] ? 'checked' : ''}> ${esc(t)}`); $('input', lb).onchange = e => { st[i] = e.target.checked; go(); }; list.appendChild(lb); });
  go();
  box.appendChild(el('p', 'mute', '結果はこのブラウザにだけ残り、どこにも送りません。'));
};

/* ---------- 퀴즈·복사·부팅 ---------- */
function boot() {
  $$('[data-w]').forEach(b => { const f = W[b.dataset.w]; if (!f) return; let cfg = {}; try { cfg = JSON.parse(b.dataset.c || '{}'); } catch (e) { } try { f(b, cfg); } catch (e) { b.innerHTML = '<p class="mute">この実験はこのブラウザでは開けませんでした。</p>'; console.error(e); } });
  $$('.quiz').forEach(q => {
    const a = +q.dataset.a, bs = $$('button', q), ex = $('.ex', q);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (q.dataset.done) return; q.dataset.done = 1;
      b.classList.add(i === a ? 'ok' : 'no'); if (i !== a) bs[a].classList.add('ok');
      $('b', ex).textContent = i === a ? '正解です。 ' : '見直すと '; ex.hidden = false;
    }));
  });
  $$('.copy[data-t]').forEach(b => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.t).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'コピーしました'; setTimeout(() => b.textContent = 'コピー', 1500); }).catch(() => { b.textContent = '手動で選択してコピーしてください'; });
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

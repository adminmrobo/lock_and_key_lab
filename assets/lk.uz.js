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
  if (!isFinite(s)) return 'Amalda cheksiz';
  const Y = 31557600;
  if (s < 1) return '1 soniyadan kam';
  if (s < 60) return `${nf(s, 1)} soniya`;
  if (s < 3600) return `${nf(s / 60, 1)} daqiqa`;
  if (s < 86400) return `${nf(s / 3600, 1)} soat`;
  if (s < Y) return `${nf(s / 86400, 1)} kun`;
  const y = s / Y;
  if (y < 1e4) return `taxminan ${nf(y, 1)} yil`;
  if (y < 1e8) return `taxminan ${nf(y / 1e4, 1)} oʻn ming yil`;
  if (y < 1e12) return `taxminan ${nf(y / 1e8, 1)} yuz million yil`;
  return `taxminan ${sci(y)} yil`;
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
  return `<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ustunli diagramma">` + items.map(([lab, v, col, txt], i) => {
    const w = Math.max(2, tr(Math.abs(v)) / m * (W - 290));
    const y = 12 + i * (h + 12);
    return `<text x="6" y="${y + 17}" font-size="13" fill="#3b4450">${esc(String(lab).length > 12 ? String(lab).slice(0, 12) + "…" : lab)}<title>${esc(lab)}</title></text><rect x="150" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3d63c9'}"/><text x="${156 + w}" y="${y + 17}" font-size="12.5" fill="#1d2430">${txt != null ? esc(txt) : nf(v) + unit}</text>`;
  }).join('') + '</svg>';
}

/* ---------- 3D 산Nuqta도(캔버스, 끌어서 돌리기) ---------- */
function view3d(box, cfg) {
  const wrap = el('div', 'v3');
  const cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cfg.aria || '3D koordinata rasmi');
  wrap.appendChild(cv);
  const legend = el('div', 'v3l mute', 'Sudrab aylantiring. Nuqtani bossangiz, nomi chiqadi.' + (cfg.mock !== false ? ' · Koordinatalar tushuntirish uchun olingan taxminiy qiymatlar.' : ''));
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
    if (best >= 0) { const p = st.pts[best]; info.innerHTML = `<b>${esc(p.l || 'Nuqta')}</b> · ${esc(ax3(cfg.axes, p))}${p.n ? '<br>' + esc(p.n) : ''}`; }
  });
  const ax3 = (a, p) => `${a ? a[0] : 'x'} ${nf(p.x, 2)}, ${a ? a[1] : 'y'} ${nf(p.y, 2)}, ${a ? a[2] : 'z'} ${nf(p.z, 2)}`;
  const alt = el('details', 'v3t'); box.appendChild(alt);
  const fillAlt = () => { const named = st.pts.length > 60 ? [] : st.pts.filter(p => p.l); alt.innerHTML = `<summary>Nuqtalar roʻyxatini jadvalda koʻrish (${named.length || st.pts.length} ta)</summary>` + (named.length ? `<table class="parts"><tr><th>Nuqta</th><th>${esc((cfg.axes||['x'])[0])}</th><th>${esc((cfg.axes||['','y'])[1])}</th><th>${esc((cfg.axes||['','','z'])[2])}</th><th>Izoh</th></tr>` + named.map(p => `<tr><td>${esc(p.l)}</td><td>${nf(p.x, 2)}</td><td>${nf(p.y, 2)}</td><td>${nf(p.z, 2)}</td><td>${esc(p.n || '')}</td></tr>`).join('') + '</table>' : '<p class="mute">Nomsiz nuqtalar bilan shaklni koʻrsatuvchi rasm.</p>') + (cfg.meshLabel ? `<p class="mute">${esc(cfg.meshLabel)}</p>` : ''); };
  fillAlt();
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(wrap);
  size(); draw();
  return { set(pts) { st.pts = pts; st.sel = -1; draw(); fillAlt(); }, draw, st };
}

const W = {};

/* 공통: 3D 산Nuqta도 */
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
        row.appendChild(el('div', 'ex', (right ? '<b>Toʻgʻri.</b> ' : '<b>Qayta koʻrsak,</b> ') + esc(it.why)));
        score.innerHTML = `${done}/${cfg.items.length} tasini yechdingiz, ${ok} tasi toʻgʻri.`;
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
  const sl = sliders(box, [['d', 'Sanani surish', 0, days, step, days, '', v => new Date(t0 + v * 864e5).toISOString().slice(0, 10)]], v => {
    const cur = t0 + v.d * 864e5;
    let s = `<svg class="g" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Xronologiya">`;
    lanes.forEach((l, i) => { const y = 24 + i * lh; s += `<text x="6" y="${y + 5}" font-size="12.5" fill="#4a5562">${esc(l)}</text><line x1="120" x2="${Wd - 20}" y1="${y}" y2="${y}" stroke="#e3e8ee"/>`; });
    (cfg.ticks || []).forEach(tk => { const x = X(Date.parse(tk)); s += `<line x1="${x}" x2="${x}" y1="10" y2="${H - 22}" stroke="#eef1f5"/><text x="${x}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#7a8492">${tk.slice(2, cfg.tickLen || 10)}</text>`; });
    ev.forEach((e, k) => { const y = 24 + lanes.indexOf(e.lane) * lh, x = X(e.t0), on = e.t0 <= cur; s += `<circle cx="${x}" cy="${y}" r="${on ? 7 : 4}" fill="${on ? (e.c || '#3d63c9') : '#cfd6df'}"><title>${esc((e.dl || e.d) + ' ' + e.t)}</title></circle>`; });
    const xc = X(cur); s += `<line x1="${xc}" x2="${xc}" y1="8" y2="${H - 20}" stroke="#d6453d" stroke-dasharray="4 3"/>`;
    svgBox.innerHTML = s + '</svg>';
    const shown = ev.filter(e => e.t0 <= cur);
    list.innerHTML = shown.slice().reverse().map(e => `<div class="tle"><b>${esc(e.dl || e.d)}</b> <span class="lane">${esc(e.lane)}</span> ${esc(e.t)}${e.g ? ` <span class="badge g${e.g[0]}">${esc(e.g)}</span>` : ''}${e.n ? `<div class="mute">${esc(e.n)}</div>` : ''}</div>`).join('') || '<div class="mute">Bu sanagacha voqea yoʻq.</div>';
  });
  box.appendChild(list);
};

/* 0·11장: 2^n 크기 비교 */
W.pow2 = (box) => {
  const ref = [['Dunyo aholisi (taxm. 8.2 mlrd)', Math.log2(8.2e9)], ['Koinot yoshi (soniya, taxm. 4.4×10^17)', Math.log2(4.35e17)], ['Koinotdagi atomlar soni (taxm. 10^80)', 80 * Math.log2(10)], ['Odatiy meʼyor 2^128', 128]];
  sliders(box, [['n', 'Daraja n (2 ning n-darajasi)', 16, 1000, 1, 128]], (v, res) => {
    const d10 = v.n * Math.log10(2);
    res.innerHTML = `2<sup>${v.n}</sup> ≈ 10<sup>${nf(d10, 1)}</sup> (taxm. ${Math.floor(d10) + 1} xonali)` +
      bars(ref.map(([l, b]) => [l, b, '#9aa3ad', `2^${nf(b, 1)}`]).concat([[`Tanlangan 2^${v.n}`, v.n, '#d6453d', `2^${v.n}`]]), { max: 1000 }) +
      `<p class="mute">Ustun uzunligi — daraja (n). Ustun 1 ga uzaysa ham, haqiqiy qiymat ikki baravar oshadi. 2^1000 soni 2^128 dan taxminan 10 ning ${nf((1000 - 128) * Math.log10(2), 0)}-darajasi marta katta.</p>`;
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
  [a, b].forEach((i, k) => { i.type = 'text'; i.className = 'txtin'; i.setAttribute('aria-label', `Kirish ${k + 1}`); i.autocomplete = 'off'; });
  box.appendChild(el('p', 'mute', 'Haqiqiy parolingizni kiritmang. Hisob faqat shu brauzerda bajariladi va hech qayerga yuborilmaydi.'));
  box.append(a, b);
  const res = el('div', 'res'); box.appendChild(res);
  const run = async () => {
    const [x, y] = await Promise.all([sha256hex(a.value), sha256hex(b.value)]);
    if (!x) { res.textContent = 'Bu brauzer xesh hisoblashni qoʻllab-quvvatlamaydi.'; return; }
    let diff = 0; for (let i = 0; i < 64; i++) { const d = parseInt(x[i], 16) ^ parseInt(y[i], 16); diff += (d & 1) + (d >> 1 & 1) + (d >> 2 & 1) + (d >> 3 & 1); }
    const mark = (h, o) => h.split('').map((ch, i) => ch === o[i] ? `<span>${ch}</span>` : `<span class="hd">${ch}</span>`).join('');
    res.innerHTML = `<div class="hx">${mark(x, y)}</div><div class="hx">${mark(y, x)}</div>256 bitdan <span class="big">${diff} bit</span> farq qiladi (tasodifiy boʻlsa, oʻrtacha 128 bit). Kirish uzunligidan qatʼi nazar, chiqish doim 64 belgi.`;
  };
  a.addEventListener('input', run); b.addEventListener('input', run); run();
};

/* 1장: 솔트 전후 산Nuqta도 */
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
W.salt = (box) => {
  const pw = ['123456', 'password', '123456', 'qwerty', '123456', 'iloveyou', 'password', '123456', 'sunshine', 'qwerty', '123456', 'princess', 'password', 'dragon', '123456', 'monkey'];
  const users = pw.map((p, i) => ({ u: `Aʼzo${i + 1}`, p, s: (fnv('salt' + i) % 4096) }));
  const row = el('div', 'chk', '<label><input type="checkbox"> Tuzni yoqish (har bir aʼzoga boshqa 12 bitli tuz)</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area);
  const res = el('div', 'res'); box.appendChild(res);
  const colors = { '123456': '#d6453d', password: '#3d63c9', qwerty: '#1f8a5b', iloveyou: '#c98318', sunshine: '#7a5bd1', princess: '#e0679c', dragon: '#20a39e', monkey: '#6b7a8f' };
  const draw = on => {
    const W0 = 560, H0 = 300;
    const pts = users.map(x => { const h = fnv(on ? x.s + ':' + x.p : x.p); return { x: 30 + (h & 0xffff) / 65535 * (W0 - 60), y: 20 + (h >>> 16) / 65535 * (H0 - 40), c: colors[x.p], l: x.p }; });
    const uniq = new Set(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y))).size;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Xesh nuqtali diagrammasi">` + pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${p.c}" fill-opacity=".55"><title>${p.l}</title></circle>`).join('') + '</svg>';
    res.innerHTML = on ? `16 aʼzo → ${uniq} ta nuqta. Bir xil parollar ham hammasi tarqalib ketdi. Oldindan tayyorlangan javoblar jadvali foydasiz boʻladi, hujumchi esa har bir aʼzo uchun alohida hisoblashi kerak.` : `16 aʼzo bor, lekin nuqtalar atigi ${uniq} ta. '123456' ni ishlatgan 5 kishi bitta nuqtada ustma-ust turibdi: bittasini yechsangiz, beshtasi birga yechiladi.`;
  };
  $('input', row).addEventListener('change', e => draw(e.target.checked)); draw(false);
  box.appendChild(el('p', 'mute', 'Oʻqlar — xesh qiymati boshini ikki songa boʻlib olingan koordinatalar (oʻxshatish), xesh esa tushuntirish uchun soddalashtirilgan funksiya.'));
};

/* 1장: 다 푸는 데 걸리는 시간 계산기 */
W.crack = (box, cfg) => {
  const sets = [['Kichik harflar, 26 xil', 26], ['Kichik harf+raqam, 36 xil', 36], ['Katta-kichik harf+raqam, 62 xil', 62], ['Klaviatura belgilari, 95 xil', 95]];
  const meth = [['MD5 (tez xesh)', 219.5e9], ['SHA-256 (tez xesh)', 27.7e9], ['bcrypt narxi 5', 304.8e3], ['bcrypt narxi 12', 304.8e3 / 128], ['Argon2id (2GiB, model)', 15]];
  let ci = 1, mi = 0;
  const s1 = select(box, 'Belgi turlari', sets.map(s => s[0]), v => { ci = v; go(); });
  const s2 = select(box, 'Xizmatning saqlash usuli', meth.map(m => m[0]), v => { mi = v; go(); }); s1.value = 1;
  let vals, res;
  const go = () => {
    const N = Math.pow(sets[ci][1], vals.L), rate = meth[mi][1] * vals.G, t = N / rate;
    res.innerHTML = `Mumkin boʻlgan parollar soni ${sci(N)} ta · soniyasiga ${sci(rate)} marta tekshiriladi<br>Barcha variantlarni tekshirish vaqti <span class="big ${t > 3.15e9 ? 'neg' : 'pos'}">${dur(t)}</span> (oʻrtachasi uning yarmi)` +
      bars(meth.map(([l, r]) => [l, N / (r * vals.G), l === meth[mi][0] ? '#d6453d' : '#9aa3ad', dur(N / (r * vals.G))]), { log: true }) +
      '<p class="mute">Bu tasodifiy tanlangan parol uchun yuqori chegara. Odam tanlagan parollar sizib chiqqan lugʻatlar tufayli ancha tez yechiladi. Argon2id tezligi xotira sozlamasiga qarab katta farq qiladigan model qiymati.</p>';
  };
  res = sliders(box, [['L', 'Parol uzunligi', 4, 20, 1, 8, 'belgi'], ['G', 'GPU soni', 1, 1000, 1, 1, 'ta']], v => { vals = v; if (res) go(); });
  go();
};

/* 2장: 전화번호 해시 되돌리기 */
W.phonehash = (box) => {
  const m = [['SHA-256 (tuzsiz)', 27.7e9], ['bcrypt narxi 12', 304.8e3 / 128], ['Maxfiy kalit (qalampir) qoʻshilgan xesh', 0]];
  let mi = 0, vals, res;
  select(box, 'Ishlov usuli', m.map(x => x[0]), v => { mi = v; go(); });
  const go = () => {
    const N = vals.N * 1e6;
    if (m[mi][1] === 0) { res.innerHTML = `${nf(N)} ta nomzodning hammasini xeshlasa ham <span class="big neg">solishtirib boʻlmaydi</span><br>Maxfiy kalitni bilmasa, bir xil xeshni hosil qilib boʻlmaydi. Biroq kalit ham birga sizib chiqsa, birinchi qatorga qaytiladi.`; return; }
    const t = N / (m[mi][1] * vals.G);
    res.innerHTML = `${nf(N)} ta nomzod → hammasini hisoblash uchun <span class="big pos">${dur(t)}</span><br>${t < 86400 ? 'Bir kun ichida tugaydi. Nomzodlari kam qiymatni faqat xesh bilan yashirib boʻlmaydi.' : 'Vaqt ketadi, lekin texnologiya arzonlashgani sari qisqaradi.'}`;
  };
  res = sliders(box, [['N', 'Nomzodlar soni (million)', 1, 1000, 1, 100, 'million'], ['G', 'GPU soni', 1, 100, 1, 1, 'ta']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '010 dan keyingi 8 raqam = 100,000,000 ta. Tezlik sifatida bitta RTX 5090 dagi hashcat oʻlchovi (SHA-256 taxm. 27.7 mlrd/soniya) olindi.'));
};

/* 2장: 차이니스 월 시뮬레이터 */
W.cwall = (box) => {
  const sets = [['Banklar toʻqnashuv guruhi', ['A bank', 'B bank', 'C bank']], ['Telekom toʻqnashuv guruhi', ['D telekom', 'E telekom', 'F telekom']]];
  const seen = new Set();
  const grid = el('div', 'cw'); box.appendChild(grid);
  const res = el('div', 'res'); box.appendChild(res);
  const reset = el('button', 'copy', 'Boshidan'); reset.type = 'button'; reset.onclick = () => { seen.clear(); draw('Xodim Kim OO ishni boshladi. Istalgan maʼlumotni ochib koʻring.'); }; box.appendChild(reset);
  const allowed = co => { const set = sets.find(s => s[1].includes(co))[1]; const viewed = set.filter(c => seen.has(c)); return viewed.length === 0 || viewed.includes(co); };
  function draw(msg) {
    grid.innerHTML = '';
    sets.forEach(([name, cos]) => {
      const col = el('div', 'cwc', `<b>${name}</b>`);
      cos.forEach(co => {
        const ok = allowed(co), b = el('button', ok ? (seen.has(co) ? 'seen' : '') : 'deny', `${co} maʼlumotlari ${seen.has(co) ? '(koʻrilgan)' : ok ? '' : '(bloklangan)'}`);
        b.type = 'button';
        b.onclick = () => { if (!allowed(co)) { draw(`<span class="pos">Rad etildi</span> — shu toʻqnashuv guruhidagi boshqa kompaniya maʼlumotlarini allaqachon koʻrgansiz, shuning uchun ${co} maʼlumotlarini ochib boʻlmaydi.`); return; } seen.add(co); draw(`<span class="neg">Ruxsat</span> — ${co} maʼlumotlari ochildi. Endi ${name} dagi boshqa kompaniyalar maʼlumotlari yopiladi.`); };
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
    res.innerHTML = msg;
  }
  draw('Xodim Kim OO ishni boshladi. Istalgan maʼlumotni ochib koʻring.');
  box.appendChild(el('p', 'mute', 'Taxminiy maʼlumot. Qoidaning "shu paytgacha koʻrilganlar"ga qarab oʻzgarishi — bu modelning asosiy gʻoyasi (Brewer·Nash 1989).'));
};

/* 2장: 3D 사람 상자 */
W.peoplebox = (box) => {
  const v3 = view3d(box, { axes: ['Yosh guruhi (10)', 'Viloyat (17)', 'Jins (2)'], range: [[0, 9], [0, 16], [0, 1]], aria: 'Taxminiy aholi 3D qutisi' });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sliders(box, [['N', 'Taxminiy aholi soni', 100, 3000, 100, 600, 'kishi']], (v, res) => {
    seed = 7;
    const cells = new Map(), pts = [];
    for (let i = 0; i < v.N; i++) { const a = Math.min(9, Math.floor(-Math.log(1 - rnd() * 0.99) * 3)), r = Math.floor(Math.pow(rnd(), 1.8) * 17), s = rnd() < .5 ? 0 : 1; const k = a + ',' + r + ',' + s; cells.set(k, (cells.get(k) || 0) + 1); pts.push([a, r, s, k]); }
    let solo = 0;
    const P = pts.map(([a, r, s, k]) => { const one = cells.get(k) === 1; if (one) solo++; return { x: a + (rnd() - .5) * .6, y: r + (rnd() - .5) * .6, z: s + (rnd() - .5) * .3, c: one ? '#d6453d' : '#9aa3ad', r: one ? 4 : 2.2, l: one ? 'Yolgʻiz qutilar' : '' }; });
    v3.set(P);
    res.innerHTML = `340 ta qutida ${nf(v.N)} kishi → yolgʻiz qutidagi odamlar <span class="big pos">${nf(solo)} kishi (${nf(solo / v.N * 100, 1)}%)</span><br>Qizil nuqtalar — faqat shu uch maʼlumot bilan aniqlanadigan odamlar. Yana bitta belgi qoʻshilsa, qutilar soni koʻpaytma boʻyicha oshadi va qizil nuqtalar keskin koʻpayadi.`;
  });
};

/* 3장: 30초 장난감 OTP */
W.otp = (box) => {
  const res = el('div', 'res'); box.appendChild(res);
  let key = 734921;
  sliders(box, [['k', 'Telefon va server boʻlishgan maxfiy kalit', 100000, 999999, 1, key]], v => { key = v.k; tick(); });
  function tick() {
    const now = Math.floor(Date.now() / 1000), slot = Math.floor(now / 30), left = 30 - now % 30;
    const code = Number((BigInt(key) * BigInt(slot)) % 1000000n).toString().padStart(6, '0');
    res.innerHTML = `Vaqt oraligʻi raqami = joriy soniya ÷ 30 ning butun qismi = <b>${slot.toLocaleString()}</b><br>Oʻyinchoq kod = (kalit × oraliq raqami) mod 1,000,000 = <span class="big">${code}</span> · ${left} soniyadan keyin oʻzgaradi` +
      `<div class="bar"><i style="width:${left / 30 * 100}%"></i></div>`;
  }
  tick(); setInterval(tick, 1000);
  box.appendChild(el('p', 'mute', 'Haqiqiy TOTP koʻpaytirish emas, HMAC (maxfiy kalit qoʻshiladigan xesh) ishlatadi (RFC 6238). Bu faqat printsipi bir xil boʻlgan oʻyinchoq.'));
};

/* 3장: 쿠키 수 kishi 타임라인 */
W.cookie = (box) => {
  sliders(box, [['S', 'Sessiya davomiyligi', 1, 720, 1, 168, 'soat'], ['R', 'Qayta tasdiqlash davri (0=yoʻq)', 0, 168, 1, 0, 'soat'], ['T', 'Cookie oʻgʻirlangan vaqt', 0, 720, 1, 24, 'soatdan keyin']], (v, res) => {
    const end = v.R > 0 ? Math.min(v.S, (Math.floor(v.T / v.R) + 1) * v.R) : v.S;
    const win = Math.max(0, end - v.T);
    const Wd = 560, sc = x => 20 + x / 720 * (Wd - 40);
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 80" role="img" aria-label="Cookie umri ustuni"><rect x="${sc(0)}" y="18" width="${sc(v.S) - sc(0)}" height="20" fill="#cfe0ff"/><rect x="${sc(v.T)}" y="18" width="${Math.max(0, sc(v.T + win) - sc(v.T))}" height="20" fill="#d6453d"/><line x1="${sc(v.T)}" x2="${sc(v.T)}" y1="10" y2="46" stroke="#2b2b33"/><text x="${sc(0)}" y="62" font-size="12">Kirish</text><text x="${Math.min(sc(v.T), Wd - 80)}" y="62" font-size="12" fill="#d6453d">Oʻgʻirlik</text><text x="${Math.min(sc(v.S), Wd - 60)}" y="76" font-size="12">Sessiya tugashi</text></svg>` +
      (v.T >= v.S ? 'Oʻgʻirlik paytida sessiya allaqachon tugagan. <span class="neg big">Foydalanish vaqti 0</span>' : `Hujumchi parol va OTPsiz 'siz' boʻlib harakat qila oladigan vaqt <span class="big pos">${nf(win, 0)} soat</span>`) +
      '<p class="mute">Sessiyani qisqa qilib, muhim ishlar oldidan qayta tasdiqlatsangiz, oʻgʻirlangan cookiening qadri tushadi. Hujum usullari bu yerda koʻrib chiqilmaydi.</p>';
  });
};

/* 4장: 몇 비트 계산기 */
W.bits = (box) => {
  const A = [['Tugʻilgan yil (taxm. 80 xil)', 80], ['Tugʻilgan kun (oy·kun, 365 xil)', 365], ['Jins (2 xil)', 2], ['Tuman/shahar (taxm. 250 ta)', 250], ['Kasb guruhi (taxm. 20 xil, notekis)', 12], ['Oʻqigan maktab (taxm. 2,000 ta, notekis)', 600], ['Tez-tez boradigan mahalla kafesi', 50]];
  const box2 = el('div', 'chk'); box.appendChild(box2);
  const res = el('div', 'res'); box.appendChild(res);
  const on = new Set([0, 2, 3]);
  A.forEach(([l], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; box2.appendChild(lb); });
  const go = () => {
    const POP = 51.7e6, need = Math.log2(POP);
    let b = 0; on.forEach(i => b += Math.log2(A[i][1]));
    const left = POP / Math.pow(2, b);
    res.innerHTML = `Toʻplangan maʼlumot <span class="big">${nf(b, 1)} bit</span> / kerakli maʼlumot taxm. ${nf(need, 1)} bit<br>Qolgan nomzodlar ${left < 1 ? '<span class="pos big">1 kishi yoki kamroq — aniqlandi</span>' : `taxminan <b>${nf(left, 0)}</b> kishi`}` +
      bars([['Koreya aholisi', POP, '#9aa3ad', '51,700,000 kishi'], ['Qolgan nomzodlar', Math.max(1, left), left < 1 ? '#d6453d' : '#3d63c9', left < 1 ? '1 kishi' : nf(left, 0) + 'kishi']], { log: true });
  };
  go();
  box.appendChild(el('p', 'mute', 'Belgilar bir-biridan mustaqil va teng taqsimlangan degan farazga asoslangan taxmin. Kiritilganlar saqlanmaydi.'));
};

/* 4장: 베이지안 위험 Nuqta수 */
W.bayes = (box) => {
  const clues = [['Notanish qurilma', 0.2], ['Xorijiy IP', 0.1], ['Tungi soat 3 da kirish', 0.4], ['Odatdagidan katta pul oʻtkazmasi', 0.25], ['Odatiy qurilma·joylashuv', 3]];
  let res;
  const on = new Set([0]);
  const chk = el('div', 'chk'); box.appendChild(chk);
  clues.forEach(([l, lr], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l} (ehtimollik nisbati ×${lr})`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; chk.appendChild(lb); });
  let vals;
  const go = () => {
    let odds = vals.p / (100 - vals.p); on.forEach(i => odds *= clues[i][1]);
    const post = odds / (1 + odds) * 100;
    res.innerHTML = `Bu kirishni egasining oʻzi qilgan boʻlish ehtimoli <span class="big ${post < 50 ? 'pos' : 'neg'}">${nf(post, 1)}%</span> → ${post < 20 ? 'Qoʻshimcha tekshiruv (qayta autentifikatsiya, telefon orqali tasdiq) talab qilinadi' : post < 60 ? 'Bildirishnoma yuborib kuzatish' : 'Shundayligicha oʻtkazish'}` +
      bars([['Aprior ehtimollik', vals.p, '#9aa3ad', nf(vals.p, 1) + '%'], ['Aposterior ehtimollik', post, post < 50 ? '#d6453d' : '#1f8a5b', nf(post, 1) + '%']], { max: 100 });
  };
  res = sliders(box, [['p', 'Belgilarni koʻrishdan oldin egasi boʻlish ehtimoli (aprior)', 50, 99.9, 0.1, 99, '%']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', 'Ehtimollik nisbatlari taxminiy qiymatlar. Haqiqiy firibgarlikni aniqlash tizimlari yuzlab belgilarni birga ishlatadi.'));
};

/* 4장: 3D 속성 공간 */
W.attr3d = (box) => {
  const v3 = view3d(box, { axes: ['Tugʻilgan yil', 'Hudud kodi', 'Kasb kodi'], range: [[1950, 2010], [0, 250], [0, 20]], aria: 'Taxminiy aholi nuqtalar buluti' });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < 4000; i++) P.push([1950 + Math.floor(rnd() * 60), Math.floor(Math.pow(rnd(), 1.5) * 250), Math.floor(Math.pow(rnd(), 1.3) * 20)]);
  P.push([1982, 131, 7]);
  sliders(box, [['y', 'Tugʻilgan yil oraligʻi (±yil)', 0, 30, 1, 30, 'yil'], ['r', 'Hudud oraligʻi (±kod)', 0, 125, 1, 125], ['j', 'Kasb oraligʻi (±kod)', 0, 10, 1, 10]], (v, res) => {
    const T = [1982, 131, 7];
    const inn = p => Math.abs(p[0] - T[0]) <= v.y && Math.abs(p[1] - T[1]) <= v.r && Math.abs(p[2] - T[2]) <= v.j;
    let n = 0; const pts = P.map((p, i) => { const k = inn(p); if (k) n++; return { x: p[0], y: p[1], z: p[2], c: i === P.length - 1 ? '#d6453d' : k ? '#3d63c9' : '#dde2e8', r: i === P.length - 1 ? 6 : 2, l: i === P.length - 1 ? 'Qidirilayotgan odam' : '' }; });
    v3.set(pts);
    res.innerHTML = `Shart qutisida qolgan odamlar <span class="big ${n <= 1 ? 'pos' : ''}">${nf(n, 0)} kishi</span>${n <= 1 ? ' — faqat bir kishi qoldi.' : ''}`;
  });
};

/* 5장: 비트 수와 소수 */
W.primes = (box) => {
  sliders(box, [['b', 'Son kattaligi (bit)', 64, 4096, 64, 1024, 'bit']], (v, res) => {
    const ln = v.b * Math.LN2, d = (v.b - 1) * Math.log10(2) - Math.log10(ln) + Math.log10(1);
    res.innerHTML = `Shu kattalikda bitta son tanlansa, uning tub boʻlish ehtimoli ≈ 1/${nf(ln, 0)} (faqat toq sonlar tanlansa 1/${nf(ln / 2, 0)})<br>Shu kattalikdagi tub sonlar soni ≈ <span class="big">10<sup>${nf(d, 0)}</sup> ta</span> · koinotdagi atomlar soni 10<sup>80</sup> dan 10<sup>${nf(d - 80, 0)}</sup> marta koʻp`;
  });
};
/* 5장: 울람 나선 */
W.ulam = (box) => {
  const cv = el('canvas'); cv.className = 'ulam'; box.appendChild(cv);
  sliders(box, [['n', 'Bir tomon kattaligi', 41, 301, 20, 161, '']], (v, res) => {
    const n = v.n, N = n * n, sieve = new Uint8Array(N + 2).fill(1); sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = 0;
    const px = Math.max(1, Math.floor(480 / n)); cv.width = cv.height = n * px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#7a5bd1';
    let x = (n - 1) >> 1, y = x, dx = 1, dy = 0, len = 1, k = 1, cnt = 0;
    outer: while (true) { for (let r = 0; r < 2; r++) { for (let s = 0; s < len; s++) { if (k > N) break outer; if (sieve[k]) { c.fillRect(x * px, y * px, px, px); cnt++; } x += dx; y += dy; k++; } [dx, dy] = [-dy, dx]; } len++; }
    res.innerHTML = `1 dan ${nf(N)} gacha tub sonlar ${nf(cnt)} ta (${nf(cnt / N * 100, 1)}%) · tub sonlar teoremasi kutgani ${nf(N / Math.log(N), 0)} ta`;
  });
};
/* 5장: 나쁜 난수와 겹침 */
W.birthday = (box) => {
  sliders(box, [['P', 'Tanlash mumkin boʻlgan tub sonlar soni (10 ning darajasi)', 2, 300, 1, 150, '', v => '10^' + v], ['M', 'Kalit yaratadigan qurilmalar soni (10 ning darajasi)', 1, 9, 0.1, 6, '', v => '10^' + v]], (v, res) => {
    const lx = 2 * v.M * Math.LN10 - Math.log(2) - v.P * Math.LN10; // ln(M^2/2P)
    const x = Math.exp(lx), p = x > 50 ? 1 : 1 - Math.exp(-x);
    res.innerHTML = `Ikki qurilmaning bir xil tub sonni tanlash ehtimoli ≈ <span class="big ${p > 0.01 ? 'pos' : 'neg'}">${p < 1e-6 ? '10^' + nf(lx / Math.LN10, 0) + '  darajasi (deyarli 0)' : nf(p * 100, 2) + '%'}</span><br>${p > 0.01 ? 'Tasodifiy sonlar yetishmasa, nomzodlar soni keskin kamayadi va toʻqnashuv haqiqatga aylanadi (2012-yil holati).' : 'Yaxshi tasodifiy sonlarda toʻqnashuv deyarli boʻlmaydi.'}`;
  });
  box.appendChild(el('p', 'mute', 'Tugʻilgan kunlar masalasi taxmini 1−e^(−M²/2P). Yoqilgandan keyin tasodifiy sonlari yetishmaydigan qurilma P kichrayganiga teng.'));
};
/* 5장: 공유 소수 최대공taxminan수(장난감 수) */
W.gcd = (box) => {
  const pr = [101, 103, 107, 109, 113, 127, 131, 137];
  let a, b;
  const res = el('div', 'res'); const bt = el('button', 'copy', 'Ikkita yangi kalit yaratish (bitta tub son umumiy)'); bt.type = 'button'; box.append(bt, res);
  const g = (x, y, s) => { while (y) { s.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } return x; };
  bt.onclick = () => { const sh = pr[Math.floor(Math.random() * pr.length)]; let p = sh, q = sh; while (p === sh) p = pr[Math.floor(Math.random() * pr.length)]; while (q === sh || q === p) q = pr[Math.floor(Math.random() * pr.length)]; a = sh * p; b = sh * q; const s = []; const d = g(a, b, s); res.innerHTML = `Ochiq kalit n₁ = <b>${a}</b>, n₂ = <b>${b}</b><br>Yevklid algoritmi: ${s.join(' → ')}<br>EKUB = <span class="big pos">${d}</span> → n₁ = ${d} × ${a / d}, n₂ = ${d} × ${b / d}. Ikki kalit birdaniga yechildi.`; };
  bt.onclick();
  box.appendChild(el('p', 'mute', 'Faqat uch xonali oʻyinchoq sonlar ishlatiladi. Haqiqiy kalitlar ishlatilmaydi.'));
};

/* 6장: 시저 암호와 빈도 */
W.caesar = (box) => {
  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, .15, .77, 4.0, 2.4, 6.7, 7.5, 1.9, .095, 6.0, 6.3, 9.1, 2.8, .98, 2.4, .15, 2.0, .074];
  const ta = el('textarea', 'txtin'); ta.rows = 3; ta.value = cfgText; box.appendChild(ta);
  const out = el('div', 'hx'); const fq = el('div');
  let sh = 3;
  sliders(box, [['s', 'Siljitish soni (kalit)', 0, 25, 1, 3]], v => { sh = v.s; go(); });
  box.append(out, fq);
  function go() {
    const t = ta.value.toLowerCase().replace(/[^a-z ]/g, '');
    const c = t.replace(/[a-z]/g, ch => String.fromCharCode((ch.charCodeAt(0) - 97 + sh) % 26 + 97));
    out.textContent = c.toUpperCase();
    const cnt = new Array(26).fill(0); let tot = 0; for (const ch of c) if (ch >= 'a' && ch <= 'z') { cnt[ch.charCodeAt(0) - 97]++; tot++; }
    const W0 = 560, H0 = 150, bw = (W0 - 20) / 26;
    let s = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Harflar chastotasi">`;
    for (let i = 0; i < 26; i++) { const e = EN[i] / 13 * 100, o = tot ? cnt[i] / tot * 100 / 13 * 100 : 0; s += `<rect x="${10 + i * bw}" y="${120 - e}" width="${bw * .45}" height="${e}" fill="#c9d1db"/><rect x="${10 + i * bw + bw * .45}" y="${120 - o}" width="${bw * .45}" height="${o}" fill="#d6453d"/><text x="${10 + i * bw + bw / 2}" y="138" font-size="10" text-anchor="middle">${String.fromCharCode(65 + i)}</text>`; }
    fq.innerHTML = s + '</svg><p class="mute">Kulrang: ingliz tilidagi standart chastota · qizil: shifrmatn chastotasi. Qizil ustunlar naqshini chapga necha pogʻona surganda kulrangga mos kelishini topsangiz, kalit chiqadi.</p>';
  }
  ta.addEventListener('input', go); go();
};
const cfgText = 'meet me at the old library after the evening lecture and bring the second notebook';

/* 6장: 색 섞기 디피·헬먼 */
W.dh = (box) => {
  const mix = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const css = c => `rgb(${c.map(Math.round).join(',')})`;
  sliders(box, [['a', 'Alisaning maxfiy rangi', 0, 359, 1, 20, '°'], ['b', 'Bobning maxfiy rangi', 0, 359, 1, 200, '°'], ['x', 'Kichik son: Alisaning siri a', 2, 20, 1, 6], ['y', 'Kichik son: Bobning siri b', 2, 20, 1, 15]], (v, res) => {
    const pub = [235, 200, 60], A = mix(pub, hue(v.a)), B = mix(pub, hue(v.b)), KA = mix(B, hue(v.a)), KB = mix(A, hue(v.b));
    const sw = (c, t) => `<div class="sw"><i style="background:${css(c)}"></i>${t}</div>`;
    const p = 23, g = 5, mp = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = r * b % p; return r; };
    const ga = mp(g, v.x), gb = mp(g, v.y);
    res.innerHTML = `<div class="sws">${sw(pub, 'Ochiq rang (hamma koʻradi)')}${sw(A, 'Alice yuborgan rang')}${sw(B, 'Bob yuborgan rang')}${sw(KA, 'Alice yaratgan maxfiy rang')}${sw(KB, 'Bob yaratgan maxfiy rang')}</div>` +
      `<p>Tinglovchi faqat ochiq rangni va ikkalasi yuborgan ranglarni koʻradi. Ikkalasining yakuniy rangi bir xil.</p>` +
      `<p><b>Xuddi shuni sonlarda</b>(p=23, g=5): Alisa 5<sup>${v.x}</sup> mod 23 = <b>${ga}</b> ni, Bob 5<sup>${v.y}</sup> mod 23 = <b>${gb}</b> ni eʼlon qiladi. Alisa ${gb}<sup>${v.x}</sup> mod 23 = <b>${mp(gb, v.x)}</b>, Bob ${ga}<sup>${v.y}</sup> mod 23 = <b>${mp(ga, v.y)}</b> → bir xil maxfiy son.</p>`;
  });
  box.appendChild(el('p', 'mute', 'Boʻyoq oʻxshatishining chegarasi: haqiqiy xavfsizlik "rangni ajratib olish qiyin"ligidan emas, diskret logarifmni topish qiyin degan hisoblash masalasidan keladi.'));
};

/* 6장: 작은 수 RSA */
W.rsa = (box) => {
  const p = 61, q = 53, n = p * q, phi = (p - 1) * (q - 1), e = 17, d = 2753;
  const mp = (b, x, m) => { let r = 1n, B = BigInt(b) % BigInt(m), X = BigInt(x); const M = BigInt(m); while (X > 0n) { if (X & 1n) r = r * B % M; B = B * B % M; X >>= 1n; } return Number(r); };
  sliders(box, [['m', 'Yuboriladigan xabar (son)', 2, 3000, 1, 65]], (v, res) => {
    const c = mp(v.m, e, n), back = mp(c, d, n);
    res.innerHTML = `<table class="parts"><tr><th>Bosqich</th><th>Hisob</th><th>Natija</th></tr><tr><td>Kalit yaratish</td><td>p=61, q=53 → n=p×q, φ=(p−1)(q−1)=${phi}</td><td>Ochiq kalit (n=${n}, e=${e}) · Maxfiy kalit d=${d}</td></tr><tr><td>Qulflash (har kim)</td><td>c = ${v.m}<sup>17</sup> mod ${n}</td><td><b>${c}</b></td></tr><tr><td>Ochish (faqat maxfiy kalit egasi)</td><td>m = ${c}<sup>2753</sup> mod ${n}</td><td><b class="neg">${back}</b></td></tr></table>` +
      `Hujumchi d ni bilish uchun n=${n} ni 61×53 ga ajratishi kerak. Bu kattalikdagi son darhol ajraladi, ammo 600 xonadan uzun n ni ajratish usuli maʼlum emas (7-bob).`;
  });
};

/* 6장: 일회용 패드 재사용 */
W.otpad = (box) => {
  const m1 = 'ATTACK AT DAWN', m2 = 'RETREAT AT TEN';
  const pad = Array.from({ length: 14 }, (_, i) => (fnv('pad' + i) % 256));
  const hx = a => a.map(x => x.toString(16).padStart(2, '0')).join(' ');
  const b = s => Array.from(s).map(c => c.charCodeAt(0));
  const c1 = b(m1).map((x, i) => x ^ pad[i]), c2 = b(m2).map((x, i) => x ^ pad[i]), x12 = c1.map((x, i) => x ^ c2[i]), mm = b(m1).map((x, i) => x ^ b(m2)[i]);
  box.insertAdjacentHTML('beforeend', `<table class="parts"><tr><td>Shifrmatn 1</td><td class="hx">${hx(c1)}</td></tr><tr><td>Shifrmatn 2</td><td class="hx">${hx(c2)}</td></tr><tr><td>Shifrmatn1 XOR Shifrmatn2</td><td class="hx">${hx(x12)}</td></tr><tr><td>Ochiq matn1 XOR Ochiq matn2</td><td class="hx">${hx(mm)}</td></tr></table><p>Pastdagi ikki qator bir xil. Bir xil padni ikki marta ishlatsangiz, pad oʻchib ketadi va faqat ikki ochiq matn orasidagi bogʻliqlik qoladi: birini taxmin qilsangiz, ikkinchisi yechiladi. Venona loyihasi aynan shu tirqishdan foydalangan.</p>`);
};

/* 7장: 유한체 위 타원곡선 Nuqta 덧셈 */
W.ecc = (box) => {
  const p = 97, A = 2, B = 3, pts = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x * x * x + A * x + B)) % p === 0) pts.push([x, y]);
  const mod = (a) => ((a % p) + p) % p, inv = a => { let r = 1, b = mod(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
  const add = (P, Q) => { if (!P) return Q; if (!Q) return P; if (P[0] === Q[0] && mod(P[1] + Q[1]) === 0) return null; const l = P[0] === Q[0] ? mod((3 * P[0] * P[0] + A) * inv(2 * P[1])) : mod((Q[1] - P[1]) * inv(Q[0] - P[0])); const x = mod(l * l - P[0] - Q[0]); return [x, mod(l * (P[0] - x) - P[1])]; };
  const area = el('div'); box.appendChild(area);
  let G = pts[3];
  sliders(box, [['k', 'G nuqtani necha marta qoʻshamiz (k)', 1, 40, 1, 7]], (v, res) => {
    let Q = null; const path = []; for (let i = 0; i < v.k; i++) { Q = add(Q, G); path.push(Q); }
    const W0 = 420, s = W0 / p;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${W0}" style="max-width:420px" role="img" aria-label="Chekli maydon ustidagi elliptik egri chiziq nuqtalari">` + pts.map(([x, y]) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="2.3" fill="#9aa3ad"/>`).join('') +
      path.filter(Boolean).map(([x, y], i) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="${i === path.length - 1 ? 6 : 3.4}" fill="${i === path.length - 1 ? '#d6453d' : '#f0a59f'}"/>`).join('') + `<circle cx="${G[0] * s + 2}" cy="${W0 - G[1] * s - 2}" r="6" fill="none" stroke="#3d63c9" stroke-width="2"/></svg>`;
    res.innerHTML = `y² = x³ + 2x + 3 (mod 97) egri chizigʻidagi ${pts.length} ta nuqta. G = (${G[0]}, ${G[1]}) ni ${v.k} marta qoʻshgan nuqta Q = ${Q ? `(${Q[0]}, ${Q[1]})` : 'cheksizlikdagi nuqta'}<br>Nuqtalar tarqalib sakrashini kuzating. Faqat Q ga qarab k ni teskari topish — 'elliptik egri chiziq diskret logarifmi' masalasi.`;
  });
};

/* 7장: 좋은 기저와 나쁜 기저 */
W.lattice = (box) => {
  const good = [[1, 0], [0, 1]], bad = [[7, 5], [11, 8]]; // det = 1, oʻsha panjara
  let useBad = false;
  const row = el('div', 'chk', '<label><input type="checkbox"> Yomon bazis vektorlarga (ochiq kalit) almashtirish</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area); const res = el('div', 'res'); box.appendChild(res);
  let tgt = [3.38, 2.71];
  const draw = () => {
    const Bs = useBad ? bad : good, det = Bs[0][0] * Bs[1][1] - Bs[0][1] * Bs[1][0];
    const ix = [Bs[1][1] / det, -Bs[1][0] / det], iy = [-Bs[0][1] / det, Bs[0][0] / det];
    const c0 = Math.round(tgt[0] * ix[0] + tgt[1] * iy[0]), c1 = Math.round(tgt[0] * ix[1] + tgt[1] * iy[1]);
    const found = [c0 * Bs[0][0] + c1 * Bs[1][0], c0 * Bs[0][1] + c1 * Bs[1][1]], truth = [Math.round(tgt[0]), Math.round(tgt[1])];
    const S = 40, O = [40, 280], P = (x, y) => [O[0] + x * S, O[1] - y * S];
    let s = '<svg class="g" viewBox="0 0 420 320" style="max-width:520px" role="img" aria-label="Ikki oʻlchovli panjara">';
    for (let x = -1; x <= 9; x++) for (let y = -1; y <= 7; y++) { const [a, b] = P(x, y); s += `<circle cx="${a}" cy="${b}" r="3" fill="#9aa3ad"/>`; }
    Bs.forEach((v, i) => { const [a, b] = P(v[0], v[1]); s += `<line x1="${O[0]}" y1="${O[1]}" x2="${a}" y2="${b}" stroke="${i ? '#1f8a5b' : '#3d63c9'}" stroke-width="3"/>`; });
    const [tx, ty] = P(...tgt), [fx, fy] = P(...found); s += `<circle cx="${tx}" cy="${ty}" r="6" fill="#c98318"/><circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#d6453d" stroke-width="3"/>`;
    area.innerHTML = s + '</svg>';
    const ok = found[0] === truth[0] && found[1] === truth[1];
    res.innerHTML = `Toʻq sariq nuqtaga (nishon) eng yaqin panjara nuqtasi (${truth}). Hozirgi bazis vektorlar bilan yaxlitlab topilgan nuqta (${found}) → ${ok ? '<span class="neg">toʻgʻri</span>' : '<span class="pos">Notoʻgʻri — boshqa nuqta</span>'}<br>${useBad ? 'Panjara oʻsha, lekin uzun va qiya bazis vektorlari bilan notoʻgʻri nuqta chiqadi. 2 oʻlchovda ham shunday, yuzlab oʻlchovda esa topish deyarli imkonsiz boʻladi.' : 'Tekis bazis vektorlari (maxfiy kalit) bilan oddiy yaxlitlashning oʻzi toʻgʻri javob beradi.'}`;
  };
  $('input', row).onchange = e => { useBad = e.target.checked; draw(); };
  area.addEventListener('click', e => { const r = area.firstChild.getBoundingClientRect(); const sx = 420 / r.width; tgt = [((e.clientX - r.left) * sx - 40) / 40, (280 - (e.clientY - r.top) * sx) / 40]; draw(); });
  draw();
  box.appendChild(el('p', 'mute', 'Rasmni bossangiz, nishon nuqta koʻchadi. Ikkala bazis vektorlar toʻplami bir xil panjarani hosil qiladi (determinant 1).'));
};

/* 8장: 해시 사슬 놀이터 */
W.chain = (box) => {
  const txt = ['Birinchi blok: Moa → Sia 3 tanga', 'Haru → Doktor 1 tanga', 'Sia → AbaBot 2 tanga', 'Doktor → Moa 5 tanga', 'Meva pashshasi → Haru 1 tanga'];
  const rows = [], orig = [];
  const wrap = el('div', 'chain'); box.appendChild(wrap);
  txt.forEach((t, i) => { const r = el('div', 'blk', `<b>Blok ${i}</b><input class="txtin" type="text" value="${esc(t)}" aria-label="Blok ${i} mazmuni"><div class="ph"></div><div class="mh"></div>`); wrap.appendChild(r); rows.push(r); });
  const res = el('div', 'res'); box.appendChild(res);
  const go = async (init) => {
    let prev = '0'.repeat(16), broken = -1;
    for (let i = 0; i < rows.length; i++) {
      const v = $('input', rows[i]).value, h = (await sha256hex(prev + '|' + v) || fnv(prev + v).toString(16)).slice(0, 16);
      if (init) orig[i] = { prev, h };
      const okPrev = prev === orig[i].prev;
      if (!okPrev && broken < 0) broken = i;
      $('.ph', rows[i]).innerHTML = `Oldingi blok izi: <code>${prev}</code>`; $('.mh', rows[i]).innerHTML = `Oʻz izi: <code>${h}</code>`;
      rows[i].classList.toggle('bad', h !== orig[i].h);
      prev = h;
    }
    res.innerHTML = rows.some(r => r.classList.contains('bad')) ? '<span class="pos">Soxtalashtirish fosh boʻldi.</span> Oʻzgartirilgan blokdan boshlab keyingi barcha izlar daftarga yozilgan qiymatlardan farq qilib qoldi. Yashirish uchun keyingi barcha bloklarni qayta hisoblash kerak, ishning isboti (proof of work) esa bu xarajatni qimmatlashtiradi.' : 'Barcha izlar mos. Istalgan blokda bitta harfni oʻzgartirib koʻring.';
  };
  rows.forEach(r => $('input', r).addEventListener('input', () => go(false)));
  go(true);
};
/* 8장: 비슷한 입력의 해시가 흩어지는 3D */
W.avalanche3d = async (box, cfg) => {
  const ins = cfg.inputs || ['abc', 'abd', 'abe', 'abf', 'abg', 'abh', 'acc', 'bbc'];
  const pts = [];
  for (const s of ins) { const h = await sha256hex(s); if (!h) break; pts.push({ x: parseInt(h.slice(0, 2), 16), y: parseInt(h.slice(2, 4), 16), z: parseInt(h.slice(4, 6), 16), l: `"${s}"`, n: 'SHA-256 boshi ' + h.slice(0, 12) }); }
  view3d(box, { axes: ['Xesh 1-bayti', 'Xesh 2-bayti', 'Xesh 3-bayti'], range: [[0, 255], [0, 255], [0, 255]], pts, mock: false, aria: 'Oʻxshash kirishlar xeshining joylashuvi' });
  box.appendChild(el('p', 'mute', 'Kirishlar faqat bitta harf bilan farq qiladi, lekin nuqtalar quti boʻylab har tomonga tarqaladi. Bu ataylab uzluksiz boʻlmaydigan qilib yaratilgan funksiya.'));
};
/* 8장: 주소 앞자리로 유형 알아보기 */
W.addr = (box) => {
  const T = [['1', 'P2PKH (eski turi)', 'Faqat qabul qilganda yashirin · bir marta yuborilsa ochiladi'], ['3', 'P2SH (skript)', 'Yuborilganda ochiladi'], ['bc1q', 'P2WPKH (SegWit)', 'Faqat qabul qilganda yashirin · bir marta yuborilsa ochiladi'], ['bc1p', 'P2TR (Taproot)', 'Boshidan ochiq (manzil ichida ochiq kalit)']];
  const inp = el('input', 'txtin'); inp.placeholder = 'Manzilning faqat dastlabki 4 belgisini kiriting (masalan: bc1q)'; inp.maxLength = 4; inp.setAttribute('aria-label', 'Manzil boshi'); box.appendChild(inp);
  const res = el('div', 'res'); box.appendChild(res);
  const tb = '<table class="parts"><tr><th>Boshi</th><th>Turi</th><th>Ochiq kalit oshkorligi</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '<tr><td>(taklif)</td><td>P2MR(BIP-360)</td><td>Kvantga chidamli yangi chiqish formati</td></tr></table>';
  const go = () => { const v = inp.value.trim().toLowerCase(); const m = T.slice().reverse().find(r => v.startsWith(r[0])); res.innerHTML = (v ? (m ? `<b>${m[1]}</b> — ${m[2]}` : 'Nomaʼlum boshlanish.') : 'Boshini kiritsangiz, turini aytib beradi.') + tb; };
  inp.addEventListener('input', go); go();
  box.appendChild(el('p', 'mute', 'Toʻliq manzilni kiritmang. Faqat dastlabki 4 belgi oʻqiladi va hech narsa saqlanmaydi.'));
};

/* 9장: 서 kishi 크기와 수수료 */
W.sigfee = (box) => {
  const S = [['Schnorr (64 bayt)', 64], ['ML-DSA-44 (2,420 bayt)', 2420], ['SLH-DSA-128s (7,856 bayt)', 7856]];
  let si = 0, vals, res;
  select(box, 'Imzo usuli', S.map(s => s[0]), v => { si = v; go(); });
  const go = () => {
    const base = 120 + 40 * vals.i; const size = i => base + S[i][1] * vals.i;
    const per = i => Math.floor(vals.B * 1e6 / size(i));
    res.innerHTML = `Bitta tranzaksiya hajmi taxm. ${nf(size(si))} bayt → bitta blokka <span class="big">${nf(per(si))} ta</span> (Schnorrga nisbatan ${nf(per(si) / per(0) * 100, 1)}%)<br>Blok hajmi bir xil boʻlsa, bitta tranzaksiya komissiyasi taxminan ${nf(size(si) / size(0), 1)} baravar boʻladi (model).` +
      bars(S.map((s, i) => [s[0].split('(')[0], per(i), i === si ? '#d6453d' : '#9aa3ad', nf(per(i)) + 'ta']));
  };
  res = sliders(box, [['i', 'Tranzaksiya kirishlari soni (imzolar soni)', 1, 10, 1, 2, 'ta'], ['B', 'Blok hajmi', 1, 4, 0.5, 1, 'MB']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', 'Imzo hajmlari standart hujjatlardagi qiymatlar (BIP-340, FIPS 204·205), boshqa tranzaksiya hajmi va komissiya bogʻliqligi esa soddalashtirilgan model.'));
};
/* 9장: 합의 기간과 양자 도래 */
W.consensus = (box) => {
  sliders(box, [['s', 'Kelishuv boshlanishi', 2026, 2032, 1, 2027], ['c', 'Kelishuvga ketadigan vaqt', 1, 8, 1, 3, 'yil'], ['m', 'Kelishuvdan keyingi haqiqiy oʻtish davri', 1, 10, 1, 7, 'yil'], ['q', 'Kvant kompyuter (CRQC) kelish yili', 2028, 2045, 1, 2035]], (v, res) => {
    const end = v.s + v.c + v.m, Wd = 560, x = y => 20 + (y - 2026) / 24 * (Wd - 40);
    const over = end > v.q;
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 90" role="img" aria-label="Kelishuv va kvant xronologiyasi"><rect x="${x(v.s)}" y="16" width="${x(v.s + v.c) - x(v.s)}" height="18" fill="#c98318"/><rect x="${x(v.s + v.c)}" y="16" width="${x(end) - x(v.s + v.c)}" height="18" fill="#3d63c9"/>${over ? `<rect x="${x(v.q)}" y="40" width="${x(Math.min(end, 2050)) - x(v.q)}" height="12" fill="#d6453d"/>` : ''}<line x1="${x(v.q)}" x2="${x(v.q)}" y1="8" y2="58" stroke="#d6453d" stroke-width="2"/><text x="${x(v.q) + 4}" y="70" font-size="12" fill="#d6453d">Kvant keladi ${v.q}</text><text x="${x(v.s)}" y="86" font-size="11">Kelishuv (toʻq sariq)·oʻtish (koʻk)</text></svg>` +
      (over ? `Oʻtish tugashi (${end}-yil) kvant kelishidan <span class="pos big">${end - v.q} yil kech</span>. Qizil chiziq davomida oʻtmagan tangalar xavf ostida.` : `Oʻtish kvant kelishidan <span class="neg big">${v.q - end} yil oldin</span> tugaydi.`);
  });
  box.appendChild(el('p', 'mute', '"Kelishuvdan keyin taxm. 7 yil" — bitta tahliliy maqolaning taxmini (B daraja). Slayder bilan boshqa farazlarni kiritib koʻring.'));
};
/* 9장: 관문 계층 지도 */
W.layers = (box) => {
  const L = ['① Protokol (kelishuv·imzo qoidalari)', '② Hamyon dasturi', '③ Multiimzo·saqlash xizmatlari', '④ Birja', '⑤ Bank hisobi·shaxsni tasdiqlash'];
  const C = [['Bybit 2025', 2, 'Multiimzo xizmati ishlab chiquvchisining kompyuteri zararlanib, imzolovchilar koʻradigan ekran kodi oʻzgartirildi. Matematika oʻz joyida edi, ekran va odamlar buzildi.'], ['Brain wallet oʻgʻirlandi', 1, 'Odam tanlagan jumlani kalit sifatida ishlatadigan hamyon usulining zaif tomoni. Parol muammosi (1-bob) aynan qaytib keldi.'], ['Masofaviy hisob ochishda soxtalashtirish', 4, 'Shaxsiy guvohnoma surati·yuz·maʼlumotlarni birga soxtalashtirish arzonlashsa, kirish darvozasidagi shaxsni tasdiqlash zaiflashadi (4-bob).'], ['Kvant hujumi (faraz)', 0, 'Imzo matematikasining oʻzini nishonga oladigan birlamchi xavf. Hali haqiqat emas, javob — protokolni yangilash (8·10-boblar).'], ['Birja nomidan pul yechish firibgarligi', 3, 'Mijozlarni qoʻllab-quvvatlash xizmati nomidan oʻzini koʻrsatib, pul yechishga tasdiq olib qoʻyadigan firibgarlik. Bu yerda birjaning tekshirish tartibi — darvoza.']];
  const area = el('div', 'lay'); box.appendChild(area);
  const btns = el('div', 'clsb'); box.appendChild(btns); const res = el('div', 'res'); box.appendChild(res);
  const draw = k => { area.innerHTML = L.map((l, i) => `<div class="${k != null && C[k][1] === i ? 'on' : ''}">${l}</div>`).join(''); };
  C.forEach((c, k) => { const b = el('button', null, esc(c[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = `<b>${c[0]}</b> → ${L[c[1]]}<br>${c[2]}`; }; btns.appendChild(b); });
  draw(null); res.textContent = 'Hodisa kartasini bosib, qaysi qatlam qulaganini koʻring. Pastga tushgan sari odamlar va kompaniyalar aralashadi, hujum esa osonlashadi.';
};

/* 10장: 모스카 계산기 */
W.mosca = (box) => {
  const pre = [['Xaridlar tarixi', 1], ['Moliyaviy tranzaksiyalar', 7], ['Tibbiy yozuvlar', 10], ['Davlat sirlari', 30]];
  const wrap = el('div', 'clsb'); box.appendChild(wrap);
  let set, res;
  res = sliders(box, [['x', 'x: sir saqlanishi kerak boʻlgan muddat', 0, 50, 1, 10, 'yil'], ['y', 'y: oʻtishga ketadigan muddat', 0, 15, 1, 5, 'yil'], ['z', 'z: CRQC paydo boʻlguncha', 1, 40, 1, 12, 'yil']], v => {
    set = v; if (!res) return;
    const gap = v.x + v.y - v.z;
    res.innerHTML = `x + y = ${v.x + v.y} yil, z = ${v.z} yil → ${gap > 0 ? `<span class="pos big">allaqachon ${gap} yil kech</span><br>Hozir uzatilayotgan shifrmatnni kimdir saqlab qoʻysa, maxfiylik muddati tugashidan oldin ochilishi mumkin.` : `<span class="neg big">zaxira ${-gap} yil</span><br>Baribir z ni hech kim bilmaydi. Men qisqartira oladiganim x va y.`}`;
  });
  pre.forEach(([l, x]) => { const b = el('button', null, `${l} (x=${x} yil)`); b.type = 'button'; b.onclick = () => { const i = $$('input', box)[0]; i.value = x; i.dispatchEvent(new Event('input')); }; wrap.appendChild(b); });
  $$('input', box)[0].dispatchEvent(new Event('input'));
};

/* 13장: 베커 계산서 */
W.becker = (box) => {
  sliders(box, [['pi', 'π muvaffaqiyat ehtimoli', 0.1, 100, 0.1, 10, '%'], ['g', 'g muvaffaqiyatdagi foyda', 100, 100000, 100, 10000, 'dollar'], ['p', 'p qoʻlga tushish ehtimoli', 0, 50, 0.5, 1, '%'], ['f', 'f jazo (pulga aylantirilgan)', 0, 1000000, 10000, 100000, 'dollar'], ['c', 'c tayyorgarlik xarajati', 0, 20000, 100, 500, 'dollar']], (v, res) => {
    const E = x => x.pi / 100 * x.g - x.p / 100 * x.f - x.c;
    const e0 = E(v);
    const sens = [['π ni 10% kamaytirish', { ...v, pi: v.pi * .9 }], ['g ni 10% kamaytirish', { ...v, g: v.g * .9 }], ['p ni 10% oshirish', { ...v, p: v.p * 1.1 }], ['f ni 10% oshirish', { ...v, f: v.f * 1.1 }], ['c ni 10% oshirish', { ...v, c: v.c * 1.1 }]].map(([l, x]) => [l, e0 - E(x), '#3d63c9', '−' + nf(e0 - E(x)) + 'dollar']);
    res.innerHTML = `Kutilgan foyda = π·g − p·f − c = <span class="big ${e0 > 0 ? 'pos' : 'neg'}">${nf(e0)} dollar</span> → ${e0 > 0 ? 'AbaBot ogohlantirishi: jinoyatchilar shu yoʻlni tanlaydi.' : 'Foyda keltirmagani uchun bu yoʻldan voz kechadi.'}` +
      '<h4 style="margin:12px 0 4px">Sezgirlik — qaysi dastakni 10% bursak, kutilgan foyda eng koʻp kamayadi?</h4>' + bars(sens);
  });
  box.appendChild(el('p', 'mute', 'Taxminiy qiymatlar. Jazo f ni ikki baravar oshirsangiz ham, p 1% boʻlsa, kutilgan foyda deyarli kamaymasligini tekshirib koʻring.'));
};

/* 14장: 증폭 고리 */
W.amp = (box) => {
  const nodes = ['Texnik maqola', 'Ommaviy axborot', 'Qoʻrquv', 'Narx tushishi', 'Firibgar SMS uchun xoʻrak', 'Zarar', 'Tartibga solish muhokamasi'];
  sliders(box, [['k', 'Bir aylanishdagi kuchayish koeffitsienti', 0.5, 1.5, 0.05, 1.1]], (v, res) => {
    const R = 110, cx = 150, cy = 130;
    let s = '<svg class="g" viewBox="0 0 560 270" role="img" aria-label="Kuchayish halqasi">';
    nodes.forEach((n, i) => { const a = -Math.PI / 2 + i / nodes.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += `<circle cx="${x}" cy="${y}" r="7" fill="#d6453d"/><text x="${x + (Math.cos(a) > 0 ? 10 : -10)}" y="${y + 4}" font-size="12" text-anchor="${Math.cos(a) > 0 ? 'start' : 'end'}">${n}</text>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e3a29d" stroke-dasharray="5 4"/>`;
    const r = [1, v.k, v.k ** 2, v.k ** 3];
    r.forEach((x, i) => { const h = Math.min(200, x * 60); s += `<rect x="${330 + i * 55}" y="${240 - h}" width="36" height="${h}" fill="${v.k > 1 ? '#d6453d' : '#1f8a5b'}"/><text x="${348 + i * 55}" y="258" font-size="11" text-anchor="middle">${i}-aylanish</text>`; });
    res.innerHTML = s + '</svg>' + `Uch aylanishdan keyin hajm ×${nf(v.k ** 3, 2)} — ${v.k > 1 ? '<span class="pos">tarqaladi.</span> Faktlarni tekshirish, darvozalarni kuchaytirish va rasmiy muddat koeffitsiyentni 1 dan pastga tushiradigan vositalardir.' : '<span class="neg">soʻnadi.</span>'}`;
  });
  box.appendChild(el('p', 'mute', 'Taxminiy rasm. Butun halqaning kuchayish koeffitsientini oʻlchagan tadqiqot bu turkumda keltirilmaydi.'));
};

/* 14장: 층별 지표 계기판 + 시나리오 */
W.gauges = (box, cfg) => {
  const grid = el('div', 'gg'); box.appendChild(grid);
  const btn = el('div', 'clsb'); box.appendChild(btn);
  const res = el('div', 'res'); box.appendChild(res);
  const draw = sc => {
    grid.innerHTML = cfg.layers.map(L => `<div class="ggl"><b>${esc(L.name)}</b>${L.items.map(it => `<div class="gi ${sc != null && it.s && it.s.includes(sc) ? 'on' : ''}"><span>${esc(it.t)}</span><em>${esc(it.v)}</em><small>${esc(it.d)} · <span class="badge g${(it.g || 'D')[0]}">${esc(it.g || 'taʼminlanmagan')}</span></small></div>`).join('')}</div>`).join('');
  };
  cfg.sc.forEach((s, k) => { const b = el('button', null, esc(s[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = esc(s[1]); }; btn.appendChild(b); });
  draw(null); res.textContent = 'Ssenariy tugmasini bossangiz, shu ssenariy tomon ogʻganda birinchi oʻzgaradigan koʻrsatkichlar ajratib koʻrsatiladi.';
};

/* 종장: 나의 열쇠 Nuqta검표 */
W.checklist = (box, cfg) => {
  const K = 'lk-checklist-v1';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  const list = el('div', 'chk col'); box.appendChild(list);
  const res = el('div', 'res'); box.appendChild(res);
  const go = () => { const n = cfg.items.filter((_, i) => st[i]).length; res.innerHTML = `${cfg.items.length} tadan <span class="big">${n} tasi</span> 'ha'` + `<div class="bar"><i style="width:${n / cfg.items.length * 100}%"></i></div>` + (n < cfg.items.length ? 'Bugun yana bittasini oʻzgartirib koʻring.' : 'Hammasini bajardingiz. Oilangizga ham tavsiya qiling.'); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } };
  cfg.items.forEach((t, i) => { const lb = el('label', null, `<input type="checkbox" ${st[i] ? 'checked' : ''}> ${esc(t)}`); $('input', lb).onchange = e => { st[i] = e.target.checked; go(); }; list.appendChild(lb); });
  go();
  box.appendChild(el('p', 'mute', 'Natijalar faqat shu brauzerda qoladi va hech qayerga yuborilmaydi.'));
};

/* ---------- 퀴즈·복사·부팅 ---------- */
function boot() {
  $$('[data-w]').forEach(b => { const f = W[b.dataset.w]; if (!f) return; let cfg = {}; try { cfg = JSON.parse(b.dataset.c || '{}'); } catch (e) { } try { f(b, cfg); } catch (e) { b.innerHTML = '<p class="mute">Bu tajriba shu brauzerda ochilmadi.</p>'; console.error(e); } });
  $$('.quiz').forEach(q => {
    const a = +q.dataset.a, bs = $$('button', q), ex = $('.ex', q);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (q.dataset.done) return; q.dataset.done = 1;
      b.classList.add(i === a ? 'ok' : 'no'); if (i !== a) bs[a].classList.add('ok');
      $('b', ex).textContent = i === a ? 'Toʻgʻri. ' : 'Qayta koʻrsak, '; ex.hidden = false;
    }));
  });
  $$('.copy[data-t]').forEach(b => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.t).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Nusxa olindi'; setTimeout(() => b.textContent = 'Nusxalash', 1500); }).catch(() => { b.textContent = 'Oʻzingiz belgilab nusxa oling'; });
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

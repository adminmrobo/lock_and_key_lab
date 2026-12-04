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
  if (!isFinite(s)) return 'практически бесконечно';
  const Y = 31557600;
  if (s < 1) return 'меньше 1 секунды';
  if (s < 60) return `${nf(s, 1)} с`;
  if (s < 3600) return `${nf(s / 60, 1)} мин`;
  if (s < 86400) return `${nf(s / 3600, 1)} ч`;
  if (s < Y) return `${nf(s / 86400, 1)} дн.`;
  const y = s / Y;
  if (y < 1e4) return `около ${nf(y, 1)} лет`;
  if (y < 1e8) return `около ${nf(y / 1e4, 1)} × 10⁴ лет`;
  if (y < 1e12) return `около ${nf(y / 1e8, 1)} × 10⁸ лет`;
  return `около ${sci(y)} лет`;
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
  return `<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="Столбчатая диаграмма">` + items.map(([lab, v, col, txt], i) => {
    const w = Math.max(2, tr(Math.abs(v)) / m * (W - 290));
    const y = 12 + i * (h + 12);
    return `<text x="6" y="${y + 17}" font-size="13" fill="#3b4450">${esc(String(lab).length > 12 ? String(lab).slice(0, 12) + "…" : lab)}<title>${esc(lab)}</title></text><rect x="150" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3d63c9'}"/><text x="${156 + w}" y="${y + 17}" font-size="12.5" fill="#1d2430">${txt != null ? esc(txt) : nf(v) + unit}</text>`;
  }).join('') + '</svg>';
}

/* ---------- 3D 산Точка도(캔버스, 끌어서 돌리기) ---------- */
function view3d(box, cfg) {
  const wrap = el('div', 'v3');
  const cv = el('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', cfg.aria || '3D-диаграмма координат');
  wrap.appendChild(cv);
  const legend = el('div', 'v3l mute', 'Перетащите, чтобы повернуть. Нажмите на точку — появится её название.' + (cfg.mock !== false ? ' · Координаты — условные значения для пояснения.' : ''));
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
    if (best >= 0) { const p = st.pts[best]; info.innerHTML = `<b>${esc(p.l || 'Точка')}</b> · ${esc(ax3(cfg.axes, p))}${p.n ? '<br>' + esc(p.n) : ''}`; }
  });
  const ax3 = (a, p) => `${a ? a[0] : 'x'} ${nf(p.x, 2)}, ${a ? a[1] : 'y'} ${nf(p.y, 2)}, ${a ? a[2] : 'z'} ${nf(p.z, 2)}`;
  const alt = el('details', 'v3t'); box.appendChild(alt);
  const fillAlt = () => { const named = st.pts.length > 60 ? [] : st.pts.filter(p => p.l); alt.innerHTML = `<summary>Показать точки в виде таблицы (${named.length || st.pts.length} шт.)</summary>` + (named.length ? `<table class="parts"><tr><th>Точка</th><th>${esc((cfg.axes||['x'])[0])}</th><th>${esc((cfg.axes||['','y'])[1])}</th><th>${esc((cfg.axes||['','','z'])[2])}</th><th>Пояснение</th></tr>` + named.map(p => `<tr><td>${esc(p.l)}</td><td>${nf(p.x, 2)}</td><td>${nf(p.y, 2)}</td><td>${nf(p.z, 2)}</td><td>${esc(p.n || '')}</td></tr>`).join('') + '</table>' : '<p class="mute">Эта диаграмма показывает форму с помощью безымянных точек.</p>') + (cfg.meshLabel ? `<p class="mute">${esc(cfg.meshLabel)}</p>` : ''); };
  fillAlt();
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(wrap);
  size(); draw();
  return { set(pts) { st.pts = pts; st.sel = -1; draw(); fillAlt(); }, draw, st };
}

const W = {};

/* 공통: 3D 산Точка도 */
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
        row.appendChild(el('div', 'ex', (right ? '<b>Верно.</b> ' : '<b>Посмотрим ещё раз:</b> ') + esc(it.why)));
        score.innerHTML = `Решено ${done} из ${cfg.items.length}, верно — ${ok}.`;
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
  const sl = sliders(box, [['d', 'Сдвинуть опорную дату', 0, days, step, days, '', v => new Date(t0 + v * 864e5).toISOString().slice(0, 10)]], v => {
    const cur = t0 + v.d * 864e5;
    let s = `<svg class="g" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Хронология">`;
    lanes.forEach((l, i) => { const y = 24 + i * lh; s += `<text x="6" y="${y + 5}" font-size="12.5" fill="#4a5562">${esc(l)}</text><line x1="120" x2="${Wd - 20}" y1="${y}" y2="${y}" stroke="#e3e8ee"/>`; });
    (cfg.ticks || []).forEach(tk => { const x = X(Date.parse(tk)); s += `<line x1="${x}" x2="${x}" y1="10" y2="${H - 22}" stroke="#eef1f5"/><text x="${x}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#7a8492">${tk.slice(2, cfg.tickLen || 10)}</text>`; });
    ev.forEach((e, k) => { const y = 24 + lanes.indexOf(e.lane) * lh, x = X(e.t0), on = e.t0 <= cur; s += `<circle cx="${x}" cy="${y}" r="${on ? 7 : 4}" fill="${on ? (e.c || '#3d63c9') : '#cfd6df'}"><title>${esc((e.dl || e.d) + ' ' + e.t)}</title></circle>`; });
    const xc = X(cur); s += `<line x1="${xc}" x2="${xc}" y1="8" y2="${H - 20}" stroke="#d6453d" stroke-dasharray="4 3"/>`;
    svgBox.innerHTML = s + '</svg>';
    const shown = ev.filter(e => e.t0 <= cur);
    list.innerHTML = shown.slice().reverse().map(e => `<div class="tle"><b>${esc(e.dl || e.d)}</b> <span class="lane">${esc(e.lane)}</span> ${esc(e.t)}${e.g ? ` <span class="badge g${e.g[0]}">${esc(e.g)}</span>` : ''}${e.n ? `<div class="mute">${esc(e.n)}</div>` : ''}</div>`).join('') || '<div class="mute">До этой даты событий нет.</div>';
  });
  box.appendChild(list);
};

/* 0·11장: 2^n 크기 비교 */
W.pow2 = (box) => {
  const ref = [['Население Земли (около 8.2 млрд)', Math.log2(8.2e9)], ['Возраст Вселенной (в секундах, около 4.4×10^17)', Math.log2(4.35e17)], ['Число атомов во Вселенной (около 10^80)', 80 * Math.log2(10)], ['Принятый порог 2^128', 128]];
  sliders(box, [['n', 'Показатель n (2 в степени n)', 16, 1000, 1, 128]], (v, res) => {
    const d10 = v.n * Math.log10(2);
    res.innerHTML = `2<sup>${v.n}</sup> ≈ 10<sup>${nf(d10, 1)}</sup> (около ${Math.floor(d10) + 1} цифр)` +
      bars(ref.map(([l, b]) => [l, b, '#9aa3ad', `2^${nf(b, 1)}`]).concat([[`Выбрано сейчас: 2^${v.n}`, v.n, '#d6453d', `2^${v.n}`]]), { max: 1000 }) +
      `<p class="mute">Длина столбца — это показатель степени (n). Если столбец удлиняется на 1, реальная величина удваивается. 2^1000 больше 2^128 примерно в 10 в степени ${nf((1000 - 128) * Math.log10(2), 0)} раз.</p>`;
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
  [a, b].forEach((i, k) => { i.type = 'text'; i.className = 'txtin'; i.setAttribute('aria-label', `Ввод ${k + 1}`); i.autocomplete = 'off'; });
  box.appendChild(el('p', 'mute', 'Не вводите настоящий пароль. Расчёт идёт только в этом браузере и никуда не отправляется.'));
  box.append(a, b);
  const res = el('div', 'res'); box.appendChild(res);
  const run = async () => {
    const [x, y] = await Promise.all([sha256hex(a.value), sha256hex(b.value)]);
    if (!x) { res.textContent = 'Этот браузер не поддерживает вычисление хешей.'; return; }
    let diff = 0; for (let i = 0; i < 64; i++) { const d = parseInt(x[i], 16) ^ parseInt(y[i], 16); diff += (d & 1) + (d >> 1 & 1) + (d >> 2 & 1) + (d >> 3 & 1); }
    const mark = (h, o) => h.split('').map((ch, i) => ch === o[i] ? `<span>${ch}</span>` : `<span class="hd">${ch}</span>`).join('');
    res.innerHTML = `<div class="hx">${mark(x, y)}</div><div class="hx">${mark(y, x)}</div>Из 256 бит различаются <span class="big">${diff} бит</span> (при случайности в среднем 128 бит). Независимо от длины ввода на выходе всегда 64 символа.`;
  };
  a.addEventListener('input', run); b.addEventListener('input', run); run();
};

/* 1장: 솔트 전후 산Точка도 */
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
W.salt = (box) => {
  const pw = ['123456', 'password', '123456', 'qwerty', '123456', 'iloveyou', 'password', '123456', 'sunshine', 'qwerty', '123456', 'princess', 'password', 'dragon', '123456', 'monkey'];
  const users = pw.map((p, i) => ({ u: `Участник ${i + 1}`, p, s: (fnv('salt' + i) % 4096) }));
  const row = el('div', 'chk', '<label><input type="checkbox"> Включить соль (своя 12-битная соль у каждого участника)</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area);
  const res = el('div', 'res'); box.appendChild(res);
  const colors = { '123456': '#d6453d', password: '#3d63c9', qwerty: '#1f8a5b', iloveyou: '#c98318', sunshine: '#7a5bd1', princess: '#e0679c', dragon: '#20a39e', monkey: '#6b7a8f' };
  const draw = on => {
    const W0 = 560, H0 = 300;
    const pts = users.map(x => { const h = fnv(on ? x.s + ':' + x.p : x.p); return { x: 30 + (h & 0xffff) / 65535 * (W0 - 60), y: 20 + (h >>> 16) / 65535 * (H0 - 40), c: colors[x.p], l: x.p }; });
    const uniq = new Set(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y))).size;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Диаграмма рассеяния хешей">` + pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${p.c}" fill-opacity=".55"><title>${p.l}</title></circle>`).join('') + '</svg>';
    res.innerHTML = on ? `16 участников → ${uniq} точек. Даже одинаковые пароли разлетелись. Заранее заготовленные таблицы ответов бесполезны, и атакующему приходится считать для каждого участника отдельно.` : `Участников 16, а точек всего ${uniq}. 5 человек с паролем «123456» совпали в одной точке: взломав одну, вы взламываете все пять.`;
  };
  $('input', row).addEventListener('change', e => draw(e.target.checked)); draw(false);
  box.appendChild(el('p', 'mute', 'Оси — координаты из начала хеша, разбитого на два числа (условно), а хеш — упрощённая функция для пояснения.'));
};

/* 1장: 다 푸는 데 걸리는 시간 계산기 */
W.crack = (box, cfg) => {
  const sets = [['Строчные буквы, 26', 26], ['Строчные + цифры, 36', 36], ['Обоих регистров + цифры, 62', 62], ['Все символы клавиатуры, 95', 95]];
  const meth = [['MD5 (быстрый хеш)', 219.5e9], ['SHA-256 (быстрый хеш)', 27.7e9], ['bcrypt, стоимость 5', 304.8e3], ['bcrypt, стоимость 12', 304.8e3 / 128], ['Argon2id (2GiB, модель)', 15]];
  let ci = 1, mi = 0;
  const s1 = select(box, 'Набор символов', sets.map(s => s[0]), v => { ci = v; go(); });
  const s2 = select(box, 'Способ хранения в сервисе', meth.map(m => m[0]), v => { mi = v; go(); }); s1.value = 1;
  let vals, res;
  const go = () => {
    const N = Math.pow(sets[ci][1], vals.L), rate = meth[mi][1] * vals.G, t = N / rate;
    res.innerHTML = `Возможных паролей: ${sci(N)} · проверок в секунду: ${sci(rate)}<br>Время перебора всех вариантов <span class="big ${t > 3.15e9 ? 'neg' : 'pos'}">${dur(t)}</span> (в среднем вдвое меньше)` +
      bars(meth.map(([l, r]) => [l, N / (r * vals.G), l === meth[mi][0] ? '#d6453d' : '#9aa3ad', dur(N / (r * vals.G))]), { log: true }) +
      '<p class="mute">Это верхняя оценка для случайно выбранного пароля. Пароли, придуманные людьми, взламываются гораздо быстрее благодаря словарям утечек. Скорость Argon2id — модельное значение, сильно зависящее от настроек памяти.</p>';
  };
  res = sliders(box, [['L', 'Длина пароля', 4, 20, 1, 8, 'симв.'], ['G', 'Число GPU', 1, 1000, 1, 1, 'шт.']], v => { vals = v; if (res) go(); });
  go();
};

/* 2장: 전화번호 해시 되돌리기 */
W.phonehash = (box) => {
  const m = [['SHA-256 (без соли)', 27.7e9], ['bcrypt, стоимость 12', 304.8e3 / 128], ['Хеш с секретным ключом (перцем)', 0]];
  let mi = 0, vals, res;
  select(box, 'Способ обработки', m.map(x => x[0]), v => { mi = v; go(); });
  const go = () => {
    const N = vals.N * 1e6;
    if (m[mi][1] === 0) { res.innerHTML = `Даже захешировав все ${nf(N)} кандидатов, <span class="big neg">подобрать невозможно</span><br>Без секретного ключа нельзя получить тот же хеш. Но если ключ утечёт вместе с базой, всё вернётся к первой строке.`; return; }
    const t = N / (m[mi][1] * vals.G);
    res.innerHTML = `${nf(N)} кандидатов → полный перебор за <span class="big pos">${dur(t)}</span><br>${t < 86400 ? 'Справится за день. Значения с малым числом вариантов одним хешем не скрыть.' : 'Это требует времени, но срок сокращается по мере удешевления технологий.'}`;
  };
  res = sliders(box, [['N', 'Число кандидатов (млн)', 1, 1000, 1, 100, 'млн'], ['G', 'Число GPU', 1, 100, 1, 1, 'шт.']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', '8 цифр после 010 = 100,000,000 вариантов. Скорость — замер hashcat на одной RTX 5090 (SHA-256 около 27.7 млрд/с).'));
};

/* 2장: 차이니스 월 시뮬레이터 */
W.cwall = (box) => {
  const sets = [['Группа конфликта: банки', ['Банк A', 'Банк B', 'Банк C']], ['Группа конфликта: связь', ['Оператор D', 'Оператор E', 'Оператор F']]];
  const seen = new Set();
  const grid = el('div', 'cw'); box.appendChild(grid);
  const res = el('div', 'res'); box.appendChild(res);
  const reset = el('button', 'copy', 'Сначала'); reset.type = 'button'; reset.onclick = () => { seen.clear(); draw('Сотрудник Ким приступил к работе. Откройте любые данные.'); }; box.appendChild(reset);
  const allowed = co => { const set = sets.find(s => s[1].includes(co))[1]; const viewed = set.filter(c => seen.has(c)); return viewed.length === 0 || viewed.includes(co); };
  function draw(msg) {
    grid.innerHTML = '';
    sets.forEach(([name, cos]) => {
      const col = el('div', 'cwc', `<b>${name}</b>`);
      cos.forEach(co => {
        const ok = allowed(co), b = el('button', ok ? (seen.has(co) ? 'seen' : '') : 'deny', `Данные ${co} ${seen.has(co) ? '(просмотрено)' : ok ? '' : '(заблокировано)'}`);
        b.type = 'button';
        b.onclick = () => { if (!allowed(co)) { draw(`<span class="pos">Отказ</span> — вы уже видели данные другой компании из той же группы конфликта, поэтому данные ${co} открыть нельзя.`); return; } seen.add(co); draw(`<span class="neg">Разрешено</span> — данные ${co} открыты. Теперь данные других компаний группы ${name} закрыты.`); };
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
    res.innerHTML = msg;
  }
  draw('Сотрудник Ким приступил к работе. Откройте любые данные.');
  box.appendChild(el('p', 'mute', 'Модельные данные. Суть модели в том, что правила меняются в зависимости от «того, что уже видели» (Brewer·Nash 1989).'));
};

/* 2장: 3D 사람 상자 */
W.peoplebox = (box) => {
  const v3 = view3d(box, { axes: ['Возраст (10)', 'Регион (17)', 'Пол (2)'], range: [[0, 9], [0, 16], [0, 1]], aria: '3D-ячейки модельного населения' });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sliders(box, [['N', 'Модельное население', 100, 3000, 100, 600, 'чел.']], (v, res) => {
    seed = 7;
    const cells = new Map(), pts = [];
    for (let i = 0; i < v.N; i++) { const a = Math.min(9, Math.floor(-Math.log(1 - rnd() * 0.99) * 3)), r = Math.floor(Math.pow(rnd(), 1.8) * 17), s = rnd() < .5 ? 0 : 1; const k = a + ',' + r + ',' + s; cells.set(k, (cells.get(k) || 0) + 1); pts.push([a, r, s, k]); }
    let solo = 0;
    const P = pts.map(([a, r, s, k]) => { const one = cells.get(k) === 1; if (one) solo++; return { x: a + (rnd() - .5) * .6, y: r + (rnd() - .5) * .6, z: s + (rnd() - .5) * .3, c: one ? '#d6453d' : '#9aa3ad', r: one ? 4 : 2.2, l: one ? 'Одинокие ячейки' : '' }; });
    v3.set(P);
    res.innerHTML = `${nf(v.N)} человек в 340 ячейках → в ячейках по одному <span class="big pos">${nf(solo)} чел. (${nf(solo / v.N * 100, 1)}%)</span><br>Красные точки — люди, которых можно опознать лишь по этим трём признакам. Добавьте ещё один признак — число ячеек умножится, и красных точек станет резко больше.`;
  });
};

/* 3장: 30초 장난감 OTP */
W.otp = (box) => {
  const res = el('div', 'res'); box.appendChild(res);
  let key = 734921;
  sliders(box, [['k', 'Секретный ключ, общий для телефона и сервера', 100000, 999999, 1, key]], v => { key = v.k; tick(); });
  function tick() {
    const now = Math.floor(Date.now() / 1000), slot = Math.floor(now / 30), left = 30 - now % 30;
    const code = Number((BigInt(key) * BigInt(slot)) % 1000000n).toString().padStart(6, '0');
    res.innerHTML = `Номер интервала = целая часть (текущие секунды ÷ 30) = <b>${slot.toLocaleString()}</b><br>Игрушечный код = (ключ × номер интервала) mod 1,000,000 = <span class="big">${code}</span> · сменится через ${left} с` +
      `<div class="bar"><i style="width:${left / 30 * 100}%"></i></div>`;
  }
  tick(); setInterval(tick, 1000);
  box.appendChild(el('p', 'mute', 'Настоящий TOTP использует не умножение, а HMAC (хеш с секретным ключом) (RFC 6238). Это игрушка с тем же принципом.'));
};

/* 3장: 쿠키 수 чел. 타임라인 */
W.cookie = (box) => {
  sliders(box, [['S', 'Длительность сессии', 1, 720, 1, 168, 'ч'], ['R', 'Период повторной проверки (0 = нет)', 0, 168, 1, 0, 'ч'], ['T', 'Момент кражи cookie', 0, 720, 1, 24, 'ч спустя']], (v, res) => {
    const end = v.R > 0 ? Math.min(v.S, (Math.floor(v.T / v.R) + 1) * v.R) : v.S;
    const win = Math.max(0, end - v.T);
    const Wd = 560, sc = x => 20 + x / 720 * (Wd - 40);
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 80" role="img" aria-label="Срок жизни cookie"><rect x="${sc(0)}" y="18" width="${sc(v.S) - sc(0)}" height="20" fill="#cfe0ff"/><rect x="${sc(v.T)}" y="18" width="${Math.max(0, sc(v.T + win) - sc(v.T))}" height="20" fill="#d6453d"/><line x1="${sc(v.T)}" x2="${sc(v.T)}" y1="10" y2="46" stroke="#2b2b33"/><text x="${sc(0)}" y="62" font-size="12">Вход</text><text x="${Math.min(sc(v.T), Wd - 80)}" y="62" font-size="12" fill="#d6453d">Кража</text><text x="${Math.min(sc(v.S), Wd - 60)}" y="76" font-size="12">Конец сессии</text></svg>` +
      (v.T >= v.S ? 'К моменту кражи сессия уже закончилась. <span class="neg big">Доступное время: 0</span>' : `Время, когда атакующий может выдавать себя за вас без пароля и OTP: <span class="big pos">${nf(win, 0)} ч</span>`) +
      '<p class="mute">Короткие сессии и повторная проверка перед важными действиями обесценивают украденный cookie. Методы атак мы не рассматриваем.</p>';
  });
};

/* 4장: 몇 비트 계산기 */
W.bits = (box) => {
  const A = [['Год рождения (около 80 вариантов)', 80], ['День рождения (месяц·день, 365 вариантов)', 365], ['Пол (2 варианта)', 2], ['Район/город (около 250)', 250], ['Профессия (около 20 групп, неравномерно)', 12], ['Учебное заведение (около 2,000, неравномерно)', 600], ['Любимое кафе по соседству', 50]];
  const box2 = el('div', 'chk'); box.appendChild(box2);
  const res = el('div', 'res'); box.appendChild(res);
  const on = new Set([0, 2, 3]);
  A.forEach(([l], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l}`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; box2.appendChild(lb); });
  const go = () => {
    const POP = 51.7e6, need = Math.log2(POP);
    let b = 0; on.forEach(i => b += Math.log2(A[i][1]));
    const left = POP / Math.pow(2, b);
    res.innerHTML = `Собрано информации <span class="big">${nf(b, 1)} бит</span> / нужно около ${nf(need, 1)} бит<br>Осталось кандидатов: ${left < 1 ? '<span class="pos big">1 или меньше — установлен</span>' : `около <b>${nf(left, 0)}</b> чел.`}` +
      bars([['Население Кореи', POP, '#9aa3ad', '51.7 млн человек'], ['Осталось кандидатов', Math.max(1, left), left < 1 ? '#d6453d' : '#3d63c9', left < 1 ? '1 человек' : nf(left, 0) + 'чел.']], { log: true });
  };
  go();
  box.appendChild(el('p', 'mute', 'Приближение в предположении, что признаки независимы и распределены равномерно. Введённые данные не сохраняются.'));
};

/* 4장: 베이지안 위험 Точка수 */
W.bayes = (box) => {
  const clues = [['Незнакомое устройство', 0.2], ['Зарубежный IP', 0.1], ['Вход в 3 часа ночи', 0.4], ['Необычно крупный перевод', 0.25], ['Привычное устройство и место', 3]];
  let res;
  const on = new Set([0]);
  const chk = el('div', 'chk'); box.appendChild(chk);
  clues.forEach(([l, lr], i) => { const lb = el('label', null, `<input type="checkbox" ${on.has(i) ? 'checked' : ''}> ${l} (отношение правдоподобия ×${lr})`); $('input', lb).onchange = e => { e.target.checked ? on.add(i) : on.delete(i); go(); }; chk.appendChild(lb); });
  let vals;
  const go = () => {
    let odds = vals.p / (100 - vals.p); on.forEach(i => odds *= clues[i][1]);
    const post = odds / (1 + odds) * 100;
    res.innerHTML = `Вероятность, что входит сам владелец: <span class="big ${post < 50 ? 'pos' : 'neg'}">${nf(post, 1)}%</span> → ${post < 20 ? 'Запросить доп. проверку (повторная аутентификация, звонок)' : post < 60 ? 'Отправить уведомление и наблюдать' : 'Пропустить'}` +
      bars([['Априорная вероятность', vals.p, '#9aa3ad', nf(vals.p, 1) + '%'], ['Апостериорная вероятность', post, post < 50 ? '#d6453d' : '#1f8a5b', nf(post, 1) + '%']], { max: 100 });
  };
  res = sliders(box, [['p', 'Вероятность, что это владелец, до признаков (априорная)', 50, 99.9, 0.1, 99, '%']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', 'Отношения правдоподобия — модельные значения. Реальные системы выявления мошенничества учитывают сотни признаков сразу.'));
};

/* 4장: 3D 속성 공간 */
W.attr3d = (box) => {
  const v3 = view3d(box, { axes: ['Год рождения', 'Код региона', 'Код профессии'], range: [[1950, 2010], [0, 250], [0, 20]], aria: 'Облако точек модельного населения' });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < 4000; i++) P.push([1950 + Math.floor(rnd() * 60), Math.floor(Math.pow(rnd(), 1.5) * 250), Math.floor(Math.pow(rnd(), 1.3) * 20)]);
  P.push([1982, 131, 7]);
  sliders(box, [['y', 'Диапазон года рождения (±лет)', 0, 30, 1, 30, 'лет'], ['r', 'Диапазон региона (±код)', 0, 125, 1, 125], ['j', 'Диапазон профессии (±код)', 0, 10, 1, 10]], (v, res) => {
    const T = [1982, 131, 7];
    const inn = p => Math.abs(p[0] - T[0]) <= v.y && Math.abs(p[1] - T[1]) <= v.r && Math.abs(p[2] - T[2]) <= v.j;
    let n = 0; const pts = P.map((p, i) => { const k = inn(p); if (k) n++; return { x: p[0], y: p[1], z: p[2], c: i === P.length - 1 ? '#d6453d' : k ? '#3d63c9' : '#dde2e8', r: i === P.length - 1 ? 6 : 2, l: i === P.length - 1 ? 'Искомый человек' : '' }; });
    v3.set(pts);
    res.innerHTML = `Осталось людей в ячейке условий: <span class="big ${n <= 1 ? 'pos' : ''}">${nf(n, 0)} чел.</span>${n <= 1 ? ' — остался один человек.' : ''}`;
  });
};

/* 5장: 비트 수와 소수 */
W.primes = (box) => {
  sliders(box, [['b', 'Размер числа (бит)', 64, 4096, 64, 1024, 'бит']], (v, res) => {
    const ln = v.b * Math.LN2, d = (v.b - 1) * Math.log10(2) - Math.log10(ln) + Math.log10(1);
    res.innerHTML = `Вероятность, что случайное число такого размера простое ≈ 1/${nf(ln, 0)} (среди нечётных 1/${nf(ln / 2, 0)})<br>Простых чисел такого размера ≈ <span class="big">10<sup>${nf(d, 0)}</sup></span> · в 10<sup>${nf(d - 80, 0)}</sup> раз больше, чем атомов во Вселенной (10<sup>80</sup>)`;
  });
};
/* 5장: 울람 나선 */
W.ulam = (box) => {
  const cv = el('canvas'); cv.className = 'ulam'; box.appendChild(cv);
  sliders(box, [['n', 'Размер стороны', 41, 301, 20, 161, '']], (v, res) => {
    const n = v.n, N = n * n, sieve = new Uint8Array(N + 2).fill(1); sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = 0;
    const px = Math.max(1, Math.floor(480 / n)); cv.width = cv.height = n * px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#7a5bd1';
    let x = (n - 1) >> 1, y = x, dx = 1, dy = 0, len = 1, k = 1, cnt = 0;
    outer: while (true) { for (let r = 0; r < 2; r++) { for (let s = 0; s < len; s++) { if (k > N) break outer; if (sieve[k]) { c.fillRect(x * px, y * px, px, px); cnt++; } x += dx; y += dy; k++; } [dx, dy] = [-dy, dx]; } len++; }
    res.innerHTML = `От 1 до ${nf(N)}: простых ${nf(cnt)} (${nf(cnt / N * 100, 1)}%) · по теореме о простых числах ожидается ${nf(N / Math.log(N), 0)}`;
  });
};
/* 5장: 나쁜 난수와 겹침 */
W.birthday = (box) => {
  sliders(box, [['P', 'Число доступных простых (показатель 10)', 2, 300, 1, 150, '', v => '10^' + v], ['M', 'Число устройств, создающих ключи (показатель 10)', 1, 9, 0.1, 6, '', v => '10^' + v]], (v, res) => {
    const lx = 2 * v.M * Math.LN10 - Math.log(2) - v.P * Math.LN10; // ln(M^2/2P)
    const x = Math.exp(lx), p = x > 50 ? 1 : 1 - Math.exp(-x);
    res.innerHTML = `Вероятность, что два устройства выберут одно простое ≈ <span class="big ${p > 0.01 ? 'pos' : 'neg'}">${p < 1e-6 ? '10^' + nf(lx / Math.LN10, 0) + '  уровень (практически 0)' : nf(p * 100, 2) + '%'}</span><br>${p > 0.01 ? 'При нехватке случайности число кандидатов резко падает, и совпадения становятся реальностью (случай 2012 года).' : 'При хорошей случайности совпадений практически не бывает.'}`;
  });
  box.appendChild(el('p', 'mute', 'Приближение задачи о днях рождения 1−e^(−M²/2P). Устройство, которому сразу после загрузки не хватает случайности, ведёт себя так, будто P стало меньше.'));
};
/* 5장: 공유 소수 최대공около수(장난감 수) */
W.gcd = (box) => {
  const pr = [101, 103, 107, 109, 113, 127, 131, 137];
  let a, b;
  const res = el('div', 'res'); const bt = el('button', 'copy', 'Создать два новых ключа (с общим простым)'); bt.type = 'button'; box.append(bt, res);
  const g = (x, y, s) => { while (y) { s.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; } return x; };
  bt.onclick = () => { const sh = pr[Math.floor(Math.random() * pr.length)]; let p = sh, q = sh; while (p === sh) p = pr[Math.floor(Math.random() * pr.length)]; while (q === sh || q === p) q = pr[Math.floor(Math.random() * pr.length)]; a = sh * p; b = sh * q; const s = []; const d = g(a, b, s); res.innerHTML = `Открытые ключи n₁ = <b>${a}</b>, n₂ = <b>${b}</b><br>Алгоритм Евклида: ${s.join(' → ')}<br>НОД = <span class="big pos">${d}</span> → n₁ = ${d} × ${a / d}, n₂ = ${d} × ${b / d}. Оба ключа взломаны разом.`; };
  bt.onclick();
  box.appendChild(el('p', 'mute', 'Используются только игрушечные трёхзначные числа, не настоящие ключи.'));
};

/* 6장: 시저 암호와 빈도 */
W.caesar = (box) => {
  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, .15, .77, 4.0, 2.4, 6.7, 7.5, 1.9, .095, 6.0, 6.3, 9.1, 2.8, .98, 2.4, .15, 2.0, .074];
  const ta = el('textarea', 'txtin'); ta.rows = 3; ta.value = cfgText; box.appendChild(ta);
  const out = el('div', 'hx'); const fq = el('div');
  let sh = 3;
  sliders(box, [['s', 'Сдвиг (ключ)', 0, 25, 1, 3]], v => { sh = v.s; go(); });
  box.append(out, fq);
  function go() {
    const t = ta.value.toLowerCase().replace(/[^a-z ]/g, '');
    const c = t.replace(/[a-z]/g, ch => String.fromCharCode((ch.charCodeAt(0) - 97 + sh) % 26 + 97));
    out.textContent = c.toUpperCase();
    const cnt = new Array(26).fill(0); let tot = 0; for (const ch of c) if (ch >= 'a' && ch <= 'z') { cnt[ch.charCodeAt(0) - 97]++; tot++; }
    const W0 = 560, H0 = 150, bw = (W0 - 20) / 26;
    let s = `<svg class="g" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Частоты букв">`;
    for (let i = 0; i < 26; i++) { const e = EN[i] / 13 * 100, o = tot ? cnt[i] / tot * 100 / 13 * 100 : 0; s += `<rect x="${10 + i * bw}" y="${120 - e}" width="${bw * .45}" height="${e}" fill="#c9d1db"/><rect x="${10 + i * bw + bw * .45}" y="${120 - o}" width="${bw * .45}" height="${o}" fill="#d6453d"/><text x="${10 + i * bw + bw / 2}" y="138" font-size="10" text-anchor="middle">${String.fromCharCode(65 + i)}</text>`; }
    fq.innerHTML = s + '</svg><p class="mute">Серый: стандартные частоты английского · красный: частоты шифртекста. Посмотрите, на сколько позиций влево нужно сдвинуть красный узор, чтобы он совпал с серым, — это и есть ключ.</p>';
  }
  ta.addEventListener('input', go); go();
};
const cfgText = 'meet me at the old library after the evening lecture and bring the second notebook';

/* 6장: 색 섞기 디피·헬먼 */
W.dh = (box) => {
  const mix = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hue = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const css = c => `rgb(${c.map(Math.round).join(',')})`;
  sliders(box, [['a', 'Секретный цвет Алисы', 0, 359, 1, 20, '°'], ['b', 'Секретный цвет Боба', 0, 359, 1, 200, '°'], ['x', 'Малое число: секрет Алисы a', 2, 20, 1, 6], ['y', 'Малое число: секрет Боба b', 2, 20, 1, 15]], (v, res) => {
    const pub = [235, 200, 60], A = mix(pub, hue(v.a)), B = mix(pub, hue(v.b)), KA = mix(B, hue(v.a)), KB = mix(A, hue(v.b));
    const sw = (c, t) => `<div class="sw"><i style="background:${css(c)}"></i>${t}</div>`;
    const p = 23, g = 5, mp = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r = r * b % p; return r; };
    const ga = mp(g, v.x), gb = mp(g, v.y);
    res.innerHTML = `<div class="sws">${sw(pub, 'Открытый цвет (видят все)')}${sw(A, 'Цвет, отправленный Алисой')}${sw(B, 'Цвет, отправленный Бобом')}${sw(KA, 'Секретный цвет Алисы')}${sw(KB, 'Секретный цвет Боба')}</div>` +
      `<p>Подслушивающий видит только общий цвет и цвета, которые послали двое. Итоговые цвета у обоих одинаковы.</p>` +
      `<p><b>То же самое в числах</b> (p=23, g=5): Алиса публикует 5<sup>${v.x}</sup> mod 23 = <b>${ga}</b>, Боб — 5<sup>${v.y}</sup> mod 23 = <b>${gb}</b>. Алиса считает ${gb}<sup>${v.x}</sup> mod 23 = <b>${mp(gb, v.x)}</b>, Боб — ${ga}<sup>${v.y}</sup> mod 23 = <b>${mp(ga, v.y)}</b> → одно и то же секретное число.</p>`;
  });
  box.appendChild(el('p', 'mute', 'Предел аналогии с красками: настоящая стойкость основана не на том, что «цвет трудно отделить», а на вычислительной сложности дискретного логарифма.'));
};

/* 6장: 작은 수 RSA */
W.rsa = (box) => {
  const p = 61, q = 53, n = p * q, phi = (p - 1) * (q - 1), e = 17, d = 2753;
  const mp = (b, x, m) => { let r = 1n, B = BigInt(b) % BigInt(m), X = BigInt(x); const M = BigInt(m); while (X > 0n) { if (X & 1n) r = r * B % M; B = B * B % M; X >>= 1n; } return Number(r); };
  sliders(box, [['m', 'Сообщение (число)', 2, 3000, 1, 65]], (v, res) => {
    const c = mp(v.m, e, n), back = mp(c, d, n);
    res.innerHTML = `<table class="parts"><tr><th>Шаг</th><th>Вычисление</th><th>Результат</th></tr><tr><td>Создание ключей</td><td>p=61, q=53 → n=p×q, φ=(p−1)(q−1)=${phi}</td><td>Открытый ключ (n=${n}, e=${e}) · закрытый ключ d=${d}</td></tr><tr><td>Запирание (любой)</td><td>c = ${v.m}<sup>17</sup> mod ${n}</td><td><b>${c}</b></td></tr><tr><td>Отпирание (только владелец ключа)</td><td>m = ${c}<sup>2753</sup> mod ${n}</td><td><b class="neg">${back}</b></td></tr></table>` +
      `Чтобы узнать d, атакующему нужно разложить n=${n} на 61×53. Такое число раскладывается сразу, но способа разложить n длиной более 600 цифр не известно (глава 7).`;
  });
};

/* 6장: 일회용 패드 재사용 */
W.otpad = (box) => {
  const m1 = 'ATTACK AT DAWN', m2 = 'RETREAT AT TEN';
  const pad = Array.from({ length: 14 }, (_, i) => (fnv('pad' + i) % 256));
  const hx = a => a.map(x => x.toString(16).padStart(2, '0')).join(' ');
  const b = s => Array.from(s).map(c => c.charCodeAt(0));
  const c1 = b(m1).map((x, i) => x ^ pad[i]), c2 = b(m2).map((x, i) => x ^ pad[i]), x12 = c1.map((x, i) => x ^ c2[i]), mm = b(m1).map((x, i) => x ^ b(m2)[i]);
  box.insertAdjacentHTML('beforeend', `<table class="parts"><tr><td>Шифртекст 1</td><td class="hx">${hx(c1)}</td></tr><tr><td>Шифртекст 2</td><td class="hx">${hx(c2)}</td></tr><tr><td>Шифртекст 1 XOR шифртекст 2</td><td class="hx">${hx(x12)}</td></tr><tr><td>Открытый текст 1 XOR открытый текст 2</td><td class="hx">${hx(mm)}</td></tr></table><p>Две нижние строки совпадают. Если блокнот использован дважды, он стирается и остаётся лишь связь двух открытых текстов: угадав один, раскрываешь другой. Этой брешью воспользовался проект «Венона».</p>`);
};

/* 7장: 유한체 위 타원곡선 Точка 덧셈 */
W.ecc = (box) => {
  const p = 97, A = 2, B = 3, pts = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x * x * x + A * x + B)) % p === 0) pts.push([x, y]);
  const mod = (a) => ((a % p) + p) % p, inv = a => { let r = 1, b = mod(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
  const add = (P, Q) => { if (!P) return Q; if (!Q) return P; if (P[0] === Q[0] && mod(P[1] + Q[1]) === 0) return null; const l = P[0] === Q[0] ? mod((3 * P[0] * P[0] + A) * inv(2 * P[1])) : mod((Q[1] - P[1]) * inv(Q[0] - P[0])); const x = mod(l * l - P[0] - Q[0]); return [x, mod(l * (P[0] - x) - P[1])]; };
  const area = el('div'); box.appendChild(area);
  let G = pts[3];
  sliders(box, [['k', 'Сколько раз сложить точку G (k)', 1, 40, 1, 7]], (v, res) => {
    let Q = null; const path = []; for (let i = 0; i < v.k; i++) { Q = add(Q, G); path.push(Q); }
    const W0 = 420, s = W0 / p;
    area.innerHTML = `<svg class="g" viewBox="0 0 ${W0} ${W0}" style="max-width:420px" role="img" aria-label="Точки эллиптической кривой над конечным полем">` + pts.map(([x, y]) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="2.3" fill="#9aa3ad"/>`).join('') +
      path.filter(Boolean).map(([x, y], i) => `<circle cx="${x * s + 2}" cy="${W0 - y * s - 2}" r="${i === path.length - 1 ? 6 : 3.4}" fill="${i === path.length - 1 ? '#d6453d' : '#f0a59f'}"/>`).join('') + `<circle cx="${G[0] * s + 2}" cy="${W0 - G[1] * s - 2}" r="6" fill="none" stroke="#3d63c9" stroke-width="2"/></svg>`;
    res.innerHTML = `${pts.length} точек на кривой y² = x³ + 2x + 3 (mod 97). G = (${G[0]}, ${G[1]}), сложенная ${v.k} раз, даёт Q = ${Q ? `(${Q[0]}, ${Q[1]})` : 'бесконечно удалённая точка'}<br>Посмотрите, как точка скачет туда-сюда. Найти k по одной лишь Q — это задача «дискретного логарифма на эллиптической кривой».`;
  });
};

/* 7장: 좋은 기저와 나쁜 기저 */
W.lattice = (box) => {
  const good = [[1, 0], [0, 1]], bad = [[7, 5], [11, 8]]; // det = 1, та же решётка
  let useBad = false;
  const row = el('div', 'chk', '<label><input type="checkbox"> Заменить на плохие базисные векторы (открытый ключ)</label>'); box.appendChild(row);
  const area = el('div'); box.appendChild(area); const res = el('div', 'res'); box.appendChild(res);
  let tgt = [3.38, 2.71];
  const draw = () => {
    const Bs = useBad ? bad : good, det = Bs[0][0] * Bs[1][1] - Bs[0][1] * Bs[1][0];
    const ix = [Bs[1][1] / det, -Bs[1][0] / det], iy = [-Bs[0][1] / det, Bs[0][0] / det];
    const c0 = Math.round(tgt[0] * ix[0] + tgt[1] * iy[0]), c1 = Math.round(tgt[0] * ix[1] + tgt[1] * iy[1]);
    const found = [c0 * Bs[0][0] + c1 * Bs[1][0], c0 * Bs[0][1] + c1 * Bs[1][1]], truth = [Math.round(tgt[0]), Math.round(tgt[1])];
    const S = 40, O = [40, 280], P = (x, y) => [O[0] + x * S, O[1] - y * S];
    let s = '<svg class="g" viewBox="0 0 420 320" style="max-width:520px" role="img" aria-label="Двумерная решётка">';
    for (let x = -1; x <= 9; x++) for (let y = -1; y <= 7; y++) { const [a, b] = P(x, y); s += `<circle cx="${a}" cy="${b}" r="3" fill="#9aa3ad"/>`; }
    Bs.forEach((v, i) => { const [a, b] = P(v[0], v[1]); s += `<line x1="${O[0]}" y1="${O[1]}" x2="${a}" y2="${b}" stroke="${i ? '#1f8a5b' : '#3d63c9'}" stroke-width="3"/>`; });
    const [tx, ty] = P(...tgt), [fx, fy] = P(...found); s += `<circle cx="${tx}" cy="${ty}" r="6" fill="#c98318"/><circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="#d6453d" stroke-width="3"/>`;
    area.innerHTML = s + '</svg>';
    const ok = found[0] === truth[0] && found[1] === truth[1];
    res.innerHTML = `Ближайшая к оранжевой точке (цели) точка решётки: (${truth}). Найдено округлением по текущим базисным векторам: (${found}) → ${ok ? '<span class="neg">верно</span>' : '<span class="pos">Неверно — не та точка</span>'}<br>${useBad ? 'Решётка та же, но с длинным наклонным базисом получается не та точка. Так даже в 2D, а в сотнях измерений найти её практически невозможно.' : 'С ровным базисом (секретным ключом) простое округление даёт верный ответ.'}`;
  };
  $('input', row).onchange = e => { useBad = e.target.checked; draw(); };
  area.addEventListener('click', e => { const r = area.firstChild.getBoundingClientRect(); const sx = 420 / r.width; tgt = [((e.clientX - r.left) * sx - 40) / 40, (280 - (e.clientY - r.top) * sx) / 40]; draw(); });
  draw();
  box.appendChild(el('p', 'mute', 'Нажмите на рисунок, чтобы переместить цель. Оба набора базисных векторов задают одну и ту же решётку (определитель 1).'));
};

/* 8장: 해시 사슬 놀이터 */
W.chain = (box) => {
  const txt = ['Первый блок: Моа → Сия 3 монеты', 'Хару → Доктор 1 монета', 'Сия → АбаБот 2 монеты', 'Доктор → Моа 5 монет', 'Дрозофила → Хару 1 монета'];
  const rows = [], orig = [];
  const wrap = el('div', 'chain'); box.appendChild(wrap);
  txt.forEach((t, i) => { const r = el('div', 'blk', `<b>Блок ${i}</b><input class="txtin" type="text" value="${esc(t)}" aria-label="Содержимое блока ${i}"><div class="ph"></div><div class="mh"></div>`); wrap.appendChild(r); rows.push(r); });
  const res = el('div', 'res'); box.appendChild(res);
  const go = async (init) => {
    let prev = '0'.repeat(16), broken = -1;
    for (let i = 0; i < rows.length; i++) {
      const v = $('input', rows[i]).value, h = (await sha256hex(prev + '|' + v) || fnv(prev + v).toString(16)).slice(0, 16);
      if (init) orig[i] = { prev, h };
      const okPrev = prev === orig[i].prev;
      if (!okPrev && broken < 0) broken = i;
      $('.ph', rows[i]).innerHTML = `Отпечаток предыдущего блока: <code>${prev}</code>`; $('.mh', rows[i]).innerHTML = `Мой отпечаток: <code>${h}</code>`;
      rows[i].classList.toggle('bad', h !== orig[i].h);
      prev = h;
    }
    res.innerHTML = rows.some(r => r.classList.contains('bad')) ? '<span class="pos">Подделка раскрыта.</span> Начиная с изменённого блока, все отпечатки дальше расходятся с записанными в реестре. Чтобы скрыть это, придётся пересчитать все последующие блоки, а доказательство работы делает это дорогим.' : 'Все отпечатки сходятся. Измените одну букву в любом блоке.';
  };
  rows.forEach(r => $('input', r).addEventListener('input', () => go(false)));
  go(true);
};
/* 8장: 비슷한 입력의 해시가 흩어지는 3D */
W.avalanche3d = async (box, cfg) => {
  const ins = cfg.inputs || ['abc', 'abd', 'abe', 'abf', 'abg', 'abh', 'acc', 'bbc'];
  const pts = [];
  for (const s of ins) { const h = await sha256hex(s); if (!h) break; pts.push({ x: parseInt(h.slice(0, 2), 16), y: parseInt(h.slice(2, 4), 16), z: parseInt(h.slice(4, 6), 16), l: `"${s}"`, n: 'Начало SHA-256 ' + h.slice(0, 12) }); }
  view3d(box, { axes: ['Хеш, байт 1', 'Хеш, байт 2', 'Хеш, байт 3'], range: [[0, 255], [0, 255], [0, 255]], pts, mock: false, aria: 'Положение хешей похожих входов' });
  box.appendChild(el('p', 'mute', 'Входы отличаются лишь одной буквой, а точки разбросаны по всему кубу. Функция намеренно сделана непрерывной нигде.'));
};
/* 8장: 주소 앞자리로 유형 알아보기 */
W.addr = (box) => {
  const T = [['1', 'P2PKH (старый тип)', 'Скрыт, пока только получаешь · раскрыт после первой отправки'], ['3', 'P2SH (скрипт)', 'Раскрывается при отправке'], ['bc1q', 'P2WPKH (SegWit)', 'Скрыт, пока только получаешь · раскрыт после первой отправки'], ['bc1p', 'P2TR (Taproot)', 'Раскрыт сразу (открытый ключ внутри адреса)']];
  const inp = el('input', 'txtin'); inp.placeholder = 'Введите только первые 4 символа адреса (напр.: bc1q)'; inp.maxLength = 4; inp.setAttribute('aria-label', 'Начало адреса'); box.appendChild(inp);
  const res = el('div', 'res'); box.appendChild(res);
  const tb = '<table class="parts"><tr><th>Начало</th><th>Тип</th><th>Раскрытие открытого ключа</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') + '<tr><td>(предложение)</td><td>P2MR(BIP-360)</td><td>Новый квантово-стойкий формат выхода</td></tr></table>';
  const go = () => { const v = inp.value.trim().toLowerCase(); const m = T.slice().reverse().find(r => v.startsWith(r[0])); res.innerHTML = (v ? (m ? `<b>${m[1]}</b> — ${m[2]}` : 'Неизвестное начало адреса.') : 'Введите начало — покажем тип.') + tb; };
  inp.addEventListener('input', go); go();
  box.appendChild(el('p', 'mute', 'Не вводите полный адрес. Читаются только первые 4 символа, ничего не сохраняется.'));
};

/* 9장: 서 чел. 크기와 수수료 */
W.sigfee = (box) => {
  const S = [['Шнорр (64 байта)', 64], ['ML-DSA-44 (2,420 байт)', 2420], ['SLH-DSA-128s (7,856 байт)', 7856]];
  let si = 0, vals, res;
  select(box, 'Схема подписи', S.map(s => s[0]), v => { si = v; go(); });
  const go = () => {
    const base = 120 + 40 * vals.i; const size = i => base + S[i][1] * vals.i;
    const per = i => Math.floor(vals.B * 1e6 / size(i));
    res.innerHTML = `Размер одной транзакции около ${nf(size(si))} байт → в блоке <span class="big">${nf(per(si))} шт.</span> (${nf(per(si) / per(0) * 100, 1)}% от Шнорра)<br>При том же месте в блоке комиссия за транзакцию вырастет примерно в ${nf(size(si) / size(0), 1)} раз (модель).` +
      bars(S.map((s, i) => [s[0].split('(')[0], per(i), i === si ? '#d6453d' : '#9aa3ad', nf(per(i)) + 'шт.']));
  };
  res = sliders(box, [['i', 'Число входов транзакции (подписей)', 1, 10, 1, 2, 'шт.'], ['B', 'Место в блоке', 1, 4, 0.5, 1, 'MB']], v => { vals = v; if (res) go(); });
  go();
  box.appendChild(el('p', 'mute', 'Размеры подписей — по стандартам (BIP-340, FIPS 204·205); прочие размеры транзакций и связь с комиссией — упрощённая модель.'));
};
/* 9장: 합의 기간과 양자 도래 */
W.consensus = (box) => {
  sliders(box, [['s', 'Начало согласования', 2026, 2032, 1, 2027], ['c', 'Срок согласования', 1, 8, 1, 3, 'лет'], ['m', 'Срок фактического перехода после согласования', 1, 10, 1, 7, 'лет'], ['q', 'Год появления квантового компьютера (CRQC)', 2028, 2045, 1, 2035]], (v, res) => {
    const end = v.s + v.c + v.m, Wd = 560, x = y => 20 + (y - 2026) / 24 * (Wd - 40);
    const over = end > v.q;
    res.innerHTML = `<svg class="g" viewBox="0 0 ${Wd} 90" role="img" aria-label="Хронология согласования и квантовой угрозы"><rect x="${x(v.s)}" y="16" width="${x(v.s + v.c) - x(v.s)}" height="18" fill="#c98318"/><rect x="${x(v.s + v.c)}" y="16" width="${x(end) - x(v.s + v.c)}" height="18" fill="#3d63c9"/>${over ? `<rect x="${x(v.q)}" y="40" width="${x(Math.min(end, 2050)) - x(v.q)}" height="12" fill="#d6453d"/>` : ''}<line x1="${x(v.q)}" x2="${x(v.q)}" y1="8" y2="58" stroke="#d6453d" stroke-width="2"/><text x="${x(v.q) + 4}" y="70" font-size="12" fill="#d6453d">Квантовый компьютер: ${v.q}</text><text x="${x(v.s)}" y="86" font-size="11">Согласование (оранж.)·переход (синий)</text></svg>` +
      (over ? `Переход завершится (${end}) <span class="pos big">на ${end - v.q} лет позже</span> появления квантового компьютера. В красной полосе непереведённые монеты под угрозой.` : `Переход завершится <span class="neg big">на ${v.q - end} лет раньше</span> появления квантового компьютера.`);
  });
  box.appendChild(el('p', 'mute', '«Около 7 лет после согласования» — оценка одной аналитической статьи (класс B). Попробуйте другие допущения ползунками.'));
};
/* 9장: 관문 계층 지도 */
W.layers = (box) => {
  const L = ['① Протокол (правила консенсуса и подписи)', '② Программа-кошелёк', '③ Мультиподпись и кастодиальные сервисы', '④ Биржа', '⑤ Банковский счёт и проверка личности'];
  const C = [['Bybit 2025', 2, 'Заражён компьютер разработчика сервиса мультиподписи, и подменён код экрана, который видели подписанты. Математика устояла — взломали экран и людей.'], ['Взлом brain wallet', 1, 'Слабость кошельков, где ключом служит фраза, выбранная человеком. Проблема паролей (глава 1) вернулась в чистом виде.'], ['Подделка при удалённом открытии счёта', 4, 'Когда подделка фото документа, лица и данных разом дешевеет, проверка личности на входе шатается (глава 4).'], ['Квантовая атака (гипотеза)', 0, 'Риск первого уровня, нацеленный на саму математику подписи. Пока не реальность; ответ — обновление протокола (главы 8 и 10).'], ['Мошенники под видом биржи при выводе', 3, 'Мошенничество, при котором выдают себя за поддержку и выманивают подтверждение вывода. Рубеж — процедуры проверки биржи.']];
  const area = el('div', 'lay'); box.appendChild(area);
  const btns = el('div', 'clsb'); box.appendChild(btns); const res = el('div', 'res'); box.appendChild(res);
  const draw = k => { area.innerHTML = L.map((l, i) => `<div class="${k != null && C[k][1] === i ? 'on' : ''}">${l}</div>`).join(''); };
  C.forEach((c, k) => { const b = el('button', null, esc(c[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = `<b>${c[0]}</b> → ${L[c[1]]}<br>${c[2]}`; }; btns.appendChild(b); });
  draw(null); res.textContent = 'Нажмите на карточку инцидента, чтобы увидеть, какой уровень рухнул. Чем ниже, тем больше вмешиваются люди и компании и тем легче атака.';
};

/* 10장: 모스카 계산기 */
W.mosca = (box) => {
  const pre = [['История покупок', 1], ['Финансовые операции', 7], ['Медицинские записи', 10], ['Государственная тайна', 30]];
  const wrap = el('div', 'clsb'); box.appendChild(wrap);
  let set, res;
  res = sliders(box, [['x', 'x: сколько лет хранить в тайне', 0, 50, 1, 10, 'лет'], ['y', 'y: сколько длится переход', 0, 15, 1, 5, 'лет'], ['z', 'z: сколько до появления CRQC', 1, 40, 1, 12, 'лет']], v => {
    set = v; if (!res) return;
    const gap = v.x + v.y - v.z;
    res.innerHTML = `x + y = ${v.x + v.y} лет, z = ${v.z} лет → ${gap > 0 ? `<span class="pos big">уже ${gap} лет опоздания</span><br>Если кто-то сохранит сегодняшний шифротекст, его могут взломать до окончания срока секретности.` : `<span class="neg big">запас ${-gap} лет</span><br>И всё же z никто не знает. Сократить я могу x и y.`}`;
  });
  pre.forEach(([l, x]) => { const b = el('button', null, `${l} (x=${x} лет)`); b.type = 'button'; b.onclick = () => { const i = $$('input', box)[0]; i.value = x; i.dispatchEvent(new Event('input')); }; wrap.appendChild(b); });
  $$('input', box)[0].dispatchEvent(new Event('input'));
};

/* 13장: 베커 계산서 */
W.becker = (box) => {
  sliders(box, [['pi', 'π вероятность успеха', 0.1, 100, 0.1, 10, '%'], ['g', 'g выгода при успехе', 100, 100000, 100, 10000, 'долл.'], ['p', 'p вероятность поимки', 0, 50, 0.5, 1, '%'], ['f', 'f наказание (в деньгах)', 0, 1000000, 10000, 100000, 'долл.'], ['c', 'c затраты на подготовку', 0, 20000, 100, 500, 'долл.']], (v, res) => {
    const E = x => x.pi / 100 * x.g - x.p / 100 * x.f - x.c;
    const e0 = E(v);
    const sens = [['π −10%', { ...v, pi: v.pi * .9 }], ['g −10%', { ...v, g: v.g * .9 }], ['p +10%', { ...v, p: v.p * 1.1 }], ['f +10%', { ...v, f: v.f * 1.1 }], ['c +10%', { ...v, c: v.c * 1.1 }]].map(([l, x]) => [l, e0 - E(x), '#3d63c9', '−' + nf(e0 - E(x)) + 'долл.']);
    res.innerHTML = `Ожидаемая выгода = π·g − p·f − c = <span class="big ${e0 > 0 ? 'pos' : 'neg'}">${nf(e0)} долл.</span> → ${e0 > 0 ? 'Тревога АбаБота: преступники выберут этот путь.' : 'Невыгодно — от этого пути отказываются.'}` +
      '<h4 style="margin:12px 0 4px">Чувствительность — поворот какого рычага на 10% сильнее всего снизит ожидаемую выгоду?</h4>' + bars(sens);
  });
  box.appendChild(el('p', 'mute', 'Модельные значения. Убедитесь: даже если удвоить наказание f, при p = 1% ожидаемая выгода почти не снижается.'));
};

/* 14장: 증폭 고리 */
W.amp = (box) => {
  const nodes = ['Техническая статья', 'СМИ', 'Страх', 'Падение цены', 'Приманка для мошеннических SMS', 'Ущерб', 'Обсуждение регулирования'];
  sliders(box, [['k', 'Коэффициент усиления за круг', 0.5, 1.5, 0.05, 1.1]], (v, res) => {
    const R = 110, cx = 150, cy = 130;
    let s = '<svg class="g" viewBox="0 0 560 270" role="img" aria-label="Петля усиления">';
    nodes.forEach((n, i) => { const a = -Math.PI / 2 + i / nodes.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += `<circle cx="${x}" cy="${y}" r="7" fill="#d6453d"/><text x="${x + (Math.cos(a) > 0 ? 10 : -10)}" y="${y + 4}" font-size="12" text-anchor="${Math.cos(a) > 0 ? 'start' : 'end'}">${n}</text>`; });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e3a29d" stroke-dasharray="5 4"/>`;
    const r = [1, v.k, v.k ** 2, v.k ** 3];
    r.forEach((x, i) => { const h = Math.min(200, x * 60); s += `<rect x="${330 + i * 55}" y="${240 - h}" width="36" height="${h}" fill="${v.k > 1 ? '#d6453d' : '#1f8a5b'}"/><text x="${348 + i * 55}" y="258" font-size="11" text-anchor="middle">Круг ${i}</text>`; });
    res.innerHTML = s + '</svg>' + `После трёх кругов размер ×${nf(v.k ** 3, 2)} — ${v.k > 1 ? '<span class="pos">распространяется.</span> Проверка фактов, усиление барьеров и официальные сроки — механизмы, опускающие коэффициент ниже 1.' : '<span class="neg">затухает.</span>'}`;
  });
  box.appendChild(el('p', 'mute', 'Модельная схема. Исследований, измеряющих коэффициент усиления всей петли, эта серия не цитирует.'));
};

/* 14장: 층별 지표 계기판 + 시나리오 */
W.gauges = (box, cfg) => {
  const grid = el('div', 'gg'); box.appendChild(grid);
  const btn = el('div', 'clsb'); box.appendChild(btn);
  const res = el('div', 'res'); box.appendChild(res);
  const draw = sc => {
    grid.innerHTML = cfg.layers.map(L => `<div class="ggl"><b>${esc(L.name)}</b>${L.items.map(it => `<div class="gi ${sc != null && it.s && it.s.includes(sc) ? 'on' : ''}"><span>${esc(it.t)}</span><em>${esc(it.v)}</em><small>${esc(it.d)} · <span class="badge g${(it.g || 'D')[0]}">${esc(it.g || 'не обеспечено')}</span></small></div>`).join('')}</div>`).join('');
  };
  cfg.sc.forEach((s, k) => { const b = el('button', null, esc(s[0])); b.type = 'button'; b.onclick = () => { draw(k); res.innerHTML = esc(s[1]); }; btn.appendChild(b); });
  draw(null); res.textContent = 'Нажмите кнопку сценария — подсветятся показатели, которые сдвинутся первыми, если события пойдут по нему.';
};

/* 종장: 나의 열쇠 Точка검표 */
W.checklist = (box, cfg) => {
  const K = 'lk-checklist-v1';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  const list = el('div', 'chk col'); box.appendChild(list);
  const res = el('div', 'res'); box.appendChild(res);
  const go = () => { const n = cfg.items.filter((_, i) => st[i]).length; res.innerHTML = `«Да» — <span class="big">${n}</span> из ${cfg.items.length}` + `<div class="bar"><i style="width:${n / cfg.items.length * 100}%"></i></div>` + (n < cfg.items.length ? 'Попробуйте сегодня изменить ещё что-нибудь одно.' : 'Всё сделано. Посоветуйте это и близким.'); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } };
  cfg.items.forEach((t, i) => { const lb = el('label', null, `<input type="checkbox" ${st[i] ? 'checked' : ''}> ${esc(t)}`); $('input', lb).onchange = e => { st[i] = e.target.checked; go(); }; list.appendChild(lb); });
  go();
  box.appendChild(el('p', 'mute', 'Результаты остаются только в этом браузере и никуда не отправляются.'));
};

/* ---------- 퀴즈·복사·부팅 ---------- */
function boot() {
  $$('[data-w]').forEach(b => { const f = W[b.dataset.w]; if (!f) return; let cfg = {}; try { cfg = JSON.parse(b.dataset.c || '{}'); } catch (e) { } try { f(b, cfg); } catch (e) { b.innerHTML = '<p class="mute">Этот эксперимент не открылся в данном браузере.</p>'; console.error(e); } });
  $$('.quiz').forEach(q => {
    const a = +q.dataset.a, bs = $$('button', q), ex = $('.ex', q);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (q.dataset.done) return; q.dataset.done = 1;
      b.classList.add(i === a ? 'ok' : 'no'); if (i !== a) bs[a].classList.add('ok');
      $('b', ex).textContent = i === a ? 'Верно. ' : 'Посмотрим ещё раз: '; ex.hidden = false;
    }));
  });
  $$('.copy[data-t]').forEach(b => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.t).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Скопировано'; setTimeout(() => b.textContent = 'Копировать', 1500); }).catch(() => { b.textContent = 'Выделите и скопируйте вручную'; });
  }));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

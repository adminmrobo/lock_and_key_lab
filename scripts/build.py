# -*- coding: utf-8 -*-
"""content/*.md → 루트 *.html (GitHub Pages). 외부 라이브러리는 markdown 하나만 쓴다.

python3 scripts/build.py
"""
import os, re, glob, html, json, hashlib
import markdown

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SITE = "https://adminmrobo.github.io/lock_and_key_lab/"
AUTHOR_URL = "https://adminmrobo.github.io/who_am_i/who_am_i.html"
SERIES = "자물쇠와 열쇠 연구실"
SUB = "문은 단단하다, 문 앞을 지켜라"
CRIME_LAB = "https://adminmrobo.github.io/ai_crime_lab/"
VERSION = "v0.3 (웹 연재 초판, 2026-12-04)"

CAST = {  # 이름: (표시, 이 시리즈에서 맡는 일, 폴더, 기본 표정)
    "박사": ("박사", "해설·판정", "doctor", "E07"),
    "하루": ("조수 하루", "방어 설계", "haru", "E10"),
    "시아": ("인턴 시아", "현장 사례", "sia", "E09"),
    "모아": ("인턴 모아", "제도·법·마감", "moa", "E07"),
    "주판봇": ("주판봇", "방어 쪽 계산", "jupanbot", "E16"),
    "초파리": ("초파리 연구원", "공격 쪽 분석(원리까지만)", "fruitfly", "E09"),
    "X1": ("X1", "대역 · 사기·사칭", "x1", "E13"),
    "X2": ("X2", "대역 · 자동화 공격", "x2", "E13"),
    "X3": ("X3", "대역 · 정보 브로커·세탁", "x3", "E13"),
}
XOK = {"E01", "E02", "E03", "E04", "E09", "E13", "E15", "E16", "E24"}
BOX = {  # 종류: (제목, 배경, 테두리)
    "fact": ("사실 카드", "#f4f7fd", "#3d63c9"),
    "analogy": ("사실과 비유", "#fffaf0", "#c98318"),
    "news": ("뉴스·보고서로 읽으면", "#f2f6ff", "#3d63c9"),
    "daily": ("내 일상에 옮기면 — 오늘 할 일", "#fff4f2", "#d6453d"),
    "crime": ("범죄자의 계산서로는", "#f4f4f6", "#2b2b33"),
    "note": ("박사 노트", "#f6f8fb", "#1f3a6b"),
    "key": ("핵심 정리", "#effaf4", "#1f8a5b"),
    "warn": ("주의", "#fff8e6", "#b7791f"),
}
LAYER_COLOR = {"1": "#7a5bd1", "2": "#d6453d", "3": "#c98318"}
md = markdown.Markdown(extensions=["tables", "sane_lists", "fenced_code", "md_in_html"])
PROMPTS = []
REFS = {}   # slug -> [(fact, name, url, grade)]
WORDS = {}  # slug -> [(word, meaning)]
KG = {}
QUIZ = {}  # slug -> [(q, answer, ex)]
WIDGETS = {}  # slug -> [title]
CUR = [""]
IMG = os.path.join(ROOT, "assets", "img")
try:
    ALTS = json.load(open(os.path.join(ROOT, "data", "images.json"), encoding="utf-8"))
except Exception:
    ALTS = {}


def scene(key, pre=""):
    if not os.path.exists(os.path.join(IMG, key + ".webp")):
        return ""
    alt = html.escape(ALTS.get(key, ""))
    return f'<figure class="fig scene"><img src="{pre}assets/img/{key}.webp" alt="{alt}" width="1200" height="675" loading="lazy"><figcaption>{alt}</figcaption></figure>'


def mdc(t):
    md.reset()
    return md.convert(t)


def inline(t):
    return mdc(t).removeprefix("<p>").removesuffix("</p>")


def img(who, expr=None, pre="", size=58):
    name, role, d, e = CAST[who]
    e = expr or e
    if who.startswith("X") and e not in XOK:
        e = "E13"
    return f'<img src="{pre}assets/chars/{d}/{e}.webp" alt="{name}" loading="lazy" width="{size}" height="{size}">'


def bubble(who, text, expr=None, pre=""):
    name, role, *_ = CAST[who]
    x = who.startswith("X")
    return (f'<div class="say {"right x" if x else "left"}">{img(who, expr, pre)}<div class="bub"><div class="who">{name}<span>{role}</span></div>'
            f'<div class="txt">{inline(text)}</div></div></div>')


def quiz(q, opts, ex):
    QUIZ.setdefault(CUR[0], []).append((q, opts[0], ex))
    rot = int(hashlib.md5(q.encode()).hexdigest(), 16) % len(opts)
    o = opts[rot:] + opts[:rot]
    a = (0 - rot) % len(opts)
    bs = "".join(f'<button type="button">{chr(9312 + k)} {html.escape(x)}</button>' for k, x in enumerate(o))
    return f'<div class="quiz" data-a="{a}"><div class="q">확인 퀴즈 · {html.escape(q)}</div>{bs}<div class="ex" hidden><b></b>{html.escape(ex)}</div></div>'


def widget(name, title, cfg, pre=""):
    WIDGETS.setdefault(CUR[0], []).append(title)
    c = html.escape(json.dumps(cfg, ensure_ascii=False)) if cfg else "{}"
    return f'<div class="panel"><h4>{html.escape(title)}</h4><div data-w="{name}" data-c="{c}"></div></div>'


def duel(title, lines, pre=""):
    sides = {"A": [], "B": [], "V": []}
    for ln in lines:
        m = re.match(r"^([ABV]):\s*(\S+?)(?:\((E\d\d)\))?:\s*(.*)$", ln.strip())
        if m:
            sides[m.group(1)].append((m.group(2), m.group(3), m.group(4)))
    def side(k, cls, lab):
        out = f'<div class="side {cls}"><div class="sl">{lab}</div>'
        for who, e, t in sides[k]:
            out += f'<div class="sd">{img(who, e, pre, 48)}<div><b>{CAST[who][0]}</b> {inline(t)}</div></div>'
        return out + "</div>"
    v = sides["V"][0] if sides["V"] else ("박사", "E10", "")
    return (f'<div class="duel"><div class="dt">대결 주제 · “{html.escape(title)}”</div><div class="vs">{side("A", "xs", "찬성 팀")}<div class="v">VS</div>{side("B", "ts", "반대 팀")}</div>'
            f'<div class="verdict">{img(v[0], v[1] or "E10", pre, 52)}<div>판정 · {CAST[v[0]][0]}<br><span style="font-weight:400">{inline(v[2])}</span></div></div></div>')


def convert(body, slug="", pre=""):
    out, buf = [], []
    lines = body.split("\n")
    i = 0
    def flush():
        if buf:
            out.append(mdc("\n".join(buf))); buf.clear()
    while i < len(lines):
        ln = lines[i]
        m = re.match(r"^@(\S+?)(?:\((E\d\d)\))?:\s*(.*)$", ln)
        if m and m.group(1) in CAST:
            flush(); out.append(bubble(m.group(1), m.group(3), m.group(2), pre)); i += 1; continue
        m = re.match(r"^!w\s+(\w+)\s*\|\s*([^|]*?)\s*(?:\|\s*(\{.*\}))?\s*$", ln)
        if m:
            flush(); out.append(widget(m.group(1), m.group(2), json.loads(m.group(3)) if m.group(3) else None, pre)); i += 1; continue
        m = re.match(r"^\?q\s+(.*?)\s*\|\s*(.*?)\s*\|\s*(.*)$", ln)
        if m:
            flush(); out.append(quiz(m.group(1), [x.strip() for x in m.group(2).split(";;")], m.group(3).strip())); i += 1; continue
        m = re.match(r"^!img\s+(\S+)\s*\|\s*(.*)$", ln)
        if m:
            flush(); out.append(f'<figure class="fig"><img src="{pre}{m.group(1)}" alt="{html.escape(m.group(2))}" loading="lazy"><figcaption>{html.escape(m.group(2))}</figcaption></figure>'); i += 1; continue
        m = re.match(r"^:::(\w+)\s*(.*)$", ln)
        if m:
            flush()
            kind, title = m.group(1), m.group(2).strip()
            j = i + 1; inner = []
            while j < len(lines) and lines[j].strip() != ":::":
                inner.append(lines[j]); j += 1
            txt = "\n".join(inner)
            if kind == "prompt":
                PROMPTS.append((slug, title, txt.strip()))
            elif kind == "duel":
                out.append(duel(title, inner, pre))
            elif kind in ("math", "dev", "lecture"):
                lab = {"math": "수식으로 보면 (몰라도 됩니다)", "dev": "개발자 상자", "lecture": "강의용"}[kind]
                out.append(f'<details class="fold {kind}"><summary>{lab}{" · " + html.escape(title) if title else ""}</summary>{convert(txt, slug, pre)}</details>')
            elif kind == "pair":
                cells = [l.split("::", 1) for l in inner if "::" in l]
                out.append('<div class="pair">' + "".join(f'<div><b>{html.escape(a.strip())}</b>{inline(b.strip())}</div>' for a, b in cells) + "</div>")
            else:
                lab, bg, bd = BOX[kind]
                meta = ""
                if inner and inner[0].startswith("~"):
                    meta = f'<div class="fm">{html.escape(inner[0][1:].strip())}</div>'; txt = "\n".join(inner[1:])
                stamp = '<span class="stamp">도식</span>' if kind == "analogy" else ""
                out.append(f'<aside class="box {kind}" style="background:{bg};border-color:{bd}"><div class="bt" style="color:{bd}">{lab}'
                           f'{" · " + html.escape(title) if title else ""}{stamp}</div>{meta}{convert(txt, slug, pre)}</aside>')
            i = j + 1; continue
        buf.append(ln); i += 1
    flush()
    return "\n".join(out)


def parse(path):
    raw = open(path, encoding="utf-8").read()
    head, body = raw.split("\n---\n", 1)
    meta = {}
    for l in head.strip().split("\n"):
        if ":" in l:
            k, v = l.split(":", 1); meta[k.strip()] = v.strip()
    return meta, body


def L(meta, k):
    return [x.strip() for x in meta.get(k, "").split("||") if x.strip()]


def LL(meta, k):
    return [[y.strip() for y in x.split("::")] for x in L(meta, k)]


def grade_badge(g):
    g = (g or "D").strip()
    return f'<span class="badge g{g[0]}">{html.escape(g)}</span>'


def layer_badges(layer):
    out = ""
    for n in re.findall(r"[123]", layer.split("(")[0]) or []:
        out += f'<span class="lb" style="background:{LAYER_COLOR[n]}">{n}차</span>'
    return out or f'<span class="lb" style="background:#1d2430">종합</span>'


def head(title, desc, pre="", jsonld=None, path="", og="assets/lineup.webp"):
    jl = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    t = f"{SERIES} — {SUB}" if title == "목차" else f"{html.escape(title)} · {SERIES}"
    return f"""<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title><meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="{t}"><meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="{SITE}{og}"><meta property="og:url" content="{SITE}{path}"><meta property="og:type" content="article">
<link rel="icon" href="data:,"><link rel="stylesheet" href="{pre}assets/lab.css"><link rel="stylesheet" href="{pre}assets/lk.css">{jl}</head><body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top"><a class="brand" href="{pre}index.html">🔐 {SERIES}</a>
<a href="{pre}index.html#chapters">목차</a><a href="{pre}practice/index.html">실전 연습장</a><a href="{pre}signals.html">위험 지표 현황판</a><a href="{pre}reports/index.html">리포트 검증</a><a href="{pre}ontology.html">온톨로지 지도</a><a href="{pre}glossary.html">용어 사전</a><a href="{pre}teach.html">강의자 가이드</a><a href="{pre}workbook.html">통합 작업본</a><a href="{pre}references.html">참고문헌</a><a href="{pre}data.html">모의 데이터</a></header>"""


def foot(pre=""):
    return (f'<footer class="foot">글 · 안상선 ((주)M-Robo 대표) · <a href="{AUTHOR_URL}">저자 소개</a> · {VERSION}<br>'
            "『자물쇠와 열쇠』 웹 연재본입니다. 원본은 책 원고 하나이고, 웹 편은 그 원고에 대화·실험·지식 색인을 덧입혀 만듭니다. "
            "'모의값'·'모형'으로 표시한 수치는 설명용 가상의 값이며 실제 통계가 아닙니다. "
            "X1~X3는 실제 범죄자가 아니라 역할을 맡은 대역입니다. 공격은 '왜 통하는가'까지만 다루고 절차는 쓰지 않습니다. 실험 입력값은 서버로 보내지 않습니다. "
            f'· <a href="{pre}references.html">참고문헌</a> · <a href="{pre}data.html">모의 데이터</a> · <a href="{CRIME_LAB}">자매 시리즈: AI 범죄 연구실</a><br>'
            '본문 © 2026 안상선, <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.ko">CC BY-NC 4.0</a></footer>')


def page(path, title, desc, inner, pre="", jsonld=None, toc=None, og="assets/lineup.webp"):
    tocb = f'<nav class="toc" aria-label="이 페이지 목차">{toc}</nav>' if toc else ""
    body = (head(title, desc, pre, jsonld, path, og) + f'<div class="wrap">{tocb}<main id="main">{inner}{foot(pre)}</main></div>'
            f'<script src="{pre}assets/lk.js"></script></body></html>')
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(body)


def cast_block(pre=""):
    return ('<div class="cast">' + "".join(f'<figure>{img(k, None, pre, 72)}<b>{CAST[k][0]}</b><span>{CAST[k][1]}</span></figure>' for k in CAST)
            + '</div><p class="mute">X1~X3는 실제 범죄자가 아니라 역할을 맡은 대역입니다. 대역은 공격의 “계산”과 “동기”만 말하고 절차는 말하지 않습니다.</p>')


def chapter(slug, meta, body, idx, chs):
    no, title = meta["no"], meta["title"]
    CUR[0] = slug
    three = L(meta, "three"); words = LL(meta, "words"); nums = LL(meta, "nums"); goals = L(meta, "goals")
    big = L(meta, "big"); kg = LL(meta, "kg"); src = LL(meta, "src"); disc = L(meta, "discuss")
    WORDS[slug] = words; REFS[slug] = src; KG[slug] = kg
    secs = re.split(r"\n(?=## )", "\n" + body)
    intro, steps = secs[0], secs[1:]
    shtml, toc_items, n = [], [], 0
    for s in steps:
        t, rest = s.strip().split("\n", 1)
        t = t[3:].strip()
        tag = ""
        if "|" in t:
            t, tag = [x.strip() for x in t.split("|", 1)]
        if t.startswith("대결"):
            lab, sid = "대결", "duel"
        elif t.startswith("아웃트로"):
            lab, sid = "아웃트로", "outro"
        else:
            n += 1; lab, sid = f"단계 {n}", f"s{n}"
        short = re.sub(r'^(대결|아웃트로)\s*—\s*', '', re.sub(r'^[①-⑩]\s*', '', t))
        toc_items.append((sid, f"{lab} · {short[:16]}"))
        ikey = f"{slug}_{sid}" if sid != "outro" else ""
        shtml.append(f'<section class="step" id="{sid}"><div class="lab">{lab}</div><h2>{html.escape(t)}</h2>'
                     + (f'<span class="tag">{html.escape(tag)}</span>' if tag else "") + (scene(ikey) if ikey else "") + convert(rest, slug) + "</section>")
    # 히어로
    numgrid = "".join(f'<div class="num"><b>{html.escape(a)}</b><span>{html.escape(b)}</span><small>{html.escape(c)}</small></div>' for a, b, c in nums)
    alt = meta.get("alt", "연구실 식구 단체 그림")
    own = os.path.exists(os.path.join(IMG, f"cover_{slug}.webp"))
    cov = f"assets/img/cover_{slug}.webp" if own else "assets/lineup.webp"
    capt = "" if own else '<figcaption class="mute">임시 표지(단체 그림). 이 편 장면 그림은 <a href="images/PROMPTS.md">그림 지시문</a>으로 제작 중입니다.</figcaption>' 
    hero = (f'<section class="hero"><div><div class="no">{html.escape(no)} {layer_badges(meta.get("layer", ""))}</div><h1>{html.escape(title)}</h1>'
            f'<p class="sub">{html.escape(meta.get("q", ""))}</p><div class="meta">위험 층: {html.escape(meta.get("layer", ""))} · 분석 도구: {html.escape(meta.get("tool", ""))}<br>'
            f'진행: {html.escape(meta.get("lead", ""))} · 앵커: {html.escape(meta.get("anchor", ""))} · 기준일 {html.escape(meta.get("date", "2026-12-04"))}</div></div>'
            f'<figure class="cvf"><img class="cover" src="{cov}" alt="{html.escape(alt)}" width="1600" height="900">{capt}</figure></section>'
            + (f'<div class="nums" aria-label="숫자 요약">{numgrid}</div>' if nums else ""))
    wl = "".join(f'<li><b>{html.escape(a)}</b> — {html.escape(b)}</li>' for a, b in words)
    three_b = (f'<section class="three" id="three"><h2>처음 오신 분께 — 이 편을 3줄로</h2><ol>' + "".join(f"<li>{inline(x)}</li>" for x in three) + "</ol>"
               '<p class="note">수식과 코드는 몰라도 됩니다. 모르는 낱말은 아래 “새 낱말”을 펼치거나 <a href="glossary.html">용어 사전</a>에서 찾아보세요.</p>'
               f'<details><summary>이 편의 새 낱말 {len(words)}개</summary><ul>{wl}</ul></details></section>')
    p_, c_, n_ = (big + ["", "", ""])[:3]
    bigb = (f'<section class="big"><h3>큰 그림 — 지금 어디쯤인가</h3><div class="bigrow"><div><small>앞에서</small>{html.escape(p_)}</div>'
            f'<div class="now"><small>이 편</small>{html.escape(c_)}</div><div><small>다음에</small>{html.escape(n_)}</div></div>'
            + (f'<aside class="box note" style="background:#f6f8fb;border-color:#1f3a6b"><div class="bt" style="color:#1f3a6b">어렵다면 이렇게 읽어도 됩니다</div><p>{html.escape(meta["skip"])}</p></aside>' if meta.get("skip") else "")
            + '<p class="mute">여기서 한 번 멈춰도 괜찮아요. 위험의 세 층(1차 기술 · 2차 신원과 관문 · 3차 제도와 시장)은 <a href="index.html#layers">허브의 표</a>에 있습니다.</p></section>')
    why = f'<section class="why" id="why"><h2>왜 이 주제인가</h2>{convert(intro, slug)}</section>'
    # 정리
    wrap = (f'<section class="step" id="wrap"><div class="lab">정리</div><h2>이 편에서 가져갈 것</h2>'
            '<table><tr><th>낱말</th><th>한 줄 뜻</th></tr>' + "".join(f"<tr><td><b>{html.escape(a)}</b></td><td>{html.escape(b)}</td></tr>" for a, b in words) + "</table>"
            + (f'<details class="fold lecture"><summary>강의용 · 학습목표와 토론 질문</summary><h4>학습목표</h4><ol>{"".join(f"<li>{html.escape(g)}</li>" for g in goals)}</ol>'
               f'<h4>토론 질문</h4><ol>{"".join(f"<li>{html.escape(d)}</li>" for d in disc)}</ol></details>' if goals or disc else "") + "</section>")
    # 지식 색인
    def chl(c):
        lab = "서장" if c == "ch00" else "종장" if c == "ch15" else f"{int(c[2:])}장"
        return f'<a href="{c}.html">{lab}</a>'
    kgrows = "".join(f'<tr><td><code>{html.escape(a)}</code></td><td>{html.escape(b)}</td><td>{html.escape(c)}</td><td>' + " ".join(chl(x) for x in d.split() if re.match(r"ch\d\d$", x)) + "</td></tr>" for a, b, c, d in kg)
    kgb = (f'<section class="step kg" id="kg"><div class="lab">지식 색인</div><h2>이 편의 개념 노드</h2><p class="mute">분야:ID는 ahnboat 온톨로지 노드입니다. <code>crypt:</code>는 이 시리즈가 새로 제안하는 암호학 분야 팩이고, '
           f'<code>crime:</code> 노드는 <a href="{CRIME_LAB}ontology.html">AI 범죄 연구실</a>과 함께 씁니다. 전체 지도는 <a href="ontology.html">온톨로지 지도</a>.</p>'
           f'<table><tr><th>노드</th><th>이름</th><th>뜻</th><th>함께 보는 편</th></tr>{kgrows}</table></section>')
    # 출처
    srows = "".join(f'<tr><td>{html.escape(a)}</td><td>' + (f'<a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(b)}</a>' if u.startswith("http") else html.escape(b)) + f'</td><td>{grade_badge(g)}</td></tr>' for a, b, u, g in src)
    srcb = (f'<section class="step" id="src"><div class="lab">출처</div><h2>이 편의 출처와 확인 등급</h2>'
            '<p class="mute">A 원문·공식 페이지 확인 · B 인용 보도로 확인 · C 표준 서지 · D 미확인. 미확인 사실은 본문에 숫자로 쓰지 않았습니다.</p>'
            f'<table><tr><th>사실</th><th>출처</th><th>등급</th></tr>{srows}</table></section>')
    # 꾸러미
    jsonld = {"@context": "https://schema.org", "@type": "LearningResource", "name": f"{no} {title}", "description": three[0] if three else "",
              "inLanguage": "ko", "isPartOf": {"@type": "CreativeWorkSeries", "name": SERIES, "url": SITE},
              "author": {"@type": "Person", "name": "안상선", "url": AUTHOR_URL}, "dateModified": meta.get("date", "2026-12-04"),
              "teaches": [w[0] for w in words], "educationalLevel": "입문", "url": SITE + slug + ".html",
              "about": [k[0] for k in kg], "license": "https://creativecommons.org/licenses/by-nc/4.0/"}
    bib = (f"@misc{{ahn2026lock_{slug},\n  author = {{안상선}},\n  title = {{{SERIES} — {no} {title}}},\n  howpublished = {{웹 연재}},\n"
           f"  year = {{2026}},\n  note = {{{VERSION}}},\n  url = {{{SITE}{slug}.html}}\n}}")
    ris = f"TY  - ELEC\nAU  - 안상선\nTI  - {SERIES} — {no} {title}\nPY  - 2026\nUR  - {SITE}{slug}.html\nLA  - ko\nER  - "
    csv = "node,name,meaning,chapters\n" + "\n".join(",".join('"' + x.replace('"', "'") + '"' for x in r) for r in kg)
    export = (f'<section class="step export" id="export"><div class="lab">꾸러미</div><h2>온톨로지·서지 꾸러미</h2><p class="mute">강의 자료나 지식 그래프에 옮길 때 쓰세요.</p>'
              + "".join(f'<details><summary>{lab}</summary><button class="copy" data-t="{k}-{slug}">복사</button><pre id="{k}-{slug}">{html.escape(v)}</pre></details>'
                        for lab, k, v in [("JSON-LD (schema.org)", "jl", json.dumps(jsonld, ensure_ascii=False, indent=1)), ("BibTeX", "bib", bib), ("RIS", "ris", ris), ("지식 색인 CSV", "csv", csv)])
              + "</section>")
    prev_ = f'<a href="{chs[idx-1][0]}.html">← {chs[idx-1][1]["no"]} {chs[idx-1][1]["title"]}</a>' if idx else '<a href="index.html">← 허브(목차)</a>'
    next_ = (f'<a href="{chs[idx+1][0]}.html">{chs[idx+1][1]["no"]} {chs[idx+1][1]["title"]} →</a>' if idx + 1 < len(chs) else '<a href="practice/index.html">실전 연습장 →</a>')
    toc = (f"<b>{html.escape(no)}</b><a href='#three'>처음 오신 분께</a><a href='#cast'>등장인물</a><a href='#why'>왜 이 주제인가</a>"
           + "".join(f'<a href="#{i}">{html.escape(t)}</a>' for i, t in toc_items) + "<a href='#wrap'>정리</a><a href='#kg'>지식 색인</a><a href='#src'>출처</a><a href='#export'>꾸러미</a>")
    inner = (hero + three_b + f'<h2 id="cast" style="margin-top:30px">등장인물</h2>{cast_block()}' + why + bigb + "".join(shtml) + wrap + kgb + srcb + export + f'<div class="pn">{prev_}{next_}</div>')
    page(slug + ".html", f"{no} {title}", meta.get("q", title), inner, "", jsonld, toc)
    PROMPTS.append((slug, "표지", meta.get("prompt", "")))


def simple(path, title, text, extra="", pre=""):
    inner = convert(text, path, pre) + extra
    page(path, title, title, inner, pre)


def build():
    files = sorted(glob.glob(os.path.join(ROOT, "content", "ch*.md")))
    chs = [(os.path.basename(f)[:-3], *parse(f)) for f in files]
    for idx, (slug, meta, body) in enumerate(chs):
        chapter(slug, meta, body, idx, chs)
    # 허브 카드
    cards = []
    for slug, meta, _ in chs:
        cards.append(f'<a class="card" href="{slug}.html"><div class="cno">{html.escape(meta["no"])} {layer_badges(meta.get("layer", ""))}</div><div class="ct">{html.escape(meta["title"])}</div>'
                     f'<div class="cs">{html.escape(meta.get("q", ""))}</div><div class="cf">{html.escape(meta.get("tool", ""))} · {html.escape(meta.get("anchor", ""))}</div></a>')
    extra_cards = [("practice/index.html", "실습", "실전 연습장", "입문·중급·심화 세 단계 미션. 각 편의 계산기를 한곳에 모았습니다.", "#1f8a5b"),
                   ("signals.html", "현황판", "위험 지표 현황판", "1·2·3차 위험 층별 지표를 기준일·확인 등급과 함께 갱신합니다.", "#d6453d"),
                   ("glossary.html", "사전", "용어 사전", "“암호”·“비밀번호”·“OTP”의 두 뜻 구분과 편별 새 낱말.", "#3d63c9"),
                   ("ontology.html", "지도", "온톨로지 지도", "새 암호학 분야 팩(crypt) 7개 영역과 편별 커버리지.", "#7a5bd1")]
    cards += [f'<a class="card" href="{h}" style="border:2px solid {c}"><div class="cno" style="color:{c}">{a}</div><div class="ct">{t}</div><div class="cs">{d}</div></a>' for h, a, t, d, c in extra_cards]
    imeta, ibody = parse(os.path.join(ROOT, "content", "index.md"))
    inner = convert(ibody, "index").replace("{{CARDS}}", '<div class="cards" id="chapters">' + "".join(cards) + "</div>").replace("{{CAST}}", cast_block())
    jl = {"@context": "https://schema.org", "@type": "CreativeWorkSeries", "name": SERIES, "alternativeHeadline": SUB, "inLanguage": "ko", "url": SITE,
          "author": {"@type": "Person", "name": "안상선", "url": AUTHOR_URL}, "hasPart": [{"@type": "LearningResource", "name": f'{m["no"]} {m["title"]}', "url": SITE + s + ".html"} for s, m, _ in chs]}
    if os.path.exists(os.path.join(IMG, "cover_index.webp")):
        inner = inner.replace('src="assets/lineup.webp"', 'src="assets/img/cover_index.webp"').replace('<figcaption class="mute">임시 표지(단체 그림). 시리즈 표지는 <a href="images/PROMPTS.md">그림 지시문</a>으로 제작 중입니다.</figcaption>', "")
    page("index.html", "목차", "비밀번호 저장에서 양자내성암호 전환까지 — 암호·인증·블록체인과 범죄의 계산을 비전공 독자 눈높이로 풀어 쓴 웹 연재", inner, "", jl)
    # 부속 페이지
    for name in ["workbook", "data", "signals", "ontology", "references_intro", "glossary_intro"]:
        pass
    simple("workbook.html", "통합 작업본", open(os.path.join(ROOT, "content", "workbook.md"), encoding="utf-8").read())
    simple("data.html", "모의 데이터와 재현 코드", open(os.path.join(ROOT, "content", "data.md"), encoding="utf-8").read())
    simple("signals.html", "위험 지표 현황판", open(os.path.join(ROOT, "content", "signals.md"), encoding="utf-8").read())
    simple("ontology.html", "온톨로지 지도", open(os.path.join(ROOT, "content", "ontology.md"), encoding="utf-8").read())
    ptxt = open(os.path.join(ROOT, "content", "practice.md"), encoding="utf-8").read()
    if os.path.exists(os.path.join(IMG, "cover_practice.webp")):
        ptxt = ptxt.replace('src="../assets/lineup.webp"', 'src="../assets/img/cover_practice.webp"')
    simple("practice/index.html", "실전 연습장", ptxt, pre="../")
    simple("reports/index.html", "리포트 검증", open(os.path.join(ROOT, "content", "reports.md"), encoding="utf-8").read(), pre="../")
    # 용어 사전
    gl = open(os.path.join(ROOT, "content", "glossary.md"), encoding="utf-8").read()
    rows = []
    for slug, meta, _ in chs:
        for w, m in WORDS.get(slug, []):
            rows.append((w, m, slug, meta["no"]))
    rows.sort(key=lambda r: r[0])
    gtab = '<table><tr><th>낱말</th><th>뜻</th><th>나오는 편</th></tr>' + "".join(f'<tr><td><b>{html.escape(w)}</b></td><td>{html.escape(m)}</td><td><a href="{s}.html">{html.escape(no)}</a></td></tr>' for w, m, s, no in rows) + "</table>"
    simple("glossary.html", "용어 사전", gl, f"<h2>편별 새 낱말 전체({len(rows)}개, 가나다순)</h2>" + gtab)
    # 참고문헌
    rf = open(os.path.join(ROOT, "content", "references.md"), encoding="utf-8").read()
    parts = []
    for slug, meta, _ in chs:
        rr = REFS.get(slug, [])
        if not rr:
            continue
        parts.append(f'<h3 id="r-{slug}"><a href="{slug}.html">{html.escape(meta["no"])} {html.escape(meta["title"])}</a></h3><table><tr><th>사실</th><th>출처</th><th>등급</th></tr>'
                     + "".join(f'<tr><td>{html.escape(a)}</td><td>' + (f'<a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(b)}</a>' if u.startswith("http") else html.escape(b)) + f'</td><td>{grade_badge(g)}</td></tr>' for a, b, u, g in rr) + "</table>")
    cnt = {g: sum(1 for v in REFS.values() for r in v if r[3].startswith(g)) for g in "ABCD"}
    stat = f'<p>전체 {sum(cnt.values())}건 · A {cnt["A"]} · B {cnt["B"]} · C {cnt["C"]} · D·미확보 {cnt["D"]}</p>'
    simple("references.html", "참고문헌과 출처", rf, stat + "".join(parts))
    # 강의자용 가이드
    T = ["# 강의자용 가이드", "", "편마다 **50분 수업** 한 차시를 기준으로 짰습니다. 도입 5분(왜 이 주제인가·3줄 요약) → 실험 25분(단계 실험 2~3개를 골라 직접 조작) → 대결 토론 10분 → 퀴즈·정리 10분. 실험은 모두 브라우저에서 돌아가고 설치가 필요 없습니다. 퀴즈 보기 순서는 화면에서 섞여 나오므로 아래 정답은 보기 번호가 아니라 정답 문장으로 적었습니다.", "",
         "| 편 | 위험 층 | 핵심 질문 | 추천 실험 |", "|---|---|---|---|"]
    for slug, meta, _ in chs:
        T.append(f'| [{meta["no"]}]({slug}.html) | {meta.get("layer","")} | {meta.get("q","")} | {" · ".join(WIDGETS.get(slug, [])[:3]).replace("|", "/")} |')
    for slug, meta, _ in chs:
        T += ["", f'## {meta["no"]} {meta["title"]}', "", f'<p class="mute">진행 캐릭터: {meta.get("lead","")} · 분석 도구: {meta.get("tool","")}</p>', "", "**학습목표**", ""]
        T += [f"{i}. {g}" for i, g in enumerate(L(meta, "goals"), 1)]
        T += ["", "**수업 흐름(50분)**", "", "| 시간 | 활동 | 자료 |", "|---|---|---|",
              f'| 0~5분 | 핵심 질문 던지기: “{meta.get("q","")}” | 히어로·3줄 요약 |',
              f'| 5~30분 | 실험 조작 후 짝 토의 | {" · ".join(WIDGETS.get(slug, [])).replace("|", "/")} |',
              "| 30~40분 | 대결: 찬성·반대 팀으로 나눠 주장 → 박사 판정과 비교 | 대결 상자 |",
              "| 40~50분 | 퀴즈와 “오늘 할 일” 하나 정하기 | 단계 퀴즈 · 빨간 상자 |", "", "**토론 질문**", ""]
        T += [f"{i}. {d}" for i, d in enumerate(L(meta, "discuss"), 1)]
        T += ["", "<details markdown=\"1\"><summary>퀴즈 정답과 해설 펼치기</summary>", "", "| 질문 | 정답 | 해설 |", "|---|---|---|"]
        T += [f"| {q} | {a} | {e} |".replace("\n", " ") for q, a, e in QUIZ.get(slug, [])]
        T += ["", "</details>"]
    simple("teach.html", "강의자용 가이드", "\n".join(T))
    # 지식 색인 모음(kg.json)
    allkg = {s: [{"id": a, "name": b, "def": c, "chapters": d.split()} for a, b, c, d in v] for s, v in KG.items()}
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    json.dump(allkg, open(os.path.join(ROOT, "data", "kg.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # 그림 지시문
    with open(os.path.join(ROOT, "images", "PROMPTS.md"), "w", encoding="utf-8") as f:
        f.write("# 그림 지시문 모음 — 16비트 RPG 픽셀아트, 흰 배경(낮의 연구실)\n\n"
                "- 공통 스타일: 16-bit RPG pixel art, clean white background, bright daylight lab, crisp pixel edges, no text, no logos, no real brands, no real people.\n"
                "- 캐릭터: 연구실 정본(박사·조수 하루·인턴 시아·인턴 모아·주판봇·초파리 연구원·X1~X3 실루엣)을 참고 그림으로 함께 올린다. X1~X3는 얼굴 없는 어두운 실루엣.\n"
                "- 실제 요청은 GPT 작업 꾸러미(jobs.jsonl, 127장)로 보낸다. 받은 그림은 WebP로 바꿔 `assets/img/<키>.webp`에 두면 빌더가 표지(cover_chNN)와 단계 그림(chNN_sN, chNN_duel)을 자동으로 넣는다. 그림 설명은 `data/images.json`.\n"
                "- 금지: 실제 거래소·지갑 화면, 실제 주소·번호, 공격 도구 화면.\n"
                "- 지금은 모든 편에 단체 그림(`assets/lineup.webp`)을 임시 표지로 쓴다.\n\n")
        for slug, title, p in PROMPTS:
            if p:
                f.write(f"## {slug} · {title}\n\n저장 이름: `assets/covers/{slug}.webp`\n\n```\n{p}\n```\n\n")
    print("built", len(chs), "chapters; prompts", len([p for p in PROMPTS if p[2]]))


if __name__ == "__main__":
    build()

**[한국어](#ko) · [English](#en) · [中文](#zh) · [日本語](#ja) · [Oʻzbekcha](#uz) · [Русский](#ru) · [Tiếng Việt](#vi)**

---

<a id="ko"></a>

# 자물쇠와 열쇠 연구실 — 문은 단단하다, 문 앞을 지켜라

『자물쇠와 열쇠』의 웹 연재본입니다. 한국어 “암호”가 함께 가리키는 **비밀번호·암호 기술·암호화폐**를 구분하고, 비밀번호 저장에서 양자내성암호 전환 마감까지를 연구실 식구들의 대화·실험·퀴즈로 풀어 씁니다. 결론은 한 문장입니다. **자물쇠는 전문가가 바꾸지만, 열쇠를 누구에게 건넬지는 매번 사람이 정한다.**

- 사이트: https://adminmrobo.github.io/lock_and_key_lab/
- 글: 안상선 ((주)M-Robo 대표) · https://adminmrobo.github.io/who_am_i/who_am_i.html
- 자매 시리즈: [AI 범죄 연구실](https://adminmrobo.github.io/ai_crime_lab/) — 범죄자의 계산서
- 기준일: 2026-12-04 · 웹 연재 초판(v0.3, 원고 v0.2 기반)

## 언어

이 시리즈는 한국어 원본과 외국어판 6개로 볼 수 있다.

- 고르는 방법: 화면 최상단 메뉴의 🌐 언어 선택 상자나 오른쪽 아래 🌐 배너에서 고른다. 고른 언어는 브라우저에 기억된다.
- 자동 전환: 한국어 페이지에 처음 들어오면, 브라우저 언어가 지원 언어일 때 그 언어판으로 옮겨 간다. 번역판 주소로 들어오면 그대로 연다.
- 주소 끝에 `?lang=en`처럼 붙이면 그 언어로 바로 연다.
- 언어판 파일은 `이름.언어코드.html` 꼴이다.

<!-- i18n:langtable -->
| 언어 | 파일 이름 | 바로 보기 |
|---|---|---|
| 한국어 | `index.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [바로 보기](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## 구성

| 페이지 | 내용 | 위험 층 | 대표 실험 |
|---|---|---|---|
| `index.html` | 허브: 3줄 요약, 세 층 표, 네 가지 도구, 편 목록 | — | — |
| `ch00.html` | 서장 “암호”라는 말의 세 얼굴 | 3차 | 일주일 연표, 2^n 비교, 위험 공간 3D |
| `ch01.html` | 1장 내 비밀번호는 어디에 어떻게 있나 | 2차 | 해시 비교, 솔트 산점도, 다 푸는 시간 계산기 |
| `ch02.html` | 2장 기술 밖의 자물쇠, 조직 | 2차 | 차이니스 월, 전화번호 해시, 사람 상자 3D |
| `ch03.html` | 3장 내가 나임을 증명하는 법 | 2차 | 30초 OTP, 쿠키 타임라인, 인증 수단 3D |
| `ch04.html` | 4장 조각난 나 | 2차 | 몇 비트 계산기, 속성 3D, 로그인 위험 점수 |
| `ch05.html` | 5장 열쇠가 될 수 있는 수는 희소할까 | 1차 | 소수 슬라이더, 울람 나선, 최대공약수 |
| `ch06.html` | 6장 비밀을 숨겨 온 역사와 공개키의 탄생 | 1차 | 시저·빈도, 색 섞기, 작은 수 RSA |
| `ch07.html` | 7장 수학 자물쇠 세 개 | 1차 | 인수분해 기록, 점 덧셈, 격자 기준 벡터, 토러스 |
| `ch08.html` | 8장 해시와 서명: 지문과 도장 | 1·2차 | 해시 사슬 놀이터, 해시 3D, 주소 유형 |
| `ch09.html` | 9장 탈중앙화의 거래비용과 관문 위험 | 2·3차 | 서명 수수료, 합의 vs 양자, 관문 지도 |
| `ch10.html` | 10장 양자컴퓨터와 쇼어 | 1차 | 큐비트 막대, 모스카 계산기·3D |
| `ch11.html` | 11장 AI가 수학자가 될 때 | 1차 | 발견 연표, 공격 지도 3D, 루머 검증 |
| `ch12.html` | 12장 표준과 마감 | 1·3차 | 마감 타임라인, 전환 우선순위 3D |
| `ch13.html` | 13장 범죄자는 계산한다 | 2·3차 | 베커 계산서, IC3 막대, 사칭 문자 판별 |
| `ch14.html` | 14장 위험의 세 층과 증폭 고리 | 전체 | 증폭 고리, 지표 계기판, 시나리오 3D |
| `ch15.html` | 종장 자물쇠는 바뀌어도 열쇠는 사람이 쥔다 | 전체 | 책 지도 3D, 나의 열쇠 점검표 |
| `practice/index.html` | 실전 연습장(입문·중급·심화 9개 미션) | — | 계산기 모음, 인벤토리·90일 계획 양식 |
| `signals.html` | 위험 지표 현황판(층별 지표 9개, 기준일·등급) | — | 계기판 |
| `ontology.html` | 암호학 분야 팩(crypt) 초안: 7개 영역·36개 주제 | — | 분야 지도 3D |
| `glossary.html` | 용어 사전(“암호”·“OTP”의 여러 뜻) | — | — |
| `references.html` | 편별 출처와 확인 등급(A~D) | — | — |
| `workbook.html` | 책 장 ↔ 웹 편 대응표, 미확인 사실 목록 | — | — |
| `data.html` | 모의값과 실제 출처값 구분, 재현 방법 | — | — |
| `reports/index.html` | 리포트 검증(No.001 준비 중) | — | — |

## 각 편의 흐름

표지 → 3줄 요약(새 낱말) → 등장인물 → 왜 이 주제인가 → 큰 그림 → 단계 ①~⑥(대화·사실 카드·사실과 비유·실험·퀴즈) → 대결 → 아웃트로 → 정리(강의용 학습목표·토론 질문) → 지식 색인 → 출처와 확인 등급 → 꾸러미(JSON-LD·BibTeX·RIS·CSV).

## 원칙

- 원본은 책 원고 하나입니다. 웹 편은 원고에서 만들고, 고친 사실은 원고에도 반영합니다.
- 사실마다 출처 두 개를 대조해 등급을 매깁니다. **1차 문서를 확보하지 못한 사실(12월 2일 정부·기업 성명, 12월 3일 시장 수치 등)은 숫자로 쓰지 않습니다.**
- 공격은 “왜 통하는가”까지만 다룹니다. X1~X3는 실제 범죄자가 아니라 역할을 맡은 대역입니다.
- 실험은 모두 브라우저 안에서 돌아가고 입력값을 서버로 보내지 않습니다. 모의값은 페이지마다 표시합니다.

## 빌드

```
pip install markdown
python3 scripts/build.py
```

- 원고: `content/chNN.md` (머리 정보 + 대화 `@이름(표정):`, 상자 `:::종류`, 실험 `!w 이름 | 제목 | {JSON}`, 퀴즈 `?q 질문 | 정답 ;; 오답 | 해설`)
- 실험 코드: `assets/lk.js` (외부 라이브러리 없음) · 스타일: `assets/lab.css` + `assets/lk.css`(흰 배경)
- 데이터: `data/kg.json`(편별 지식 색인), `data/backbone_crypt.json`(암호학 분야 팩 초안), `data/*.csv`(실습 양식)
- 그림: 지금은 단체 그림(`assets/lineup.webp`)을 임시 표지로 씁니다. 편별 16비트 RPG 픽셀아트 지시문은 `images/PROMPTS.md`에 있고, `assets/covers/chNN.webp`를 넣으면 빌더가 자동으로 바꿉니다.

## 라이선스

본문 © 2026 안상선, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.ko). 캐릭터 그림은 연구실 시리즈 공용 자산입니다.

---

<a id="en"></a>

# Lock and Key Lab — The door is strong; guard the doorstep

The web serialization of *Locks and Keys*. It separates the three things the Korean word “amho” can mean — **passwords, cryptography, and cryptocurrency** — and walks from password storage all the way to the post-quantum transition deadlines through the lab members' conversations, experiments, and quizzes. The conclusion fits in one sentence: **Experts change the locks, but people decide, every time, whom to hand the keys to.**

- Site: https://adminmrobo.github.io/lock_and_key_lab/index.en.html
- Written by Ahn Sangsun (CEO, M-Robo Inc.) · https://adminmrobo.github.io/who_am_i/who_am_i.html
- Sister series: [AI Crime Lab](https://adminmrobo.github.io/ai_crime_lab/) — the criminal's balance sheet
- Reference date: 2026-12-04 · First web edition (v0.3, based on manuscript v0.2)

## Languages

This series is available in the Korean original and 6 foreign-language editions.

- How to choose: use the 🌐 language selector in the top menu or the 🌐 banner at the bottom right. Your choice is remembered in the browser.
- Automatic switching: the first time you land on a Korean page, you're moved to your browser's language edition if it's supported. If you arrive at a translated edition's address, it opens as is.
- Add something like `?lang=en` to the end of the address to open that language directly.
- Language edition files are named `name.langcode.html`.

<!-- i18n:langtable -->
| Languages | File name | Open |
|---|---|---|
| 한국어 | `index.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [Open](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## Contents

| Page | Content | Risk layer | Featured experiments |
|---|---|---|---|
| `index.html` | Hub: 3-line summary, three-layer table, four tools, chapter list | — | — |
| `ch00.html` | Prologue The three faces of the word “amho” | 3rd | One-week timeline, 2^n comparison, 3D risk space |
| `ch01.html` | Chapter 1 Where and how is my password kept? | 2nd | Hash comparison, salt scatter plot, time-to-crack calculator |
| `ch02.html` | Chapter 2 Locks beyond technology: organizations | 2nd | Chinese wall, phone number hashing, 3D people box |
| `ch03.html` | Chapter 3 How to prove I am me | 2nd | 30-second OTP, cookie timeline, 3D authentication methods |
| `ch04.html` | Chapter 4 The fragmented me | 2nd | Bits calculator, 3D attributes, login risk score |
| `ch05.html` | Chapter 5 Are numbers that can be keys rare? | 1st | Prime slider, Ulam spiral, greatest common divisor |
| `ch06.html` | Chapter 6 A history of hiding secrets and the birth of public keys | 1st | Caesar and frequency, color mixing, small-number RSA |
| `ch07.html` | Chapter 7 Three mathematical locks | 1st | Factoring records, point addition, lattice basis vectors, torus |
| `ch08.html` | Chapter 8 Hashes and signatures: fingerprints and seals | 1st, 2nd | Hash chain playground, 3D hashing, address types |
| `ch09.html` | Chapter 9 The transaction costs and gateway risks of decentralization | 2nd, 3rd | Signature fees, consensus vs quantum, gateway map |
| `ch10.html` | Chapter 10 Quantum computers and Shor | 1st | Qubit bars, Mosca calculator and 3D |
| `ch11.html` | Chapter 11 When AI becomes a mathematician | 1st | Discovery timeline, 3D attack map, rumor check |
| `ch12.html` | Chapter 12 Standards and deadlines | 1st, 3rd | Deadline timeline, 3D transition priorities |
| `ch13.html` | Chapter 13 Criminals do the math | 2nd, 3rd | Becker worksheet, IC3 bars, spot the impersonation text |
| `ch14.html` | Chapter 14 Three layers of risk and the amplification loop | All | Amplification loop, indicator dashboard, 3D scenarios |
| `ch15.html` | Epilogue The locks may change, but people hold the keys | All | 3D book map, my key checklist |
| `practice/index.html` | Practice workbook (9 missions: beginner, intermediate, advanced) | — | Calculator collection, inventory and 90-day plan templates |
| `signals.html` | Risk indicator status board (9 indicators by layer, reference dates and grades) | — | Dashboard |
| `ontology.html` | Cryptography field pack (crypt) draft: 7 areas, 36 topics | — | 3D field map |
| `glossary.html` | Glossary (the many meanings of “amho” and “OTP”) | — | — |
| `references.html` | Sources and verification grades (A–D) by chapter | — | — |
| `workbook.html` | Book chapter ↔ web chapter map, list of unverified facts | — | — |
| `data.html` | Distinguishing mock values from real sourced values, how to reproduce | — | — |
| `reports/index.html` | Report verification (No.001 in preparation) | — | — |

## Flow of each chapter

Cover → 3-line summary (new words) → characters → why this topic → big picture → steps ①–⑥ (dialogue, fact cards, fact vs. analogy, experiments, quizzes) → showdown → outro → wrap-up (learning objectives and discussion questions for teaching) → knowledge index → sources and verification grades → bundle (JSON-LD, BibTeX, RIS, CSV).

## Principles

- The source of truth is a single book manuscript. Web chapters are built from the manuscript, and corrected facts are applied to the manuscript too.
- Each fact is graded by checking it against two sources. **Facts without a primary document (December 2 government and company statements, December 3 market figures, etc.) are not written as numbers.**
- Attacks are covered only up to “why they work.” X1–X3 are not real criminals but stand-ins playing a role.
- All experiments run inside the browser and never send inputs to a server. Mock values are labeled on every page.

## Build

```
pip install markdown
python3 scripts/build.py
```

- Manuscript: `content/chNN.md` (front matter + dialogue `@name(expression):`, boxes `:::type`, experiments `!w name | title | {JSON}`, quizzes `?q question | answer ;; wrong answer | explanation`)
- Experiment code: `assets/lk.js` (no external libraries) · Styles: `assets/lab.css` + `assets/lk.css` (white background)
- Data: `data/kg.json` (knowledge index by chapter), `data/backbone_crypt.json` (cryptography field pack draft), `data/*.csv` (practice templates)
- Images: for now, the group picture (`assets/lineup.webp`) serves as a temporary cover. Per-chapter 16-bit RPG pixel art prompts are in `images/PROMPTS.md`; drop in `assets/covers/chNN.webp` and the builder swaps it in automatically.

## License

Text © 2026 Ahn Sangsun, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.en). Character art is a shared asset of the Lab series.

---

<a id="zh"></a>

# 锁与钥匙研究室 — 门很坚固，守好门前

这是《锁与钥匙》的网页连载版。区分韩语“密码（amho）”一词同时指代的**密码（口令）、密码技术、加密货币**，并通过研究室成员的对话、实验和测验，讲述从密码存储到抗量子密码迁移截止期限的内容。结论只有一句话：**锁由专家来换，但把钥匙交给谁，每次都由人来决定。**

- 网站：https://adminmrobo.github.io/lock_and_key_lab/index.zh.html
- 作者：Ahn Sangsun（M-Robo 公司 CEO）· https://adminmrobo.github.io/who_am_i/who_am_i.html
- 姊妹系列：[AI 犯罪研究室](https://adminmrobo.github.io/ai_crime_lab/) — 犯罪者的算账单
- 基准日：2026-12-04 · 网页连载初版（v0.3，基于书稿 v0.2）

## 语言

本系列可阅读韩语原版及 6 种外语版。

- 选择方法：在页面最上方菜单的 🌐 语言选择框或右下角的 🌐 横幅中选择。所选语言会被浏览器记住。
- 自动切换：首次进入韩语页面时，如果浏览器语言是支持的语言，会转到该语言版。从译本地址进入则直接打开。
- 在地址末尾加上 `?lang=en` 这样的参数，即可直接以该语言打开。
- 语言版文件采用 `名称.语言代码.html` 的形式。

<!-- i18n:langtable -->
| 语言 | 文件名 | 直接查看 |
|---|---|---|
| 한국어 | `index.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [直接查看](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## 结构

| 页面 | 内容 | 风险层级 | 代表实验 |
|---|---|---|---|
| `index.html` | 枢纽：3 行摘要、三层表、四种工具、篇目列表 | — | — |
| `ch00.html` | 序章 “密码”一词的三副面孔 | 第 3 层 | 一周年表、2^n 比较、风险空间 3D |
| `ch01.html` | 第 1 章 我的密码存放在哪里、怎样存放 | 第 2 层 | 哈希比较、盐散点图、全部破解时间计算器 |
| `ch02.html` | 第 2 章 技术之外的锁：组织 | 第 2 层 | 中国墙、电话号码哈希、人员方框 3D |
| `ch03.html` | 第 3 章 证明我就是我的方法 | 第 2 层 | 30 秒 OTP、Cookie 时间线、认证方式 3D |
| `ch04.html` | 第 4 章 碎片化的我 | 第 2 层 | 比特数计算器、属性 3D、登录风险评分 |
| `ch05.html` | 第 5 章 能当钥匙的数稀少吗 | 第 1 层 | 素数滑块、乌拉姆螺旋、最大公约数 |
| `ch06.html` | 第 6 章 隐藏秘密的历史与公钥的诞生 | 第 1 层 | 凯撒与频率、混色、小数 RSA |
| `ch07.html` | 第 7 章 三把数学锁 | 第 1 层 | 因数分解记录、点加法、格基向量、环面 |
| `ch08.html` | 第 8 章 哈希与签名：指纹与印章 | 第 1、2 层 | 哈希链游乐场、哈希 3D、地址类型 |
| `ch09.html` | 第 9 章 去中心化的交易成本与关口风险 | 第 2、3 层 | 签名手续费、共识 vs 量子、关口地图 |
| `ch10.html` | 第 10 章 量子计算机与 Shor | 第 1 层 | 量子比特条形图、Mosca 计算器与 3D |
| `ch11.html` | 第 11 章 当 AI 成为数学家 | 第 1 层 | 发现年表、攻击地图 3D、传闻核查 |
| `ch12.html` | 第 12 章 标准与截止期限 | 第 1、3 层 | 截止时间线、迁移优先级 3D |
| `ch13.html` | 第 13 章 犯罪者会算账 | 第 2、3 层 | 贝克尔算账单、IC3 条形图、冒充短信识别 |
| `ch14.html` | 第 14 章 风险的三个层级与放大回路 | 全部 | 放大回路、指标仪表盘、情景 3D |
| `ch15.html` | 终章 锁可以换，钥匙仍握在人手中 | 全部 | 书籍地图 3D、我的钥匙检查表 |
| `practice/index.html` | 实战练习场（入门、中级、进阶 9 个任务） | — | 计算器合集、清单与 90 天计划模板 |
| `signals.html` | 风险指标看板（9 个分层指标、基准日与等级） | — | 仪表盘 |
| `ontology.html` | 密码学领域包（crypt）草案：7 个领域、36 个主题 | — | 领域地图 3D |
| `glossary.html` | 术语词典（“密码”“OTP”的多种含义） | — | — |
| `references.html` | 各篇出处与核实等级（A~D） | — | — |
| `workbook.html` | 书章 ↔ 网页篇对照表、未核实事实清单 | — | — |
| `data.html` | 区分模拟值与真实来源值、复现方法 | — | — |
| `reports/index.html` | 报告核查（No.001 准备中） | — | — |

## 各篇的流程

封面 → 3 行摘要（新词）→ 登场人物 → 为什么是这个主题 → 全景 → 步骤 ①~⑥（对话、事实卡、事实与比喻、实验、测验）→ 对决 → 尾声 → 总结（教学用学习目标、讨论问题）→ 知识索引 → 出处与核实等级 → 资料包（JSON-LD、BibTeX、RIS、CSV）。

## 原则

- 原本是一份书稿。网页篇由书稿制作，修改的事实也同步到书稿。
- 每条事实都比对两个出处并评定等级。**未获取一手文件的事实（12 月 2 日政府与企业声明、12 月 3 日市场数值等）不写成数字。**
- 攻击只讲到“为什么有效”为止。X1~X3 不是真正的犯罪者，而是扮演角色的替身。
- 所有实验都在浏览器内运行，不会把输入值发送到服务器。模拟值在每页都有标注。

## 构建

```
pip install markdown
python3 scripts/build.py
```

- 书稿：`content/chNN.md`（头部信息 + 对话 `@名称(表情):`、方框 `:::类型`、实验 `!w 名称 | 标题 | {JSON}`、测验 `?q 问题 | 正确答案 ;; 错误答案 | 解析`）
- 实验代码：`assets/lk.js`（无外部库）· 样式：`assets/lab.css` + `assets/lk.css`（白色背景）
- 数据：`data/kg.json`（各篇知识索引）、`data/backbone_crypt.json`（密码学领域包草案）、`data/*.csv`（实践模板）
- 图片：目前用集体图（`assets/lineup.webp`）作为临时封面。各篇 16 位 RPG 像素画指令在 `images/PROMPTS.md` 中，放入 `assets/covers/chNN.webp` 后构建器会自动替换。

## 许可证

正文 © 2026 Ahn Sangsun，[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans)。角色图片是研究室系列的共用资产。

---

<a id="ja"></a>

# 錠と鍵の研究室 — 扉は堅い、扉の前を守れ

『錠と鍵』のウェブ連載版です。韓国語の“暗号”という一語がまとめて指す**パスワード・暗号技術・暗号資産**を区別し、パスワードの保存から耐量子暗号への移行期限までを、研究室のメンバーの会話・実験・クイズでひもといていきます。結論は一文です。**錠を取り替えるのは専門家ですが、鍵を誰に渡すかは毎回、人が決めます。**

- サイト：https://adminmrobo.github.io/lock_and_key_lab/index.ja.html
- 文：Ahn Sangsun（株式会社M-Robo 代表） ・ https://adminmrobo.github.io/who_am_i/who_am_i.html
- 姉妹シリーズ：[AI犯罪研究室](https://adminmrobo.github.io/ai_crime_lab/) — 犯罪者の計算書
- 基準日：2026-12-04 ・ ウェブ連載初版（v0.3、原稿v0.2ベース）

## 言語

このシリーズは韓国語の原本と6つの外国語版で読めます。

- 選び方：画面最上部のメニューにある🌐言語選択ボックスか、右下の🌐バナーから選びます。選んだ言語はブラウザに記憶されます。
- 自動切り替え：韓国語ページに初めて入ったとき、ブラウザの言語が対応言語ならその言語版に移動します。翻訳版のアドレスから入った場合はそのまま開きます。
- アドレスの末尾に`?lang=en`のように付けると、その言語ですぐに開きます。
- 言語版のファイルは`名前.言語コード.html`の形です。

<!-- i18n:langtable -->
| 言語 | ファイル名 | すぐ見る |
|---|---|---|
| 한국어 | `index.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [すぐ見る](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## 構成

| ページ | 内容 | リスクの層 | 代表的な実験 |
|---|---|---|---|
| `index.html` | ハブ：3行要約、3つの層の表、4つのツール、編の一覧 | — | — |
| `ch00.html` | 序章 「暗号」という言葉の3つの顔 | 3次 | 1週間の年表、2^n比較、リスク空間3D |
| `ch01.html` | 第1章 わたしのパスワードはどこにどうあるのか | 2次 | ハッシュ比較、ソルトの散布図、全部解く時間の計算機 |
| `ch02.html` | 第2章 技術の外の錠、組織 | 2次 | チャイニーズ・ウォール、電話番号ハッシュ、人の箱3D |
| `ch03.html` | 第3章 わたしがわたしであることを証明する方法 | 2次 | 30秒OTP、クッキーのタイムライン、認証手段3D |
| `ch04.html` | 第4章 バラバラになったわたし | 2次 | 何ビット計算機、属性3D、ログインリスクスコア |
| `ch05.html` | 第5章 鍵になれる数はまれなのか | 1次 | 素数スライダー、ウラムの螺旋、最大公約数 |
| `ch06.html` | 第6章 秘密を隠してきた歴史と公開鍵の誕生 | 1次 | シーザー・頻度、色混ぜ、小さな数のRSA |
| `ch07.html` | 第7章 数学の錠3つ | 1次 | 素因数分解の記録、点の足し算、格子の基底ベクトル、トーラス |
| `ch08.html` | 第8章 ハッシュと署名：指紋と印鑑 | 1・2次 | ハッシュチェーンの遊び場、ハッシュ3D、アドレスの種類 |
| `ch09.html` | 第9章 分散化の取引費用と関門リスク | 2・3次 | 署名手数料、合意 vs 量子、関門マップ |
| `ch10.html` | 第10章 量子コンピュータとショア | 1次 | 量子ビットの棒グラフ、モスカ計算機・3D |
| `ch11.html` | 第11章 AIが数学者になるとき | 1次 | 発見の年表、攻撃マップ3D、うわさの検証 |
| `ch12.html` | 第12章 標準と期限 | 1・3次 | 期限のタイムライン、移行の優先順位3D |
| `ch13.html` | 第13章 犯罪者は計算する | 2・3次 | ベッカー計算書、IC3の棒グラフ、なりすましメッセージの判別 |
| `ch14.html` | 第14章 リスクの3つの層と増幅ループ | 全体 | 増幅ループ、指標の計器盤、シナリオ3D |
| `ch15.html` | 終章 錠は変わっても、鍵を握るのは人 | 全体 | ブックマップ3D、わたしの鍵チェックリスト |
| `practice/index.html` | 実戦練習帳（入門・中級・上級の9つのミッション） | — | 計算機集、インベントリ・90日計画の様式 |
| `signals.html` | リスク指標の現況ボード（層別指標9つ、基準日・等級） | — | 計器盤 |
| `ontology.html` | 暗号学分野パック（crypt）草案：7つの領域・36のテーマ | — | 分野マップ3D |
| `glossary.html` | 用語辞典（「暗号」・「OTP」のいろいろな意味） | — | — |
| `references.html` | 編ごとの出典と確認等級（A~D） | — | — |
| `workbook.html` | 本の章 ↔ ウェブ編 対応表、未確認の事実の一覧 | — | — |
| `data.html` | 模擬値と実際の出典値の区別、再現方法 | — | — |
| `reports/index.html` | レポートの検証（No.001 準備中） | — | — |

## 各編の流れ

表紙 → 3行要約（新しい言葉） → 登場人物 → なぜこのテーマか → 全体像 → ステップ①~⑥（対話・事実カード・事実とたとえ・実験・クイズ） → 対決 → アウトロ → まとめ（講義用の学習目標・討論の問い） → 知識索引 → 出典と確認等級 → パッケージ（JSON-LD・BibTeX・RIS・CSV）。

## 原則

- 原本は本の原稿1つです。ウェブ編は原稿から作り、直した事実は原稿にも反映します。
- 事実ごとに出典2つを照らし合わせて等級をつけます。**一次文書を確保できていない事実（12月2日の政府・企業の声明、12月3日の市場の数値など）は数字で書きません。**
- 攻撃は「なぜ通用するのか」までしか扱いません。X1~X3は実際の犯罪者ではなく、役を演じる代役です。
- 実験はすべてブラウザの中で動き、入力値をサーバーに送りません。模擬値はページごとに表示します。

## ビルド

```
pip install markdown
python3 scripts/build.py
```

- 原稿：`content/chNN.md`（ヘッダー情報 + 対話 `@名前(表情):`、ボックス `:::種類`、実験 `!w 名前 | タイトル | {JSON}`、クイズ `?q 質問 | 正解 ;; 誤答 | 解説`）
- 実験コード：`assets/lk.js`（外部ライブラリなし） ・ スタイル：`assets/lab.css` + `assets/lk.css`（白背景）
- データ：`data/kg.json`（編ごとの知識索引）、`data/backbone_crypt.json`（暗号学分野パック草案）、`data/*.csv`（実習の様式）
- イラスト：今は集合イラスト（`assets/lineup.webp`）を仮の表紙として使っています。編ごとの16ビットRPGピクセルアートの指示文は`images/PROMPTS.md`にあり、`assets/covers/chNN.webp`を入れるとビルダーが自動で差し替えます。

## ライセンス

本文 © 2026 Ahn Sangsun、[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.ja)。キャラクターのイラストは研究室シリーズの共用アセットです。

---

<a id="uz"></a>

# Qulf va kalit laboratoriyasi — Eshik mustahkam, eshik oldini qoʻriqlang

『Qulf va kalit』 kitobining veb nashri. Koreyscha “amho” soʻzi birga anglatadigan **parol, kriptografiya texnologiyasi va kriptovalyuta**ni ajratib, parolni saqlashdan tortib kvantga bardoshli kriptografiyaga oʻtish muddatigacha boʻlgan mavzularni laboratoriya aʼzolarining suhbatlari, tajribalari va testlari orqali tushuntiradi. Xulosa bitta jumla: **Qulfni mutaxassislar almashtiradi, lekin kalitni kimga berishni har safar inson oʻzi hal qiladi.**

- Sayt: https://adminmrobo.github.io/lock_and_key_lab/index.uz.html
- Muallif: Ahn Sangsun (M-Robo kompaniyasi rahbari) · https://adminmrobo.github.io/who_am_i/who_am_i.html
- Qardosh turkum: [AI jinoyatlari laboratoriyasi](https://adminmrobo.github.io/ai_crime_lab/) — jinoyatchining hisob varagʻi
- Asos sana: 2026-12-04 · Veb nashrning birinchi tahriri (v0.3, qoʻlyozma v0.2 asosida)

## Til

Bu turkumni koreyscha asl nusxada va 6 ta xorijiy tildagi versiyada oʻqish mumkin.

- Qanday tanlash: ekranning eng yuqorisidagi menyudagi 🌐 til tanlash qutisidan yoki oʻng pastdagi 🌐 bannerdan tanlang. Tanlangan til brauzerda eslab qolinadi.
- Avtomatik oʻtish: koreyscha sahifaga birinchi marta kirganingizda, brauzer tili qoʻllab-quvvatlanadigan til boʻlsa, oʻsha tildagi versiyaga oʻtadi. Tarjima versiyasi manzili orqali kirsangiz, oʻzi ochiladi.
- Manzil oxiriga `?lang=en` kabi qoʻshsangiz, oʻsha tilda darhol ochiladi.
- Til versiyasi fayllari `nom.tilkodi.html` koʻrinishida.

<!-- i18n:langtable -->
| Til | Fayl nomi | Koʻrish |
|---|---|---|
| 한국어 | `index.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [Koʻrish](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## Tuzilish

| Sahifa | Mazmun | Xavf qatlami | Asosiy tajriba |
|---|---|---|---|
| `index.html` | Markaz: 3 qatorli xulosa, uch qatlam jadvali, toʻrt vosita, qismlar roʻyxati | — | — |
| `ch00.html` | Kirish. “Amho” soʻzining uch qiyofasi | 3-qatlam | Bir haftalik xronologiya, 2^n taqqoslash, xavf fazosi 3D |
| `ch01.html` | 1-bob. Mening parolim qayerda va qanday saqlanadi | 2-qatlam | Xesh taqqoslash, salt nuqtali diagrammasi, toʻliq ochish vaqti kalkulyatori |
| `ch02.html` | 2-bob. Texnologiyadan tashqaridagi qulf — tashkilot | 2-qatlam | Xitoy devori, telefon raqami xeshi, odamlar qutisi 3D |
| `ch03.html` | 3-bob. Men menligimni qanday isbotlayman | 2-qatlam | 30 soniyalik OTP, cookie vaqt chizigʻi, autentifikatsiya vositalari 3D |
| `ch04.html` | 4-bob. Parchalangan men | 2-qatlam | Necha bit kalkulyatori, atributlar 3D, kirish xavfi balli |
| `ch05.html` | 5-bob. Kalit boʻla oladigan sonlar siyrakmi | 1-qatlam | Tub son slayderi, Ulam spirali, EKUB |
| `ch06.html` | 6-bob. Sirlarni yashirish tarixi va ochiq kalitning tugʻilishi | 1-qatlam | Sezar va chastota, rang aralashtirish, kichik sonli RSA |
| `ch07.html` | 7-bob. Uchta matematik qulf | 1-qatlam | Faktorizatsiya rekordlari, nuqtalarni qoʻshish, panjara bazis vektorlari, torus |
| `ch08.html` | 8-bob. Xesh va imzo: barmoq izi va muhr | 1·2-qatlam | Xesh zanjiri oʻyingohi, xesh 3D, manzil turlari |
| `ch09.html` | 9-bob. Markazsizlashuvning tranzaksiya xarajatlari va darvoza xavfi | 2·3-qatlam | Imzo komissiyasi, konsensus vs kvant, darvozalar xaritasi |
| `ch10.html` | 10-bob. Kvant kompyuter va Shor | 1-qatlam | Kubit ustunlari, Mosca kalkulyatori va 3D |
| `ch11.html` | 11-bob. AI matematikka aylanganda | 1-qatlam | Kashfiyotlar xronologiyasi, hujumlar xaritasi 3D, mish-mishni tekshirish |
| `ch12.html` | 12-bob. Standartlar va muddatlar | 1·3-qatlam | Muddatlar vaqt chizigʻi, oʻtish ustuvorligi 3D |
| `ch13.html` | 13-bob. Jinoyatchi hisob-kitob qiladi | 2·3-qatlam | Bekker hisob varagʻi, IC3 ustunlari, soxta xabarni aniqlash |
| `ch14.html` | 14-bob. Xavfning uch qatlami va kuchaytirish halqasi | Hammasi | Kuchaytirish halqasi, koʻrsatkichlar paneli, ssenariy 3D |
| `ch15.html` | Yakun. Qulf oʻzgarsa ham, kalit inson qoʻlida | Hammasi | Kitob xaritasi 3D, mening kalitlarim tekshiruv roʻyxati |
| `practice/index.html` | Amaliy mashgʻulotlar (boshlangʻich, oʻrta, chuqur — 9 ta missiya) | — | Kalkulyatorlar toʻplami, inventarizatsiya va 90 kunlik reja shakllari |
| `signals.html` | Xavf koʻrsatkichlari holati paneli (qatlamlar boʻyicha 9 ta koʻrsatkich, asos sana va daraja) | — | Koʻrsatkichlar paneli |
| `ontology.html` | Kriptografiya soha paketi (crypt) loyihasi: 7 ta yoʻnalish, 36 ta mavzu | — | Sohalar xaritasi 3D |
| `glossary.html` | Atamalar lugʻati (“amho” va “OTP”ning turli maʼnolari) | — | — |
| `references.html` | Qismlar boʻyicha manbalar va tasdiqlash darajalari (A~D) | — | — |
| `workbook.html` | Kitob bobi ↔ veb qism moslik jadvali, tasdiqlanmagan faktlar roʻyxati | — | — |
| `data.html` | Namunaviy qiymatlar va haqiqiy manba qiymatlarini ajratish, qayta takrorlash usuli | — | — |
| `reports/index.html` | Hisobotni tekshirish (No.001 tayyorlanmoqda) | — | — |

## Har bir qismning oqimi

Muqova → 3 qatorli xulosa (yangi soʻzlar) → qahramonlar → nega bu mavzu → umumiy manzara → ①~⑥ bosqichlar (suhbat, fakt kartasi, fakt va oʻxshatish, tajriba, test) → Bellashuv → yakuniy soʻz → xulosa (dars uchun oʻquv maqsadlari, munozara savollari) → Bilimlar indeksi → manbalar va tasdiqlash darajalari → paket (JSON-LD·BibTeX·RIS·CSV).

## Tamoyillar

- Asl manba — bitta kitob qoʻlyozmasi. Veb qismlar qoʻlyozmadan yaratiladi, tuzatilgan faktlar qoʻlyozmaga ham kiritiladi.
- Har bir fakt ikki manba bilan solishtirilib, daraja beriladi. **Birlamchi hujjati qoʻlga kiritilmagan faktlar (2-dekabrdagi hukumat va kompaniyalar bayonotlari, 3-dekabrdagi bozor koʻrsatkichlari va boshqalar) raqam bilan yozilmaydi.**
- Hujumlar faqat “nega ishlaydi” darajasigacha koʻrib chiqiladi. X1~X3 haqiqiy jinoyatchilar emas, balki rol ijro etayotgan dublyorlardir.
- Barcha tajribalar brauzer ichida ishlaydi va kiritilgan qiymatlarni serverga yubormaydi. Namunaviy qiymatlar har bir sahifada belgilab qoʻyiladi.

## Yigʻish (build)

```
pip install markdown
python3 scripts/build.py
```

- Qoʻlyozma: `content/chNN.md` (sarlavha maʼlumoti + suhbat `@ism(ifoda):`, quti `:::tur`, tajriba `!w nom | sarlavha | {JSON}`, test `?q savol | javob ;; notoʻgʻri javob | izoh`)
- Tajriba kodi: `assets/lk.js` (tashqi kutubxonalarsiz) · Uslub: `assets/lab.css` + `assets/lk.css` (oq fon)
- Maʼlumotlar: `data/kg.json` (qismlar boʻyicha Bilimlar indeksi), `data/backbone_crypt.json` (kriptografiya soha paketi loyihasi), `data/*.csv` (mashq shakllari)
- Rasmlar: hozircha guruh rasmi (`assets/lineup.webp`) vaqtinchalik muqova sifatida ishlatiladi. Qismlar boʻyicha 16-bitli RPG piksel-art koʻrsatmalari `images/PROMPTS.md` da, `assets/covers/chNN.webp` qoʻyilsa, builder uni avtomatik almashtiradi.

## Litsenziya

Matn © 2026 Ahn Sangsun, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.en). Qahramonlar rasmlari laboratoriya turkumining umumiy aktivlaridir.

---

<a id="ru"></a>

# Лаборатория «Замок и ключ» — дверь прочна, охраняйте порог

Это веб-версия цикла «Замок и ключ». Мы различаем **пароли, криптографические технологии и криптовалюты**, которые в корейском языке обозначаются одним словом “шифр”, и через диалоги, эксперименты и викторины обитателей лаборатории разбираем всё: от хранения паролей до крайнего срока перехода на постквантовую криптографию. Вывод умещается в одно предложение. **Замки меняют специалисты, но кому отдать ключ, каждый раз решает человек.**

- Сайт: https://adminmrobo.github.io/lock_and_key_lab/index.ru.html
- Автор: Ahn Sangsun (генеральный директор M-Robo) · https://adminmrobo.github.io/who_am_i/who_am_i.html
- Родственная серия: [Лаборатория ИИ-преступлений](https://adminmrobo.github.io/ai_crime_lab/) — расчёт преступника
- Дата актуальности: 2026-12-04 · первое издание веб-публикации (v0.3, на основе рукописи v0.2)

## Языки

Серию можно читать в корейском оригинале и в 6 переводах.

- Как выбрать: в списке выбора языка 🌐 в верхнем меню или на баннере 🌐 в правом нижнем углу. Выбранный язык запоминается в браузере.
- Автопереключение: при первом входе на корейскую страницу, если язык браузера поддерживается, открывается версия на этом языке. Если вы заходите по адресу перевода, он открывается как есть.
- Если добавить в конец адреса, например, `?lang=en`, страница сразу откроется на этом языке.
- Файлы языковых версий имеют вид `имя.код_языка.html`.

<!-- i18n:langtable -->
| Языки | Имя файла | Открыть |
|---|---|---|
| 한국어 | `index.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [Открыть](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## Структура

| Страница | Содержание | Слой риска | Основной эксперимент |
|---|---|---|---|
| `index.html` | Хаб: краткое изложение в 3 строках, таблица трёх слоёв, четыре инструмента, список глав | — | — |
| `ch00.html` | Вступление. Три лица слова «шифр» | 3-й слой | Хроника недели, сравнение 2^n, 3D-пространство рисков |
| `ch01.html` | Глава 1. Где и как хранится мой пароль | 2-й слой | Сравнение хешей, диаграмма рассеяния с солью, калькулятор времени полного перебора |
| `ch02.html` | Глава 2. Замок вне технологий — организация | 2-й слой | Китайская стена, хеш номера телефона, 3D-ячейки людей |
| `ch03.html` | Глава 3. Как доказать, что я — это я | 2-й слой | 30-секундный OTP, хронология cookie, 3D-способы аутентификации |
| `ch04.html` | Глава 4. Я по кусочкам | 2-й слой | Калькулятор «сколько бит», 3D-атрибуты, оценка риска входа |
| `ch05.html` | Глава 5. Редки ли числа, которые могут стать ключом | 1-й слой | Ползунок простых чисел, спираль Улама, наибольший общий делитель |
| `ch06.html` | Глава 6. История сокрытия тайн и рождение открытого ключа | 1-й слой | Цезарь и частоты, смешивание цветов, RSA на малых числах |
| `ch07.html` | Глава 7. Три математических замка | 1-й слой | Рекорды факторизации, сложение точек, базисные векторы решётки, тор |
| `ch08.html` | Глава 8. Хеш и подпись: отпечаток и печать | 1-й и 2-й слои | Песочница цепочки хешей, 3D-хеш, типы адресов |
| `ch09.html` | Глава 9. Транзакционные издержки децентрализации и риск шлюзов | 2-й и 3-й слои | Комиссии за подписи, консенсус против квантов, карта шлюзов |
| `ch10.html` | Глава 10. Квантовые компьютеры и Шор | 1-й слой | Столбцы кубитов, калькулятор Моски и 3D |
| `ch11.html` | Глава 11. Когда ИИ становится математиком | 1-й слой | Хроника открытий, 3D-карта атак, проверка слухов |
| `ch12.html` | Глава 12. Стандарты и сроки | 1-й и 3-й слои | Хронология сроков, 3D-приоритеты перехода |
| `ch13.html` | Глава 13. Преступник считает | 2-й и 3-й слои | Расчёт Беккера, столбцы IC3, распознавание мошеннических сообщений |
| `ch14.html` | Глава 14. Три слоя риска и петля усиления | Всё | Петля усиления, панель индикаторов, 3D-сценарии |
| `ch15.html` | Заключение. Замки меняются, но ключ держит человек | Всё | 3D-карта книги, мой контрольный список ключей |
| `practice/index.html` | Практикум (9 миссий: начальный, средний и продвинутый уровни) | — | Набор калькуляторов, шаблоны инвентаризации и плана на 90 дней |
| `signals.html` | Панель индикаторов риска (9 индикаторов по слоям, дата актуальности и уровень) | — | Панель индикаторов |
| `ontology.html` | Черновик пакета области криптографии (crypt): 7 разделов, 36 тем | — | 3D-карта области |
| `glossary.html` | Словарь терминов (разные значения слов «шифр» и «OTP») | — | — |
| `references.html` | Источники по главам и уровни проверки (A~D) | — | — |
| `workbook.html` | Соответствие глав книги ↔ веб-глав, список непроверенных фактов | — | — |
| `data.html` | Различение модельных значений и значений из реальных источников, способ воспроизведения | — | — |
| `reports/index.html` | Проверка отчётов (No.001 в подготовке) | — | — |

## Структура каждой главы

Обложка → краткое изложение в 3 строках (новые слова) → персонажи → почему эта тема → общая картина → шаги ①~⑥ (диалоги, карточки фактов, факт и аналогия, эксперименты, тесты) → поединок → финал → итоги (учебные цели и вопросы для дискуссии для занятий) → Указатель знаний → источники и уровни проверки → пакет (JSON-LD, BibTeX, RIS, CSV).

## Принципы

- Первоисточник — одна рукопись книги. Веб-главы делаются из рукописи, а исправленные факты вносятся и в рукопись.
- Каждый факт сверяется по двум источникам и получает уровень. **Факты, для которых не удалось получить первичный документ (заявления правительства и компаний от 2 декабря, рыночные цифры за 3 декабря и т. п.), не приводятся числами.**
- Атаки разбираются только до уровня «почему это работает». X1~X3 — не реальные преступники, а статисты, исполняющие роли.
- Все эксперименты работают внутри браузера и не отправляют введённые значения на сервер. Модельные значения помечены на каждой странице.

## Сборка

```
pip install markdown
python3 scripts/build.py
```

- Рукопись: `content/chNN.md` (метаданные + диалоги `@имя(эмоция):`, блоки `:::тип`, эксперименты `!w имя | заголовок | {JSON}`, тесты `?q вопрос | ответ ;; неверный ответ | пояснение`)
- Код экспериментов: `assets/lk.js` (без внешних библиотек) · Стили: `assets/lab.css` + `assets/lk.css` (белый фон)
- Данные: `data/kg.json` (Указатель знаний по главам), `data/backbone_crypt.json` (черновик пакета области криптографии), `data/*.csv` (шаблоны для практики)
- Иллюстрации: пока в качестве временной обложки используется групповой рисунок (`assets/lineup.webp`). Указания для 16-битного RPG-пиксель-арта по главам лежат в `images/PROMPTS.md`; если добавить `assets/covers/chNN.webp`, сборщик автоматически заменит обложку.

## Лицензия

Текст © 2026 Ahn Sangsun, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.ru). Рисунки персонажей — общий ресурс серии лабораторий.

---

<a id="vi"></a>

# Phòng thí nghiệm Ổ khóa và Chìa khóa — Cửa thì chắc, hãy canh trước cửa

Đây là bản đăng web của 『Ổ khóa và Chìa khóa』. Loạt bài phân biệt **mật khẩu · công nghệ mật mã · tiền mã hóa** — ba thứ mà từ “amho” trong tiếng Hàn cùng chỉ tới — và giải thích từ việc lưu mật khẩu đến hạn chót chuyển đổi sang mật mã kháng lượng tử qua hội thoại, thí nghiệm và câu đố của các thành viên phòng thí nghiệm. Kết luận gói trong một câu: **Ổ khóa do chuyên gia thay, nhưng giao chìa khóa cho ai thì lần nào cũng do con người quyết định.**

- Trang web: https://adminmrobo.github.io/lock_and_key_lab/index.vi.html
- Tác giả: Ahn Sangsun (Giám đốc điều hành M-Robo) · https://adminmrobo.github.io/who_am_i/who_am_i.html
- Loạt bài chị em: [Phòng thí nghiệm Tội phạm AI](https://adminmrobo.github.io/ai_crime_lab/) — Bảng tính của tội phạm
- Ngày tham chiếu: 2026-12-04 · Bản đăng web đầu tiên (v0.3, dựa trên bản thảo v0.2)

## Ngôn ngữ

Loạt bài này có bản gốc tiếng Hàn và 6 bản ngoại ngữ.

- Cách chọn: chọn trong hộp chọn ngôn ngữ 🌐 ở menu trên cùng màn hình hoặc biểu ngữ 🌐 ở góc dưới bên phải. Ngôn ngữ đã chọn được trình duyệt ghi nhớ.
- Chuyển tự động: lần đầu vào trang tiếng Hàn, nếu ngôn ngữ trình duyệt là ngôn ngữ được hỗ trợ thì sẽ chuyển sang bản ngôn ngữ đó. Nếu vào bằng địa chỉ bản dịch thì mở nguyên bản dịch đó.
- Thêm `?lang=en` vào cuối địa chỉ để mở ngay bằng ngôn ngữ đó.
- Tệp bản ngôn ngữ có dạng `tên.mã-ngôn-ngữ.html`.

<!-- i18n:langtable -->
| Ngôn ngữ | Tên tệp | Xem ngay |
|---|---|---|
| 한국어 | `index.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.html) |
| English | `index.en.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.en.html) |
| 中文 | `index.zh.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.zh.html) |
| 日本語 | `index.ja.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.ja.html) |
| Oʻzbekcha | `index.uz.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.uz.html) |
| Русский | `index.ru.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.ru.html) |
| Tiếng Việt | `index.vi.html` | [Xem ngay](https://adminmrobo.github.io/lock_and_key_lab/index.vi.html) |
<!-- /i18n:langtable -->

## Cấu trúc

| Trang | Nội dung | Tầng rủi ro | Thí nghiệm tiêu biểu |
|---|---|---|---|
| `index.html` | Trung tâm: tóm tắt 3 dòng, bảng ba tầng, bốn công cụ, danh sách các phần | — | — |
| `ch00.html` | Chương mở đầu Ba gương mặt của từ “amho” (mật mã) | Tầng 3 | Niên biểu một tuần, so sánh 2^n, không gian rủi ro 3D |
| `ch01.html` | Chương 1 Mật khẩu của tôi nằm ở đâu và như thế nào | Tầng 2 | So sánh hàm băm, biểu đồ phân tán salt, máy tính thời gian giải hết |
| `ch02.html` | Chương 2 Ổ khóa ngoài công nghệ: tổ chức | Tầng 2 | Bức tường Trung Hoa, băm số điện thoại, hộp người 3D |
| `ch03.html` | Chương 3 Cách chứng minh tôi là tôi | Tầng 2 | OTP 30 giây, dòng thời gian cookie, phương thức xác thực 3D |
| `ch04.html` | Chương 4 Cái tôi bị chia mảnh | Tầng 2 | Máy tính số bit, thuộc tính 3D, điểm rủi ro đăng nhập |
| `ch05.html` | Chương 5 Những số có thể làm chìa khóa có hiếm không | Tầng 1 | Thanh trượt số nguyên tố, xoắn ốc Ulam, ước chung lớn nhất |
| `ch06.html` | Chương 6 Lịch sử che giấu bí mật và sự ra đời của khóa công khai | Tầng 1 | Caesar · tần suất, trộn màu, RSA với số nhỏ |
| `ch07.html` | Chương 7 Ba ổ khóa toán học | Tầng 1 | Kỷ lục phân tích thừa số, cộng điểm, vectơ cơ sở của lưới, hình xuyến |
| `ch08.html` | Chương 8 Hàm băm và chữ ký: dấu vân tay và con dấu | Tầng 1 · 2 | Sân chơi chuỗi băm, hàm băm 3D, loại địa chỉ |
| `ch09.html` | Chương 9 Chi phí giao dịch của phi tập trung và rủi ro cửa ngõ | Tầng 2 · 3 | Phí chữ ký, đồng thuận vs lượng tử, bản đồ cửa ngõ |
| `ch10.html` | Chương 10 Máy tính lượng tử và Shor | Tầng 1 | Thanh qubit, máy tính Mosca · 3D |
| `ch11.html` | Chương 11 Khi AI trở thành nhà toán học | Tầng 1 | Niên biểu phát hiện, bản đồ tấn công 3D, kiểm chứng tin đồn |
| `ch12.html` | Chương 12 Tiêu chuẩn và hạn chót | Tầng 1 · 3 | Dòng thời gian hạn chót, thứ tự ưu tiên chuyển đổi 3D |
| `ch13.html` | Chương 13 Tội phạm biết tính toán | Tầng 2 · 3 | Bảng tính Becker, thanh IC3, nhận diện tin nhắn mạo danh |
| `ch14.html` | Chương 14 Ba tầng rủi ro và vòng khuếch đại | Tất cả | Vòng khuếch đại, bảng đồng hồ chỉ số, kịch bản 3D |
| `ch15.html` | Chương kết Ổ khóa có thay, chìa khóa vẫn nằm trong tay con người | Tất cả | Bản đồ sách 3D, bảng kiểm chìa khóa của tôi |
| `practice/index.html` | Sổ luyện tập thực chiến (9 nhiệm vụ nhập môn · trung cấp · nâng cao) | — | Bộ máy tính, mẫu kiểm kê · kế hoạch 90 ngày |
| `signals.html` | Bảng tình hình chỉ số rủi ro (9 chỉ số theo tầng, ngày tham chiếu · cấp độ) | — | Bảng đồng hồ |
| `ontology.html` | Bản nháp gói lĩnh vực mật mã học (crypt): 7 miền · 36 chủ đề | — | Bản đồ lĩnh vực 3D |
| `glossary.html` | Từ điển thuật ngữ (các nghĩa của “amho” · “OTP”) | — | — |
| `references.html` | Nguồn và cấp độ xác minh theo từng phần (A~D) | — | — |
| `workbook.html` | Bảng đối chiếu chương sách ↔ phần web, danh sách sự thật chưa xác minh | — | — |
| `data.html` | Phân biệt giá trị mô phỏng và giá trị từ nguồn thật, cách tái lập | — | — |
| `reports/index.html` | Kiểm chứng báo cáo (No.001 đang chuẩn bị) | — | — |

## Luồng của mỗi phần

Bìa → tóm tắt 3 dòng (từ mới) → nhân vật → vì sao chọn chủ đề này → bức tranh lớn → bước ①~⑥ (hội thoại · thẻ sự thật · sự thật và ẩn dụ · thí nghiệm · câu đố) → đối đầu → phần kết → tổng kết (mục tiêu học tập · câu hỏi thảo luận cho giảng dạy) → Chỉ mục tri thức → nguồn và cấp độ xác minh → gói tải về (JSON-LD · BibTeX · RIS · CSV).

## Nguyên tắc

- Bản gốc là một bản thảo sách duy nhất. Phần web được làm từ bản thảo, và sự thật nào được sửa cũng cập nhật vào bản thảo.
- Mỗi sự thật được đối chiếu hai nguồn rồi xếp cấp độ. **Sự thật chưa có tài liệu gốc (tuyên bố của chính phủ · doanh nghiệp ngày 2 tháng 12, số liệu thị trường ngày 3 tháng 12, v.v.) không ghi bằng con số.**
- Tấn công chỉ được giải thích đến mức “vì sao nó hiệu quả”. X1~X3 không phải tội phạm thật mà là vai diễn thế thân.
- Mọi thí nghiệm đều chạy trong trình duyệt và không gửi giá trị đầu vào lên máy chủ. Giá trị mô phỏng được ghi rõ ở mỗi trang.

## Build

```
pip install markdown
python3 scripts/build.py
```

- Bản thảo: `content/chNN.md` (thông tin đầu trang + hội thoại `@tên(biểu cảm):`, hộp `:::loại`, thí nghiệm `!w tên | tiêu đề | {JSON}`, câu đố `?q câu hỏi | đáp án đúng ;; đáp án sai | giải thích`)
- Mã thí nghiệm: `assets/lk.js` (không dùng thư viện ngoài) · Kiểu dáng: `assets/lab.css` + `assets/lk.css` (nền trắng)
- Dữ liệu: `data/kg.json` (Chỉ mục tri thức theo phần), `data/backbone_crypt.json` (bản nháp gói lĩnh vực mật mã học), `data/*.csv` (mẫu thực hành)
- Hình ảnh: hiện tạm dùng tranh tập thể (`assets/lineup.webp`) làm bìa. Chỉ dẫn pixel art RPG 16-bit cho từng phần nằm trong `images/PROMPTS.md`; khi thêm `assets/covers/chNN.webp`, trình build sẽ tự động thay.

## Giấy phép

Nội dung © 2026 Ahn Sangsun, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.vi). Tranh nhân vật là tài sản dùng chung của loạt bài phòng thí nghiệm.

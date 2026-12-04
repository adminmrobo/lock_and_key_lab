# 온톨로지 지도 — 암호학 분야 팩(crypt) 초안

ahnboat 온톨로지에는 이 시리즈가 기대는 수학·경제·통계·범죄 노드가 이미 있지만 **암호학 분야 자체가 없습니다.** AI 범죄 연구실 온톨로지 지도도 비밀번호를 다루는 주제가 비어 있다고 적고 있어요. 그래서 기존 노드는 그대로 다시 쓰고, 빈 곳은 새 분야 팩 `crypt`로 메웁니다. 데이터는 <a href="data/backbone_crypt.json">data/backbone_crypt.json</a>, 편별 색인은 <a href="data/kg.json">data/kg.json</a>.

영역 7개 · 주제 36개 · 다리 간선 8개 · 상태: 모두 known(책 원고 기준)

!w scatter3d | 3D 분야 지도: 영역 × 처음 나오는 편 × 다루는 편 수 | {"axes": ["영역(1~7)", "처음 나오는 편(0~15)", "다루는 편 수"], "range": [[0.5, 7.5], [0, 15], [0, 4]], "mock": false, "pts": [{"x": 1, "y": 1, "z": 1, "l": "평문 저장", "c": "#d6453d", "n": "비밀번호와 저장 · ch01"}, {"x": 1, "y": 1, "z": 1, "l": "비밀번호 해싱", "c": "#d6453d", "n": "비밀번호와 저장 · ch01"}, {"x": 1, "y": 1, "z": 1, "l": "솔트", "c": "#d6453d", "n": "비밀번호와 저장 · ch01"}, {"x": 1, "y": 1, "z": 2, "l": "페퍼(비밀 키)", "c": "#d6453d", "n": "비밀번호와 저장 · ch01 ch02"}, {"x": 1, "y": 1, "z": 1, "l": "느린 해시·메모리 하드 함수", "c": "#d6453d", "n": "비밀번호와 저장 · ch01"}, {"x": 1, "y": 1, "z": 2, "l": "추측 공격과 사전", "c": "#d6453d", "n": "비밀번호와 저장 · ch01 ch08"}, {"x": 1, "y": 1, "z": 2, "l": "크리덴셜 스터핑", "c": "#d6453d", "n": "비밀번호와 저장 · ch01 ch03"}, {"x": 2, "y": 1, "z": 1, "l": "일방향성", "c": "#c98318", "n": "해시 함수 · ch01"}, {"x": 2, "y": 1, "z": 2, "l": "눈사태 효과", "c": "#c98318", "n": "해시 함수 · ch01 ch08"}, {"x": 2, "y": 8, "z": 1, "l": "충돌 저항성", "c": "#c98318", "n": "해시 함수 · ch08"}, {"x": 2, "y": 8, "z": 1, "l": "해시 사슬", "c": "#c98318", "n": "해시 함수 · ch08"}, {"x": 3, "y": 3, "z": 1, "l": "인증 세 요소", "c": "#3d63c9", "n": "인증과 신원 · ch03"}, {"x": 3, "y": 3, "z": 1, "l": "OTP(TOTP·HOTP)", "c": "#3d63c9", "n": "인증과 신원 · ch03"}, {"x": 3, "y": 3, "z": 2, "l": "패스키·WebAuthn", "c": "#3d63c9", "n": "인증과 신원 · ch03 ch15"}, {"x": 3, "y": 3, "z": 1, "l": "세션과 쿠키", "c": "#3d63c9", "n": "인증과 신원 · ch03"}, {"x": 3, "y": 3, "z": 1, "l": "공동인증서", "c": "#3d63c9", "n": "인증과 신원 · ch03"}, {"x": 4, "y": 6, "z": 1, "l": "치환 암호와 빈도 분석", "c": "#1f8a5b", "n": "고전·대칭 암호 · ch06"}, {"x": 4, "y": 6, "z": 1, "l": "일회용 패드와 완전 비밀", "c": "#1f8a5b", "n": "고전·대칭 암호 · ch06"}, {"x": 4, "y": 6, "z": 2, "l": "AES", "c": "#1f8a5b", "n": "고전·대칭 암호 · ch06 ch10"}, {"x": 4, "y": 6, "z": 2, "l": "키 배달 문제", "c": "#1f8a5b", "n": "고전·대칭 암호 · ch06 ch09"}, {"x": 5, "y": 6, "z": 1, "l": "디피·헬먼", "c": "#7a5bd1", "n": "공개키와 서명 · ch06"}, {"x": 5, "y": 5, "z": 3, "l": "RSA", "c": "#7a5bd1", "n": "공개키와 서명 · ch05 ch06 ch07"}, {"x": 5, "y": 7, "z": 2, "l": "타원곡선 암호", "c": "#7a5bd1", "n": "공개키와 서명 · ch07 ch08"}, {"x": 5, "y": 6, "z": 2, "l": "전자서명", "c": "#7a5bd1", "n": "공개키와 서명 · ch06 ch08"}, {"x": 5, "y": 5, "z": 1, "l": "난수와 키 생성 실패", "c": "#7a5bd1", "n": "공개키와 서명 · ch05"}, {"x": 6, "y": 7, "z": 1, "l": "격자 문제·LWE", "c": "#20a39e", "n": "격자와 양자내성 · ch07"}, {"x": 6, "y": 7, "z": 2, "l": "ML-KEM·ML-DSA·SLH-DSA·KpqC", "c": "#20a39e", "n": "격자와 양자내성 · ch07 ch12"}, {"x": 6, "y": 12, "z": 2, "l": "암호 민첩성", "c": "#20a39e", "n": "격자와 양자내성 · ch12 ch15"}, {"x": 6, "y": 12, "z": 1, "l": "하이브리드 키 교환", "c": "#20a39e", "n": "격자와 양자내성 · ch12"}, {"x": 6, "y": 10, "z": 1, "l": "모스카 부등식", "c": "#20a39e", "n": "격자와 양자내성 · ch10"}, {"x": 7, "y": 10, "z": 1, "l": "쇼어·그로버", "c": "#1d2430", "n": "암호 분석과 AI · ch10"}, {"x": 7, "y": 7, "z": 2, "l": "인수분해 기록", "c": "#1d2430", "n": "암호 분석과 AI · ch07 ch11"}, {"x": 7, "y": 11, "z": 1, "l": "AI 수학 탐색", "c": "#1d2430", "n": "암호 분석과 AI · ch11"}, {"x": 7, "y": 11, "z": 1, "l": "형식 검증", "c": "#1d2430", "n": "암호 분석과 AI · ch11"}, {"x": 7, "y": 0, "z": 2, "l": "루머 검증", "c": "#1d2430", "n": "암호 분석과 AI · ch00 ch11"}, {"x": 7, "y": 10, "z": 2, "l": "지금 훔치고 나중에 푼다", "c": "#1d2430", "n": "암호 분석과 AI · ch10 ch12"}]}

## 영역과 주제(편별 커버리지)

| 영역 | 주제 | 노드 | 다루는 편 |
|---|---|---|---|
| 비밀번호와 저장 | 평문 저장 | `crypt:plaintext-storage` | [1장](ch01.html) |
| 비밀번호와 저장 | 비밀번호 해싱 | `crypt:password-hashing` | [1장](ch01.html) |
| 비밀번호와 저장 | 솔트 | `crypt:salt` | [1장](ch01.html) |
| 비밀번호와 저장 | 페퍼(비밀 키) | `crypt:pepper` | [1장](ch01.html) [2장](ch02.html) |
| 비밀번호와 저장 | 느린 해시·메모리 하드 함수 | `crypt:slow-hash` | [1장](ch01.html) |
| 비밀번호와 저장 | 추측 공격과 사전 | `crypt:guessing-dictionary` | [1장](ch01.html) [8장](ch08.html) |
| 비밀번호와 저장 | 크리덴셜 스터핑 | `crypt:credential-stuffing` | [1장](ch01.html) [3장](ch03.html) |
| 해시 함수 | 일방향성 | `crypt:one-wayness` | [1장](ch01.html) |
| 해시 함수 | 눈사태 효과 | `crypt:avalanche-effect` | [1장](ch01.html) [8장](ch08.html) |
| 해시 함수 | 충돌 저항성 | `crypt:collision-resistance` | [8장](ch08.html) |
| 해시 함수 | 해시 사슬 | `crypt:hash-chain` | [8장](ch08.html) |
| 인증과 신원 | 인증 세 요소 | `crypt:auth-factors` | [3장](ch03.html) |
| 인증과 신원 | OTP(TOTP·HOTP) | `crypt:totp` | [3장](ch03.html) |
| 인증과 신원 | 패스키·WebAuthn | `crypt:passkey` | [3장](ch03.html) [종장](ch15.html) |
| 인증과 신원 | 세션과 쿠키 | `crypt:session-cookie` | [3장](ch03.html) |
| 인증과 신원 | 공동인증서 | `crypt:joint-certificate` | [3장](ch03.html) |
| 고전·대칭 암호 | 치환 암호와 빈도 분석 | `crypt:substitution-frequency` | [6장](ch06.html) |
| 고전·대칭 암호 | 일회용 패드와 완전 비밀 | `crypt:one-time-pad` | [6장](ch06.html) |
| 고전·대칭 암호 | AES | `crypt:aes` | [6장](ch06.html) [10장](ch10.html) |
| 고전·대칭 암호 | 키 배달 문제 | `crypt:key-distribution` | [6장](ch06.html) [9장](ch09.html) |
| 공개키와 서명 | 디피·헬먼 | `crypt:diffie-hellman` | [6장](ch06.html) |
| 공개키와 서명 | RSA | `crypt:rsa` | [5장](ch05.html) [6장](ch06.html) [7장](ch07.html) |
| 공개키와 서명 | 타원곡선 암호 | `crypt:elliptic-curve` | [7장](ch07.html) [8장](ch08.html) |
| 공개키와 서명 | 전자서명 | `crypt:digital-signatures` | [6장](ch06.html) [8장](ch08.html) |
| 공개키와 서명 | 난수와 키 생성 실패 | `crypt:key-generation` | [5장](ch05.html) |
| 격자와 양자내성 | 격자 문제·LWE | `crypt:lattice-lwe` | [7장](ch07.html) |
| 격자와 양자내성 | ML-KEM·ML-DSA·SLH-DSA·KpqC | `crypt:pqc-standards` | [7장](ch07.html) [12장](ch12.html) |
| 격자와 양자내성 | 암호 민첩성 | `crypt:crypto-agility` | [12장](ch12.html) [종장](ch15.html) |
| 격자와 양자내성 | 하이브리드 키 교환 | `crypt:hybrid-kex` | [12장](ch12.html) |
| 격자와 양자내성 | 모스카 부등식 | `crypt:mosca-inequality` | [10장](ch10.html) |
| 암호 분석과 AI | 쇼어·그로버 | `crypt:shor-grover` | [10장](ch10.html) |
| 암호 분석과 AI | 인수분해 기록 | `crypt:factoring-records` | [7장](ch07.html) [11장](ch11.html) |
| 암호 분석과 AI | AI 수학 탐색 | `crypt:ai-cryptanalysis` | [11장](ch11.html) |
| 암호 분석과 AI | 형식 검증 | `crypt:formal-verification` | [11장](ch11.html) |
| 암호 분석과 AI | 루머 검증 | `crypt:rumor-verification` | [서장](ch00.html) [11장](ch11.html) |
| 암호 분석과 AI | 지금 훔치고 나중에 푼다 | `crypt:hndl` | [10장](ch10.html) [12장](ch12.html) |

## 다리 간선(다른 분야와 잇기)

| 출발 | 관계 | 도착 | 이유 |
|---|---|---|---|
| `math:primes` | prerequisiteOf | `crypt:rsa` | 소수 → RSA |
| `econ:scarcity` | analogyOf | `crypt:key-space` | 희소재의 풍부한 공급 = 키 공간 |
| `stats:bayes-theorem` | prerequisiteOf | `crime:reidentification` | 조각 정보로 특정 |
| `crypt:pqc-standards` | equivalentTo | `crime:post-quantum-risk` | 같은 지식, 다른 분야 |
| `crypt:digital-signatures` | prerequisiteOf | `fin:bitcoin` | 서명 → 비트코인 소유 |
| `crypt:password-hashing` | relatedTo | `crime:expected-utility-crime` | 느린 해시가 공격 비용 c를 올림 |
| `geom:continuity-topology` | analogyOf | `crypt:avalanche-effect` | 일부러 연속이 아닌 함수 |
| `econ:transaction-costs` | relatedTo | `fin:blockchain-consensus` | 탈중앙화 업그레이드 비용(거래비용 노드 신규) |

## 편별로 다시 쓰는 기존 노드

| 편 | 다시 쓰는 노드 |
|---|---|
| 1장 | `crime:expected-utility-crime` · `geom:coordinates` · `geom:continuity-topology` |
| 2장 | `crime:reidentification` · `econ:information-asymmetry` · `crime:area/crime-games` |
| 3장 | `crime:identity-verification` · `crime:synthetic-identity` |
| 4장 | `crime:reidentification` · `crime:synthetic-identity` · `stats:bayes-theorem` · `math:graph-theory` |
| 5장 | `math:primes` · `math:riemann-hypothesis` · `math:area/math-number-theory` · `econ:scarcity` |
| 6장 | `math:groups` · `math:area/math-number-theory` |
| 7장 | `math:complex-numbers` · `math:vector-spaces` · `geom:vectors-geometry` · `geom:topological-space` |
| 8장 | `fin:bitcoin` · `fin:blockchain-consensus` |
| 9장 | `fin:blockchain-consensus` · `crime:crypto-theft` · `econ:institutions` · `econ:information-asymmetry` |
| 10~11장 | `crime:post-quantum-risk` · `stats:bayes-theorem` |
| 13장 | `crime:expected-utility-crime` · `crime:crime-as-a-service` |
| 14장 | `fin:crypto-market-efficiency` · `crime:post-quantum-risk` |

## 새로 제안하는 다른 분야 노드

- `econ:transaction-costs` — 경제 뼈대에 제도 노드만 있고 거래비용 노드가 없다. 4·6·9·13장이 쓴다.
- `econ:narrative-economics` — 서장·14장.
- `stats:k-anonymity` — 2장.

<p class="mute">반영 방법: 분야 팩과 뼈대 파일을 확정한 뒤 연구실 스킬 저장소(ahnboat_lab_explainer)에 따로 반영합니다. 이 저장소의 파일은 초안입니다.</p>

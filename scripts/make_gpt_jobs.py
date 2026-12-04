# -*- coding: utf-8 -*-
"""자물쇠와 열쇠 연구실 — GPT 이미지 작업 목록(jobs.jsonl)과 그림 설명(images.json) 만들기."""
import json, re, glob, os

C = {  # 캐릭터 고정 묘사(매번 같은 문장)
 "박사": ("doctor", "the Professor: middle-aged man, spiky black hair with one white streak, round glasses, white lab coat over a black vest and tie"),
 "하루": ("haru", "Haru the assistant: adult young woman, long pink hair with two buns and one navy streak in the front bangs, blue eyes, white lab coat over a lavender hoodie, blue jeans, lavender sneakers"),
 "시아": ("sia", "Sia the intern: adult woman in her early 20s, long straight black hair, modest black maid-style lab uniform with long skirt, white apron and gray bow"),
 "모아": ("moa", "Moa the intern: adult woman in her early 20s, long light-beige hair, white frilly headband with a small white ribbon above her LEFT ear, mustard cardigan, red bow, white apron, long black skirt"),
 "주판봇": ("jupanbot", "Jupanbot: small robot with a beige CRT-monitor head showing a green smiling face, an antenna, an abacus for a body, gray arms and tank treads"),
 "초파리": ("fruitfly", "the Fruit-fly researcher: humanoid fruit fly with huge red compound eyes, blue-and-gold helmet, black body, white lab coat, translucent wings"),
 "X1": ("x1", "X1: faceless solid black silhouette with a ponytail tied with a pink bow"),
 "X2": ("x2", "X2: faceless solid black silhouette wearing a beret and round glasses"),
 "X3": ("x3", "X3: faceless solid black silhouette with cat-ear shapes on the head"),
}
STYLE = "16-bit SNES RPG pixel art, bright daytime lab, clean white background, crisp 1px outlines, limited palette."
TAIL = ("No text, no letters, no numbers, no logos, no real brands, no real people, no screens showing real apps. "
        "All characters are adults with adult proportions, modest clothing. Not resembling any famous character.")

def who_line(names):
    return " ".join(f"Character {i+1} — {C[n][1]}." for i, n in enumerate(names))

def refs_for(names, extra):
    r = ["out:ref_cast_sheet"] + extra
    for n in names:
        r.append(f"refs/{C[n][0]}_face.png")
    return r[:10]

# (key, 등장인물, 영어 장면, 한국어 그림 설명)
S = {
"ch00": [
 ("s1", ["시아","박사"], "Sia holds three glowing objects toward the viewer: a small padlock, a big iron gear-shaped cipher wheel, and a gold coin; the Professor points at them, showing one word means three things.", "시아가 자물쇠·암호 바퀴·금화 세 가지를 들어 보이고 박사가 “암호”가 세 가지를 가리킨다고 짚는 장면"),
 ("s2", ["시아","초파리"], "A long corkboard with seven day cards in a row; the first card shows a rumor speech bubble with a question mark, the middle cards show a thick paper stack and a judge panel of many small figures, the last cards show a falling price arrow. Sia moves a red marker along the days.", "일주일 날짜 카드가 붙은 보드를 시아가 짚어 가며 소문·논문·검토단·가격 하락을 순서대로 보는 장면"),
 ("s3", ["주판봇","박사"], "Jupanbot stacks two towers of glowing blocks: a short tower and an impossibly tall tower that disappears into the sky; the Professor measures the gap with a long ruler.", "주판봇이 쌓은 짧은 탑(2^128)과 하늘 끝까지 닿는 탑(2^1000)을 박사가 자로 재는 장면"),
 ("s4", ["박사","하루","X1"], "A three-floor building cut-away: top floor purple machine room with gears, middle floor red gate with login doors, ground floor amber market with price charts; a small fire on the top floor sends smoke down to the market, and X1 waits at the middle gate holding a fake flyer.", "3층 건물 단면도 — 위층 기술(톱니), 가운데층 관문(로그인 문), 아래층 시장(가격판)에 연기가 번지고 X1이 가운데 문에서 가짜 전단을 들고 기다리는 장면"),
 ("s5", ["하루","박사"], "Haru flips four large cards one by one on a table: a paper, two circular arrows, a group of judges, a government building; a scary newspaper headline lies crumpled in a bin.", "하루가 논문·재현·검토단·표준기관 네 장의 카드를 차례로 뒤집고 겁주는 신문은 휴지통에 버려진 루머 검증 장면"),
 ("duel", ["X1","초파리","시아","주판봇","박사"], "A friendly debate stage: left team X1 and the Fruit-fly researcher hold a sign with a broken coin icon; right team Sia and Jupanbot hold a sign with a huge tower of blocks; the Professor stands in the middle as judge with a small gavel.", "대결 무대 — 왼쪽 X1·초파리, 오른쪽 시아·주판봇, 가운데 판정하는 박사"),
],
"ch01": [
 ("s1", ["시아","X2"], "A ledger book lies open on a server rack with every key line readable as plain shapes; X2 grabs a whole ring of identical keys pouring out of the server; Sia holds up an email envelope that contains a visible key.", "서버 위 평문 장부에서 열쇠 꾸러미가 쏟아지고 X2가 움켜쥐며, 시아가 열쇠가 든 메일 봉투를 들어 보이는 장면"),
 ("s2", ["하루","주판봇"], "A machine labeled only with icons turns a password card into a fingerprint pattern; Haru compares two fingerprints that are completely different although the input cards differ by one tiny dot; Jupanbot looks amazed.", "비밀번호 카드가 기계를 지나 지문 무늬가 되고, 점 하나만 다른 두 카드의 지문이 완전히 다른 것을 하루가 비교하는 장면"),
 ("s3", ["초파리","하루"], "On the left, many identical gray dots stacked on one spot with a pre-made answer book; on the right, Haru sprinkles salt from a shaker and the dots scatter all over a grid; the Fruit-fly researcher's answer book turns useless.", "솔트를 치기 전 한 점에 겹친 회색 점들과, 하루가 소금을 뿌리자 흩어지는 점들 — 초파리의 답안지가 쓸모없어지는 장면"),
 ("s4", ["박사","모아"], "A race between a lightning-fast tiny hamster wheel (fast hash) and a heavy slow gear with an hourglass (slow hash); a separate locked vault stands apart holding a small pepper shaker key; Moa guards the vault.", "번개처럼 빠른 바퀴와 모래시계가 달린 무거운 톱니(느린 해시)의 대비, 따로 떨어진 금고에 페퍼 열쇠를 지키는 모아"),
 ("s5", ["주판봇","X2"], "Jupanbot slides abacus beads producing a long receipt; a very short password tag next to a tiny clock and a very long password tag next to a huge stack of calendars; X2 frowns at the long one.", "주판봇이 계산서를 뽑고, 짧은 비밀번호 옆 작은 시계와 긴 비밀번호 옆 높이 쌓인 달력을 보고 X2가 인상을 쓰는 장면"),
 ("s6", ["초파리","박사"], "A glowing quantum crystal machine tries to push through a sturdy door of a password vault but only slightly bends; the Professor points instead to a person reusing the same key on many doors.", "양자 장치가 비밀번호 금고 문을 밀지만 거의 꿈쩍 않고, 박사는 오히려 같은 열쇠를 여러 문에 쓰는 사람을 가리키는 장면"),
 ("duel", ["초파리","X2","주판봇","하루","박사"], "Debate stage: left team the Fruit-fly researcher and X2 with a quantum crystal sign; right team Jupanbot and Haru with a long key and a single key used once; the Professor judges in the middle.", "대결 무대 — 양자 장치 팻말의 초파리·X2와 긴 열쇠 팻말의 주판봇·하루, 가운데 박사"),
],
"ch02": [
 ("s1", ["모아","X3"], "An office with many doors; each staff member carries only one small key for one door; X3 tries to bribe a worker who shakes their head and points to a second person needed to open a double-lock safe.", "직원마다 열쇠를 하나씩만 갖고, 두 사람이 함께 열어야 하는 금고 앞에서 X3의 매수가 실패하는 장면"),
 ("s2", ["모아","하루"], "Two rows of filing cabinets with simple bank and phone icons; once Haru opens one bank drawer, a translucent glass wall rises in front of the other bank drawers while the phone row stays open; Moa explains.", "은행 서랍 하나를 열자 다른 은행 서랍 앞에 유리벽이 솟고 통신 서랍은 열린 채인 차이니스 월 장면"),
 ("s3", ["모아","시아"], "Four stations on a table: a name card covered by a mask stamp, a card with half the digits covered by tape, a card swapped for a token coin with a separate locked ledger, and a card dissolved into a pie chart; Moa and Sia sort them.", "가명·마스킹·토큰화·익명 네 가지 처리를 탁자 위 네 자리로 보여 주며 모아와 시아가 분류하는 장면"),
 ("s4", ["초파리","주판봇"], "A big wall of tiny phone-shaped tiles; the Fruit-fly researcher pours a pail of fingerprint stamps over them and almost instantly every tile is matched; Jupanbot holds a stopwatch showing a tiny sliver of time.", "전화기 모양 타일 1억 개에 지문 도장을 한꺼번에 찍어 순식간에 다 맞추는 초파리와 초시계를 든 주판봇"),
 ("s5", ["박사","모아"], "A 3D grid of glass boxes stacked like shelves; most boxes contain crowds of tiny people, but some boxes contain only one person glowing red; the Professor taps a lonely box while Moa reads a law book.", "유리 상자 선반 대부분엔 사람이 여럿인데 몇 상자엔 한 사람만 빨갛게 빛나고, 박사가 그 상자를 두드리며 모아가 법전을 읽는 장면"),
 ("duel", ["X3","주판봇","초파리","모아","박사"], "Debate stage: left team X3 and Jupanbot holding a fingerprint card sign; right team the Fruit-fly researcher and Moa holding a sign of many phone tiles; the Professor judges.", "대결 무대 — 지문 카드 팻말의 X3·주판봇과 전화 타일 팻말의 초파리·모아, 가운데 박사"),
],
"ch03": [
 ("s1", ["시아","박사"], "Three pedestals in a museum: a brain icon with a keyhole (something you know), a phone and a security key (something you have), a fingerprint and a face outline (something you are); Sia and the Professor walk past them.", "박물관 받침대 셋 — 아는 것(머리와 열쇠 구멍)·가진 것(휴대폰·보안키)·나 자체(지문·얼굴)를 시아와 박사가 둘러보는 장면"),
 ("s2", ["하루","주판봇"], "A phone and a big server each hold an identical clock and an identical small key; both print the same token card at the same moment; Haru watches a 30-second hourglass flip.", "휴대폰과 서버가 같은 시계·같은 열쇠로 같은 순간 같은 카드를 뽑고 하루가 30초 모래시계를 뒤집는 장면"),
 ("s3", ["모아"], "Moa carries a certificate scroll with a wax seal and a small key file box; one old heavy monopoly gate is replaced by several different modern gates side by side.", "모아가 도장 찍힌 인증서 두루마리와 열쇠 상자를 들고, 낡은 단일 대문이 여러 개의 새 문으로 바뀐 장면"),
 ("s4", ["시아","X1"], "Sia's phone emits a glowing signature that fits only the real castle door; a fake castle door built by X1 rejects the signature with a red cross; a side door labeled only with a question-mark key stands half open.", "시아의 휴대폰 서명이 진짜 성문에만 맞고 X1의 가짜 문에서는 튕겨 나가며, 옆쪽 ‘계정 복구’ 쪽문이 반쯤 열려 있는 장면"),
 ("s5", ["X1","하루"], "After a person passes the main gate, a guard gives them a cookie-shaped pass; X1 sneaks the cookie pass from their pocket and walks through an inner door; Haru holds a timer that shortens the pass life.", "로그인 뒤 받은 쿠키 모양 출입증을 X1이 몰래 빼 가고, 하루가 출입증 수명을 줄이는 타이머를 든 장면"),
 ("s6", ["초파리","박사"], "A mirror shows a perfect fake face mask made of pixels (deepfake) on one side, while a scanner robot checks for a real blinking eye and breath (liveness) on the other; a SIM card chip lies cracked on the table.", "거울 속 픽셀 가면(딥페이크)과 눈 깜박임을 확인하는 판별 장치, 탁자 위 깨진 유심 칩"),
 ("duel", ["주판봇","X1","시아","하루","박사"], "Debate stage: left team Jupanbot and X1 hold a giant fingerprint sign; right team Sia and Haru hold a sign of a passkey plus a recovery door; the Professor judges.", "대결 무대 — 큰 지문 팻말의 주판봇·X1과 패스키·복구 문 팻말의 시아·하루, 가운데 박사"),
],
"ch04": [
 ("s1", ["초파리","주판봇"], "A crowd of tiny people on a field; each yes/no question splits the crowd in half with a glowing line; after many splits only one person remains in a spotlight; Jupanbot counts the questions on the abacus.", "예/아니오 질문마다 군중이 반으로 갈리고 마지막에 한 사람만 조명 아래 남는 스무고개 장면"),
 ("s2", ["초파리","하루"], "Three nested transparent filters (city map pin, birth decade cake, job briefcase) over a pile of tiny figures; fewer figures pass each filter; Haru adjusts the filter dials.", "지도 핀·생일 케이크·서류 가방 필터를 지날 때마다 사람이 줄어드는 베이즈 걸러내기 장면"),
 ("s3", ["박사","X3"], "Information pieces scattered across distant islands (hospital, phone shop, mall, social cafe); bridges between islands are broken, keeping the pieces apart; X3 stands on a lonely raft unable to reach them.", "병원·통신사·쇼핑몰·SNS 섬에 흩어진 정보 조각과 끊어진 다리, 뗏목 위에서 닿지 못하는 X3"),
 ("s4", ["초파리","X3"], "A glowing robot reading many handwritten notes and drawing a person silhouette with a map pin and coins; X3 delivers bags of leaked puzzle pieces; strings connect accounts into one cluster.", "글 쪽지를 읽고 사람 윤곽을 그려 내는 AI와, 유출 조각 자루를 나르는 X3, 계정들이 실로 한 덩어리가 되는 장면"),
 ("s5", ["모아","X3"], "At a bank window, X3 presents a stitched-together fake person made of mismatched puzzle pieces with a pixel mask; Moa compares ID photo, face camera and data card side by side.", "은행 창구에서 X3가 조각을 이어 붙인 가짜 사람(합성 신원)을 내밀고 모아가 신분증·얼굴·정보를 대조하는 장면"),
 ("s6", ["하루","주판봇"], "A bank control room: Haru turns dials for clues (new device, foreign location, 3 a.m. moon) and a confidence gauge moves; Jupanbot rings a bell to request extra verification.", "새 기기·해외·새벽 단서 다이얼을 하루가 돌리자 확신 계기판이 움직이고 주판봇이 추가 확인 종을 울리는 장면"),
 ("duel", ["X3","주판봇","초파리","시아","박사"], "Debate stage: left team X3 and Jupanbot with an erased-name tag sign; right team the Fruit-fly researcher and Sia with a puzzle silhouette sign; the Professor judges.", "대결 무대 — 이름 지운 명찰 팻말의 X3·주판봇과 퍼즐 사람 팻말의 초파리·시아"),
],
"ch05": [
 ("s1", ["박사","주판봇"], "A jewelry display: one rare diamond among pebbles, next to a warehouse overflowing with diamonds; the Professor explains rare is not the same as running out; Jupanbot looks surprised.", "자갈 속 다이아몬드 하나와 다이아몬드가 넘쳐나는 창고를 대비하며 희소와 부족을 설명하는 박사"),
 ("s2", ["주판봇"], "Jupanbot stands on a square spiral path of floor tiles; some tiles glow purple (primes) forming faint diagonal streaks; a gigantic sack of glowing tiles reaches beyond the sky.", "소용돌이 타일 길에서 보라색으로 빛나는 소수 타일과 하늘 너머까지 쌓인 소수 자루를 보는 주판봇"),
 ("s3", ["박사","하루"], "The Professor draws a wavy staircase curve hugging a smooth curve on a whiteboard, with a vertical dashed line; Haru holds a sign of a padlock that stays locked, showing the hypothesis is about distribution not keys.", "칠판의 계단 곡선과 매끄러운 곡선, 세로 점선 — 하루가 잠긴 자물쇠를 들어 리만 가설이 열쇠와 무관함을 보이는 장면"),
 ("s4", ["주판봇","초파리"], "A quality check line: three prime crystals pass through three gates (big enough, random, no pattern); one crystal with a visible repeating pattern is rejected with a red light.", "소수 결정이 ‘크기·무작위·무늬 없음’ 세 문을 지나고 무늬 있는 결정만 빨간불로 걸러지는 장면"),
 ("s5", ["초파리","X2"], "Two small routers wake up yawning and both pick the same crystal from a nearly empty bowl; X2 holds a magnifying glass over two padlocks that share the same crystal, and both locks pop open.", "막 깨어난 공유기 둘이 거의 빈 그릇에서 같은 결정을 집고, X2가 같은 결정을 쓴 두 자물쇠를 한꺼번에 여는 장면"),
 ("s6", ["하루"], "Haru shows two parallel paths: people choosing the same easy password cards crowding one corner, and routers choosing the same prime crystals crowding another corner of a huge empty field.", "넓은 들판에서 사람들이 쉬운 비밀번호 카드로, 공유기들이 같은 소수 결정으로 한 구석에 몰리는 두 장면을 하루가 비교"),
 ("duel", ["주판봇","X2","박사","초파리"], "Debate stage: left team Jupanbot and X2 with a sign of a cracked padlock and a wavy curve; right team the Professor and the Fruit-fly researcher with a sign of a router and an empty bowl; a neutral gavel in the middle.", "대결 무대 — 리만 곡선·깨진 자물쇠 팻말의 주판봇·X2와 공유기·빈 그릇 팻말의 박사·초파리"),
],
"ch06": [
 ("s1", ["시아","초파리"], "A Roman-style scroll with letters shown as abstract rune shapes shifted on a wheel; a bar chart of rune frequencies overlays a bar chart of common frequencies; Sia slides the wheel until the bars match.", "룬 모양 글자 바퀴를 시아가 돌려 빈도 막대가 표준 막대와 겹치는 순간을 찾는 시저 암호 장면"),
 ("s2", ["박사","하루"], "An old rotor cipher machine on a desk; tiny soldiers repeat the same daily greeting card again and again, leaving a trail of identical cards that the Professor collects.", "낡은 회전식 암호 기계와 매일 같은 인사 카드를 반복해 남기는 병사들, 그 흔적을 모으는 박사"),
 ("s3", ["주판봇","X2"], "A pad of random pattern sheets; a factory machine accidentally prints the same sheet twice; X2 overlays two encrypted pages and the random pattern cancels out, revealing a faint ghost outline.", "공장이 같은 난수 패드를 두 번 찍고 X2가 두 암호문을 겹치자 무늬가 지워지는 베노나 장면"),
 ("s4", ["주판봇","하루"], "A tangle of strings connecting every pair of many people (huge web) versus a neat row of people each holding one open padlock and one private key; Jupanbot is buried under keys on the left side.", "모든 사람을 잇는 실타래(대칭키)와 각자 공개 자물쇠 하나·비밀 열쇠 하나만 든 깔끔한 줄(공개키), 왼쪽 열쇠 더미에 묻힌 주판봇"),
 ("s5", ["하루","시아"], "Haru and Sia each mix a secret paint (red, blue) into identical buckets of public yellow paint, swap buckets, and add their secret again, ending with the same brown; an eavesdropper silhouette outside sees only yellow.", "하루와 시아가 노란 공개 물감에 비밀 물감을 섞어 맞바꾼 뒤 같은 갈색을 만들고, 창밖 도청자는 노란색만 보는 디피·헬먼 장면"),
 ("s6", ["박사","모아"], "A giant padlock anyone can snap shut, but only a key made of two special crystals opens it; next to it a wax seal stamp that leaves a unique glowing mark checked by a public magnifier.", "누구나 잠글 수 있지만 두 결정으로 만든 열쇠로만 열리는 자물쇠(RSA)와, 공개 돋보기로 확인하는 빛나는 도장(전자서명)"),
 ("duel", ["주판봇","X2","하루","시아","박사"], "Debate stage: left team Jupanbot and X2 with a perfect-pad sign; right team Haru and Sia with a mountain of delivery boxes sign; the Professor judges.", "대결 무대 — 완벽한 패드 팻말의 주판봇·X2와 열쇠 배달 상자 산 팻말의 하루·시아"),
],
"ch07": [
 ("s1", ["X2","박사"], "A tall measuring pole with a line of climbing records; flags mark rising heights; far above, a cloud-high target flag remains unreached; X2 climbs with GPU-shaped boots while the Professor watches.", "기록 깃발이 꽂힌 높은 기둥, 구름 위 목표 깃발에는 아직 닿지 못하고 GPU 신발로 오르는 X2와 지켜보는 박사"),
 ("s2", ["하루"], "A field of scattered glowing dots on a square grid; Haru hops from dot to dot following an unpredictable path, leaving footprints; going backwards is impossible to trace.", "격자 위 흩어진 점을 하루가 예측할 수 없는 순서로 뛰어다니고, 되짚기 어려운 발자국만 남는 장면"),
 ("s3", ["초파리","주판봇"], "A perfect grid of dots; on the left two short straight arrows from the origin; on the right two long slanted arrows for the same grid; Jupanbot tries to find the nearest dot to a gold coin and gets lost on the slanted side.", "같은 점 격자 — 짧고 반듯한 기준 화살표(쉬움)와 길고 기운 화살표(어려움), 금화에 가까운 점을 찾다 헤매는 주판봇"),
 ("s4", ["박사","모아"], "A balance scale with three bowls (shield, small box, lightning bolt) that cannot all be full at once; Moa adds a small sand of noise to a stack of equations making them blurry.", "방패·작은 상자·번개 세 접시를 동시에 채울 수 없는 저울과, 방정식 더미에 작은 모래(오차)를 뿌리는 모아"),
 ("s5", ["초파리","박사"], "The Professor folds a parallelogram sheet into a donut shape (torus); next to it a quantum crystal resonates with a ringing periodic wave on a drum, but finds no rhythm on a grid-patterned drum.", "박사가 평행사변형을 접어 도넛을 만들고, 양자 결정이 주기 있는 북은 울리지만 격자 무늬 북에선 리듬을 못 찾는 장면"),
 ("duel", ["주판봇","X2","초파리","모아","박사"], "Debate stage: left team Jupanbot and X2 with a sign of an unbreakable grid lock; right team the Fruit-fly researcher and Moa with a sign of a spare backup lock; the Professor judges.", "대결 무대 — 절대 안 깨지는 격자 자물쇠 팻말과 예비 자물쇠 팻말"),
],
"ch08": [
 ("s1", ["시아","하루"], "Five ledger books chained together; each book has a fingerprint stamp copied onto the next; Sia changes one word in the middle book and all books after it glow red.", "사슬로 이어진 장부 다섯 권, 가운데 한 글자를 바꾸자 뒤 장부가 모두 빨갛게 빛나는 장면"),
 ("s2", ["박사","하루"], "A treasure chest with a lock that opens only to a personal wax-seal signature; a crowd checks the seal with a public magnifier; far away a quantum crystal machine eyes the seal.", "개인 도장으로만 열리는 보물상자와 공개 돋보기로 도장을 확인하는 사람들, 멀리서 도장을 노리는 양자 장치"),
 ("s3", ["X2","하루"], "A wallet tied with a handwritten paper note of a simple phrase; X2 flips through a thick dictionary and empties the wallet in seconds; most wallets on a shelf are already open and empty.", "쉬운 문장 쪽지가 묶인 지갑을 X2가 사전을 넘기며 순식간에 비우고, 선반의 지갑 대부분이 이미 비어 있는 장면"),
 ("s4", ["초파리","시아"], "Mailboxes: some closed with a hidden key inside, some with the key hanging outside after one use, one transparent mailbox showing its key from the start; the Fruit-fly researcher connects mailboxes with strings into clusters.", "열쇠가 숨은 우편함, 한 번 쓴 뒤 열쇠가 밖에 걸린 우편함, 처음부터 열쇠가 보이는 투명 우편함과 실로 묶어 군집화하는 초파리"),
 ("s5", ["모아"], "A long road with three gates ahead: a gate closing to old mailboxes, a frozen gate with ice, and a narrow secret recovery path with a glowing proof token; Moa holds a draft map with no date written.", "옛 우편함으로 가는 길을 막는 문, 얼음으로 얼린 문, 증명 토큰으로 지나는 좁은 복구 길 — 날짜 없는 초안 지도를 든 모아"),
 ("s6", ["박사","시아"], "A comparison display: a fingerprint card glued to a document labeled with a check icon (integrity) and a wax seal on a coin (ownership); the Professor crosses out a wrong arrow pointing from fingerprint to coin.", "기록에 붙은 지문 카드(무결성)와 동전에 찍힌 도장(소유)을 나란히 두고, 지문→동전 화살표에 박사가 X표를 긋는 장면"),
 ("duel", ["X2","주판봇","하루","초파리","박사"], "Debate stage: left team X2 and Jupanbot with a quantum pickaxe sign; right team Haru and the Fruit-fly researcher with a wax seal sign; the Professor judges.", "대결 무대 — 양자 곡괭이 팻말의 X2·주판봇과 도장 팻말의 하루·초파리"),
],
"ch09": [
 ("s1", ["모아","초파리"], "Split scene: on the left a company tower where one manager presses a single big button and all doors change at once; on the right a busy market square where many stall owners must all nod together before a sign can change.", "왼쪽은 관리자가 버튼 하나로 모든 문을 바꾸는 회사 탑, 오른쪽은 상인 모두가 고개를 끄덕여야 간판을 바꾸는 시장"),
 ("s2", ["박사","주판봇"], "A toll booth for checking parcels becomes nearly free with a glowing scanner, but then a new heavy parcel arrives and the queue grows again; Jupanbot counts coins.", "빛나는 검사기로 거의 공짜가 된 검사 창구에 무거운 새 소포가 오자 다시 줄이 길어지는 장면"),
 ("s3", ["모아","X3"], "A one-of-a-kind key welded to a single treasure chest; a bank clerk can reprint a lost card, but no one can reprint the welded key; X3 eyes chests whose owners are absent.", "한 상자에만 맞게 용접된 열쇠와 분실 카드를 다시 찍어 주는 은행 창구, 주인 없는 상자를 노리는 X3"),
 ("s4", ["주판봇","하루"], "A delivery truck (block) packed with small envelopes versus the same truck holding only a few huge envelopes; Haru measures envelope size, Jupanbot calculates more fees.", "작은 봉투로 꽉 찬 트럭과 큰 봉투 몇 개뿐인 같은 트럭, 봉투 크기를 재는 하루와 수수료를 계산하는 주판봇"),
 ("s5", ["초파리","모아"], "Two clocks race on a wall: one slow sand clock for agreement plus a long road for migration, and one approaching storm cloud with a quantum crystal; a red overlap band forms where the road extends past the storm.", "합의 모래시계와 긴 전환 길, 다가오는 양자 폭풍 구름 — 길이 폭풍을 지나치는 구간에 빨간 띠가 생기는 장면"),
 ("s6", ["모아","X3"], "A five-floor building: a solid glowing vault on the top floor, then wallet room, multi-signature desk with several clerks, exchange counter, and a bank door at the bottom; X3 swaps the screen several clerks are looking at.", "5층 건물 — 꼭대기 단단한 금고 아래 지갑방·다중서명 책상·거래소·은행 문, 여러 직원이 보는 화면을 X3가 바꿔치기하는 장면"),
 ("duel", ["주판봇","X3","모아","초파리","박사"], "Debate stage: left team Jupanbot and X3 with a sign of a strong vault; right team Moa and the Fruit-fly researcher with a sign of an open lower door; the Professor judges.", "대결 무대 — 단단한 금고 팻말과 열린 아래층 문 팻말"),
],
"ch10": [
 ("s1", ["박사","초파리"], "A quantum crystal emits wave ripples that make a drum with a regular rhythm reveal its beat pattern (Shor), while a separate search through a giant haystack only goes a bit faster with a dowsing rod (Grover).", "양자 결정의 물결이 주기 있는 북의 박자를 드러내고(쇼어), 거대한 건초 더미 찾기는 조금만 빨라지는(그로버) 대비"),
 ("s2", ["초파리","주판봇"], "A descending staircase of stacked qubit crystals over the years from a huge tower to a smaller tower; a separate rising staircase of real machines climbs up; the two stairs approach each other.", "해마다 작아지는 필요 큐비트 탑 계단과 점점 커지는 실제 장비 계단이 서로 다가가는 장면"),
 ("s3", ["X2","하루"], "X2 collects sealed letters into a big storage warehouse labeled with a calendar of the future; Haru rushes to replace the envelope locks today.", "X2가 봉인된 편지를 미래 달력이 붙은 창고에 쌓고, 하루가 오늘 봉투 자물쇠를 바꾸러 달려가는 장면"),
 ("s4", ["주판봇"], "Jupanbot holds a big balance scale: on one side an hourglass (how long secrets last) plus a gear (migration time), on the other a cloud with a question mark (when quantum arrives); the heavy side tips.", "주판봇의 저울 — 한쪽엔 모래시계(비밀 유지)와 톱니(전환 기간), 다른 쪽엔 물음표 구름(양자 도래)"),
 ("s5", ["모아","시아"], "A two-lane road: the key-exchange lane already being paved with new tiles, the signature lane with many heavy certificate boxes waiting to be moved; Moa marks two finish flags at different distances.", "이미 새 타일을 깔고 있는 키 교환 차선과 무거운 인증서 상자가 쌓인 서명 차선, 거리가 다른 두 결승 깃발"),
 ("duel", ["주판봇","X2","초파리","하루","박사"], "Debate stage: left team Jupanbot and X2 with a sleeping hammock sign; right team the Fruit-fly researcher and Haru with a sign of a falling staircase; the Professor judges.", "대결 무대 — 해먹 팻말(기다리자)과 내려오는 계단 팻말"),
],
"ch11": [
 ("s1", ["박사","주판봇"], "A robot assistant carries an old hand-drawn machine blueprint and rebuilds it onto racks of graphics cards; the machine runs faster but the curve on the wall only shifts down, keeping its shape.", "로봇 조수가 옛 설계도를 GPU 선반에 옮겨 더 빨리 돌리지만 벽의 곡선은 모양 그대로 아래로만 이동하는 장면"),
 ("s2", ["초파리","박사"], "A robot explorer finds a hidden mirror symmetry in a crystal labeled with a candidate ribbon, cutting it in half; nearby the official standard crystals behind glass stay intact; a giant galaxy-sized machine sketch hangs on the wall.", "로봇 탐험가가 후보 리본이 달린 결정에서 숨은 대칭을 찾아 반으로 줄이고, 유리 속 표준 결정은 멀쩡하며 벽엔 은하만 한 기계 스케치"),
 ("s3", ["하루","박사"], "A tall stack of proof pages feeds into a checking machine that stamps every line with a green check; Haru reads the top title card to see if the question is the right one.", "높은 증명 더미가 검증 기계를 지나며 줄마다 초록 체크를 받고, 하루가 맨 위 질문 카드가 맞는지 읽는 장면"),
 ("s4", ["주판봇"], "A transparent amber floor at mid height in a tall room; small attack balloons float below the floor (reachable) and others float far above near the ceiling; Jupanbot measures heights.", "방 가운데 높이의 반투명 주황 바닥(실용 한계면), 아래에 뜬 풍선과 천장 근처 풍선의 높이를 재는 주판봇"),
 ("s5", ["시아","박사"], "A rumor bubble spreads through a chain of people copying each other; Sia stops the chain with four checkpoint gates (paper, replication arrows, judges, government building).", "서로 따라 하며 번지는 소문 말풍선을 시아가 네 개의 검문소(논문·재현·검토단·기관)로 막는 장면"),
 ("s6", ["하루","초파리"], "A human points a direction on a map and holds a checklist, while a robot generates many idea balloons and tests them in small experiment jars; they work side by side.", "사람은 지도에서 방향을 가리키고 체크리스트를 들며, 로봇은 아이디어 풍선을 만들어 작은 실험 병에 시험하는 협업 장면"),
 ("duel", ["X1","주판봇","하루","초파리","박사"], "Debate stage: left team X1 and Jupanbot with a broken-lock headline sign; right team Haru and the Fruit-fly researcher with a sign of balloons above an amber floor; the Professor judges.", "대결 무대 — 깨진 자물쇠 헤드라인 팻말과 한계면 위 풍선 팻말"),
],
"ch12": [
 ("s1", ["모아","박사"], "Three thick binders on a shelf (two with grid covers, one with a tree-like hash cover); a calendar with two stamps: a yellow caution stamp and a red stop stamp further in the future.", "책장 위 표준 바인더 셋(격자 표지 둘, 나무 표지 하나)과 노란 주의 도장·더 먼 날의 빨간 금지 도장이 찍힌 달력"),
 ("s2", ["모아","시아"], "A government building issues two scrolls with different finish lines for two lanes; vendors line up at a procurement gate where only boxes with new lock icons pass.", "정부 건물이 두 차선에 다른 결승선을 적은 두루마리를 내고, 조달 문에서는 새 자물쇠 상자만 통과하는 장면"),
 ("s3", ["모아","초파리"], "A huge wall calendar with five horizontal lanes of colored pins spread across years; Moa pins a bright flag on a single focal date; many people look at the same flag and start moving together.", "다섯 줄 색 핀이 꽂힌 큰 달력에 모아가 깃발 하나를 꽂자 사람들이 같은 날짜를 보고 함께 움직이기 시작하는 장면"),
 ("s4", ["시아"], "Sia opens a laptop; a friendly shield with two interlocking padlocks (old and new) appears over a website connection line; a delivery robot quietly installs an update.", "시아의 노트북 연결선 위에 옛 자물쇠와 새 자물쇠가 맞물린 방패가 뜨고, 업데이트 배달 로봇이 조용히 설치하는 장면"),
 ("s5", ["모아","하루"], "Four new crystal locks with Korean-traditional pattern accents (no text) presented on a cushion; a test track where they are tried in small pilot buildings.", "전통 문양이 들어간 새 결정 자물쇠 네 개와 작은 시범 건물에서 시험하는 트랙"),
 ("s6", ["초파리","주판봇"], "A building with modular lock slots: technicians swap a lock module without tearing down the wall; a robot with a scanner walks through code shelves marking old locks with sticky dots.", "벽을 허물지 않고 자물쇠 모듈만 갈아 끼우는 건물과, 코드 책장을 훑으며 옛 자물쇠에 스티커를 붙이는 로봇"),
 ("duel", ["주판봇","X1","모아","시아","박사"], "Debate stage: left team Jupanbot and X1 with a far-away beach chair sign; right team Moa and Sia with a sign of a near calendar flag; the Professor judges.", "대결 무대 — 먼 해변 의자 팻말(여유)과 가까운 달력 깃발 팻말"),
],
"ch13": [
 ("s1", ["주판봇","X1"], "Jupanbot balances a giant receipt on a scale: one side a bag of gold times a chance dial, the other side handcuffs times a small chance dial plus a tool kit; X1 watches the needle.", "거대한 계산서 저울 — 금 자루×성공 다이얼과 수갑×검거 다이얼+도구 상자, 바늘을 지켜보는 X1"),
 ("s2", ["박사","모아"], "Four toll gates on a road for a thief: a search telescope, an information file, a tool box, a partner handshake; each gate shows a guard raising the price.", "도둑이 지나는 네 요금소 — 망원경(탐색)·서류(정보)·도구 상자(기술)·악수(협업), 요금을 올리는 경비"),
 ("s3", ["X1","초파리"], "X1 at a printing press that prints thousands of different personalized letters, each with a different face sticker; on the side an old clumsy letter pile is thrown away.", "X1이 얼굴 스티커가 다른 맞춤 편지를 수천 장 찍어 내고, 옆에 어설픈 옛 편지 더미가 버려지는 장면"),
 ("s4", ["X3"], "A shadowy marketplace with stalls selling toolboxes, puzzle-piece bags and laundering washing machines; X3 shops with a basket; all sellers are faceless silhouettes.", "도구 상자·퍼즐 조각 자루·세탁기를 파는 그림자 시장에서 장바구니를 든 X3"),
 ("s5", ["시아","모아"], "A huge pile of coins split into labeled-by-icon bins (investment chart, elderly cane, rescue buoy), with an empty bin shaped like a broken lock; Sia notes that only reported coins are counted.", "투자 그래프·지팡이·구명 튜브 아이콘 통에 나뉜 동전 더미와 비어 있는 ‘깨진 자물쇠’ 통, 신고된 것만 센다고 적는 시아"),
 ("s6", ["주판봇","하루"], "Three paths to a treasure: a mountain path with a towering cost wall, a medium path, and a short path through a smiling fake phone; Haru installs a stop sign with a call-back phone on the short path.", "보물로 가는 세 길 — 비용 벽이 높은 산길, 중간 길, 가짜 전화가 있는 짧은 길에 하루가 ‘끊고 다시 걸기’ 표지판을 세우는 장면"),
 ("duel", ["주판봇","X2","모아","시아","박사"], "Debate stage: left team Jupanbot and X2 with a giant handcuff sign; right team Moa and Sia with a sign of a searchlight and a phone; the Professor judges.", "대결 무대 — 큰 수갑 팻말(처벌)과 탐조등·전화 팻말(검거·확인)"),
],
"ch14": [
 ("s1", ["박사","하루"], "A three-floor house cut-away; a small crack on the top floor lets water leak down to the middle floor doors and then floods the ground floor shop; Haru follows the drip with a bucket.", "3층 집 단면 — 위층 틈새의 물이 가운데 문을 지나 아래층 가게까지 번지고, 하루가 양동이로 따라가는 장면"),
 ("s2", ["하루"], "A circular loop of seven stepping stones with icons (paper, newspaper, scared face, falling arrow, fishing hook, broken piggy bank, gavel); a wave grows bigger with each lap; Haru places three dam gates on the loop.", "논문·신문·겁먹은 얼굴·하락 화살표·낚싯바늘·깨진 저금통·의사봉 일곱 돌 고리에 커지는 물결, 하루가 세 군데 수문을 세우는 장면"),
 ("s3", ["초파리","박사"], "A short scary story spreads as fast flying paper birds, while a long careful explanation is a slow walking scroll; the Professor shrinks the scroll into one small card with one number and one link icon.", "짧고 무서운 이야기는 종이새처럼 빨리 날고 긴 설명 두루마리는 느리게 걸으며, 박사가 그것을 숫자 하나와 링크 하나 카드로 줄이는 장면"),
 ("s4", ["시아","박사"], "A price line on a chart drops on a certain day, but several other event flags (weather cloud, gavel, chip) are planted on the same day; Sia asks what else happened.", "가격선이 떨어진 날 같은 자리에 날씨·의사봉·칩 깃발이 함께 꽂혀 있고, 시아가 ‘그날 다른 일은?’을 묻는 장면"),
 ("s5", ["주판봇","모아"], "A dashboard with three panels of gauges (purple, red, amber); three road signs ahead point to an orderly road, a sudden steep road, and a slow muddy road; Jupanbot turns one gauge.", "보라·빨강·주황 세 계기판과 앞의 세 갈래 길(질서·급경사·진흙), 계기를 돌리는 주판봇"),
 ("s6", ["시아","모아","박사"], "Three people each guard one floor of a house: Sia at the middle doors with a passkey, Moa at the office with an inventory list, the Professor at the town square with a calendar board.", "집 세 층을 각자 지키는 장면 — 가운데 문의 시아(패스키), 사무실의 모아(인벤토리), 광장의 박사(달력판)"),
 ("duel", ["X1","주판봇","박사","하루"], "Debate stage: left team X1 and Jupanbot with a panic-running sign; right team the Professor and Haru with a calm checklist sign; a neutral gavel in the middle.", "대결 무대 — 허둥지둥 달리는 팻말과 차분한 체크리스트 팻말"),
],
"ch15": [
 ("s1", ["모아","박사"], "A museum shelf of padlocks from different eras: plain ledger, salted lock, two-crystal lock, curve lock, slow-gear lock, grid lock, and an empty pedestal with a question mark spotlight.", "시대별 자물쇠 진열장 — 평문 장부부터 격자 자물쇠까지, 마지막 받침대엔 물음표 조명"),
 ("s2", ["주판봇","X1"], "An untouched strong lock sits on a door while X1 receives keys handed over through a mail slot by tricked people; Jupanbot points out the open hand, not the lock.", "튼튼한 자물쇠는 그대로인데 속은 사람들이 우편 투입구로 열쇠를 건네고, 주판봇이 자물쇠가 아니라 손을 가리키는 장면"),
 ("s3", ["초파리","박사"], "Four tool cards on a table: a 3D coordinate cube, a toll gate with coins, a balance that adjusts slowly with weights, a donut and a loop; the Professor arranges them.", "탁자 위 네 도구 카드 — 좌표 상자·요금소와 동전·추를 조금씩 올리는 저울·도넛과 고리"),
 ("s4", ["시아","모아","박사"], "A street scene: Sia hangs up a suspicious call and redials, Moa writes an inventory list at an office window, the Professor posts a public calendar on the town board.", "거리 장면 — 수상한 전화를 끊고 다시 거는 시아, 사무실 창가에서 목록을 쓰는 모아, 광장 게시판에 달력을 붙이는 박사"),
 ("s5", ["하루"], "Haru ticks boxes on a big clipboard with ten rows of icons (long key, single key, vault, passkey, mail, curtain, router, phone, family, newspaper); one box glows as just checked.", "하루가 열 줄 아이콘 체크리스트(긴 열쇠·금고·패스키·공유기·가족 등)에 하나를 막 체크하는 장면"),
 ("s6", ["박사","하루","시아","모아","주판봇","초파리"], "The whole lab team stands at a window watching a dawn horizon with several question-mark balloons floating; a gauge board on the wall will be updated over time.", "연구실 식구 모두가 창가에서 물음표 풍선이 뜬 새벽 지평선을 바라보고, 벽엔 계속 갱신할 계기판"),
 ("duel", ["주판봇","X1","초파리","하루","박사"], "Debate stage: left team Jupanbot and X1 with a sign of one new lock and a finish line; right team the Fruit-fly researcher and Haru with a sign of a swappable lock and a key in a hand; the Professor judges.", "대결 무대 — 새 자물쇠·결승선 팻말과 갈아 끼우는 자물쇠·손에 쥔 열쇠 팻말"),
],
}

def cover_prompt(slug, base):
    return f"Website top cover illustration, wide 16:9. {STYLE} {base} Keep the same pixel style and character designs as the reference images. {TAIL}"

jobs, alts = [], {}
cast = ["박사","하루","시아","모아","주판봇","초파리","X1","X2","X3"]
jobs.append({"key": "ref_cast_sheet", "size": "1536x1024", "refs": ["refs/lineup.png", "refs/style_cover.png"] + [f"refs/{C[n][0]}_face.png" for n in ["X1","X2","X3"]],
  "prompt": f"Character reference sheet, wide 16:9. {STYLE} Nine full-body characters standing in a single row, evenly spaced, front view, neutral friendly poses, on a plain white background. {who_line(cast)} Match the first reference image for the six lab members and the face references for X1, X2, X3. {TAIL}",
  "page": "(설정 시트)", "part": "캐릭터 설정 시트", "alt": "연구실 식구 여섯과 X1~X3 실루엣의 전신 설정 시트"})
jobs.append({"key": "cover_index", "size": "1536x1024", "refs": ["out:ref_cast_sheet", "refs/style_cover.png"],
  "prompt": cover_prompt("index", "Layout: a bright pixel-art lab with a giant ornate door in the center secured by a big padlock; the whole lab team stands in front of the door; the Professor holds a large key, Haru holds a magnifying glass, Sia and Moa hold a map and a calendar, Jupanbot carries an abacus, the Fruit-fly researcher holds a notebook; outside a window three faceless dark silhouettes (X1 with a pink-bow ponytail, X2 with a beret and round glasses, X3 with cat ears) peek in. " + who_line(["박사","하루","시아","모아","주판봇","초파리"])),
  "page": "index.html", "part": "시리즈 표지", "alt": "큰 자물쇠가 걸린 문 앞에 선 연구실 식구들과 창밖에서 엿보는 X1~X3 실루엣"})
jobs.append({"key": "cover_practice", "size": "1536x1024", "refs": ["out:ref_cast_sheet", "out:cover_index"],
  "prompt": cover_prompt("practice", "Layout: a training ground with three stages marked by green, blue and purple flags (beginner, intermediate, advanced); Haru, Sia and Moa guide visitors through calculator booths, a sorting table and a blueprint desk. " + who_line(["하루","시아","모아"])),
  "page": "practice/index.html", "part": "실전 연습장 표지", "alt": "입문·중급·심화 세 깃발이 꽂힌 연습장에서 하루·시아·모아가 안내하는 장면"})
alts["cover_index"] = jobs[1]["alt"]; alts["cover_practice"] = jobs[2]["alt"]

for f in sorted(glob.glob("/home/claude/lock_and_key_lab/content/ch*.md")):
    slug = os.path.basename(f)[:-3]
    head = open(f, encoding="utf-8").read().split("\n---\n")[0]
    meta = dict(l.split(":", 1) for l in head.split("\n") if ":" in l)
    base = meta["prompt"].strip()
    base = re.sub(r"^16-bit RPG pixel art, bright white daylight[^.]*\.\s*", "", base)
    base = re.sub(r"Clean white background, crisp pixels, no text\.?", "", base).strip()
    jobs.append({"key": f"cover_{slug}", "size": "1536x1024", "refs": ["out:ref_cast_sheet", "out:cover_index"],
                 "prompt": cover_prompt(slug, base), "page": f"{slug}.html", "part": f"{meta['no'].strip()} 표지", "alt": meta["alt"].strip()})
    alts[f"cover_{slug}"] = meta["alt"].strip()
    for key, names, scene, ko in S[slug]:
        k = f"{slug}_{key}"
        jobs.append({"key": k, "size": "1536x1024", "refs": refs_for(names, [f"out:cover_{slug}"]),
                     "prompt": f"Illustration, wide 16:9. {STYLE} Layout: {scene} {who_line(names)} The scene should explain the idea visually without any writing; use simple icons instead of text. Keep the same pixel style and character designs as the reference images. {TAIL}",
                     "page": f"{slug}.html", "part": f"{meta['no'].strip()} {'대결' if key=='duel' else '단계 ' + key[1:]}", "alt": ko})
        alts[k] = ko

with open("jobs.jsonl", "w", encoding="utf-8") as w:
    for j in jobs:
        w.write(json.dumps(j, ensure_ascii=False) + "\n")
json.dump(alts, open("/home/claude/lock_and_key_lab/data/images.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(jobs), "jobs")

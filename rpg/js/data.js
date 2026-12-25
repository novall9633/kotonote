/* 자료: 동료 다섯, 고개 열둘, 장비, 할 일, 이야기 */
(function () {
  "use strict";
  var CLASSES = {
    musa: { name: "무사", role: "앞에서 세게 베요", mul: 1, every: .9, skill: { name: "내려찍기", cd: 8, text: "가장 앞의 적을 크게 베요" } },
    gungsu: { name: "궁수", role: "빠르게 쏴요", mul: .85, every: .62, skill: { name: "화살비", cd: 12, text: "적 모두에게 화살이 쏟아져요" } },
    dosa: { name: "도사", role: "적 모두를 태워요", mul: .75, every: 1.5, all: true, skill: { name: "벼락", cd: 14, text: "가장 센 적을 치고 잠깐 멈춰 세워요" } },
    uiwon: { name: "의원", role: "때리면서 우리 편을 고쳐요", mul: .6, every: 1.3, heal: .022, skill: { name: "약 달이기", cd: 16, text: "체력을 채우고 적에게 독을 뿌려요" } },
    gwangdae: { name: "광대", role: "엽전을 더 벌어 와요", mul: .8, every: .8, gold: .25, skill: { name: "탈춤", cd: 20, text: "8초 동안 모두 빨라지고 엽전이 두 배예요" } }
  };
  var ORDER = ["musa", "gungsu", "dosa", "uiwon", "gwangdae"];
  // 길에서 만났을 때 하는 말
  var MEET = { musa: "호랑이고개까지 간다고? 칼 한 자루쯤은 있어야지. 같이 가세.", gungsu: "활은 있는데 겨눌 데가 없네. 나도 데려가 줘.", dosa: "허허, 자네 얼굴에 떡이 보이는구먼. 같이 가 줌세.", uiwon: "무릎이 다 까졌잖아요. 이리 와 봐요. …그냥 제가 따라갈게요.", gwangdae: "잔칫집에 간다고? 잔치에 광대가 빠지면 쓰나!" };
  var FOES = {
    egg: { name: "달걀귀신", hp: .8, atk: .8 }, broom: { name: "빗자루 도깨비", hp: .7, atk: 1 }, boar: { name: "멧돼지", hp: 1.3, atk: 1.1 }, jangseung: { name: "성난 장승", hp: 1.7, atk: .9 }, drowned: { name: "물귀신", hp: 1, atk: 1.1 },
    wolf: { name: "늑대", hp: .9, atk: 1.2 }, reaper: { name: "저승사자", hp: 1.2, atk: 1.2 }, iron: { name: "불가사리", hp: 2, atk: 1 }, dark: { name: "어둑시니", hp: 1.4, atk: 1.2 }, imugi: { name: "이무기", hp: 1.6, atk: 1.3 }, chief: { name: "도깨비 대장", hp: 1.6, atk: 1.2 }, gumiho: { name: "구미호", hp: 1.6, atk: 1.3 }, tiger: { name: "호랑이", hp: 1.8, atk: 1.4 }
  };
  // in: 고개에 들어설 때, out: 우두머리를 이겼을 때. [말하는 이, 말]. me = 지금 앞장선 동료
  var PASSES = [
    { name: "들머리고개", foes: ["egg"], boss: "egg", title: "왕달걀귀신", in: [["할머니", "산 너머 잔칫집에 이 떡 좀 가져다주련? 고개가 열두 개라 멀긴 하다만."], ["me", "걱정 마세요. 금방 다녀올게요!"]], out: [["왕달걀귀신", "나는 얼굴이 없어서 떡 냄새만 맡는데…"], ["me", "하나 줄게. 입은 어디야?"]] },
    { name: "서낭고개", foes: ["egg", "broom"], boss: "broom", title: "왕빗자루", in: [["me", "버려진 빗자루가 혼자 마당을 쓸고 있네."], ["왕빗자루", "이 고개는 내가 쓸었다. 지나가려면 떡을 내라!"]], out: [["왕빗자루", "졌다. 길은 깨끗이 쓸어 둘게."]] },
    { name: "대숲고개", foes: ["broom", "boar"], boss: "boar", title: "외뿔 멧돼지", in: [["me", "대나무 사이로 뭔가 킁킁거려."]], out: [["외뿔 멧돼지", "꿀꿀. 떡이 아니라 도토리를 찾던 건데."], ["me", "그걸 왜 이제 말해!"]] },
    { name: "도깨비고개", foes: ["broom", "wolf"], boss: "chief", title: "도깨비 대장", in: [["도깨비 대장", "씨름 한 판 하자! 내가 이기면 떡은 다 내 거다."]], out: [["도깨비 대장", "오른쪽 다리가 약한 걸 어떻게 알았지?"], ["me", "옛날얘기에 다 나와."]] },
    { name: "물레방아고개", foes: ["drowned", "wolf"], boss: "drowned", title: "우물 각시", in: [["우물 각시", "물이 차다… 누가 좀 꺼내 다오…"]], out: [["우물 각시", "마른 땅을 밟아 본 게 백 년 만이야. 고마워."]] },
    { name: "안개고개", foes: ["dark", "drowned"], boss: "dark", title: "큰 어둑시니", in: [["me", "올려다볼수록 커지는 게 어둑시니랬어. 내려다봐!"]], out: [["큰 어둑시니", "그렇게 내려다보면… 작아지잖아…"]] },
    { name: "단풍고개", foes: ["jangseung", "boar"], boss: "jangseung", title: "천하대장군", in: [["천하대장군", "나는 마을을 지키는 장승이다. 수상한 보따리는 못 지나간다."]], out: [["천하대장군", "잔칫집 떡이었어? 진작 말하지. 지나가라."]] },
    { name: "여우고개", foes: ["wolf", "jangseung"], boss: "gumiho", title: "구미호", in: [["구미호", "길을 잃으셨나요? 저희 집에서 쉬어 가세요."], ["me", "꼬리 보여."]], out: [["구미호", "아홉 개를 다 숨기기가 얼마나 힘든데…"]] },
    { name: "저승고개", foes: ["reaper", "dark"], boss: "reaper", title: "저승 차사", in: [["저승 차사", "명부에 이름이 있군. 아, 이건 다른 마을이네."]], out: [["저승 차사", "못 본 걸로 하지. 대신 떡은 하나 두고 가."]] },
    { name: "용못고개", foes: ["drowned", "reaper"], boss: "imugi", title: "이무기", in: [["이무기", "천 년에 하루가 모자라 용이 못 됐다. 건드리지 마라."]], out: [["이무기", "방금 하루가 지났어! 나 이제 용이야!"]] },
    { name: "눈고개", foes: ["iron", "wolf"], boss: "iron", title: "쇠 먹는 불가사리", in: [["me", "눈밭에 쇠 부스러기가 떨어져 있어."]], out: [["쇠 먹는 불가사리", "네 칼은 맛이 없어. 그냥 가."]] },
    { name: "호랑이고개", foes: ["iron", "dark", "wolf"], boss: "tiger", title: "호랑이", in: [["호랑이", "떡 하나 주면 안 잡아먹지!"], ["me", "여기까지 와서 줄 순 없어."]], out: [["호랑이", "사실 나도 잔치에 초대받았는데… 길을 몰라서."], ["me", "같이 가자. 떡은 넉넉해."]] }
  ];
  var JOIN = { 1: 0, 2: 1, 4: 2, 6: 3 };              // 몇 번째 고개를 넘으면 남은 동료 가운데 몇 번째가 오는지
  var SLOTS = {
    weapon: { name: "무기", icon: "sword", atk: 1, hp: 0, names: ["나무칼", "환도", "은장도", "사인검", "용천검"] },
    hat: { name: "모자", icon: "gat", atk: 0, hp: .6, names: ["짚모자", "패랭이", "갓", "정자관", "금관"] },
    robe: { name: "옷", icon: "robe", atk: 0, hp: 1, names: ["삼베옷", "무명옷", "비단 도포", "철릭", "곤룡포"] },
    shoes: { name: "신", icon: "shoe", atk: .35, hp: .35, names: ["짚신", "나막신", "가죽신", "꽃신", "구름신"] },
    charm: { name: "노리개", icon: "charm", atk: .6, hp: 0, names: ["조약돌", "나무 구슬", "옥가락지", "범 발톱", "여의주"] }
  };
  var GRADES = [{ name: "흔한", mul: 1 }, { name: "좋은", mul: 1.3 }, { name: "귀한", mul: 1.75 }, { name: "신비한", mul: 2.4 }, { name: "전설의", mul: 3.4 }];
  var SUBS = { crit: { name: "치명타", max: 6 }, critd: { name: "치명 피해", max: 30 }, gold: { name: "엽전", max: 18 }, skill: { name: "기술 피해", max: 24 }, boss: { name: "우두머리 피해", max: 24 } };
  var TRAIN = {
    atk: { name: "힘 기르기", icon: "power", unit: 5, text: "공격", cost: 12, grow: 1.038 }, hp: { name: "몸 다지기", icon: "tonic", unit: 5, text: "체력", cost: 10, grow: 1.0365 },
    crit: { name: "눈썰미", icon: "wide", unit: .5, text: "치명타 확률", cost: 60, grow: 1.07, max: 60 }, critd: { name: "기합", icon: "drum", unit: 4, text: "치명 피해", cost: 80, grow: 1.053 }, gold: { name: "장사 수완", icon: "pouch", unit: 2, text: "버는 엽전", cost: 50, grow: 1.058 }
  };
  // 병풍 한 폭을 다 채우면 늘 붙는 보너스(%)
  var FOLDS = [
    { name: "매화와 달걀", k: "gold", v: 10 }, { name: "마당 쓰는 빗자루", k: "hp", v: 10 }, { name: "대숲 멧돼지", k: "atk", v: 10 }, { name: "도깨비 씨름꾼", k: "critd", v: 20 }, { name: "연못의 각시", k: "hp", v: 15 }, { name: "안개 속 어둑시니", k: "skill", v: 15 },
    { name: "단풍과 장승", k: "gold", v: 15 }, { name: "달 아래 구미호", k: "crit", v: 3 }, { name: "저승 가는 길", k: "boss", v: 15 }, { name: "물 위의 이무기", k: "skill", v: 20 }, { name: "눈밭의 불가사리", k: "hp", v: 20 }, { name: "까치와 호랑이", k: "atk", v: 25 }
  ], BONUS = { atk: "공격", hp: "체력", gold: "버는 엽전", crit: "치명타 확률", critd: "치명 피해", skill: "기술 피해", boss: "우두머리 피해" }, INK_COST = 10;
  // 우두머리 기술. 예고가 끝나기 전에 두드려 막는다
  var MOVES = { egg: "데굴데굴 구르기", broom: "싹싹 쓸어내기", boar: "들이받기", chief: "안다리 걸기", drowned: "발목 잡기", dark: "커지기", jangseung: "버티고 서기", gumiho: "홀리기", reaper: "명부 펼치기", imugi: "물 뿜기", iron: "쇠 먹기", tiger: "떡 하나 주면!" };
  // 도감: 많이 물리칠수록 한 줄씩 열린다. 한 단계마다 공격 +2%
  var BOOK = {
    egg: ["얼굴이 없어서 거울을 안 본대요.", "삶은 척하면 무서워서 도망가요.", "사실은 눈이 있어요. 웃을 때만 보여요."], broom: ["오래 쓴 빗자루에 사람 손때가 묻으면 도깨비가 돼요.", "밤새 춤추고 아침이면 헛간에 돌아가 있어요.", "먼지가 많은 집을 가장 좋아해요."], boar: ["도토리 냄새는 산 하나 너머에서도 맡아요.", "앞만 보고 달려서 옆으로 비키면 돼요.", "새끼 때는 등에 줄무늬가 있어요."],
    jangseung: ["마을 어귀에서 나쁜 것을 막는 게 일이에요.", "밤에는 옆 마을 장승과 이야기해요.", "웃는 얼굴로 깎아 달라고 했는데 이렇게 됐대요."], drowned: ["물 밖으로 나오면 추위를 많이 타요.", "머리 말리는 데 사흘이 걸려요.", "마른 수건을 건네면 조용히 사라져요."], wolf: ["달이 밝으면 목이 간지러워요.", "혼자 다니는 척하지만 늘 셋이에요.", "떡보다 고기를 좋아하지만 주면 먹어요."],
    reaper: ["명부 글씨를 자기도 못 읽을 때가 있어요.", "갓이 비뚤어지면 하루 종일 신경 써요.", "쉬는 날에는 잔칫집에 몰래 가요."], iron: ["바늘을 먹다가 솥까지 먹게 됐어요.", "나쁜 꿈도 먹어 준대요.", "녹슨 쇠는 배탈이 나서 안 먹어요."], dark: ["올려다보면 커지고 내려다보면 작아져요.", "불을 켜면 자기도 깜짝 놀라요.", "가장 작을 때는 밤톨만 해요."],
    imugi: ["천 년을 기다렸는데 하루를 잘못 셌어요.", "용이 되면 하고 싶은 일이 백 가지예요.", "비 오는 날에는 기분이 좋아요."], chief: ["메밀묵이라면 자다가도 일어나요.", "씨름은 왼쪽 다리를 걸면 이겨요.", "빌려 간 돈을 갚은 걸 잊고 날마다 갚아요."], gumiho: ["꼬리 아홉 개를 빗는 데 반나절이 걸려요.", "사람 말은 잘하는데 웃음소리는 못 고쳐요.", "사실 채소를 더 좋아해요."], tiger: ["곶감이 세상에서 가장 무서워요.", "담배 끊은 지 백 년이 넘었대요.", "까치하고는 오래된 친구예요."]
  }, BOOK_AT = [10, 100, 1000, 5000], BOOK_BOSS = [1, 5, 20, 60];
  // 길벗. w = 만날 확률, v = 한 단계마다 붙는 보너스(%)
  var PETS = {
    kkachi: { name: "까치", w: 22, k: "sack", v: 3, fly: true, text: "좋은 소식과 보따리를 물어 와요" }, toad: { name: "두꺼비", w: 22, k: "gold", v: 5, text: "엽전 위에 앉아서 불려요" }, turtle: { name: "거북", w: 20, k: "hp", v: 5, text: "느리지만 오래 버텨요" }, rabbit: { name: "달토끼", w: 14, k: "crit", v: .5, text: "절구질로 급소를 짚어 줘요" },
    crane: { name: "학", w: 10, k: "skill", v: 6, fly: true, text: "기술이 멀리 뻗어요" }, haetae: { name: "해태", w: 6, k: "boss", v: 8, text: "우두머리를 보면 으르렁거려요" }, crow: { name: "삼족오", w: 4, k: "atk", v: 8, fly: true, text: "해에 사는 세 발 까마귀예요" }, dragon: { name: "청룡", w: 2, k: "critd", v: 15, fly: true, text: "아기지만 용은 용이에요" }
  }, PET_MAX = 10, WISH = 15;
  // 상장: 무엇을(k) 얼마나(n) → 떡
  var PRIZES = [
    ["kill", 100, "첫걸음", "적 100마리"], ["kill", 5000, "소문난 일행", "적 5,000마리"], ["kill", 100000, "고개가 조용해졌다", "적 10만 마리"], ["tap", 500, "손끝이 매워", "500번 두드리기"], ["tap", 5000, "장구 치는 손", "5,000번 두드리기"], ["guard", 5, "어림없지", "우두머리 기술 5번 막기"], ["guard", 50, "다 보인다", "우두머리 기술 50번 막기"],
    ["open", 100, "보따리장수", "보따리 100개 풀기"], ["open", 3000, "보따리 산", "보따리 3,000개 풀기"], ["gob", 3, "거기 서!", "금도깨비 3번 잡기"], ["gob", 30, "금도깨비의 원수", "금도깨비 30번 잡기"], ["fold", 1, "첫 그림", "병풍 한 폭 완성"], ["fold", 12, "열두 폭 병풍", "병풍 모두 완성"], ["pet", 3, "시끌벅적", "길벗 셋 만나기"], ["pet", 8, "모두 모였네", "길벗 여덟 모두 만나기"],
    ["lap", 1, "한 바퀴", "윷판 한 바퀴 돌기"], ["lap", 20, "윷놀이 임금", "윷판 20바퀴 돌기"], ["book", 13, "귀신 박사", "도감 13단계 열기"], ["book", 40, "귀신 대왕", "도감 40단계 열기"], ["top", 61, "반을 넘었다", "단풍고개에 닿기"], ["top", 121, "잔치 도착", "열두 고개 넘기"], ["born", 1, "다시 한번", "새 출발 한 번"], ["born", 5, "떡 배달의 달인", "새 출발 다섯 번"],
    ["wr", 5, "으라차차", "씨름 5번 이기기"], ["wr", 50, "천하장사", "씨름 50번 이기기"], ["deep", 15, "굴 탐험", "도깨비 굴 15층"], ["deep", 40, "굴 주인", "도깨비 굴 40층"], ["forge", 20, "망치 소리", "대장간에서 20번 벼리기"], ["forge", 100, "이름난 대장장이", "대장간에서 100번 벼리기"], ["meal", 10, "단골손님", "주막에서 열 그릇"],
    ["pairs", 10, "손발이 척척", "합동 기술 열 가지 모두 찾기"], ["pair", 100, "눈빛만 봐도", "합동 기술 100번"], ["masks", 8, "탈 많은 집", "탈 여덟 개 모으기"], ["fish", 50, "강태공", "물고기 50마리 낚기"], ["fishes", 12, "용궁 명부", "물고기 열두 가지 모두 낚기"], ["crop", 30, "흙 묻은 손", "텃밭에서 30번 거두기"], ["stamp", 7, "부지런한 일주일", "심부름 도장 7개"], ["stamp", 30, "동네 일꾼", "심부름 도장 30개"]
  ];
  // 윷판 스무 칸. 0번이 출발
  var YUT = ["start", "gold", "sack", "gold", "ink", "rice", "gold", "sack", "gold", "sack", "piece", "gold", "sack", "ink", "gold", "rice", "sack", "gold", "ink", "gold"], YUT_MAX = 10, YUT_SEC = 480;
  // 언제 열리는지(가장 멀리 간 판)
  var OPEN_AT = { book: 6, prize: 6, pet: 21, yut: 31, train: 41, born: 61, wr: 11, inn: 16, forge: 26, talent: 36, cave: 51, errand: 4, pair: 13, shop: 23, fish: 43, mask: 46, garden: 56 };
  // 비법: 단계 5 · 10 · 15에서 둘 중 하나. 열쇠는 전부 %이고 cd만 초
  // atk 이 동료의 공격, spd 빠르기, sk 기술 피해, cd 기술 대기, dbl 두 번 때리기, splash 옆 적에게 번짐, crit 치명타, boss 우두머리, team 모두의 공격, hp 모두의 체력
  var TALENT_AT = [5, 10, 15], TALENTS = {
    musa: [[["연속 베기", "30% 확률로 두 번 베요", { dbl: 30 }], ["넓게 베기", "옆의 적에게도 40%가 번져요", { splash: 40 }]], [["큰 칼", "내려찍기가 60% 더 세져요", { sk: 60 }], ["빠른 손", "내려찍기를 3초 빨리 다시 써요", { cd: 3 }]], [["앞장서기", "모두의 체력이 25% 늘어요", { hp: 25 }], ["큰 놈만 팬다", "우두머리에게 40% 더 아파요", { boss: 40 }]]],
    gungsu: [[["빠른 시위", "25% 더 빨리 쏴요", { spd: 25 }], ["매의 눈", "치명타가 15% 더 자주 나요", { crit: 15 }]], [["소나기", "화살비가 50% 더 세져요", { sk: 50 }], ["화살통 둘", "화살비를 4초 빨리 다시 써요", { cd: 4 }]], [["두 대씩", "40% 확률로 두 대를 쏴요", { dbl: 40 }], ["꿰뚫기", "뒤의 적에게도 50%가 번져요", { splash: 50 }]]],
    dosa: [[["센 불", "공격이 35% 더 세져요", { atk: 35 }], ["빠른 붓", "부적을 25% 더 빨리 던져요", { spd: 25 }]], [["큰 벼락", "벼락이 60% 더 세져요", { sk: 60 }], ["먹구름", "벼락을 5초 빨리 다시 써요", { cd: 5 }]], [["기운 나누기", "모두의 공격이 15% 세져요", { team: 15 }], ["귀신 쫓기", "우두머리에게 45% 더 아파요", { boss: 45 }]]],
    uiwon: [[["보약", "모두의 체력이 20% 늘어요", { hp: 20 }], ["침놓기", "공격이 40% 더 세져요", { atk: 40 }]], [["진한 약", "약 달이기가 60% 더 잘 들어요", { sk: 60 }], ["약탕기 둘", "약 달이기를 5초 빨리 다시 써요", { cd: 5 }]], [["기운 돋우기", "모두의 공격이 15% 세져요", { team: 15 }], ["튼튼한 몸", "모두의 체력이 35% 늘어요", { hp: 35 }]]],
    gwangdae: [[["장단 맞추기", "모두의 공격이 10% 세져요", { team: 10 }], ["접시돌리기", "30% 확률로 두 번 때려요", { dbl: 30 }]], [["긴 춤", "탈춤이 50% 오래가요", { sk: 50 }], ["신난 발", "탈춤을 6초 빨리 다시 춰요", { cd: 6 }]], [["한바탕", "모두의 공격이 20% 세져요", { team: 20 }], ["줄타기", "공격이 80% 더 세져요", { atk: 80 }]]]
  };
  // 주막: 한 그릇에 십 분, 한 시간까지 쌓인다
  var FOODS = { gukbap: { name: "국밥", text: "공격 +50%", cost: 5 }, pajeon: { name: "파전", text: "엽전 두 배", cost: 5 }, sikhye: { name: "식혜", text: "기술 대기 30% 빨리", cost: 4 }, yakgwa: { name: "약과", text: "보따리가 두 배로 나와요", cost: 6 } }, FOOD_SEC = 600, FOOD_MAX = 3600;
  // 시간이 지나면 하나씩 생기는 도전권
  var TIX = { cave: { max: 3, sec: 1800 }, wr: { max: 3, sec: 1200 }, fish: { max: 5, sec: 600 } }, CAVE_SEC = 60, SELL_IRON = [0, 0, 0, 1, 3], FORGE = 5, FORGE_MAX = 100;
  // 합동 기술: 두 동료의 기술을 2초 안에 잇달아 쓰면 나온다. 순서는 ORDER를 따른다
  var PAIR_SEC = 2, PAIRS = {
    "musa+gungsu": { name: "화살 베기", text: "흩어진 적을 한꺼번에 베어요" }, "musa+dosa": { name: "번개 칼", text: "벼락을 두른 칼로 가장 센 적을 쳐요" }, "musa+uiwon": { name: "약 바른 칼", text: "모두에게 독한 약을 8초 동안 발라요" }, "musa+gwangdae": { name: "칼춤", text: "여섯 번을 정신없이 베요" }, "gungsu+dosa": { name: "불화살", text: "모두를 맞히고 불이 붙어요" },
    "gungsu+uiwon": { name: "침 소나기", text: "침이 쏟아져서 적이 잠깐 못 움직여요" }, "gungsu+gwangdae": { name: "과녁 놀이", text: "맞힐 때마다 엽전이 쏟아져요" }, "dosa+uiwon": { name: "신선의 약", text: "체력이 가득 차고 신명이 차올라요" }, "dosa+gwangdae": { name: "도깨비불 놀이", text: "모든 기술의 대기가 4초 줄어요" }, "uiwon+gwangdae": { name: "신바람 굿", text: "바로 신명이 나요" }
  };
  // 탈: 하나만 쓴다. v는 1단계의 힘이고 한 단계마다 20%씩 커진다. N 자리에 값이 들어간다
  var MASKS = {
    gaksi: { name: "각시탈", v: 20, text: "모든 기술을 N% 빨리 다시 써요" }, yangban: { name: "양반탈", v: 60, text: "엽전을 N% 더 벌지만 공격이 15% 약해져요" }, baekjeong: { name: "백정탈", v: 40, text: "우두머리에게 N% 더 아파요" }, halmi: { name: "할미탈", v: 30, text: "쓰러질 때 한 판에 한 번, 체력 N%로 다시 일어나요" },
    malttugi: { name: "말뚝이탈", v: 300, text: "두드리는 힘이 N% 더 세져요" }, cheoyong: { name: "처용탈", v: 100, text: "우두머리 기술을 막는 힘이 N% 늘어요" }, sajatal: { name: "사자탈", v: 100, text: "신명이 N% 더 빨리 차요" }, bune: { name: "부네탈", v: 10, text: "치명타가 N% 더 자주 나요" }
  }, MASK_MAX = 5;
  // 물고기: w 잘 잡히는 정도, hard 0~1, cm 크기
  var FISH = {
    bungeo: { name: "붕어", w: 22, hard: .1, cm: [12, 35], text: "잡히고 나서 왜 잡혔는지 벌써 잊었어요." }, eunneo: { name: "은어", w: 18, hard: .3, cm: [12, 28], text: "수박 냄새가 난대요. 진짜예요." }, ppaga: { name: "빠가사리", w: 16, hard: .25, cm: [10, 25], text: "화가 나면 빠각빠각 소리를 내요." }, ingeo: { name: "잉어", w: 13, hard: .35, cm: [35, 90], text: "폭포를 오르면 용이 된다고 믿고 있어요." },
    megi: { name: "메기", w: 11, hard: .45, cm: [30, 100], text: "수염으로 맛을 봐요. 떡 맛도 알아요." }, jara: { name: "자라", w: 7, hard: .3, cm: [15, 35], text: "토끼 간 이야기는 꺼내지 말아 주세요." }, ssogari: { name: "쏘가리", w: 6, hard: .6, cm: [20, 60], text: "무늬가 멋진 걸 스스로도 알아요." }, jangeo: { name: "뱀장어", w: 5, hard: .7, cm: [40, 110], text: "먼바다까지 다녀왔어요. 길은 비밀이래요." },
    gamulchi: { name: "가물치", w: 4, hard: .75, cm: [40, 95], text: "힘이 세서 낚싯대가 먼저 걱정돼요." }, cheolgap: { name: "철갑상어", w: 2.2, hard: .8, cm: [80, 210], text: "이름에 상어가 있지만 상어는 아니에요." }, geumin: { name: "황금 잉어", w: 1.4, hard: .85, cm: [40, 95], text: "놓아주면 소원을 들어준다는데, 이미 잡았네요." }, wangin: { name: "용궁 임금", w: .6, hard: 1, cm: [90, 160], text: "잠깐 바람 쐬러 나왔대요. 용궁에는 비밀이에요." }
  };
  // 텃밭: 게임 안의 시간으로 자란다. 꺼 둬도 자란다
  var CROPS = { bean: { name: "콩", sec: 1800, get: { rice: 3 } }, byeo: { name: "벼", sec: 7200, get: { rice: 9 } }, hobak: { name: "호박", sec: 14400, get: { sacks: 40 } }, insam: { name: "인삼", sec: 28800, get: { iron: 60, ink: 2 } }, boksunga: { name: "천도복숭아", sec: 86400, get: { piece: 1, rice: 15 } } };
  var GOODS = { rice: "떡", sacks: "보따리", iron: "쇠", ink: "먹", gold: "엽전", piece: "그림 조각", mask: "탈", wr: "씨름 표", cave: "굴 표", fish: "미끼", yut: "윷" };
  // 장터: 세 가지씩, 세 시간마다 바뀐다. gold는 지금 가장 높은 판에서 적 몇 마리 값인지, need는 열려 있어야 하는 놀이
  var SHOP_SEC = 10800, SHOP = [
    { get: { sacks: 25 }, cost: { rice: 8 } }, { get: { sacks: 70 }, cost: { rice: 18 } }, { get: { iron: 50 }, cost: { rice: 14 }, need: "forge" }, { get: { ink: 4 }, cost: { rice: 12 } }, { get: { rice: 8 }, cost: { gold: 900 } }, { get: { rice: 15 }, cost: { iron: 60 }, need: "forge" }, { get: { rice: 12 }, cost: { ink: 5 } },
    { get: { mask: 1 }, cost: { rice: 45 }, need: "mask" }, { get: { yut: 4 }, cost: { rice: 9 }, need: "yut" }, { get: { cave: 1, wr: 1 }, cost: { rice: 10 }, need: "cave" }, { get: { fish: 3 }, cost: { rice: 5 }, need: "fish" }, { get: { piece: 1 }, cost: { rice: 28 } }
  ];
  // 오늘의 심부름: [세는 것, 얼마나, 글, 열려 있어야 하는 놀이]
  var ERRANDS = [["kill", 300, "적 300마리 물리치기"], ["open", 30, "보따리 30개 풀기"], ["tap", 150, "150번 두드리기"], ["skill", 20, "기술 20번 쓰기"], ["train", 15, "수련 15번 하기"], ["wr", 1, "씨름 한 판 이기기", "wr"], ["meal", 1, "주막에서 한 그릇 먹기", "inn"], ["forge", 2, "대장간에서 두 번 벼리기", "forge"], ["pair", 3, "합동 기술 세 번 쓰기", "pair"], ["cave", 1, "도깨비 굴 다녀오기", "cave"], ["fish", 2, "물고기 두 마리 낚기", "fish"], ["crop", 2, "텃밭에서 두 번 거두기", "garden"]];
  var SKY = { sun: { name: "맑음", icon: "w_sun", text: "엽전이 10% 더 나와요" }, rain: { name: "비", icon: "w_rain", text: "도사가 30% 세져요" }, wind: { name: "바람", icon: "w_wind", text: "궁수가 20% 빨라져요" }, fog: { name: "안개", icon: "w_fog", text: "적의 공격이 15% 약해져요" } }, SKY_SEC = 900;
  // 걷고 싸우며 하는 말. duo는 주고받는 말
  var CHAT = {
    solo: { musa: ["칼은 말이야, 마음으로 드는 거지. …팔 아프다.", "이 고개, 지난번보다 길어진 것 같은데.", "떡 냄새 때문에 집중이 안 돼."], gungsu: ["저기 보이는 거, 맞힐 수 있어.", "화살 하나 어디 갔지?", "조용히. 뭔가 있어. …바람이네."], dosa: ["허허, 부적에 떡고물이 묻었구먼.", "내가 젊었을 때는 고개가 열세 개였지.", "구름 타고 갈걸 그랬나."], uiwon: ["물 마셨어요? 다들 한 모금씩!", "그 상처, 침 바르면 안 돼요.", "무릎 조심하세요. 내리막이에요."], gwangdae: ["얼쑤! 발이 저절로 가네.", "웃으면 덜 힘들어. 하하하!", "잔칫집 도착하면 한판 크게 놀자."] },
    duo: [["musa", "gungsu", "누가 더 많이 잡았지?", "세어 봤는데, 나."], ["musa", "dosa", "영감님, 좀 쉬었다 갈까요?", "자네가 쉬고 싶은 게지?"], ["gungsu", "gwangdae", "노래 좀 작게 불러 줄래?", "이게 작은 건데!"], ["uiwon", "musa", "또 다쳤죠?", "아니, 이건 팥이야. …떡 하나 먹었어."], ["dosa", "gwangdae", "자네 탈 밑은 어떻게 생겼나?", "탈 밑에 탈이 하나 더 있지!"], ["uiwon", "dosa", "부적은 약이 아니에요.", "마음의 약이라네."], ["gwangdae", "musa", "그 칼 던졌다 받을 수 있어?", "해 봤는데… 하지 마."], ["gungsu", "uiwon", "눈이 침침해.", "밤에 활 쏘니까 그렇죠."], ["musa", "gwangdae", "떡 몇 개 남았지?", "안 먹었어! 아직 안 물어봤다고?"], ["dosa", "gungsu", "저 새는 길조로구먼.", "저거 아까 제 화살 물어 간 새예요."]],
    rain: [["dosa", "비라! 벼락 치기 좋은 날일세."], ["uiwon", "떡 젖어요! 보자기 덮어요!"], ["musa", "칼 녹슬겠다."]], wind: [["gungsu", "바람이 등을 밀어 주네."], ["gwangdae", "내 부채! 날아간다!"]], fog: [["gungsu", "앞이 안 보여. 다들 있지?"], ["musa", "안개 속에서 발 밟은 사람 누구야."]], night: [["uiwon", "밤길이에요. 손 잡아요."], ["dosa", "별을 보니 내일도 걷겠구먼."], ["gwangdae", "달빛에 춤추기 좋은 밤이야."]], boss: [["musa", "크다. …생각보다 더 크다."], ["gwangdae", "저 덩치, 춤은 못 추겠지?"], ["uiwon", "약은 넉넉해요. 걱정 말고 가요!"], ["gungsu", "크면 맞히기 쉬워."], ["dosa", "말로 하면 안 되겠나?"]]
  };
  // 두 바퀴째 이야기
  var AGAIN = [
    ["egg", "또 왔구나! 지난번 떡, 이마로 먹었는데 맛있더라."], ["broom", "길은 깨끗하지? 약속 지켰다. 그래도 한 판은 해야지."], ["boar", "도토리 찾았어! 그런데 이번엔 떡이 더 맛있어 보여."], ["chief", "그날부터 왼쪽 다리만 단련했다. 오른쪽은 묻지 마라."], ["drowned", "마른 땅에 오두막을 지었어. 지붕이 자꾸 새서 다시 물이야."], ["dark", "오늘은 내려다보지 마… 요즘 자존감이 낮단 말이야."],
    ["jangseung", "옆 마을 장승이 네 이야기를 하더라. 떡 이야기도."], ["gumiho", "이번엔 꼬리를 완벽하게 숨겼어요. …몇 개 보여요?"], ["reaper", "이번에도 네 이름은 없다. 떡 받으러 온 거다. 일은 일이고."], ["imugi", "용이 되고 보니 비 내리는 일이 산더미야. 한 판만 쉬자."], ["iron", "네 칼이 좋아졌네. 냄새부터 달라. 한 입만."], ["tiger", "잔칫집에서 네 자리도 맡아 뒀는데! 일단 손님맞이로 한 판."]
  ];
  // 처음 할 일. 끝나면 QLOOP가 단계를 올리며 되풀이된다
  var QUESTS = [
    ["open", 3], ["tap", 20], ["train", 3], ["stage", 5], ["skill", 3], ["open", 10], ["stage", 11], ["ally", 1], ["train", 12], ["spirit", 1], ["stage", 16], ["open", 25], ["sack", 2], ["stage", 21], ["ally", 4], ["skill", 20], ["train", 25], ["stage", 28], ["kill", 300], ["stage", 31]
  ];
  var QTEXT = { open: "보따리 N번 풀기", tap: "화면을 N번 두드려 때리기", train: "수련 N번 하기", stage: "S까지 가기", skill: "기술 N번 쓰기", ally: "동료를 N번 키우기", spirit: "두드려서 신명 N번 내기", sack: "보따리 등급 N단계 만들기", kill: "적 N마리 물리치기" };
  window.DATA = { CLASSES: CLASSES, MEET: MEET, ORDER: ORDER, FOES: FOES, PASSES: PASSES, JOIN: JOIN, SLOTS: SLOTS, GRADES: GRADES, SUBS: SUBS, TALENTS: TALENTS, TALENT_AT: TALENT_AT, FOODS: FOODS, FOOD_SEC: FOOD_SEC, FOOD_MAX: FOOD_MAX, TIX: TIX, PAIRS: PAIRS, PAIR_SEC: PAIR_SEC, MASKS: MASKS, MASK_MAX: MASK_MAX, FISH: FISH, CROPS: CROPS, GOODS: GOODS, SHOP: SHOP, SHOP_SEC: SHOP_SEC, ERRANDS: ERRANDS, SKY: SKY, SKY_SEC: SKY_SEC, CHAT: CHAT, CAVE_SEC: CAVE_SEC, SELL_IRON: SELL_IRON, FORGE: FORGE, FORGE_MAX: FORGE_MAX, AGAIN: AGAIN, MOVES: MOVES, BOOK: BOOK, BOOK_AT: BOOK_AT, BOOK_BOSS: BOOK_BOSS, PETS: PETS, PET_MAX: PET_MAX, WISH: WISH, PRIZES: PRIZES, YUT: YUT, YUT_MAX: YUT_MAX, YUT_SEC: YUT_SEC, OPEN_AT: OPEN_AT, FOLDS: FOLDS, BONUS: BONUS, INK_COST: INK_COST, TRAIN: TRAIN, QUESTS: QUESTS, QTEXT: QTEXT, STEPS: 10, BOSS_TIME: 30 };
})();

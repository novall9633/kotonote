/* 자료: 직업, 적, 사건. 숫자를 바꾸면 바로 게임이 달라진다.
   a = 싸움 도구(js/battle.js 의 tools). a.d(1.5) 는 '힘의 1.5배 피해가 지금 얼마인지' 숫자로 알려 준다. */
(function () {
  "use strict";
  var CLASSES = {
    musa: { name: "무사", hp: 62, atk: 10, en: 2, max: 5, sum: "튼튼하고 솔직해요. 막고 되받아치고, 기력을 모아 크게 내려쳐요.", easy: "쉬워요", skills: [
      { id: "slash", name: "베기", cost: 0, text: function (a) { return "피해 " + a.d(a.up ? 1.4 : 1); }, use: function (a) { a.hit(a.up ? 1.4 : 1); }, up: "베기가 더 세져요 (힘의 1배 → 1.4배)" },
      { id: "guard", name: "막아서기", cost: 1, text: function (a) { return "막기 " + a.b(a.up ? 2 : 1.4) + ", 맞으면 " + a.d(a.up ? 1.2 : .8) + " 되받아침"; }, use: function (a) { a.block(a.up ? 2 : 1.4); a.hero.counter = a.up ? 1.2 : .8; }, up: "더 많이 막고 더 세게 되받아쳐요" },
      { id: "smash", name: "내려찍기", cost: 3, text: function (a) { return "피해 " + a.d(2.7) + (a.up ? ", 적 힘빠짐 2턴" : ""); }, use: function (a) { a.hit(2.7); if (a.up) a.weaken(2); }, up: "내려찍으면 적의 힘이 2턴 빠져요" },
      { id: "roar", name: "함성", cost: 2, text: function (a) { return a.hero.buff >= 3 ? "더 오르지 않아요" : "이번 싸움 동안 피해 +30%, 막기 " + a.b(.8); }, use: function (a) { a.hero.buff = Math.min(3, a.hero.buff + 1); a.block(.8); a.note("hero", "피해 +30%"); }, up: "함성에 기력이 1 덜 들어요", less: 1 }
    ] },
    gungsu: { name: "궁수", hp: 60, atk: 11, en: 2, max: 5, sum: "조준을 쌓았다가 한 발에 끝내요. 피하는 때를 잘 골라야 해요.", easy: "어려워요", skills: [
      { id: "shot", name: "쏘기", cost: 0, text: function (a) { return "피해 " + a.d(.9) + ", 조준 +" + (a.up ? 2 : 1); }, use: function (a) { a.hit(.9); a.aim(a.up ? 2 : 1); }, up: "쏠 때마다 조준이 2씩 쌓여요" },
      { id: "snipe", name: "저격", cost: 2, text: function (a) { return "피해 " + a.d(1.2 * (1 + (a.up ? .85 : .6) * a.hero.aim)) + ", 조준을 모두 씀"; }, use: function (a) { var n = a.hero.aim; a.hero.aim = 0; a.hit(1.2 * (1 + (a.up ? .85 : .6) * n)); }, up: "조준 하나하나가 더 세져요" },
      { id: "volley", name: "연사", cost: 2, text: function (a) { return "피해 " + a.d(.55) + " × " + (a.up ? 5 : 4); }, use: function (a) { for (var i = 0; i < (a.up ? 5 : 4); i++) a.hit(.55); }, up: "화살을 하나 더 쏴요" },
      { id: "step", name: "물러서기", cost: 1, cd: 3, text: function (a) { return "다음 공격을 피하고 조준 +1"; }, use: function (a) { a.hero.evade = true; a.aim(1); }, up: "더 자주 물러설 수 있어요", quick: 1 }
    ] },
    dosa: { name: "도사", hp: 48, atk: 12, en: 4, max: 7, sum: "약하지만 부적이 강해요. 기력을 모으는 턴을 언제 만들지가 중요해요.", easy: "보통이에요", skills: [
      { id: "calm", name: "명상", cost: 0, text: function (a) { return "기력 +" + (a.up ? 4 : 3) + ", 막기 " + a.b(a.up ? .8 : .5); }, use: function (a) { a.energy(a.up ? 4 : 3); a.block(a.up ? .8 : .5); }, up: "기력이 더 차고 더 많이 막아요" },
      { id: "fire", name: "불 부적", cost: 1, text: function (a) { return "피해 " + a.d(a.up ? 1.85 : 1.4); }, use: function (a) { a.hit(a.up ? 1.85 : 1.4); }, up: "불이 더 거세져요 (1.4배 → 1.85배)" },
      { id: "ice", name: "얼음 부적", cost: 2, text: function (a) { return "피해 " + a.d(1) + ", 적 힘빠짐 2턴" + (a.up ? ", 막기 " + a.b(1) : ""); }, use: function (a) { a.hit(1); a.weaken(2); if (a.up) a.block(1); }, up: "얼음벽이 생겨 막기도 해요" },
      { id: "bolt", name: "번개 부적", cost: 4, text: function (a) { return "피해 " + a.d(3.3) + ", 막기를 뚫음"; }, use: function (a) { a.hit(3.3, true); }, up: "번개에 기력이 1 덜 들어요", less: 1 }
    ] },
    uiwon: { name: "의원", hp: 60, atk: 9, en: 2, max: 5, sum: "독을 쌓고 버텨요. 적은 제풀에 쓰러지고 나는 약을 달여요.", easy: "쉬운 편이에요", skills: [
      { id: "needle", name: "침", cost: 0, text: function (a) { return "피해 " + a.d(.75) + ", 독 " + a.h(a.up ? .3 : .15); }, use: function (a) { a.hit(.75); a.poison(a.h(a.up ? .3 : .15)); }, up: "침에 묻은 독이 두 배가 돼요" },
      { id: "herb", name: "독초", cost: 1, text: function (a) { return "독 " + a.h(a.up ? .8 : .55); }, use: function (a) { a.poison(a.h(a.up ? .8 : .55)); }, up: "독초의 독이 절반쯤 더 세져요" },
      { id: "brew", name: "달이기", cost: 2, cd: 2, text: function (a) { return "체력 +" + a.h(a.up ? 2 : 1.4) + ", 막기 " + a.b(.7); }, use: function (a) { a.heal(a.h(a.up ? 2 : 1.4)); a.block(.7); }, up: "약이 더 진해져요" },
      { id: "vital", name: "급소 찌르기", cost: 2, text: function (a) { return "피해 " + (a.d(.9) + a.foe.poison * (a.up ? 3 : 2)) + " (독 1마다 +" + (a.up ? 3 : 2) + ")"; }, use: function (a) { a.hit(.9, false, a.foe.poison * (a.up ? 3 : 2)); }, up: "독이 쌓인 만큼 훨씬 아파요" }
    ] },
    gwangdae: { name: "광대", hp: 58, atk: 10, en: 2, max: 5, sum: "탈을 바꿔 써요. 웃는 탈은 피해 +40%, 우는 탈은 받는 피해 −40%예요.", easy: "보통이에요", skills: [
      { id: "tumble", name: "재주넘기", cost: 0, text: function (a) { return "피해 " + a.d(.5) + " × " + (a.up ? 3 : 2); }, use: function (a) { for (var i = 0; i < (a.up ? 3 : 2); i++) a.hit(.5); }, up: "한 바퀴 더 넘어요" },
      { id: "mask", name: "탈 바꾸기", cost: 1, cd: 1, free: true, text: function (a) { return (a.hero.mask === "smile" ? "우는 탈로: 받는 피해 −40%" : "웃는 탈로: 주는 피해 +40%") + ", 턴을 안 씀"; }, use: function (a) { a.hero.mask = a.hero.mask === "smile" ? "cry" : "smile"; a.note("hero", a.hero.mask === "smile" ? "웃는 탈" : "우는 탈"); }, up: "탈을 기력 없이 바꿔요", less: 1 },
      { id: "steal", name: "훔치기", cost: 1, text: function (a) { return "피해 " + a.d(a.up ? 1.6 : 1.2) + (a.hero.stole < 3 ? ", 엽전 +" + (a.up ? 8 : 5) : ", 더 훔칠 게 없어요"); }, use: function (a) { a.hit(a.up ? 1.6 : 1.2); if (a.hero.stole < 3) { a.hero.stole++; a.coin(a.up ? 8 : 5); } }, up: "더 아프게, 더 많이 훔쳐요" },
      { id: "charm", name: "홀리기", cost: 3, cd: 4, text: function (a) { return "적이 다음 턴을 쉼" + (a.up ? ", 피해 " + a.d(1.5) : ""); }, use: function (a) { if (a.up) a.hit(1.5); a.foe.stun = 1; a.note("foe", "홀렸다"); }, up: "홀리면서 때려요" }
    ] }
  };

  /* 적의 움직임은 정해진 차례대로 돈다. 다음에 할 일을 늘 미리 보여 준다.
     hit 공격 · multi 여러 번 · charge 힘 모으기 → big 큰 공격 · guard 막기 · curse 힘빠짐 · drain 빨아먹기 · grow 커지기 · steal 떡 훔치기 */
  var FOES = {
    egg: { name: "달걀귀신", hp: .85, atk: .9, moves: [["hit", 1], ["curse"], ["hit", 1.2]], line: "얼굴이 없는데 웃는 것 같다." },
    boar: { name: "멧돼지", hp: 1.05, atk: 1, moves: [["hit", .9], ["charge"], ["big", 2.2]], line: "콧김을 씩씩 내뿜는다." },
    broom: { name: "빗자루 도깨비", hp: .9, atk: 1, moves: [["multi", .4, 3], ["hit", 1.1], ["steal", .5]], line: "외다리로 콩콩 뛰어온다." },
    jangseung: { name: "성난 장승", hp: 1.15, atk: .9, moves: [["guard", 1.2], ["hit", 1.3], ["hit", 1]], line: "이 길은 못 지나간다!" },
    drowned: { name: "물귀신", hp: 1, atk: .95, moves: [["drain", .9], ["curse"], ["hit", 1.3]], line: "젖은 손이 발목을 잡는다." },
    wolf: { name: "늑대", hp: .95, atk: 1.05, moves: [["multi", .55, 2], ["multi", .55, 2], ["charge"], ["big", 2.1]], line: "하나인 줄 알았는데 울음소리는 여럿이다." },
    reaper: { name: "저승사자", hp: 1.05, atk: 1.05, moves: [["curse"], ["hit", 1.3], ["guard", 1], ["hit", 1.5]], line: "명부에 네 이름이 있구나." },
    iron: { name: "불가사리", hp: 1.2, atk: 1, moves: [["guard", 1.4], ["hit", 1.2], ["charge"], ["big", 2.2]], line: "쇠를 씹는 소리가 난다." },
    dark: { name: "어둑시니", hp: 1, atk: .8, moves: [["grow"], ["hit", 1.1], ["hit", 1.3]], line: "바라볼수록 커진다." },
    imugi: { name: "이무기", hp: 1.1, atk: 1.05, moves: [["multi", .4, 4], ["drain", 1], ["charge"], ["big", 2]], line: "용이 되려면 하나가 모자라다." },
    chief: { name: "도깨비 대장", boss: true, hp: 2, atk: 1.1, moves: [["hit", 1.1], ["charge"], ["big", 2.1], ["guard", 1.3], ["multi", .5, 3]], line: "씨름 한판 하자! 지면 못 지나간다." },
    gumiho: { name: "구미호", boss: true, hp: 1.95, atk: 1.08, moves: [["curse"], ["multi", .45, 3], ["drain", 1.1], ["charge"], ["big", 2.1]], line: "간 하나만 주면 사람이 될 텐데." },
    tiger: { name: "호랑이", boss: true, hp: 2.2, atk: 1.12, moves: [["hit", 1.1], ["multi", .5, 3], ["charge"], ["big", 2.3], ["guard", 1.2], ["grow"]], line: "떡 하나 주면 안 잡아먹지." }
  };
  var ZONES = [
    { name: "봄 들길", foes: ["egg", "boar", "broom", "jangseung"], boss: "chief" },
    { name: "단풍 숲길", foes: ["drowned", "wolf", "reaper", "jangseung"], boss: "gumiho" },
    { name: "눈 덮인 봉우리", foes: ["iron", "dark", "imugi", "reaper"], boss: "tiger" }
  ];

  /* 사건. do 는 영웅(h)을 바꾸고 결과 문장을 돌려준다. need 는 고를 수 있는 조건 */
  var EVENTS = [
    { id: "granny", name: "길 잃은 할머니", text: "할머니가 바위에 앉아 있다. “배가 고파 한 걸음도 못 떼겠구나.”", picks: [
      { label: "떡을 하나 드린다", need: function (h) { return h.tteok > 0; }, why: "떡이 없어요", run: function (h) { h.tteok--; h.atk += 2; return "할머니는 산신령이었다. 손을 잡자 힘이 솟는다. 힘 +2"; } },
      { label: "업고 고개를 넘는다", hint: "체력 −10", need: function (h) { return h.hp > 10; }, why: "체력이 모자라요", run: function (h) { h.hp -= 10; h.coin += 30; return "할머니가 쌈지를 풀어 주신다. 엽전 +30"; } },
      { label: "길만 알려 드린다", run: function () { return "할머니는 고맙다며 손을 흔든다."; } }] },
    { id: "well", name: "반짝이는 우물", text: "깊은 우물 바닥에서 무언가 반짝인다.", picks: [
      { label: "물을 떠 마신다", hint: "약수일까, 구정물일까", run: function (h, r) { if (r() < .65) { h.hp = h.max; return "약수였다! 체력이 모두 돌아왔다."; } h.hp = Math.max(1, h.hp - 12); return "배가 아프다. 체력 −12"; } },
      { label: "줄을 타고 내려간다", hint: "체력 −8, 엽전 +35", need: function (h) { return h.hp > 8; }, why: "체력이 모자라요", run: function (h) { h.hp -= 8; h.coin += 35; return "누가 던진 엽전이 수북하다. 엽전 +35"; } }] },
    { id: "ginseng", name: "산삼이다!", text: "바위틈에 빨간 열매가 달린 풀이 보인다. 틀림없는 산삼이다.", picks: [
      { label: "그 자리에서 먹는다", hint: "최대 체력 +10", run: function (h) { h.max += 10; h.hp += 10; return "온몸이 뜨끈하다. 최대 체력 +10"; } },
      { label: "주막에 팔 생각으로 챙긴다", hint: "엽전 +45", run: function (h) { h.coin += 45; return "제값을 받았다. 엽전 +45"; } }] },
    { id: "cairn", name: "돌탑", text: "고갯마루에 돌탑이 있다. 지나간 사람마다 돌을 하나씩 얹었다.", picks: [
      { label: "돌을 얹고 몸의 건강을 빈다", run: function (h) { h.max += 6; h.hp = Math.min(h.max, h.hp + 16); return "마음이 가벼워진다. 최대 체력 +6, 체력 회복"; } },
      { label: "돌을 얹고 풍년을 빈다", run: function (h) { h.tteok += 2; return "보자기 속 떡이 늘어 있다. 떡 +2"; } }] },
    { id: "wrestle", name: "도깨비 씨름판", text: "“씨름 한판! 이기면 엽전, 지면 떡 하나다!” 꼬마 도깨비가 샅바를 내민다.", picks: [
      { label: "왼다리를 건다", hint: "도깨비는 왼쪽이 약하다던데", run: function (h) { h.coin += 25; h.atk += 1; return "옛말이 맞았다. 도깨비가 벌렁 넘어진다. 엽전 +25, 힘 +1"; } },
      { label: "오른다리를 건다", run: function (h) { if (h.tteok) { h.tteok--; return "꿈쩍도 안 한다. 떡을 하나 빼앗겼다."; } h.hp = Math.max(1, h.hp - 8); return "내동댕이쳐졌다. 체력 −8"; } }] },
    { id: "riddle1", name: "장승의 수수께끼", text: "장승이 입을 연다. “깎으면 깎을수록 커지는 것은?”", picks: [
      { label: "구멍", run: function (h) { h.atk += 2; return "“옳거니!” 장승이 길을 비킨다. 힘 +2"; } },
      { label: "연필", run: function (h) { h.hp = Math.max(1, h.hp - 6); return "“에잇!” 솔방울이 날아온다. 체력 −6"; } },
      { label: "산", run: function (h) { h.hp = Math.max(1, h.hp - 6); return "“에잇!” 솔방울이 날아온다. 체력 −6"; } }] },
    { id: "riddle2", name: "까치의 수수께끼", text: "까치가 묻는다. “먹을수록 덜 먹었다고 하고 싶은 것은?”", picks: [
      { label: "밥", run: function (h) { h.coin += 5; return "“땡! 그래도 귀여우니까.” 엽전 +5"; } },
      { label: "나이", run: function (h) { h.tteok += 1; h.coin += 20; return "“딩동댕!” 까치가 물어다 둔 것을 준다. 떡 +1, 엽전 +20"; } },
      { label: "겁", run: function (h) { h.coin += 5; return "“그럴듯한데 땡!” 엽전 +5"; } }] }
  ];
  window.DATA = { CLASSES: CLASSES, FOES: FOES, ZONES: ZONES, EVENTS: EVENTS, ORDER: ["musa", "gungsu", "dosa", "uiwon", "gwangdae"] };
})();

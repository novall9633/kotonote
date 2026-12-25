/* 내 집의 자료. 꾸밀 것 · 씨앗 · 물고기 · 요리. 규칙은 game.js, 그림은 art.js에 있다 */
(function () {
  "use strict";
  /* 꾸밀 것. [이름, 갈래, 값, 그림, 그림 옵션, 더]
     더: w 양옆으로 막는 칸 수, flat 밟고 다니는 것, main 이야기가 여기까지 와야 판다, boss 이긴 우두머리 */
  const D = {
    stone: ["디딤돌", "바닥", 200, "deckstone", {}, { flat: 1 }], gravel: ["흰 자갈", "바닥", 260, "gravel", {}, { flat: 1 }], mat: ["멍석", "바닥", 900, "mat", {}, { flat: 1 }], rug: ["꽃무늬 자리", "바닥", 4200, "mat", { v: "rug" }, { flat: 1, main: 2 }], petal: ["꽃잎 깔개", "바닥", 1500, "petals", { s: 1 }, { flat: 1, main: 13 }],
    bush: ["꽃덤불", "풀과 나무", 300, "bush", { f: 1 }], bedr: ["분홍 꽃밭", "풀과 나무", 700, "bed", { s: 0 }], bedw: ["보랏빛 꽃밭", "풀과 나무", 700, "bed", { s: 1 }], bedb: ["무지개 꽃밭", "풀과 나무", 1400, "bed", { s: 2 }], cherry: ["분홍 나무", "풀과 나무", 1200, "tree", { v: "pink" }], green: ["느티나무", "풀과 나무", 900, "tree", { v: "green" }],
    pine: ["소나무", "풀과 나무", 1600, "pine", {}, { main: 3 }], reed: ["갈대", "풀과 나무", 500, "reed", {}, { main: 5 }], snowpine: ["눈 쌓인 소나무", "풀과 나무", 3200, "pine", { v: "snow" }, { main: 7 }], palm: ["야자나무", "풀과 나무", 5200, "palm", { s: 1 }, { main: 9 }], bamboo: ["대나무", "풀과 나무", 6800, "bamboo", { s: 1 }, { main: 12 }],
    plumr: ["붉은 매화", "풀과 나무", 16000, "plumtree", { s: 2 }, { main: 13 }], plumw: ["흰 매화", "풀과 나무", 16000, "plumtree", { s: 1 }, { main: 13 }], starfl: ["별꽃", "풀과 나무", 9000, "starflower", { s: 0 }, { main: 11 }],
    fence: ["나무 울타리", "살림", 150, "fence", {}], sign: ["나무 푯말", "살림", 300, "sign", {}], stump: ["그루터기 의자", "살림", 250, "stump", {}], pots: ["장독대", "살림", 2400, "pots", {}], vane: ["바람개비", "살림", 1300, "vane", {}], crow: ["허수아비", "살림", 2000, "crow", {}], bench: ["평상", "살림", 4500, "bench", {}, { w: 1 }], well: ["우물", "살림", 12000, "well", {}, { w: 1 }],
    lamp: ["등불 기둥", "불빛", 1800, "lamp", {}], lantern: ["돌등", "불빛", 3600, "lantern", {}], torch: ["횃불", "불빛", 1200, "torch", {}], paper: ["종이 등", "불빛", 5200, "paper", {}, { main: 2 }], candle: ["촛대", "불빛", 2600, "candle", {}, { main: 12 }], moon: ["달돌", "불빛", 48000, "moonstone", {}, { main: 11 }], pearl: ["진주조개", "불빛", 60000, "pearl", {}, { main: 10 }],
    swing: ["그네", "놀이", 9500, "swing", {}, { w: 1 }], chimes: ["풍경", "놀이", 6400, "chimes", {}], snowman: ["안 녹는 눈사람", "놀이", 7000, "snowman", {}, { main: 7 }], boat: ["조각배", "놀이", 28000, "boat", {}, { w: 1, main: 9 }], coral: ["산호", "놀이", 14000, "coral", { v: 0 }, { main: 10 }], cloud: ["떠 있는 구름", "놀이", 34000, "cloud", { s: 1 }, { main: 11 }], shelf: ["책장", "놀이", 18000, "shelf", { s: 1 }, { main: 13 }],
    guard: ["장승", "자랑거리", 8000, "guard", {}], cairn: ["돌탑", "자랑거리", 22000, "cairn", {}], mirror: ["둥근 거울", "자랑거리", 90000, "mirror", {}, { main: 6 }], spring: ["솟는 샘", "자랑거리", 240000, "spring", {}, { w: 1, main: 6 }], arbor: ["정자", "자랑거리", 600000, "arbor", {}, { w: 2, main: 5 }], gold: ["금빛 종", "자랑거리", 1500000, "bell", { on: 1 }, { main: 8 }]
  };
  // 우두머리를 이기면 살 수 있는 금빛 조각
  const BUST = { mane: 30000, warden: 60000, imugi: 90000, golem: 120000, fox: 180000, lightcrab: 240000, medusa: 300000, whale: 400000, tiger: 500000, worm: 650000, plum: 900000 };
  const DECO = {}; Object.keys(D).forEach(k => { const q = D[k]; DECO[k] = Object.assign({ name: q[0], g: q[1], p: q[2], art: q[3], o: q[4], w: 0 }, q[5]); });
  Object.keys(BUST).forEach(k => { DECO["b_" + k] = { name: window.DATA.FOES[k].name + " 조각", g: "우두머리", p: BUST[k], art: "bust", o: { v: k }, w: 0, boss: k }; });
  // 아늑함. 비쌀수록 높고, 같은 것은 한 번만 센다
  Object.keys(DECO).forEach(k => { DECO[k].cozy = Math.max(1, Math.round(Math.log10(DECO[k].p) * 2 - 3.6)); });

  /* 씨앗. min 다 자라는 데 걸리는 분(게임을 꺼도 자란다), n 한 번에 거두는 수, v 하나의 값 */
  const CROPS = {
    radish: { name: "무", min: 3, n: 2, v: 1, main: 0 }, cabbage: { name: "배추", min: 6, n: 2, v: 1.6, main: 0 }, pepper: { name: "고추", min: 10, n: 4, v: 1.2, main: 1 }, berry: { name: "딸기", min: 15, n: 4, v: 1.7, main: 2 },
    pumpkin: { name: "호박", min: 25, n: 2, v: 5, main: 3 }, rice: { name: "벼", min: 40, n: 5, v: 2.8, main: 5 }, ginseng: { name: "인삼", min: 90, n: 2, v: 14, main: 7 }, moonbud: { name: "달맞이꽃", min: 180, n: 2, v: 26, main: 9 }
  };

  /* 물고기. at 사는 곳, r 귀한 정도(0~3), cm 크기, sh 생김새, c 빛깔 */
  const F = (name, at, r, lo, hi, sh, c, say) => ({ name, at, r, cm: [lo, hi], sh, c, say });
  const FISH = {
    crucian: F("붕어", ["home", "village"], 0, 12, 34, 0, ["#6a6a4a", "#a8a070", "#e0d8a8"], "연못마다 살아요"),
    goldfish: F("금붕어", ["home", "village"], 1, 6, 18, 0, ["#c0481c", "#ff8c3c", "#ffe0a0"], "꼬리가 치마 같아요"),
    keeper: F("집지킴이 잉어", ["home"], 3, 70, 130, 0, ["#a8761c", "#ffd45e", "#fff7cf"], "이 집에서 가장 오래 살았어요"),
    minnow: F("피라미", ["field"], 0, 6, 15, 6, ["#4f7a9a", "#a0c8d8", "#f0f8ff"], "늘 떼로 다녀요"),
    catfish: F("메기", ["field"], 1, 30, 85, 1, ["#3a3a3c", "#6a6458", "#b0a488"], "수염으로 냄새를 맡아요"),
    trout: F("잿빛 송어", ["forest"], 0, 20, 48, 0, ["#4a5a68", "#8a9cac", "#e6ecf4"], "숲이 어두워진 뒤 빛깔을 잃었어요"),
    mooneel: F("달그림자 장어", ["forest"], 2, 50, 120, 1, ["#2a2f5a", "#5a68b0", "#d8e0ff"], "달이 뜬 밤에만 배가 하얘요"),
    loach: F("미꾸라지", ["marsh"], 0, 8, 20, 1, ["#5a4a2c", "#9a8450", "#d8c890"], "잡아도 잡은 게 아니에요"),
    angler: F("등불아귀", ["marsh"], 2, 40, 95, 7, ["#1f3f42", "#3f7a70", "#a8e0c4"], "머리의 등불로 길을 밝혀요"),
    smelt: F("빙어", ["snow"], 0, 5, 14, 6, ["#6fa8d8", "#c8e8f8", "#ffffff"], "속이 다 비쳐요"),
    icecarp: F("얼음잉어", ["snow"], 2, 40, 90, 0, ["#3f7fb5", "#8fd8f5", "#ffffff"], "비늘이 고드름처럼 울려요"),
    emberclaw: F("불가재", ["ember"], 1, 10, 30, 5, ["#7a1f1c", "#d9414d", "#ffb02e"], "집게로 불씨를 모아요"),
    lavacarp: F("용암잉어", ["ember"], 3, 60, 140, 0, ["#7a1f1c", "#ff6a2c", "#ffe27a"], "식으면 돌이 된대요"),
    mackerel: F("고등어", ["coast"], 0, 20, 50, 0, ["#1f4f7a", "#5f9ac0", "#f0f8ff"], "등에 물결이 새겨져 있어요"),
    bream: F("참돔", ["coast"], 1, 30, 95, 2, ["#a83a48", "#f08a80", "#ffe0d8"], "잔칫날에 빠지지 않아요"),
    butterfly: F("나비고기", ["reef"], 1, 8, 24, 2, ["#c99230", "#ffe27a", "#ffffff"], "산호 사이로 팔랑거려요"),
    seahorse: F("산호 해마", ["reef"], 2, 6, 20, 4, ["#a83a78", "#ff8ac0", "#ffe0f0"], "아빠가 아기를 업고 다녀요"),
    starfry: F("별멸치", ["sky"], 1, 3, 9, 6, ["#c99230", "#ffe27a", "#ffffff"], "떼로 헤엄치면 별똥별이에요"),
    skyray: F("은하가오리", ["sky"], 3, 120, 300, 3, ["#3a2f8c", "#7a68e0", "#e0d8ff"], "등에 밤하늘이 그려져 있어요"),
    sweetfish: F("은어", ["bamboo"], 0, 12, 30, 0, ["#5a7a4a", "#b0c890", "#f8fff0"], "수박 냄새가 나요"),
    turtle: F("대숲 자라", ["bamboo"], 2, 15, 45, 8, ["#2f5a3a", "#5f9a58", "#c8e8a0"], "한 번 물면 안 놓아요"),
    koi: F("비단잉어", ["garden"], 1, 30, 80, 0, ["#c0382c", "#ffffff", "#ff8a70"], "꽃담 아이들이 이름을 지어 줬어요"),
    petaldragon: F("꽃비늘 용어", ["garden"], 3, 150, 380, 1, ["#b04a74", "#ec88ae", "#fff2f7"], "용이 되기 하루 전이래요"),
    goldcrucian: F("황금 붕어", ["*"], 3, 20, 60, 0, ["#c99230", "#ffe27a", "#ffffff"], "어느 물에서나 아주 가끔 나와요")
  };
  const RARE = [{ name: "흔함", col: "#cfcbe6", v: 1.2 }, { name: "드묾", col: "#8fe4ff", v: 3.5 }, { name: "귀함", col: "#c49af5", v: 10 }, { name: "전설", col: "#ffb02e", v: 34 }];

  /* 요리. need의 "fish"는 아무 물고기, "fish1"은 드묾부터. mod는 stats()에 더하는 힘(%) */
  const DISH = {
    soup: { name: "맑은 뭇국", need: { radish: 2 }, mod: { hp: 15 }, c: ["#e8e0c8", "#ffffff"] },
    grill: { name: "생선구이", need: { fish: 1, radish: 1 }, mod: { atk: 8 }, c: ["#a86a3c", "#e0a860"] },
    pancake: { name: "배추전", need: { cabbage: 2 }, mod: { def: 25 }, c: ["#d9b060", "#a8d070"] },
    stew: { name: "매운탕", need: { fish: 2, pepper: 2 }, mod: { atk: 14 }, c: ["#d9414d", "#ff8c5c"] },
    punch: { name: "딸기 화채", need: { berry: 3 }, mod: { spd: 15, crit: 5 }, c: ["#ff8aa8", "#ff5a78"] },
    porridge: { name: "호박죽", need: { pumpkin: 1, rice: 1 }, mod: { hp: 28, suck: 1 }, c: ["#ffb02e", "#ffd97a"] },
    bibim: { name: "비빔밥", need: { rice: 2, pepper: 1, cabbage: 1 }, mod: { xp: 25 }, c: ["#ffffff", "#e0454f"] },
    sushi: { name: "초밥 한 상", need: { fish1: 2, rice: 2 }, mod: { gold: 60 }, c: ["#ffffff", "#ff8a70"] },
    fritter: { name: "빙어튀김", need: { smelt: 2, pepper: 1 }, mod: { crit: 12, critX: 20 }, c: ["#e0a850", "#fff0c0"] },
    chicken: { name: "인삼탕", need: { ginseng: 1, rice: 1, cabbage: 1 }, mod: { hp: 25, atk: 14, def: 15 }, c: ["#f4e8c8", "#c99a6c"] },
    tea: { name: "달맞이꽃차", need: { moonbud: 1, berry: 1 }, mod: { cool: 12, skill: 25 }, c: ["#c9b8ff", "#fff7cf"] },
    feast: { name: "용궁 잔칫상", need: { fish3: 1, ginseng: 1, moonbud: 1, rice: 2 }, mod: { atk: 22, hp: 25, skill: 15, xp: 25, gold: 40 }, c: ["#ffb02e", "#ff8ac0"] }
  };
  const MOD = { hp: "체력", atk: "공격", def: "방어", spd: "걸음", crit: "치명타", critX: "치명타 피해", suck: "피 빨기", cool: "기술 빨리 돌아옴", skill: "기술 피해", xp: "경험", gold: "금화" };

  window.DATA.HOME = {
    DECO, CROPS, FISH, RARE, DISH, MOD, GROUPS: ["바닥", "풀과 나무", "살림", "불빛", "놀이", "자랑거리", "우두머리"],
    MAX: 120,                                              // 놓을 수 있는 수
    FOOD: 1200,                                            // 요리 힘이 가는 시간(초, 게임을 하는 동안만 준다)
    COZY: [6, 14, 24, 36, 50, 66, 84, 104, 126, 150],      // 아늑함 1~10단계 문턱
    PLOT: [2000, 6000, 20000, 60000, 150000, 400000], PLOTS: 6,
    ROD: [1500, 5000, 15000, 40000, 100000, 250000, 500000, 1000000, 2000000],
    HELLO: [["moran", "이 집은 오래 비어 있었단다. 이제 {me}의 집이야."], ["moran", "마당은 마음대로 꾸며도 돼. 밭도 있고, 연못에는 물고기도 살아."], ["moran", "밭에서 거둔 것과 물고기로 밥을 지어 먹고 나가면 훨씬 든든할 게다."]]
  };
})();

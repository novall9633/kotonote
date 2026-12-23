/* 자료: 직업, 무기, 능력, 적, 열두 고개. 숫자를 고치면 바로 다른 게임이 된다 */
(function () {
  "use strict";
  var CLASSES = {
    musa: { name: "무사", hp: 125, spd: 122, own: "sword", might: 1, sum: "큰 칼로 앞을 쓸어요. 튼튼해서 적 속으로 들어가도 버텨요.", ult: "회오리 칼춤", ultSum: "3초 동안 다치지 않고 돌아요" },
    gungsu: { name: "궁수", hp: 104, spd: 134, own: "bow", might: 1, sum: "가까운 적에게 화살을 꿰어요. 멀리서 달아나며 쏴요.", ult: "화살비", ultSum: "온 화면에 화살이 쏟아져요" },
    dosa: { name: "도사", hp: 94, spd: 122, own: "talisman", might: 1, sum: "부적이 적을 쫓아가 터져요. 뭉친 적에게 강해요.", ult: "하늘 벼락", ultSum: "보이는 적 모두에게 벼락이 쳐요" },
    uiwon: { name: "의원", hp: 94, spd: 120, own: "fog", might: 1, sum: "몸 둘레에 독안개를 두르고, 저절로 조금씩 나아요.", ult: "만병통치", ultSum: "체력이 돌아오고 큰 독구름이 퍼져요" },
    gwangdae: { name: "광대", hp: 115, spd: 142, own: "fan", might: 1, sum: "부채를 던지면 돌아와요. 다섯 중에 가장 빨라요.", ult: "홀리기", ultSum: "적이 4초 동안 춤추고 두 배로 아파요" }
  };
  var ORDER = ["musa", "gungsu", "dosa", "uiwon", "gwangdae"];
  // text(l) = l단계가 되었을 때 달라지는 점
  var WEAPONS = {
    sword: { name: "큰 칼", own: true, evo: "쌍룡검", evoText: "둘레를 모두 베고, 두 번 연달아 베요", text: function (l) { return l === 1 ? "앞을 크게 베요" : l === 3 ? "뒤쪽도 함께 베요" : "더 넓고 세게 베요"; } },
    bow: { name: "활", own: true, evo: "신기전", evoText: "불화살 다섯 대가 끝없이 꿰뚫어요", text: function (l) { return l === 1 ? "가까운 적을 쏴요" : l % 2 === 0 ? "화살이 하나 늘어요" : "한 명 더 꿰뚫고 더 아파요"; } },
    talisman: { name: "불 부적", own: true, evo: "주작 부적", evoText: "두 배로 크게 터지고 더 자주 날아가요", text: function (l) { return l === 1 ? "적을 쫓아가 터져요" : l % 2 === 0 ? "부적이 하나 늘어요" : "더 크게 터져요"; } },
    fog: { name: "독안개", own: true, evo: "오독 안개", evoText: "훨씬 넓어지고, 적이 쓰러질 때마다 체력이 돌아와요", text: function (l) { return l === 1 ? "둘레의 적이 중독돼요" : "더 넓고 독해지고, 더 빨리 나아요"; } },
    fan: { name: "부채", own: true, evo: "오방 부채", evoText: "여섯 개가 온 둘레로 날아갔다 돌아와요", text: function (l) { return l === 1 ? "날아갔다 돌아와요" : l % 2 === 0 ? "부채가 하나 늘어요" : "더 멀리, 더 아프게 날아가요"; } },
    beans: { name: "팥 뿌리기", text: function (l) { return l === 1 ? "귀신 쫓는 팥을 둘레로 뿌려요" : "팥이 늘고 더 아파요"; } },
    magpie: { name: "까치", text: function (l) { return l === 1 ? "까치가 둘레를 돌며 쪼아요" : l % 2 === 0 ? "까치가 한 마리 늘어요" : "더 세게 쪼아요"; } },
    bolt: { name: "벼락", text: function (l) { return l === 1 ? "아무 적에게나 벼락이 쳐요" : "더 자주, 더 여러 번 쳐요"; } },
    totem: { name: "솟대", text: function (l) { return l === 1 ? "솟대를 세워 둘레의 적을 쳐요" : "더 넓고 세게 쳐요"; } },
    drum: { name: "북", text: function (l) { return l === 1 ? "북소리가 적을 밀어내요" : "더 멀리, 더 세게 울려요"; } }
  };
  var PASSIVES = {
    power: { name: "산삼", text: "모든 피해 +12%" }, hand: { name: "골무", text: "공격 속도 +9%" }, wide: { name: "돋보기", text: "공격 넓이 +12%" },
    shoe: { name: "짚신", text: "걸음 +8%" }, tonic: { name: "보약", text: "최대 체력 +20, 조금씩 회복" }, pouch: { name: "복주머니", text: "엽전을 멀리서 모으고, 5% 더 얻어요" }
  };
  // r 몸 크기, kind: walk 걷기 · dash 돌진 · shoot 쏘기 · grow 커지기
  var FOES = {
    egg: { name: "달걀귀신", hp: 15, spd: 44, dmg: 7, r: 13, xp: 1, size: .78, kind: "walk" },
    broom: { name: "빗자루 도깨비", hp: 13, spd: 74, dmg: 7, r: 12, xp: 1, size: .74, kind: "walk" },
    boar: { name: "멧돼지", hp: 36, spd: 52, dmg: 11, r: 16, xp: 2, size: .82, kind: "dash" },
    jangseung: { name: "성난 장승", hp: 105, spd: 30, dmg: 13, r: 17, xp: 4, size: .9, kind: "walk", heavy: 1 },
    drowned: { name: "물귀신", hp: 38, spd: 40, dmg: 8, r: 14, xp: 2, size: .82, kind: "shoot" },
    wolf: { name: "늑대", hp: 26, spd: 92, dmg: 9, r: 14, xp: 2, size: .78, kind: "walk" },
    reaper: { name: "저승사자", hp: 62, spd: 58, dmg: 12, r: 15, xp: 3, size: .86, kind: "shoot" },
    iron: { name: "불가사리", hp: 190, spd: 34, dmg: 16, r: 20, xp: 6, size: .95, kind: "walk", heavy: 1 },
    dark: { name: "어둑시니", hp: 80, spd: 50, dmg: 12, r: 16, xp: 4, size: .7, kind: "grow" },
    imugi: { name: "이무기", hp: 900, spd: 56, dmg: 18, r: 28, xp: 40, size: 1.45, kind: "dash", heavy: 1, elite: true },
    chief: { name: "도깨비 대장", hp: 1100, spd: 50, dmg: 15, r: 34, xp: 0, size: 1.35, kind: "boss", heavy: 1, boss: true, say: "씨름 한 판 하자!" },
    gumiho: { name: "구미호", hp: 3200, spd: 62, dmg: 17, r: 34, xp: 0, size: 1.3, kind: "boss", heavy: 1, boss: true, say: "간을 내놓아라." },
    tiger: { name: "호랑이", hp: 10500, spd: 66, dmg: 22, r: 38, xp: 0, size: 1.6, kind: "boss", heavy: 1, boss: true, say: "떡 하나 주면 안 잡아먹지!" }
  };
  // 고개마다 30초. rate = 1초에 나오는 수, max = 한꺼번에 있을 수 있는 수
  var PASSES = [
    { mix: { egg: 1 }, rate: 1.6, max: 30 },
    { mix: { egg: 3, broom: 2 }, rate: 2.2, max: 44 },
    { mix: { egg: 2, broom: 2, boar: 1 }, rate: 2.7, max: 60, ring: "egg" },
    { mix: { egg: 3, boar: 1 }, rate: 2.2, max: 60, boss: "chief" },
    { mix: { broom: 3, wolf: 2, jangseung: 1 }, rate: 3.3, max: 80 },
    { mix: { wolf: 3, drowned: 2, egg: 3 }, rate: 3.9, max: 100, ring: "broom" },
    { mix: { wolf: 2, jangseung: 1, boar: 3, drowned: 1 }, rate: 4.3, max: 110 },
    { mix: { wolf: 2, drowned: 1, broom: 3 }, rate: 3.6, max: 110, boss: "gumiho" },
    { mix: { reaper: 2, wolf: 3, iron: .6 }, rate: 4.6, max: 130, ring: "wolf" },
    { mix: { dark: 2, reaper: 1.5, broom: 4 }, rate: 5.4, max: 150, elite: "imugi" },
    { mix: { iron: 1, dark: 2, wolf: 4, reaper: 1.5 }, rate: 6, max: 170, ring: "reaper", elite: "imugi" },
    { mix: { wolf: 4, dark: 1, egg: 4 }, rate: 4.6, max: 140, boss: "tiger" }
  ];
  window.DATA = { CLASSES: CLASSES, ORDER: ORDER, WEAPONS: WEAPONS, PASSIVES: PASSIVES, FOES: FOES, PASSES: PASSES, ZONES: ["봄 들길", "단풍 숲길", "눈 덮인 봉우리"], PASS_TIME: 30, MAXW: 6, MAXP: 5, SLOTS: 4 };
})();

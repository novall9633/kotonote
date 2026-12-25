/* 자료. 이야기 · 적 · 장비 · 기술 · 부탁. 값을 바꾸고 싶으면 여기만 고치면 된다 */
(function () {
  "use strict";
  /* 글 속의 {me}는 고른 주인공 이름. {me:은}처럼 쓰면 받침에 맞춰 은 · 는을 고른다 */
  /* 어려움. hitN 보통 적 · hitB 우두머리의 한 방이 체력의 얼마쯤인지, suck 1초에 채울 수 있는 흡혈, hp 우두머리 체력 */
  const MODES = [{ name: "순한맛", text: "거의 안 쓰러져요. 구경하며 키우기 좋아요.", hitN: .06, hitB: .12, suck: .04, hp: 1 }, { name: "보통", text: "우두머리의 큰 공격은 피해야 해요.", hitN: .1, hitB: .2, suck: .02, hp: 1 }, { name: "매운맛", text: "한 방이 아프고 우두머리가 더 튼튼해요. 대신 금화와 경험을 30% 더 받아요.", hitN: .15, hitB: .34, suck: .01, hp: 1.3, pay: 1.3 }];
  const TUNE = { hp: 100, hpLv: 16, atk: 9, atkLv: 2.6, mp: 60, mpLv: 5, mpBack: 4, mpHit: 4, xp: 28, xpUp: 1.24, xpX: 2, goldX: 1.5, sp: 2, ap: 3, rank: 10, pas: 200, daze: .35, dazeT: 2.4, hitE: .25, mas: 400000, gear: .22, ore: .28, crit: .06, critX: 1.75, elite: .08, speed: 124, legend: .012, set: .012, jar: 10, respawn: 26, maxLv: 99, bag: 60, plusMax: 30 };

  /* 직업 여섯. 저마다 기본 공격(combo)과 QWER 기술이 다르다. 저장도 직업마다 따로.
     combo: d 전체 시간, at 맞는 순간, next 다음으로 넘어가도 되는 때, r 닿는 거리, half 부채꼴 반각, shot 쏘는 것
     skills: 아홉 가지. q w e r은 처음 끼워진 것, a1~a5는 나중에 익히는 것. type은 game.js의 부품 이름
     paths: 특성 셋. of 그 특성의 기술 셋, tiers 점수 5 · 15 · 25에 열리는 힘 (mod 숫자, sp 특별한 힘)
     k: 체력 · 공격 · 기력에 곱하는 값, 걸음 · 치명타에 더하는 값(%) */
  const JOBS = {
    sword: { name: "검사", me: "라온", arm: "검", reach: 52, k: { hp: 1.12, atk: 1, mp: 1, spd: 0, crit: 0 }, text: "튼튼하고 다루기 쉬워요. 세 번째 베기로 적을 날려 벽에 부딪치게 해요.",
      combo: [{ d: .30, at: .07, next: .19, r: 34, half: 1.25, mul: 1, kb: 90, step: 90 }, { d: .30, at: .07, next: .19, r: 34, half: 1.25, mul: 1.1, kb: 100, step: 90 }, { d: .46, at: .13, next: .36, r: 42, half: 1.5, mul: 2, kb: 250, step: 170, heavy: 1 }],
      skills: {
        q: { name: "회오리 베기", type: "spin", icon: "q", lv: 1, mp: 12, cd: 4, mul: .85, text: "한 바퀴 돌며 둘레를 세 번 베어요. 돌면서도 걸을 수 있어요.", more: "둘레의 적을 끌어당겨요." },
        w: { name: "질풍 찌르기", type: "dash", icon: "w", lv: 2, mp: 14, cd: 5, mul: 2.2, text: "앞으로 쏜살같이 뚫고 지나가요. 지나가는 동안은 안 맞아요.", more: "이 기술로 쓰러뜨리면 바로 또 쓸 수 있어요." },
        e: { name: "바람 검기", type: "wave", icon: "e", lv: 3, mp: 15, cd: 3.5, mul: 1.7, text: "칼바람을 날려요. 적을 뚫고 나가요.", more: "세 갈래로 날아가요." },
        r: { name: "별똥 내려치기", type: "star", icon: "r", lv: 5, mp: 38, cd: 16, mul: 4.6, text: "높이 뛰었다가 별똥별처럼 내리꽂아요. 둘레가 다 맞아요.", more: "작은 별이 세 번 더 떨어져요." },
        a1: { name: "칼바람 고리", type: "orbit", icon: "orbit", lv: 7, mp: 20, cd: 11, mul: .75, n: 3, upN: 5, dur: 6, text: "칼바람 셋이 여섯 초 동안 몸 둘레를 돌며 닿는 적을 베어요.", more: "다섯 자루가 돌아요." },
        a2: { name: "땅 가르기", type: "quake", icon: "quake", lv: 9, mp: 18, cd: 5, mul: 2.3, n: 5, upN: 8, r: 28, text: "땅을 내리쳐 앞으로 줄지어 터뜨려요.", more: "더 멀리까지 터져요." },
        a3: { name: "끌어모으기", type: "pull", icon: "pull", lv: 12, mp: 16, cd: 7, mul: 1.7, r: 135, stun: .9, text: "멀리 있는 적까지 앞으로 끌어당기고 잠깐 멈춰요.", more: "모인 적을 한 번 더 내리쳐요." },
        a4: { name: "승리의 함성", type: "buff", icon: "shout", lv: 15, mp: 24, cd: 18, mul: 0, dur: 9, buff: { atk: 45, def: 40 }, text: "아홉 초 동안 공격이 45%, 방어가 40% 올라요.", more: "열네 초로 길어져요." },
        a5: { name: "검의 난무", type: "flurry", icon: "blades", lv: 20, mp: 32, cd: 12, mul: 1.5, n: 9, upN: 14, text: "보이지 않는 빠르기로 둘레의 적을 아홉 번 베어요. 그동안은 안 맞아요.", more: "열네 번 베어요." } },
      paths: [
        { name: "바람길", icon: "e", of: ["q", "e", "a1"], text: "휩쓸고 베는 검. 여럿을 한꺼번에 상대해요.", tiers: [{ text: "이 특성의 기술 피해 +60%", mod: { dmg: 60 } }, { text: "걸음 +10%, 이 특성의 기술 대기 -20%", mod: { spd: 10, cd: 20 } }, { text: "어떤 기술을 써도 칼바람 세 갈래가 함께 날아가요", sp: "gale" }] },
        { name: "땅울림", icon: "quake", of: ["r", "a2", "a3"], text: "무겁고 단단한 검. 모아서 한 번에 내리쳐요.", tiers: [{ text: "이 특성의 기술 피해 +85%", mod: { dmg: 85 } }, { text: "방어 +35%, 체력 +15%", mod: { def: 35, hp: 15 } }, { text: "이 특성의 기술에 맞은 적이 1초 동안 멈춰요", sp: "stun" }] },
        { name: "돌격대장", icon: "w", of: ["w", "a4", "a5"], text: "뛰어들어 쉬지 않고 베는 검. 쓰러뜨릴수록 세져요.", tiers: [{ text: "공격 +22%", mod: { atk: 22 } }, { text: "흡혈 +4%, 이 특성의 기술 대기 -20%", mod: { suck: 4, cd: 20 } }, { text: "쓰러뜨릴 때마다 10초 동안 공격 +4%, 열 번까지", sp: "rampage" }] }] },
    bow: { name: "궁수", me: "세아", arm: "활", reach: 175, k: { hp: .95, atk: 1.06, mp: 1, spd: 5, crit: 3 }, text: "멀리서 쏘고 물러나며 싸워요. 세 번째 화살은 적을 꿰뚫어요.",
      combo: [{ d: .34, at: .09, next: .25, mul: .95, kb: 60, shot: { kind: "arrow", v: 360, life: .52 } }, { d: .34, at: .09, next: .25, mul: .95, kb: 60, shot: { kind: "arrow", v: 360, life: .52 } }, { d: .46, at: .15, next: .37, mul: 1.7, kb: 210, heavy: 1, shot: { kind: "arrow", v: 430, life: .5, pierce: 1, big: 1 } }],
      skills: {
        q: { name: "부채 화살", type: "fan", icon: "fan", lv: 1, mp: 12, cd: 4, mul: .95, n: 5, fan: .95, shot: { kind: "arrow", v: 350, life: .42 }, text: "화살 다섯 대를 부채꼴로 쏘아요. 가까이서 쏘면 여러 대가 박혀요.", more: "여덟 대를 쏘아요.", upN: 8 },
        w: { name: "물러나 쏘기", type: "back", icon: "back", lv: 2, mp: 12, cd: 5, mul: 1, n: 3, fan: .3, shot: { kind: "arrow", v: 380, life: .5 }, text: "뒤로 훌쩍 물러나며 세 대를 쏘아요. 물러나는 동안은 안 맞아요.", more: "2초 동안 공격이 모두 치명타가 돼요." },
        e: { name: "꿰뚫는 화살", type: "lance", once: 1, icon: "lance", lv: 3, mp: 16, cd: 4, mul: 2.3, shot: { kind: "lance", v: 520, life: .55, pierce: 1, rad: 13 }, text: "힘껏 당긴 화살이 줄지어 선 적을 모두 꿰뚫어요.", more: "처음 맞은 자리가 크게 터져요.", upBoom: 44 },
        r: { name: "화살비", type: "rain", icon: "rain", lv: 5, mp: 38, cd: 16, mul: .72, n: 11, r: 64, text: "적이 모인 곳에 두 숨 동안 화살을 퍼부어요.", more: "더 넓게 쏟아지고 맞은 적이 비틀거려요." },
        a1: { name: "매의 눈", type: "buff", icon: "eye", lv: 7, mp: 20, cd: 18, mul: 0, dur: 9, buff: { crit: 30, atk: 25 }, text: "아홉 초 동안 치명타가 30%, 공격이 25% 올라요.", more: "열네 초로 길어져요." },
        a2: { name: "연발 사격", type: "barrage", icon: "barrage", lv: 9, mp: 20, cd: 7, mul: .85, n: 12, upN: 18, shot: { kind: "arrow", v: 400, life: .5 }, text: "걸으면서 가까운 적에게 열두 대를 빠르게 쏘아요.", more: "열여덟 대를 쏘아요." },
        a3: { name: "덫 놓기", type: "trap", icon: "trap", lv: 12, mp: 16, cd: 6, mul: 2.4, n: 3, upN: 5, r: 46, text: "발밑에 덫 셋을 놓아요. 적이 밟으면 터져요.", more: "덫 다섯을 놓아요." },
        a4: { name: "숨 멈춘 한 발", type: "lance", icon: "snipe", lv: 15, mp: 26, cd: 8, mul: 5.2, sure: 1, once: 1, shot: { kind: "lance", v: 700, life: .5, pierce: 1, rad: 12 }, text: "숨을 멈추고 쏘는 센 한 발. 반드시 치명타예요.", more: "처음 맞은 자리가 크게 터져요.", upBoom: 48 },
        a5: { name: "매 부르기", type: "pet", icon: "hawk", pet: "hawk", lv: 20, mp: 30, cd: 16, mul: .8, dur: 12, gap: .5, shot: { kind: "feather", v: 330, life: .7, home: 1, pierce: 1 }, text: "매가 열두 초 동안 따라다니며 깃털을 날려요.", more: "매가 두 배로 자주 쏘아요." } },
      paths: [
        { name: "명사수", icon: "snipe", of: ["e", "a1", "a4"], text: "한 발 한 발이 센 활. 우두머리에게 좋아요.", tiers: [{ text: "치명타 +12%, 이 특성의 기술 피해 +25%", mod: { crit: 12, dmg: 25 } }, { text: "치명타 피해 +70%", mod: { critX: 70 } }, { text: "치명타가 터질 때마다 모든 기술 대기가 0.4초 줄어요", sp: "keen" }] },
        { name: "폭풍 사격", icon: "fan", of: ["q", "r", "a2"], text: "화살로 하늘을 덮는 활. 몰려오는 적에게 좋아요.", tiers: [{ text: "이 특성의 기술 피해 +45%", mod: { dmg: 45 } }, { text: "기력 +30%, 이 특성의 기술 대기 -20%", mod: { mp: 30, cd: 20 } }, { text: "이 특성의 화살이 맞으면 옆 적에게 한 번 튀어요", sp: "bounce" }] },
        { name: "덫사냥꾼", icon: "trap", of: ["w", "a3", "a5"], text: "덫과 매가 대신 싸우는 활. 물러나며 싸워요.", tiers: [{ text: "이 특성의 기술 피해 +40%", mod: { dmg: 40 } }, { text: "걸음 +10%, 방어 +25%", mod: { spd: 10, def: 25 } }, { text: "매가 두 마리, 덫이 두 배가 돼요", sp: "double" }] }] },
    staff: { name: "마법사", me: "별하", arm: "지팡이", reach: 165, k: { hp: .82, atk: 1.08, mp: 1.5, spd: 0, crit: 0 }, text: "약하지만 한 번에 여럿을 쓸어버려요. 기력이 많아 기술을 자주 써요.",
      combo: [{ d: .40, at: .12, next: .31, mul: .95, kb: 60, shot: { kind: "bolt", v: 230, life: .75, home: 1, boom: 20 } }, { d: .40, at: .12, next: .31, mul: .95, kb: 60, shot: { kind: "bolt", v: 230, life: .75, home: 1, boom: 20 } }, { d: .52, at: .17, next: .43, mul: 1.6, kb: 170, heavy: 1, shot: { kind: "bolt", v: 230, life: .75, home: 1, boom: 40, big: 1 } }],
      skills: {
        q: { name: "불꽃 고리", type: "burst", icon: "fire", lv: 1, mp: 14, cd: 4.5, mul: 1.9, r: 60, col: "fire", text: "둘레로 불길을 터뜨려 적을 멀리 밀어내요.", more: "더 큰 불길이 한 번 더 터져요." },
        w: { name: "눈 깜짝", type: "blink", icon: "blink", lv: 2, mp: 14, cd: 4.5, mul: 1.3, r: 48, stun: 1.2, col: "ice", text: "앞으로 순간 이동해요. 떠난 자리가 얼어붙어 적이 멈춰요.", more: "도착한 자리도 함께 얼어붙어요." },
        e: { name: "얼음 창", type: "lance", icon: "ice", lv: 3, mp: 16, cd: 3.5, mul: 1.7, stun: .9, shot: { kind: "ice", v: 360, life: .6, pierce: 1, rad: 14 }, text: "적을 뚫고 나가는 얼음 창이에요. 맞은 적은 잠깐 얼어요.", more: "세 자루를 던져요.", upN: 3 },
        r: { name: "벼락 폭풍", type: "storm", icon: "bolt", lv: 5, mp: 44, cd: 16, mul: 1.05, n: 10, r: 24, text: "둘레의 적에게 벼락이 열 번 떨어져요.", more: "열여섯 번 떨어져요.", upN: 16 },
        a1: { name: "불덩이", type: "fan", icon: "ball", lv: 7, mp: 16, cd: 4, mul: 2.1, n: 1, upN: 3, fan: .5, shot: { kind: "ball", v: 260, life: .8, rad: 11, boom: 46 }, text: "큰 불덩이를 던져요. 맞으면 둘레까지 터져요.", more: "셋을 한꺼번에 던져요." },
        a2: { name: "눈보라", type: "field", icon: "snow", lv: 9, mp: 24, cd: 10, mul: .42, r: 58, dur: 5, col: "snow", stun: .6, text: "적이 모인 곳에 다섯 초 동안 눈보라가 쳐요. 안에 있으면 자꾸 얼어요.", more: "더 넓게 불어요." },
        a3: { name: "번개 사슬", type: "chain", icon: "chain", lv: 12, mp: 18, cd: 5, mul: 1.9, n: 6, upN: 10, text: "번개가 적에서 적으로 여섯 번 옮겨 가요.", more: "열 번 옮겨 가요." },
        a4: { name: "불바다", type: "field", icon: "flame", lv: 15, mp: 28, cd: 11, mul: .62, r: 60, dur: 5, col: "fire", text: "적이 모인 곳을 다섯 초 동안 불바다로 만들어요.", more: "더 넓게 타올라요." },
        a5: { name: "번개 구슬", type: "pet", icon: "orb", pet: "orb", lv: 20, mp: 34, cd: 16, mul: .9, dur: 12, gap: .55, zap: 1, text: "구슬이 열두 초 동안 따라다니며 가까운 적에게 번개를 쏘아요.", more: "두 배로 자주 쏘아요." } },
      paths: [
        { name: "불", icon: "fire", of: ["q", "a1", "a4"], text: "태우고 터뜨리는 마법. 쓰러진 적이 또 터져요.", tiers: [{ text: "이 특성의 기술 피해 +30%", mod: { dmg: 30 } }, { text: "이 특성의 기술에 맞은 적이 3초 동안 타요", sp: "ignite" }, { text: "타던 적이 쓰러지면 크게 터져요", sp: "pyre" }] },
        { name: "얼음", icon: "ice", of: ["e", "w", "a2"], text: "멈추고 부수는 마법. 안전하게 싸워요.", tiers: [{ text: "이 특성의 기술 피해 +30%", mod: { dmg: 30 } }, { text: "방어 +25%, 이 특성의 기술 대기 -20%", mod: { def: 25, cd: 20 } }, { text: "멈춘 적에게 주는 피해가 1.6배", sp: "shatter" }] },
        { name: "번개", icon: "bolt", of: ["r", "a3", "a5"], text: "쉬지 않고 떨어지는 마법. 기술을 자주 써요.", tiers: [{ text: "이 특성의 기술 피해 +30%", mod: { dmg: 30 } }, { text: "기력 +30%, 모든 기술 대기 -10%", mod: { mp: 30, cool: 10 } }, { text: "기술이 맞을 때 25%로 벼락이 하나 더 떨어져요", sp: "sparks" }] }] },
    twin: { name: "그림자", me: "그루", arm: "쌍단검", reach: 48, k: { hp: .95, atk: .84, mp: 1, spd: 10, crit: 9 }, text: "가장 빠르고 치명타가 잘 터져요. 적 뒤로 파고들어 몰아쳐요.",
      combo: [{ d: .21, at: .04, next: .12, r: 30, half: 1.1, mul: .66, kb: 40, step: 80 }, { d: .21, at: .04, next: .12, r: 30, half: 1.1, mul: .66, kb: 40, step: 80 }, { d: .21, at: .04, next: .12, r: 30, half: 1.1, mul: .72, kb: 50, step: 80 }, { d: .38, at: .08, next: .28, r: 38, half: 1.6, mul: 1.5, kb: 210, step: 190, heavy: 1 }],
      skills: {
        q: { name: "칼날 부채", type: "fan", icon: "dagger", lv: 1, mp: 12, cd: 4, mul: 1, n: 10, fan: 6.283, shot: { kind: "dagger", v: 300, life: .28, pierce: 1 }, text: "단검 열 자루를 사방으로 뿌려요.", more: "열여섯 자루를 뿌려요.", upN: 16 },
        w: { name: "그림자 베기", type: "shadow", icon: "shadow", lv: 2, mp: 13, cd: 4.5, mul: 1.8, text: "가까운 적의 등 뒤로 스며들어 베어요. 반드시 치명타예요.", more: "이 기술로 쓰러뜨리면 바로 또 쓸 수 있어요." },
        e: { name: "연막", type: "burst", icon: "smoke", lv: 3, mp: 15, cd: 7, mul: .7, r: 62, stun: 1.5, col: "smoke", hide: 1, text: "연막을 터뜨려 둘레의 적을 멈추고, 잠깐 안 맞아요. 2초 동안 공격이 모두 치명타예요.", more: "체력도 조금 돌아와요." },
        r: { name: "그림자 난무", type: "flurry", icon: "flurry", lv: 5, mp: 38, cd: 15, mul: .78, n: 10, text: "그림자가 되어 둘레의 적을 열 번 베어요. 그동안은 안 맞아요.", more: "열다섯 번 베어요.", upN: 15 },
        a1: { name: "춤추는 칼날", type: "orbit", icon: "orbit", lv: 7, mp: 20, cd: 11, mul: .7, n: 4, upN: 6, dur: 6, text: "단검 넷이 여섯 초 동안 몸 둘레를 돌아요.", more: "여섯 자루가 돌아요." },
        a2: { name: "그림자 분신", type: "pet", icon: "clone", pet: "shade", lv: 9, mp: 26, cd: 16, mul: .8, dur: 12, gap: .5, shot: { kind: "dagger", v: 330, life: .6, home: 1 }, text: "그림자 하나가 열두 초 동안 곁에서 단검을 던져요.", more: "두 배로 자주 던져요." },
        a3: { name: "독병 던지기", type: "field", icon: "vial", lv: 12, mp: 18, cd: 7, mul: .5, r: 52, dur: 5, col: "mist", text: "적이 모인 곳에 독병을 던져 다섯 초 동안 독안개를 피워요.", more: "더 넓게 퍼져요." },
        a4: { name: "단검 세례", type: "barrage", icon: "barrage", lv: 15, mp: 22, cd: 8, mul: .6, n: 14, upN: 21, shot: { kind: "dagger", v: 360, life: .45 }, text: "걸으면서 가까운 적에게 단검 열네 자루를 던져요.", more: "스물한 자루를 던져요." },
        a5: { name: "맹독 칠하기", type: "buff", icon: "venom", lv: 20, mp: 24, cd: 18, mul: 0, dur: 10, buff: { venom: 1, suck: 3, atk: 25 }, text: "열 초 동안 때리는 적마다 독이 스며요. 공격이 25%, 흡혈이 3% 올라요.", more: "열다섯 초로 길어져요." } },
      paths: [
        { name: "칼날", icon: "dagger", of: ["q", "a1", "a4"], text: "단검을 뿌리는 그림자. 거리를 두고도 싸워요.", tiers: [{ text: "이 특성의 기술 피해 +30%", mod: { dmg: 30 } }, { text: "치명타 +8%, 이 특성의 기술 대기 -20%", mod: { crit: 8, cd: 20 } }, { text: "어떤 기술을 써도 단검 여덟 자루가 함께 흩어져요", sp: "knives" }] },
        { name: "그림자", icon: "shadow", of: ["w", "r", "a2"], text: "등 뒤에서 끝내는 그림자. 한 명씩 빠르게 지워요.", tiers: [{ text: "치명타 피해 +50%, 공격 +10%", mod: { critX: 50, atk: 10 } }, { text: "걸음 +8%, 이 특성의 기술 피해 +45%", mod: { spd: 8, dmg: 45 } }, { text: "이 특성의 기술로 쓰러뜨리면 그 기술을 바로 또 쓸 수 있어요", sp: "reset" }] },
        { name: "독안개", icon: "vial", of: ["e", "a3", "a5"], text: "서서히 녹이는 그림자. 몰려오는 적에게 좋아요.", tiers: [{ text: "이 특성의 기술에 맞은 적에게 독이 스며요", sp: "venom" }, { text: "체력 +15%, 독과 이 특성의 기술 피해 +70%", mod: { hp: 15, dmg: 70, dot: 70 } }, { text: "독이 스민 적이 쓰러지면 독안개가 퍼져요", sp: "plague" }] }] },
    spear: { name: "창술사", me: "마루", arm: "창", reach: 76, k: { hp: 1.06, atk: 1, mp: 1, spd: 4, crit: 2 }, text: "긴 창으로 찌르고 휩쓸어요. 창끝에 맞히면 더 아프고, 받아치기로 되갚아요.",
      combo: [{ d: .32, at: .08, next: .21, r: 68, half: .42, mul: 1, kb: 70, step: 50, thrust: 1, tip: 1 }, { d: .32, at: .08, next: .21, r: 68, half: .42, mul: 1.1, kb: 80, step: 50, thrust: 1, tip: 1 }, { d: .5, at: .14, next: .39, r: 62, half: 2, mul: 1.9, kb: 235, step: 90, heavy: 1, tip: 1 }],
      skills: {
        q: { name: "몰아 찌르기", type: "jab", icon: "jab", lv: 1, mp: 12, cd: 4, mul: .85, n: 5, upN: 8, r: 92, text: "앞으로 다섯 번 빠르게 찔러요. 줄지어 선 적을 모두 꿰어요.", more: "여덟 번 찔러요." },
        w: { name: "뛰어들기", type: "leap", icon: "leap", lv: 2, mp: 14, cd: 5, mul: 2.8, r: 56, text: "적에게 뛰어올라 내리찍어요. 떠 있는 동안은 안 맞아요.", more: "이 기술로 쓰러뜨리면 바로 또 쓸 수 있어요." },
        e: { name: "받아치기", type: "parry", icon: "parry", lv: 3, mp: 12, cd: 6, mul: 3.2, r: 84, text: "0.8초 동안 창을 세워요. 그사이 맞으면 막아 내고 둘레를 크게 되받아쳐요.", more: "막아 내면 체력과 기력이 돌아와요." },
        r: { name: "용오름", type: "lance", icon: "dragon", lv: 5, mp: 38, cd: 15, mul: 2.5, shot: { kind: "dragon", v: 210, life: 1.35, pierce: 1, rad: 27, again: .2 }, text: "바람 용을 불러내요. 지나가는 길의 적을 여러 번 물어요.", more: "용이 셋으로 갈라져요.", upN: 3 },
        a1: { name: "창 던지기", type: "lance", icon: "spearthrow", lv: 7, mp: 16, cd: 4, mul: 3, shot: { kind: "spear", v: 520, life: .55, pierce: 1, rad: 13 }, text: "창을 힘껏 던져 줄지어 선 적을 꿰뚫어요.", more: "세 자루를 던져요.", upN: 3 },
        a2: { name: "풍차 돌리기", type: "spin", icon: "mill", lv: 9, mp: 16, cd: 5, mul: 1.05, text: "창을 크게 돌려 둘레를 세 번 쓸어요. 돌면서도 걸을 수 있어요.", more: "둘레의 적을 끌어당겨요." },
        a3: { name: "창비", type: "rain", icon: "spearrain", lv: 12, mp: 26, cd: 9, mul: 1, n: 8, r: 60, text: "적이 모인 곳에 창이 쏟아져요.", more: "더 넓게 쏟아지고 맞은 적이 비틀거려요." },
        a4: { name: "용의 숨", type: "buff", icon: "drake", lv: 15, mp: 24, cd: 18, mul: 0, dur: 9, buff: { atk: 35, crit: 12, spd: 12 }, text: "아홉 초 동안 공격이 35%, 치명타와 걸음이 12% 올라요.", more: "열네 초로 길어져요." },
        a5: { name: "땅 울림 꽂기", type: "ripple", icon: "ripple", lv: 20, mp: 30, cd: 10, mul: 2.3, n: 3, upN: 5, text: "창을 땅에 꽂아 울림이 세 겹으로 퍼져요. 갈수록 넓어져요.", more: "다섯 겹으로 퍼져요." } },
      paths: [
        { name: "용기사", icon: "dragon", of: ["r", "w", "a4"], text: "용과 함께 뛰어드는 창. 높이 뛰고 크게 물어요.", tiers: [{ text: "이 특성의 기술 피해 +35%", mod: { dmg: 35 } }, { text: "공격 +15%, 이 특성의 기술 대기 -20%", mod: { atk: 15, cd: 20 } }, { text: "기술을 세 번 쓸 때마다 작은 용이 날아가요", sp: "drake" }] },
        { name: "창끝", icon: "jab", of: ["q", "a1", "a3"], text: "거리를 재는 창. 끝에 맞힐수록 세져요.", tiers: [{ text: "치명타 +10%, 이 특성의 기술 피해 +25%", mod: { crit: 10, dmg: 25 } }, { text: "치명타 피해 +55%", mod: { critX: 55 } }, { text: "창끝에 맞힌 공격은 꼭 치명타이고 모든 기술 대기가 0.4초 줄어요", sp: "point" }] },
        { name: "문지기", icon: "parry", of: ["e", "a2", "a5"], text: "물러서지 않는 창. 막고 되갚아요.", tiers: [{ text: "방어 +35%, 체력 +15%", mod: { def: 35, hp: 15 } }, { text: "이 특성의 기술 피해 +85%, 대기 -20%", mod: { dmg: 85, cd: 20 } }, { text: "맞을 때 35%로 저절로 받아쳐요", sp: "riposte" }] }] },
    caller: { name: "소환사", me: "다온", arm: "등불", reach: 160, k: { hp: .92, atk: .95, mp: 1.35, spd: 2, crit: 0 }, text: "숲의 친구들을 불러 함께 싸워요. 친구가 많을수록 든든해요.",
      combo: [{ d: .38, at: .11, next: .29, mul: .85, kb: 50, shot: { kind: "wisp", v: 230, life: .8, home: 1 } }, { d: .38, at: .11, next: .29, mul: .85, kb: 50, shot: { kind: "wisp", v: 230, life: .8, home: 1 } }, { d: .5, at: .16, next: .41, mul: 1.5, kb: 160, heavy: 1, shot: { kind: "wisp", v: 230, life: .85, home: 1, boom: 34, big: 1 } }],
      skills: {
        q: { name: "여우 부르기", type: "pet", icon: "foxcall", pet: "fox", lv: 1, mp: 14, cd: 7, mul: .95, dur: 14, gap: .6, bite: 1, duo: 1, text: "여우가 열네 초 동안 달려들어 물어요. 다시 부르면 새 여우가 와요.", more: "두 마리가 와요." },
        w: { name: "나비 걸음", type: "blink", icon: "moth", lv: 2, mp: 14, cd: 5, mul: 1.4, r: 50, stun: .8, col: "leaf", text: "나비가 되어 앞으로 옮겨 가요. 떠난 자리에 꽃잎이 터져 적이 멈춰요.", more: "도착한 자리에도 꽃잎이 터져요." },
        e: { name: "나비 떼", type: "fan", icon: "moths", lv: 3, mp: 14, cd: 3.5, mul: .85, n: 5, upN: 8, fan: 1.6, shot: { kind: "moth", v: 190, life: 1.5, home: 1, rad: 10 }, text: "나비 다섯이 적을 찾아 날아가요.", more: "여덟 마리가 날아가요." },
        r: { name: "큰곰 부르기", type: "pet", icon: "bear", pet: "bear", lv: 5, mp: 40, cd: 18, mul: 1.25, dur: 14, gap: 1.1, bite: 1, slam: 42, text: "큰곰이 열네 초 동안 적을 내리쳐요. 둘레가 다 맞아요.", more: "두 배로 자주 내리쳐요." },
        a1: { name: "모여라!", type: "buff", icon: "callbell", lv: 7, mp: 20, cd: 17, mul: 0, dur: 9, buff: { atk: 20, pack: 50 }, text: "아홉 초 동안 공격이 20%, 친구들의 피해가 50% 올라요.", more: "열네 초로 길어져요." },
        a2: { name: "덩굴 마당", type: "field", icon: "vine", lv: 9, mp: 22, cd: 9, mul: .5, r: 60, dur: 5, col: "vine", stun: .6, text: "적이 모인 곳에 다섯 초 동안 덩굴이 자라요. 안에 있으면 자꾸 발이 묶여요.", more: "더 넓게 자라요." },
        a3: { name: "부엉이 부르기", type: "pet", icon: "owl", pet: "owl", lv: 12, mp: 26, cd: 14, mul: .8, dur: 14, gap: .5, shot: { kind: "feather", v: 330, life: .7, home: 1, pierce: 1 }, text: "부엉이가 열네 초 동안 따라다니며 깃털을 날려요.", more: "두 배로 자주 날려요." },
        a4: { name: "한꺼번에!", type: "release", icon: "burst4", lv: 15, mp: 24, cd: 7, mul: 1.25, r: 58, text: "부른 친구마다 제자리에서 크게 울려요. 친구가 많을수록 세요. 없으면 내 둘레가 울려요.", more: "친구들이 네 초 더 머물러요." },
        a5: { name: "돌거북 부르기", type: "pet", icon: "turtle", pet: "turtle", lv: 20, mp: 30, cd: 16, mul: 1.35, dur: 15, gap: 2, bite: 1, slam: 50, guard: 5, text: "돌거북이 열다섯 초 동안 함께 싸우고, 다섯 초마다 한 번 막아 주는 물방울을 씌워 줘요.", more: "두 배로 자주 내리쳐요." } },
      paths: [
        { name: "숲 친구", icon: "foxcall", of: ["q", "r", "a3"], text: "친구를 잔뜩 부르는 소환사. 가장 북적여요.", tiers: [{ text: "이 특성의 기술 피해 +10%", mod: { dmg: 10 } }, { text: "체력 +15%, 친구들의 피해 +5%", mod: { hp: 15, pack: 5 } }, { text: "부른 친구가 한 마리씩 더 와요", sp: "pack" }] },
        { name: "나비 마당", icon: "moths", of: ["e", "w", "a2"], text: "꽃과 나비로 덮는 소환사. 몰려오는 적에게 좋아요.", tiers: [{ text: "이 특성의 기술 피해 +70%", mod: { dmg: 70 } }, { text: "기력 +30%, 모든 기술 대기 -10%", mod: { mp: 30, cool: 10 } }, { text: "적이 쓰러진 자리에서 나비 둘이 날아올라요", sp: "moths" }] },
        { name: "방울지기", icon: "callbell", of: ["a1", "a4", "a5"], text: "친구들을 이끄는 소환사. 단단하게 버텨요.", tiers: [{ text: "방어 +25%, 체력 +15%", mod: { def: 25, hp: 15 } }, { text: "이 특성의 기술 피해 +45%", mod: { dmg: 45 } }, { text: "어떤 기술을 써도 친구들이 바로 한 번 더 공격해요", sp: "chorus" }] }] }
  };
  /* 기술마다 하나씩 붙이는 성질. 다섯 단계부터. no는 못 붙이는 부품 */
  const RUNES = {
    fire: { name: "불씨", col: "#ff8c3c", text: "맞은 적이 3초 동안 타요. 다 타면 준 피해의 절반만큼 더 아파요.", no: ["buff"] },
    ice: { name: "서리", col: "#8fd8f5", text: "맞은 적이 20%로 얼어붙어요. 우두머리는 빨리 비틀거려요.", no: ["buff"] },
    bolt: { name: "벼락", col: "#ffe27a", text: "맞으면 옆에 있는 적에게 40%의 피해가 튀어요.", no: ["buff"] },
    blood: { name: "피", col: "#ff6a72", text: "이 기술로 준 피해의 3%만큼 체력이 차요.", no: ["buff"] },
    echo: { name: "메아리", col: "#c49af5", text: "0.5초 뒤 같은 자리에서 한 번 더 울려 터져요.", no: ["buff"] },
    quick: { name: "빠름", col: "#7fd98a", text: "대기 시간이 30% 줄고 기력도 30% 덜 들어요.", no: [] }
  };
  const PATHAT = [5, 15, 25], RUNEAT = 5;

  const PASSIVE = {
    str: { name: "힘 기르기", pas: 1, text: "공격력이 한 단계에 6%씩 올라요. 10단계부터는 1%씩, 끝없이요." },
    vit: { name: "몸 다지기", pas: 1, text: "체력이 한 단계에 8%씩 올라요. 10단계부터는 1%씩, 끝없이요." },
    spi: { name: "숨 고르기", pas: 1, text: "기력이 한 단계에 10%씩 늘고 더 빨리 차요. 10단계부터는 1%씩, 끝없이요." }
  };

  /* 능력치. 레벨이 오를 때마다 셋씩 찍는다 */
  const STAT = {
    str: { name: "힘", icon: "str", text: "공격력 +2" },
    vit: { name: "체력", icon: "vit", text: "체력 +12, 방어 +1" },
    dex: { name: "날램", icon: "roll", text: "치명타 +0.4%, 걸음 +0.2%" },
    mnd: { name: "마음", icon: "spi", text: "기력 +4, 기술 피해 +1%" }
  };
  const PLAN = { sword: ["str", "str", "vit"], bow: ["str", "dex", "str"], staff: ["str", "mnd", "mnd"], twin: ["str", "dex", "dex"], spear: ["str", "vit", "dex"], caller: ["str", "mnd", "vit"] };
  /* 밤의 탑에 나오는 적. 층이 오를수록 hp · atk 배로 세진다 */
  const DEEP = { base: 1.6, hp: 1.13, atk: 1.095, xp: 1.115, kinds: [["wolf", 1.7], ["bat", 1.4], ["shroom", 1.8], ["bones", .8], ["lamp", 1], ["guard", .5]], boss: [["mane", 1.3], ["warden", .3]] };

  /* 적. atks: leap 덮치기 · charge 달려들기 · swing 휘두르기 · shot 쏘기 · slam 내려찍기
     range 이만큼 가까우면 시작, wind 예고 시간, dur 움직이는 시간 */
  const FOES = {
    slime: { name: "말랑이", art: "slime", look: "a", o: { c: ["#2f7fa8", "#4db4d8", "#a5ecf2"], leaf: 1 }, hp: 44, atk: 11, xp: 6, gold: 4, spd: 34, see: 110, rad: 8, hop: 1, atks: [{ k: "leap", range: 52, wind: .5, dur: .34, v: 170, mul: 1, cd: 1.1 }] },
    rabbit: { name: "뿔토끼", art: "rabbit", look: "a", o: { c: ["#a06a48", "#d29a6c", "#f3cfa2"] }, hp: 72, atk: 15, xp: 9, gold: 6, spd: 48, see: 110, rad: 8, hop: 1, atks: [{ k: "charge", range: 100, wind: .65, dur: .55, v: 230, mul: 1.2, cd: 1.5 }] },
    thief: { name: "들도둑", art: "thief", hp: 130, atk: 18, xp: 13, gold: 13, spd: 56, see: 120, rad: 8, arm: "#b9c2cf", atks: [{ k: "swing", range: 30, wind: .45, dur: .22, r: 36, half: 1, mul: 1.1, cd: .9 }] },
    wolf: { name: "그늘늑대", art: "wolf", look: "a", o: { c: ["#3a3558", "#5b5482", "#8b83b3"], eye: "#ffd45e" }, big: .8, hp: 350, atk: 34, xp: 20, gold: 12, spd: 78, see: 165, rad: 10, atks: [{ k: "leap", range: 74, wind: .42, dur: .32, v: 260, mul: 1, cd: 1 }] },
    shroom: { name: "투덜버섯", art: "shroom", look: "a", o: { c: ["#7a3b7e", "#a95aa8", "#d58acb"] }, hp: 300, atk: 28, xp: 18, gold: 14, spd: 24, see: 150, rad: 9, atks: [{ k: "shot", range: 140, wind: .6, dur: .1, n: 3, fan: .7, v: 95, mul: .9, cd: 1.6, col: "#e08ad6" }] },
    bat: { name: "종지기박쥐", art: "bat", look: "a", o: { c: ["#3b2a5e", "#5d4295", "#8765c4"] }, hp: 420, atk: 46, xp: 22, gold: 12, spd: 84, see: 150, rad: 8, fly: 14, atks: [{ k: "leap", range: 80, wind: .38, dur: .4, v: 240, mul: 1, cd: .9 }] },
    bones: { name: "뼈다귀 병사", art: "bones", hp: 880, atk: 60, xp: 34, gold: 20, spd: 46, see: 140, rad: 8, arm: "#cfc5ad", atks: [{ k: "swing", range: 32, wind: .5, dur: .24, r: 40, half: 1.1, mul: 1.1, cd: .9 }] },
    lamp: { name: "길잃은 등불", art: "lamp", look: "a", o: { c: ["#3d5a80", "#6c93b8"] }, hp: 640, atk: 52, xp: 32, gold: 24, spd: 34, see: 170, rad: 8, fly: 8, atks: [{ k: "shot", range: 150, wind: .6, dur: .1, n: 1, fan: 0, v: 88, mul: 1.1, cd: 1.8, col: "#ffcf6a", home: 1 }, { k: "shot", range: 90, wind: .8, dur: .1, n: 8, fan: 6.283, v: 80, mul: .9, cd: 3, col: "#ffcf6a" }] },
    guard: { name: "녹슨 파수꾼", art: "guard", hp: 2100, atk: 76, xp: 80, gold: 45, spd: 38, see: 150, rad: 10, arm: "#a9b0d2", big: 1.15, tough: 1, atks: [{ k: "swing", range: 38, wind: .6, dur: .26, r: 50, half: 1.3, mul: 1.2, cd: 1.5 }, { k: "slam", range: 80, wind: .85, dur: .2, r: 46, mul: 1.5, cd: 4 }] },
    frog: { name: "늪개구리", art: "frog", look: "a", o: { c: ["#3a6a3c", "#5f9a4c", "#a5d070"], dot: "#ffd45e" }, hp: 2380, atk: 110, xp: 60, gold: 30, spd: 60, see: 150, rad: 11, hop: 1, atks: [{ k: "leap", range: 95, wind: .5, dur: .42, v: 230, mul: 1, cd: 1.1 }, { k: "shot", range: 130, wind: .5, dur: .1, n: 2, fan: .3, v: 120, mul: .8, cd: 2.6, col: "#8fd068" }] },
    reed: { name: "늪도깨비", art: "reed", hp: 3640, atk: 125, xp: 78, gold: 42, spd: 58, see: 150, rad: 9, arm: "#c9a24c", atks: [{ k: "swing", range: 36, wind: .48, dur: .24, r: 46, half: 1.2, mul: 1.1, cd: .9 }, { k: "charge", range: 130, wind: .6, dur: .45, v: 260, mul: 1.2, cd: 4 }] },
    wisp: { name: "도깨비불", art: "lamp", look: "w", o: { c: ["#2f7f8f", "#7fdcc0"] }, hp: 1960, atk: 106, xp: 62, gold: 30, spd: 40, see: 170, rad: 8, fly: 9, atks: [{ k: "shot", range: 150, wind: .55, dur: .1, n: 3, fan: .9, v: 90, mul: .9, cd: 2, col: "#7fdcc0", home: 1 }] },
    hare: { name: "눈뿔토끼", art: "rabbit", look: "w", o: { c: ["#8fa8d0", "#dfe9f8", "#ffffff"] }, big: 1.2, hp: 4760, atk: 154, xp: 105, gold: 40, spd: 66, see: 140, rad: 10, hop: 1, atks: [{ k: "charge", range: 120, wind: .55, dur: .55, v: 290, mul: 1.2, cd: 1.3 }] },
    crystal: { name: "고드름 넋", art: "crystal", look: "a", o: { c: ["#3f7fc0", "#7fc4f0", "#dff6ff"] }, hp: 4200, atk: 142, xp: 110, gold: 48, spd: 34, see: 170, rad: 10, fly: 7, atks: [{ k: "shot", range: 155, wind: .6, dur: .1, n: 5, fan: 1.1, v: 115, mul: .9, cd: 1.9, col: "#a8e4ff" }, { k: "slam", range: 50, wind: .7, dur: .2, r: 44, mul: 1.2, cd: 3 }] },
    yeti: { name: "털보 눈사람", art: "yeti", look: "a", o: { c: ["#8fa8d0", "#cfdff4", "#ffffff"] }, hp: 12600, atk: 180, xp: 230, gold: 90, spd: 44, see: 150, rad: 15, tough: 1, atks: [{ k: "slam", range: 62, wind: .8, dur: .25, r: 58, mul: 1.4, cd: 1.6 }, { k: "leap", range: 120, wind: .7, dur: .4, v: 260, mul: 1.1, cd: 3.4 }] },
    lizard: { name: "불도마뱀", art: "lizard", look: "a", o: { c: ["#7a2430", "#c8443a", "#ff8c5c"] }, hp: 9520, atk: 198, xp: 190, gold: 70, spd: 74, see: 160, rad: 12, atks: [{ k: "charge", range: 130, wind: .5, dur: .5, v: 280, mul: 1.1, cd: 1.5 }, { k: "shot", range: 120, wind: .55, dur: .1, n: 4, fan: .6, v: 130, mul: .8, cd: 2.2, col: "#ff9a4c" }] },
    crow: { name: "재까마귀", art: "bat", look: "c", o: { c: ["#241c26", "#4a3640", "#8a5a5c"] }, big: 1.2, hp: 6720, atk: 186, xp: 160, gold: 55, spd: 98, see: 170, rad: 9, fly: 16, atks: [{ k: "leap", range: 100, wind: .36, dur: .42, v: 290, mul: 1, cd: .9 }] },
    coal: { name: "숯병사", art: "coal", hp: 16800, atk: 222, xp: 330, gold: 120, spd: 48, see: 150, rad: 10, arm: "#ff8c3c", big: 1.1, tough: 1, atks: [{ k: "swing", range: 40, wind: .5, dur: .26, r: 54, half: 1.3, mul: 1.1, cd: 1.1 }, { k: "slam", range: 80, wind: .75, dur: .2, r: 52, mul: 1.4, cd: 3.6 }] },
    imugi: { name: "이무기", title: "안개를 삼킨 물뱀", art: "imugi", look: "a", o: { c: ["#1f5a5a", "#2f8f86", "#7fdcc0"], fin: "#ffb35c" }, boss: 1, main: 5, hp: 420000, atk: 148, xp: 2600, gold: 1500, spd: 46, see: 260, rad: 30, atks: [{ k: "swing", range: 80, wind: .6, dur: .3, r: 100, half: 1.1, mul: 1.2, cd: 1 }, { k: "charge", range: 260, wind: .9, dur: .7, v: 330, mul: 1.4, cd: 4 }, { k: "shot", range: 400, wind: .7, dur: .5, n: 7, fan: 1.5, v: 120, mul: .8, cd: 3, col: "#7fdcc0", waves: 4 }, { k: "rain", range: 400, wind: .7, dur: .6, n: 9, r: 28, mul: 1, cd: 5 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "frog", n: 2, cd: 16, below: .6 }] },
    golem: { name: "서리 거인", title: "고개를 막아선 얼음", art: "golem", look: "a", o: { c: ["#4a6ea8", "#7fa8dc", "#cfe6fb"] }, boss: 1, main: 6, hp: 940000, atk: 194, xp: 5200, gold: 2600, spd: 36, see: 260, rad: 30, atks: [{ k: "slam", range: 90, wind: .85, dur: .35, r: 88, mul: 1.5, cd: 1.1, ring: 14 }, { k: "swing", range: 80, wind: .6, dur: .3, r: 92, half: 1.5, mul: 1.1, cd: 1 }, { k: "leap", range: 240, wind: .9, dur: .5, v: 340, mul: 1.4, cd: 4 }, { k: "shot", range: 400, wind: .7, dur: .5, n: 16, fan: 6.283, v: 95, mul: .8, cd: 3.6, col: "#a8e4ff", waves: 3 }, { k: "rain", range: 400, wind: .75, dur: .6, n: 12, r: 26, mul: 1.1, cd: 5 }] },
    fox: { name: "아홉꼬리", title: "큰 밤의 마지막 조각", art: "fox", look: "a", o: { c: ["#a8402c", "#e8703c", "#ffb06a"] }, boss: 1, main: 7, hp: 1600000, atk: 238, xp: 11000, gold: 5000, spd: 96, see: 280, rad: 24, atks: [{ k: "leap", range: 170, wind: .48, dur: .4, v: 380, mul: 1.1, cd: .9, again: 3 }, { k: "charge", range: 260, wind: .7, dur: .7, v: 400, mul: 1.4, cd: 3 }, { k: "shot", range: 400, wind: .7, dur: .4, n: 9, fan: 2.4, v: 105, mul: .8, cd: 3.4, col: "#ff9a4c", home: 1 }, { k: "rain", range: 400, wind: .6, dur: .5, n: 14, r: 26, mul: 1.1, cd: 4.4 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "crow", n: 3, cd: 18, below: .5 }] },
    crabby: { name: "집게발", art: "crab", look: "a", o: { c: ["#8c3a34", "#d9604a", "#ffa27a"] }, hp: 27000, atk: 258, xp: 430, gold: 130, spd: 62, see: 150, rad: 11, atks: [{ k: "swing", range: 34, wind: .45, dur: .24, r: 46, half: 1.1, mul: 1.1, cd: 1 }, { k: "charge", range: 130, wind: .55, dur: .5, v: 290, mul: 1.2, cd: 3 }] },
    gull: { name: "욕심쟁이 갈매기", art: "gull", look: "a", o: { c: ["#8fa0b8", "#dfe6f0", "#ffffff"] }, hp: 19000, atk: 246, xp: 380, gold: 150, spd: 104, see: 180, rad: 9, fly: 18, atks: [{ k: "leap", range: 110, wind: .36, dur: .42, v: 310, mul: 1, cd: .9 }] },
    pirate: { name: "젖은 해적", art: "pirate", hp: 38000, atk: 274, xp: 560, gold: 220, spd: 60, see: 150, rad: 9, arm: "#c9d3e0", atks: [{ k: "swing", range: 38, wind: .45, dur: .24, r: 50, half: 1.2, mul: 1.1, cd: .9 }, { k: "shot", range: 150, wind: .6, dur: .1, n: 1, fan: 0, v: 190, mul: 1.2, cd: 2.4, col: "#ffcf6a" }] },
    jelly: { name: "아기해파리", art: "jelly", look: "a", o: { c: ["#5a6ad0", "#9aa8ff", "#e6ecff"], t: "#ff9ad8" }, hp: 36000, atk: 296, xp: 760, gold: 190, spd: 38, see: 175, rad: 10, fly: 10, atks: [{ k: "shot", range: 150, wind: .6, dur: .1, n: 6, fan: 6.283, v: 88, mul: .85, cd: 1.8, col: "#ff9ad8" }, { k: "slam", range: 44, wind: .6, dur: .2, r: 46, mul: 1.1, cd: 2.4 }] },
    puffer: { name: "뿔복어", art: "puffer", look: "a", o: { c: ["#a8702c", "#f0b84a", "#ffe9a8"] }, hp: 52000, atk: 316, xp: 900, gold: 240, spd: 56, see: 150, rad: 12, fly: 6, atks: [{ k: "slam", range: 52, wind: .65, dur: .22, r: 60, mul: 1.3, cd: 1.3 }, { k: "shot", range: 130, wind: .6, dur: .1, n: 10, fan: 6.283, v: 120, mul: .8, cd: 3, col: "#ffe27a" }] },
    coralg: { name: "산호 병사", art: "coralg", hp: 80000, atk: 338, xp: 1350, gold: 330, spd: 50, see: 150, rad: 10, arm: "#ff8a9c", big: 1.1, tough: 1, atks: [{ k: "swing", range: 42, wind: .5, dur: .26, r: 56, half: 1.35, mul: 1.1, cd: 1.1 }, { k: "ray", range: 150, wind: .7, dur: .4, n: 4, len: 5, r: 18, mul: 1.1, cd: 3.4 }] },
    starbit: { name: "길잃은 별", art: "starbit", look: "a", o: { c: ["#c98a2c", "#ffd45e", "#fff7cf"] }, hp: 74000, atk: 372, xp: 1700, gold: 340, spd: 64, see: 175, rad: 10, fly: 10, atks: [{ k: "shot", range: 160, wind: .55, dur: .1, n: 5, fan: 1.2, v: 130, mul: .85, cd: 1.7, col: "#ffe27a", home: 1 }, { k: "leap", range: 100, wind: .4, dur: .38, v: 300, mul: 1, cd: 1.6 }] },
    moonhare: { name: "달토끼", art: "rabbit", look: "m", o: { c: ["#5a4fa0", "#a89af0", "#efe6ff"] }, big: 1.35, hp: 96000, atk: 394, xp: 2000, gold: 380, spd: 78, see: 160, rad: 12, hop: 1, atks: [{ k: "charge", range: 140, wind: .5, dur: .55, v: 330, mul: 1.2, cd: 1.2 }, { k: "slam", range: 60, wind: .6, dur: .2, r: 56, mul: 1.2, cd: 3 }] },
    comet: { name: "꼬리별", art: "comet", look: "a", o: { c: ["#2f6fd0", "#7fc4ff", "#ffffff"] }, hp: 84000, atk: 408, xp: 2100, gold: 400, spd: 90, see: 190, rad: 11, fly: 12, atks: [{ k: "leap", range: 150, wind: .42, dur: .5, v: 360, mul: 1.1, cd: 1, again: 1 }, { k: "ray", range: 170, wind: .75, dur: .4, n: 3, len: 6, r: 18, mul: 1, cd: 4 }] },
    lightcrab: { name: "등대게", title: "별을 업고 다니는 섬", art: "lightcrab", look: "a", o: { c: ["#7a2f34", "#c8503f", "#ff9468"] }, boss: 1, main: 8, hp: 3900000, atk: 300, xp: 26000, gold: 9000, spd: 44, see: 280, rad: 32, atks: [{ k: "swing", range: 90, wind: .55, dur: .3, r: 108, half: 1.2, mul: 1.2, cd: 1 }, { k: "slam", range: 100, wind: .8, dur: .3, r: 92, mul: 1.5, cd: 2, ring: 16 }, { k: "charge", range: 280, wind: .85, dur: .8, v: 360, mul: 1.4, cd: 4 }, { k: "ray", range: 400, wind: .9, dur: .5, n: 6, len: 9, r: 20, mul: 1.1, cd: 4 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "crabby", n: 3, cd: 18, below: .6 }] },
    medusa: { name: "물거울 여왕", title: "가라앉은 궁의 주인", art: "medusa", look: "a", o: { c: ["#4a3fa8", "#8f86f0", "#e6e0ff"], t: "#ff9ad8" }, boss: 1, main: 9, hp: 6000000, atk: 352, xp: 46000, gold: 14000, spd: 50, see: 280, rad: 28, fly: 12, atks: [{ k: "shot", range: 400, wind: .6, dur: .5, n: 12, fan: 6.283, v: 105, mul: .8, cd: 2.6, col: "#ff9ad8", waves: 4 }, { k: "ray", range: 400, wind: .85, dur: .5, n: 8, len: 9, r: 19, mul: 1.1, cd: 3.4 }, { k: "slam", range: 110, wind: .8, dur: .3, r: 100, mul: 1.4, cd: 2, suck: 95 }, { k: "rain", range: 400, wind: .65, dur: .5, n: 14, r: 27, mul: 1.1, cd: 4 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "jelly", n: 3, cd: 18, below: .6 }] },
    sprout: { name: "죽순이", art: "sprout", look: "a", o: { c: ["#5a4a2c", "#a8894c", "#e6cf8a"] }, hop: 1, hp: 132000, atk: 432, xp: 2700, gold: 470, spd: 66, see: 155, rad: 10, atks: [{ k: "slam", range: 46, wind: .55, dur: .2, r: 50, mul: 1.1, cd: 1.2 }, { k: "ray", range: 150, wind: .7, dur: .3, n: 1, len: 7, r: 16, mul: 1, cd: 3 }] },
    brella: { name: "외다리 우산", art: "brella", look: "a", o: { c: ["#8a2a34", "#d2484c", "#ff9a7a"] }, hop: 1, hp: 118000, atk: 446, xp: 2800, gold: 520, spd: 84, see: 170, rad: 10, atks: [{ k: "leap", range: 120, wind: .42, dur: .42, v: 320, mul: 1.1, cd: 1 }, { k: "shot", range: 150, wind: .6, dur: .1, n: 8, fan: 6.283, v: 115, mul: .8, cd: 2.8, col: "#8fe4ff" }] },
    cub: { name: "새끼 범", art: "cub", look: "a", o: { c: ["#a8541c", "#f0963c", "#ffd08a"] }, hp: 172000, atk: 462, xp: 3300, gold: 560, spd: 92, see: 170, rad: 11, atks: [{ k: "swing", range: 36, wind: .4, dur: .22, r: 48, half: 1.2, mul: 1.1, cd: .9 }, { k: "charge", range: 140, wind: .5, dur: .5, v: 340, mul: 1.2, cd: 2.6 }] },
    crane: { name: "종이학", art: "crane", look: "a", o: { c: ["#a9a4c8", "#efeaf8", "#ffffff"] }, fly: 18, hp: 196000, atk: 482, xp: 3900, gold: 620, spd: 100, see: 185, rad: 9, atks: [{ k: "leap", range: 130, wind: .4, dur: .44, v: 350, mul: 1.05, cd: .9 }, { k: "shot", range: 160, wind: .55, dur: .1, n: 3, fan: .7, v: 170, mul: .9, cd: 2.4, col: "#ffffff" }] },
    inkb: { name: "먹방울", art: "inkb", look: "a", o: { c: ["#14122a", "#2c2850", "#6a62a8"] }, hop: 1, hp: 262000, atk: 496, xp: 4300, gold: 640, spd: 58, see: 150, rad: 12, atks: [{ k: "slam", range: 50, wind: .6, dur: .22, r: 58, mul: 1.2, cd: 1.2 }, { k: "shot", range: 140, wind: .6, dur: .1, n: 5, fan: 1.4, v: 125, mul: .85, cd: 2.6, col: "#8a80d8", home: 1 }] },
    brusher: { name: "붓장수", art: "brusher", arm: "#2a2740", hp: 300000, atk: 512, xp: 5000, gold: 760, spd: 62, see: 160, rad: 9, tough: 1, atks: [{ k: "swing", range: 44, wind: .48, dur: .26, r: 58, half: 1.3, mul: 1.15, cd: 1 }, { k: "lines", range: 170, wind: .8, dur: .3, r: 20, len: 5, wide: 3, mul: 1.1, cd: 4 }] },
    deer: { name: "꽃사슴", art: "deer", look: "a", o: { c: ["#8a5a34", "#cf9558", "#ffd9a0"] }, hp: 356000, atk: 530, xp: 5800, gold: 820, spd: 96, see: 175, rad: 12, atks: [{ k: "charge", range: 170, wind: .5, dur: .6, v: 370, mul: 1.25, cd: 1.3 }, { k: "ray", range: 150, wind: .7, dur: .3, n: 5, len: 4, r: 18, mul: 1, cd: 3.4 }] },
    shears: { name: "가위 나비", art: "shears", look: "a", o: { c: ["#6a7a9c", "#c3cde6", "#ffffff"] }, fly: 16, hp: 318000, atk: 548, xp: 6000, gold: 860, spd: 108, see: 185, rad: 9, atks: [{ k: "swing", range: 38, wind: .36, dur: .2, r: 48, half: 1, mul: 1.1, cd: .7 }, { k: "leap", range: 140, wind: .4, dur: .42, v: 360, mul: 1.1, cd: 1.6, again: 1 }] },
    petalg: { name: "꽃병정", art: "petalg", arm: "#ffd0e0", hp: 430000, atk: 566, xp: 7200, gold: 960, spd: 64, see: 165, rad: 10, tough: 1, atks: [{ k: "swing", range: 44, wind: .48, dur: .26, r: 60, half: 1.35, mul: 1.15, cd: 1 }, { k: "shot", range: 170, wind: .6, dur: .1, n: 9, fan: 6.283, v: 125, mul: .85, cd: 2.8, col: "#ff9dc4" }] },
    tiger: { name: "산군", title: "대숲을 지키는 흰 범", art: "tiger", look: "a", o: {}, boss: 1, main: 11, hp: 15000000, atk: 452, xp: 150000, gold: 34000, spd: 78, see: 300, rad: 32, atks: [{ k: "swing", range: 92, wind: .5, dur: .28, r: 112, half: 1.25, mul: 1.2, cd: 1 }, { k: "leap", range: 300, wind: .6, dur: .5, v: 440, mul: 1.3, cd: 2.6, again: 2 }, { k: "charge", range: 320, wind: .8, dur: .85, v: 430, mul: 1.4, cd: 4 }, { k: "slam", range: 110, wind: .8, dur: .3, r: 98, mul: 1.5, cd: 2.4, ring: 16 }, { k: "ray", range: 400, wind: .85, dur: .5, n: 7, len: 9, r: 19, mul: 1.1, cd: 4 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "cub", n: 2, cd: 20, below: .55 }] },
    worm: { name: "천자벌레", title: "이름을 갉아먹은 책벌레", art: "worm", look: "a", o: {}, boss: 1, main: 12, hp: 27000000, atk: 505, xp: 230000, gold: 46000, spd: 56, see: 300, rad: 34, atks: [{ k: "lines", range: 400, wind: .95, dur: .6, r: 24, len: 8, wide: 5, mul: 1.15, cd: 2.6 }, { k: "slam", range: 110, wind: .75, dur: .3, r: 100, mul: 1.4, cd: 2, ring: 14 }, { k: "charge", range: 320, wind: .8, dur: .9, v: 390, mul: 1.4, cd: 3.6 }, { k: "shot", range: 400, wind: .65, dur: .6, n: 14, fan: 6.283, v: 115, mul: .8, cd: 3, col: "#8a80d8", waves: 5 }, { k: "rain", range: 400, wind: .6, dur: .5, n: 18, r: 26, mul: 1.1, cd: 3.8 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "inkb", n: 3, cd: 20, below: .55 }] },
    plum: { name: "매화 할미", title: "꽃을 부르던 이", art: "plum", look: "a", o: {}, boss: 1, main: 13, hp: 33000000, atk: 560, xp: 360000, gold: 70000, spd: 34, see: 320, rad: 34, atks: [{ k: "bloom", range: 400, wind: 1.35, dur: .6, r: 26, mul: 1.35, cd: 4.4 }, { k: "slam", range: 230, wind: 1.1, dur: .35, r: 118, mul: 1.5, cd: 3.2, suck: 115, ring: 18 }, { k: "swing", range: 100, wind: .55, dur: .3, r: 122, half: 1.4, mul: 1.2, cd: 1.2 }, { k: "ray", range: 400, wind: .85, dur: .6, n: 10, len: 10, r: 18, mul: 1.1, cd: 3.4 }, { k: "shot", range: 400, wind: .7, dur: .6, n: 16, fan: 6.283, v: 112, mul: .8, cd: 3, col: "#ff9dc4", waves: 6 }, { k: "rain", range: 400, wind: .6, dur: .5, n: 20, r: 26, mul: 1.1, cd: 3.8 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "petalg", n: 3, cd: 22, below: .5 }] },
    whale: { name: "별고래", title: "첫 밤을 업은 이", art: "whale", look: "a", o: { c: ["#1c1a52", "#3a3a9a", "#7f8cf0"] }, boss: 1, main: 10, hp: 8500000, atk: 410, xp: 90000, gold: 24000, spd: 58, see: 300, rad: 36, fly: 10, atks: [{ k: "charge", range: 320, wind: .8, dur: .9, v: 400, mul: 1.4, cd: 3 }, { k: "slam", range: 220, wind: 1.15, dur: .35, r: 118, mul: 1.6, cd: 3.6, suck: 120, ring: 18 }, { k: "ray", range: 400, wind: .85, dur: .6, n: 10, len: 10, r: 18, mul: 1.1, cd: 3.4 }, { k: "rain", range: 400, wind: .6, dur: .5, n: 18, r: 26, mul: 1.1, cd: 3.6 }, { k: "shot", range: 400, wind: .7, dur: .6, n: 16, fan: 6.283, v: 110, mul: .8, cd: 3, col: "#ffe27a", waves: 5 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "starbit", n: 3, cd: 20, below: .5 }] },
    gob: { name: "보물 도깨비", art: "gob", hp: 60, atk: 1, xp: 30, gold: 60, spd: 104, see: 999, rad: 8, flee: 1, atks: [] },
    mane: { name: "은빛갈기", title: "잿빛 숲의 우두머리", art: "wolf", look: "b", o: { c: ["#7681a3", "#aab5d2", "#e6ecfa"], mane: ["#8e9bc2", "#cdd7ee", "#ffffff"], eye: "#ff5a4c", big: 1 }, big: 1.4, boss: 1, hp: 18000, atk: 42, xp: 260, gold: 220, spd: 88, see: 400, rad: 18, atks: [{ k: "leap", range: 130, wind: .55, dur: .36, v: 330, mul: 1.1, cd: .9, again: 2 }, { k: "charge", range: 220, wind: .85, dur: .8, v: 330, mul: 1.4, cd: 3 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "wolf", n: 2, cd: 14, below: .7 }] },
    warden: { name: "종지기", title: "밤을 붙잡아 둔 이", art: "warden", boss: 1, hp: 115000, atk: 88, xp: 900, gold: 900, spd: 40, see: 600, rad: 24, atks: [{ k: "slam", range: 70, wind: .8, dur: .35, r: 66, mul: 1.5, cd: 1, ring: 12 }, { k: "swing", range: 62, wind: .55, dur: .3, r: 78, half: 1.35, mul: 1.1, cd: .8 }, { k: "rain", range: 400, wind: .7, dur: .6, n: 7, r: 26, mul: 1.1, cd: 4 }, { k: "shot", range: 400, wind: .7, dur: .5, n: 14, fan: 6.283, v: 85, mul: .8, cd: 4, col: "#ffd978", waves: 3 }, { k: "call", range: 400, wind: .9, dur: .3, foe: "bat", n: 3, cd: 18, below: .65 }] }
  };

  /* 장비. 무기와 옷은 갈아입으면 주인공 모습도 바뀐다. sword 자리는 직업에 따라 검 · 활 · 지팡이 · 쌍단검이 된다 */
  const GEAR = {
    sword: { name: "무기", stat: "atk", base: [5, 11, 19, 29, 42], names: ["연습용", "황동", "강바람", "붉은노을", "새벽별"] },
    coat: { name: "옷", stat: "def", base: [6, 14, 24, 36, 50], names: ["여행자 외투", "숲지기 외투", "진홍 외투", "보랏빛 외투", "밤하늘 외투"] },
    charm: { name: "장신구", stat: "hp", base: [18, 40, 72, 112, 160], names: ["유리 목걸이", "호박 목걸이", "물빛 목걸이", "불씨 목걸이", "별빛 목걸이"] },
    glove: { name: "장갑", stat: "atk", base: [2, 5, 9, 14, 20], names: ["무명 장갑", "가죽 장갑", "강바람 장갑", "붉은노을 장갑", "새벽별 장갑"] },
    boots: { name: "신발", stat: "def", base: [3, 7, 12, 18, 25], names: ["짚신", "가죽 장화", "강바람 장화", "붉은노을 장화", "새벽별 장화"] },
    ring: { name: "반지", stat: "hp", base: [10, 22, 40, 62, 90], names: ["구리 반지", "호박 반지", "물빛 반지", "불씨 반지", "별빛 반지"] }
  };
  const RANKS = [{ name: "평범한", col: "#c9cbd8", x: 1, n: 0 }, { name: "좋은", col: "#7fd98a", x: 1.15, n: 1 }, { name: "귀한", col: "#6fb8ff", x: 1.32, n: 2 }, { name: "빼어난", col: "#d9a0ff", x: 1.55, n: 3 }, { name: "전설", col: "#ffb02e", x: 1.9, n: 3 }, { name: "세트", col: "#35e8b0", x: 1.75, n: 3 }];
  const EXTRA = {
    crit: { name: "치명타", unit: "%", lo: 3, hi: 8 }, spd: { name: "걸음", unit: "%", lo: 3, hi: 7 }, suck: { name: "흡혈", unit: "%", lo: 1, hi: 3 },
    skill: { name: "기술 피해", unit: "%", lo: 6, hi: 14 }, cool: { name: "기술 대기", cap: 50, unit: "%", lo: 4, hi: 9, minus: 1 }, gold: { name: "금화", unit: "%", lo: 10, hi: 25 }
  };

  /* 전설 장비. 저마다 싸우는 방법을 바꾸는 힘이 하나씩 있다. from = 잘 떨어뜨리는 곳 */
  const LEGENDS = {
    flame: { k: "boots", name: "불꽃 발자국", text: "구른 자리에 불길이 남아 적을 태워요.", from: "하늬 들판 · 대왕말랑이" },
    wind: { k: "boots", name: "바람 신", text: "걸음이 12% 빨라지고, 구르기를 연달아 할 수 있어요.", from: "하늬 들판 · 외뿔 장군" },
    goblin: { k: "ring", name: "도깨비 반지", text: "금화를 두 배로 얻고 장비가 40% 더 나와요.", from: "하늬 들판 · 검은두건 두목" },
    moss: { k: "glove", name: "재촉하는 장갑", text: "치명타가 터질 때마다 모든 기술의 대기가 0.4초 줄어요.", from: "잿빛 숲 · 달빛엄니" },
    thorn: { k: "coat", name: "가시 두른 외투", text: "맞으면 가시가 터져 둘레의 적을 때리고 멈춰 세워요.", from: "잿빛 숲 · 천년버섯" },
    giant: { k: "glove", name: "거인의 장갑", text: "묵직한 공격이 35% 더 아파요. 적이 벽이나 다른 적에 부딪치면 크게 다쳐요.", from: "멎은 종탑 · 뼈대장" },
    star: { k: "ring", name: "별똥 반지", text: "기술을 쓸 때마다 가까운 적에게 별똥별이 두 개 떨어져요.", from: "멎은 종탑 · 꺼지지 않는 등불" },
    night: { k: "coat", name: "밤을 넘긴 외투", text: "쓰러질 만큼 맞아도 체력 40%로 버텨요. 1분에 한 번.", from: "멎은 종탑 · 파수대장" },
    storm: { k: "sword", name: "벼락 먹은 {arm}", text: "때릴 때 다섯 번에 한 번꼴로 벼락이 떨어져요.", from: "밤의 탑과 기억의 종 · 은빛갈기" },
    ember: { k: "sword", name: "꺼지지 않는 {arm}", text: "쓰러진 적이 터지면서 곁의 적까지 다쳐요.", from: "밤의 탑과 기억의 종 · 종지기" },
    echo: { k: "sword", name: "메아리치는 {arm}", text: "마지막 연속 공격과 기술마다 칼바람이 함께 날아가요.", from: "보물 도깨비" },
    heart: { k: "charm", name: "두근거리는 목걸이", text: "체력이 절반 아래면 피해가 1.5배가 돼요.", from: "묵은 제단" },
    bell: { k: "charm", name: "작은 종 목걸이", text: "싸우는 동안 7초마다 종이 울려 둘레를 때리고 체력을 채워요.", from: "보물 지도" },
    chain: { k: "glove", name: "번지는 장갑", text: "때리면 곁에 있는 적에게도 튀어요. 기본 공격은 70%, 기술은 30%.", from: "안개 늪 · 갈대왕" },
    leech: { k: "charm", name: "붉은 이슬 목걸이", text: "적을 쓰러뜨릴 때마다 체력 6%와 기력 8%가 차요.", from: "안개 늪 · 두꺼비 대감" },
    ice: { k: "boots", name: "살얼음 신", text: "구르면서 스친 적이 1.5초 동안 얼어요.", from: "눈꽃 고개 · 흰눈썹" },
    crit: { k: "sword", name: "밤눈 밝은 {arm}", text: "치명타 피해가 80% 더 올라요.", from: "눈꽃 고개 · 천년 고드름" },
    brew: { k: "charm", name: "끓는 물약병", text: "물약을 마시면 불길이 터지고 5초 동안 피해가 1.35배예요.", from: "불씨 골짜기 · 불비늘" },
    greed: { k: "ring", name: "욕심쟁이 반지", text: "가진 금화 1,000마다 피해가 1% 올라요. 30%까지.", from: "불씨 골짜기 · 숯대장" },
    wing: { k: "boots", name: "은빛 발톱 신", text: "구르고 나서 2초 동안 걸음 40%, 피해 25%가 올라요.", from: "기억의 종 · 은빛갈기" },
    execute: { k: "sword", name: "끝을 알리는 {arm}", text: "체력이 20% 남은 적은 한 번에 쓰러져요. 우두머리에게는 두 배로 아파요.", from: "기억의 종 · 종지기" },
    scale: { k: "coat", name: "이무기 비늘 외투", text: "10초마다 물 비늘이 돋아 공격 한 번을 막아 줘요.", from: "안개 늪과 기억의 종 · 이무기" },
    clone: { k: "coat", name: "허물 벗는 외투", text: "구른 자리에 허물이 남았다가 크게 터져요.", from: "안개 늪과 기억의 종 · 이무기" },
    rage: { k: "glove", name: "달아오르는 장갑", text: "안 맞고 때릴수록 피해가 올라요. 한 대에 0.8%, 32%까지. 맞으면 처음부터.", from: "눈꽃 고개와 기억의 종 · 서리 거인" },
    tail: { k: "sword", name: "아홉 꼬리 {arm}", text: "마지막 연속 공격과 기술마다 여우불 아홉 개가 적을 쫓아가요.", from: "불씨 골짜기와 기억의 종 · 아홉꼬리" },
    twin: { k: "ring", name: "되감는 반지", text: "기술을 쓰면 셋에 한 번꼴로 바로 또 쓸 수 있어요.", from: "꾸러미와 합치기" },
    pearl: { k: "ring", name: "진주 반지", text: "물약 하나로 체력과 기력이 함께 차고, 셋에 한 번은 물약이 안 줄어요.", from: "별똥 바닷가 · 왕집게" },
    shell: { k: "glove", name: "숨 고른 장갑", text: "연속 공격을 끝까지 마치면 다음 기술의 피해가 1.6배예요.", from: "별똥 바닷가 · 외눈 선장" },
    crowd: { k: "charm", name: "산호 가지 목걸이", text: "곁에 적이 셋 이상 있으면 피해가 1.3배예요.", from: "물거울 궁 · 가시 대감" },
    quill: { k: "boots", name: "깃털 신", text: "구르기가 1.5배 멀리 가고, 구른 뒤에도 0.35초 더 안 맞아요.", from: "물거울 궁 · 붉은 산호장" },
    dusk: { k: "ring", name: "해질녘 반지", text: "고른 특성의 기술 피해가 30% 올라요.", from: "별뜰 · 방아 찧는 달토끼" },
    grip: { k: "glove", name: "해와 달 장갑", text: "기력이 70% 넘게 남아 있으면 피해가 1.3배예요.", from: "별뜰 · 긴꼬리별" },
    anchor: { k: "coat", name: "닻 내린 외투", text: "방어가 40% 오르고, 맞아도 밀려나거나 기술이 끊기지 않아요.", from: "별똥 바닷가와 기억의 종 · 등대게" },
    tidal: { k: "sword", name: "쉼 없는 {arm}", text: "기본 공격이 맞을 때마다 모든 기술의 대기가 0.15초 줄어요.", from: "별똥 바닷가와 기억의 종 · 등대게" },
    mirror: { k: "charm", name: "물거울 목걸이", text: "날아온 것에 맞을 때 절반은 튕겨서 되돌아가요.", from: "물거울 궁과 기억의 종 · 물거울 여왕" },
    ink: { k: "boots", name: "먹물 신", text: "구른 자리에 먹물이 번져 3초 동안 적을 갉아먹고 멈춰 세워요.", from: "물거울 궁과 기억의 종 · 물거울 여왕" },
    comet: { k: "sword", name: "별을 긋는 {arm}", text: "치명타가 터진 자리에 별똥별이 떨어져요. 0.7초에 한 번.", from: "별뜰과 기억의 종 · 별고래" },
    whale: { k: "coat", name: "고래 등 외투", text: "체력이 절반 아래면 받는 피해가 절반이 되고 체력이 1초에 2%씩 차요.", from: "별뜰과 기억의 종 · 별고래" },
    shoot: { k: "boots", name: "죽순 신", text: "구르면 떠난 자리에 죽순이 솟아 둘레를 세게 찔러요.", from: "속삭이는 대숲 · 죽순 대장" },
    brella: { k: "coat", name: "우산 도롱이", text: "멈춰 서 있을 때 받는 피해가 절반이에요.", from: "속삭이는 대숲 · 긴 혀 우산" },
    crane: { k: "ring", name: "종이학 반지", text: "싸우는 동안 2.5초마다 종이학 셋이 날아가 적을 콕 찔러요.", from: "먹빛 서고 · 천 번 접은 학" },
    blot: { k: "glove", name: "먹물 장갑", text: "불타거나 독이 스민 적에게 주는 피해가 1.45배예요.", from: "먹빛 서고 · 마르지 않는 먹" },
    antler: { k: "charm", name: "꽃사슴 뿔", text: "동료가 두 배 빨리, 네 배 아프게 물어요. 내 피해도 15% 올라요.", from: "꽃담 정원 · 천 송이 사슴" },
    shears: { k: "ring", name: "가위 반지", text: "체력이 80% 넘게 남은 적에게 주는 피해가 1.7배예요.", from: "꽃담 정원 · 은날개" },
    fang: { k: "sword", name: "산군의 {arm}", text: "연속 공격의 마지막 한 방에 할퀸 자국 세 줄이 뻗어 나가요.", from: "속삭이는 대숲과 기억의 종 · 산군" },
    roar: { k: "charm", name: "산군의 방울", text: "8초마다 포효해 곁의 적을 얼어붙게 하고 4초 동안 피해가 1.3배예요.", from: "속삭이는 대숲과 기억의 종 · 산군" },
    quote: { k: "boots", name: "글귀 신", text: "기술을 쓰면 3초 동안 걸음이 30% 빨라지고 피해가 20% 올라요.", from: "먹빛 서고와 기억의 종 · 천자벌레" },
    chapter: { k: "coat", name: "천 글자 도포", text: "기술을 네 번 쓸 때마다 모든 기술을 바로 다시 쓸 수 있어요.", from: "먹빛 서고와 기억의 종 · 천자벌레" },
    petal: { k: "sword", name: "매화 {arm}", text: "때릴 때마다 꽃잎이 쌓이고, 스무 장이 모이면 꽃보라가 크게 터져요.", from: "꽃담 정원과 기억의 종 · 매화 할미" },
    vernal: { k: "glove", name: "봄맞이 장갑", text: "체력이 90% 넘게 차 있으면 피해가 1.35배예요.", from: "꽃담 정원과 기억의 종 · 매화 할미" }
  };
  /* 세트. 같은 세트를 여럿 입으면 bonus의 [개수, 글]이 하나씩 깨어난다. 빛깔은 art.js의 SETCOL, 순서가 같아야 한다 */
  const SETS = {
    breeze: { name: "들바람", from: "하늬 들판", parts: { sword: "들바람 {arm}", glove: "들바람 장갑", boots: "들바람 신", charm: "들바람 풍경" }, bonus: [[2, "걸음 +10%, 치명타 +6%"], [4, "기본 공격 네 번마다 칼바람이 세 갈래로 날아가요"]] },
    silver: { name: "은빛 무리", from: "잿빛 숲 · 은빛갈기", parts: { coat: "은빛 무리 털옷", glove: "은빛 무리 발톱", boots: "은빛 무리 신", charm: "은빛 무리 송곳니" }, bonus: [[2, "흡혈 +3%"], [4, "싸우는 동안 2초마다 늑대 넋 둘이 달려나가요"]] },
    oath: { name: "종지기의 맹세", from: "멎은 종탑 · 종지기", parts: { coat: "맹세의 갑옷", glove: "맹세의 장갑", ring: "맹세의 반지", charm: "맹세의 종" }, bonus: [[2, "방어 +30%, 체력 +15%"], [4, "맞으면 종이 울려 둘레를 세게 때리고, 받은 피해의 절반이 돌아와요"]] },
    mist: { name: "물안개", from: "안개 늪 · 이무기", parts: { sword: "물안개 {arm}", coat: "물안개 도포", boots: "물안개 신", ring: "물안개 반지" }, bonus: [[2, "기술 대기 -12%, 기력 +25%"], [4, "기술을 쓰면 적 발밑에 독안개가 피어 4초 동안 갉아먹어요"]] },
    frost: { name: "눈꽃", from: "눈꽃 고개 · 서리 거인", parts: { sword: "눈꽃 {arm}", coat: "눈꽃 두루마기", charm: "눈꽃 목걸이", glove: "눈꽃 장갑", boots: "눈꽃 신", ring: "눈꽃 반지" }, bonus: [[2, "기술 피해 +25%"], [4, "때릴 때 15%로 적이 얼어붙고, 우두머리는 빨리 비틀거려요"], [6, "멈춘 적에게 피해가 2.4배. 멈춘 채 쓰러지면 얼음이 터져요"]] },
    cinder: { name: "불씨", from: "불씨 골짜기 · 아홉꼬리", parts: { sword: "불씨 {arm}", coat: "불씨 갑옷", charm: "불씨 목걸이", glove: "불씨 장갑", boots: "불씨 신", ring: "불씨 반지" }, bonus: [[2, "공격 +15%"], [4, "치명타가 터지면 적의 발밑에 불길이 솟아요"], [6, "쓰러뜨릴 때마다 10초 동안 공격 +8%, 열 번까지. 우두머리는 치명타로도 쌓여요"]] },
    tide: { name: "밀물", from: "별똥 바닷가 · 등대게", parts: { sword: "밀물 {arm}", glove: "밀물 장갑", boots: "밀물 신", ring: "밀물 반지" }, bonus: [[2, "치명타 피해 +40%"], [4, "기술을 세 번 쓸 때마다 큰 파도가 둘레를 휩쓸어요"]] },
    coral: { name: "산호 궁", from: "물거울 궁 · 물거울 여왕", parts: { coat: "산호 궁 갑옷", glove: "산호 궁 장갑", ring: "산호 궁 반지", charm: "산호 궁 목걸이" }, bonus: [[2, "체력 +20%, 흡혈 +3%"], [4, "6초마다 물방울이 몸을 감싸 한 번 막아 주고 크게 터져요"]] },
    cosmos: { name: "별고래", from: "별뜰 · 별고래", parts: { sword: "별고래 {arm}", coat: "별고래 외투", charm: "별고래 목걸이", glove: "별고래 장갑", boots: "별고래 신", ring: "별고래 반지" }, bonus: [[2, "공격 +12%, 기술 피해 +20%"], [4, "여덟 번 때릴 때마다 별 다섯이 적을 쫓아가요"], [6, "기술 대기 -25%, 기술을 쓰면 별똥별이 함께 떨어져요"]] },
    tiger: { name: "산군", from: "속삭이는 대숲 · 산군", parts: { sword: "산군 {arm}", glove: "산군 발톱", boots: "산군 신", charm: "산군 송곳니" }, bonus: [[2, "공격 +10%, 치명타 +8%"], [4, "구르면 앞을 세 줄로 할퀴어요. 1.2초에 한 번"]] },
    inky: { name: "먹그림", from: "먹빛 서고 · 천자벌레", parts: { coat: "먹그림 도포", glove: "먹그림 장갑", ring: "먹그림 반지", charm: "먹그림 두루마리" }, bonus: [[2, "기술 피해 +25%, 기력 +25%"], [4, "기술을 쓰면 0.4초 뒤 먹그림이 같은 자리를 한 번 더 때려요"]] },
    plum: { name: "매화", from: "꽃담 정원 · 매화 할미", parts: { sword: "매화 {arm} 짝", coat: "매화 도포", charm: "매화 노리개", glove: "매화 장갑", boots: "매화 신", ring: "매화 반지" }, bonus: [[2, "공격 +12%, 체력 +15%"], [4, "적이 쓰러진 자리에 꽃보라가 일고 체력이 2% 차요"], [6, "기술 대기 -20%, 체력이 70% 넘으면 피해가 1.35배예요"]] }
  };
  /* 사냥터마다 잘 나오는 세트, 나오는 장비의 높이(l) */
  const LAIR = { field: { set: "breeze", l: 0 }, forest: { set: "silver", l: 0 }, tower: { set: "oath", l: 0 }, top: { set: "oath", l: 1 }, marsh: { set: "mist", l: 4 }, snow: { set: "frost", l: 8 }, ember: { set: "cinder", l: 12 }, coast: { set: "tide", l: 16 }, reef: { set: "coral", l: 20 }, sky: { set: "cosmos", l: 24 }, bamboo: { set: "tiger", l: 28 }, archive: { set: "inky", l: 32 }, garden: { set: "plum", l: 36 } };
  /* 기억의 종. 이긴 우두머리를 다시 부른다. 단계마다 hp · atk가 up배로 세진다 */
  const HUNT = { hpUp: 1.42, atkUp: 1.22, list: {
    mane: { hp: 600000, atk: 140, set: "silver", drops: ["storm", "wing"] }, warden: { hp: 780000, atk: 150, set: "oath", drops: ["ember", "execute"] }, imugi: { hp: 1000000, atk: 180, set: "mist", drops: ["scale", "clone"] },
    golem: { hp: 1400000, atk: 210, set: "frost", drops: ["rage", "crit"] }, fox: { hp: 1900000, atk: 250, set: "cinder", drops: ["tail", "brew"] },
    lightcrab: { hp: 2400000, atk: 290, set: "tide", drops: ["anchor", "tidal"] }, medusa: { hp: 3400000, atk: 330, set: "coral", drops: ["mirror", "ink"] }, whale: { hp: 4800000, atk: 370, set: "cosmos", drops: ["comet", "whale"] },
    tiger: { hp: 6800000, atk: 410, set: "tiger", drops: ["fang", "roar"] }, worm: { hp: 9200000, atk: 452, set: "inky", drops: ["quote", "chapter"] }, plum: { hp: 12500000, atk: 498, set: "plum", drops: ["petal", "vernal"] } } };

  /* 이름난 적. 쓰러뜨려도 잠시 뒤 다시 나온다 */
  const STARS = {
    field: [{ kind: "slime", x: 15, y: 33, name: "대왕말랑이", drop: "flame" }, { kind: "rabbit", x: 38, y: 36, name: "외뿔 장군", drop: "wind" }, { kind: "thief", x: 58, y: 25, name: "검은두건 두목", drop: "goblin" }],
    forest: [{ kind: "wolf", x: 47, y: 13, name: "달빛엄니", drop: "moss" }, { kind: "shroom", x: 9, y: 28, name: "천년버섯", drop: "thorn" }],
    tower: [{ kind: "bones", x: 27, y: 41, name: "뼈대장", drop: "giant" }, { kind: "lamp", x: 7, y: 22, name: "꺼지지 않는 등불", drop: "star" }, { kind: "guard", x: 38, y: 23, name: "파수대장", drop: "night" }],
    marsh: [{ kind: "frog", x: 9, y: 35, name: "두꺼비 대감", drop: "leech" }, { kind: "reed", x: 50, y: 11, name: "갈대왕", drop: "chain" }],
    snow: [{ kind: "yeti", x: 46, y: 50, name: "흰눈썹", drop: "ice" }, { kind: "crystal", x: 9, y: 25, name: "천년 고드름", drop: "crit" }],
    ember: [{ kind: "lizard", x: 9, y: 39, name: "불비늘", drop: "brew" }, { kind: "coal", x: 50, y: 24, name: "숯대장", drop: "greed" }],
    coast: [{ kind: "crabby", x: 21, y: 36, name: "왕집게", drop: "pearl" }, { kind: "pirate", x: 42, y: 12, name: "외눈 선장", drop: "shell" }],
    reef: [{ kind: "puffer", x: 10, y: 33, name: "가시 대감", drop: "crowd" }, { kind: "coralg", x: 46, y: 31, name: "붉은 산호장", drop: "quill" }],
    sky: [{ kind: "moonhare", x: 11, y: 28, name: "방아 찧는 달토끼", drop: "dusk" }, { kind: "comet", x: 49, y: 28, name: "긴꼬리별", drop: "grip" }],
    bamboo: [{ kind: "sprout", x: 9, y: 45, name: "죽순 대장", drop: "shoot" }, { kind: "brella", x: 52, y: 25, name: "긴 혀 우산", drop: "brella" }],
    archive: [{ kind: "crane", x: 8, y: 25, name: "천 번 접은 학", drop: "crane" }, { kind: "inkb", x: 47, y: 44, name: "마르지 않는 먹", drop: "blot" }],
    garden: [{ kind: "deer", x: 8, y: 27, name: "천 송이 사슴", drop: "antler" }, { kind: "shears", x: 54, y: 27, name: "은날개", drop: "shears" }]
  };
  const PACKS = { field: ["slime", "rabbit", "thief"], forest: ["wolf", "shroom"], tower: ["bones", "bat", "lamp"], marsh: ["frog", "reed", "wisp"], snow: ["hare", "crystal", "yeti"], ember: ["lizard", "crow", "coal"], coast: ["crabby", "gull", "pirate"], reef: ["jelly", "puffer", "coralg"], sky: ["starbit", "moonhare", "comet"], bamboo: ["sprout", "brella", "cub"], archive: ["crane", "inkb", "brusher"], garden: ["deer", "shears", "petalg"] };
  const CATS = [{ map: "village", x: 34, y: 14, hint: "마을 등불 밑에서 야옹 소리가 났대요" }, { map: "field", x: 41, y: 9, hint: "들판 북쪽 막다른 빈터로 갔어요" }, { map: "field", x: 52, y: 34, hint: "들판 동남쪽 연못가로 갔어요" }];

  const NPCS = { moran: "촌장 모란", musoe: "대장장이 무쇠", dallae: "약초꾼 달래", dolmi: "꼬마 돌미", haru: "나그네 하루", keeper: "종지기 해솔", naru: "뱃사공 나루", seol: "산지기 설", sogeum: "해녀 소금", noeul: "별지기 노을", daesol: "대장이 대솔", geul: "서고지기 글샘" };

  /* 이야기. goal: kill 잡기 · take 줍기 · meet 만나기 · seal 봉인 깨기 */
  const MAIN = [
    { id: "m1", name: "밤손님", from: "moran", to: "moran", at: "field", goal: { kill: "slime", n: 7 }, text: "하늬 들판에서 말랑이 일곱 마리 물리치기", gift: { xp: 30, gold: 60, pot: 2 },
      ask: [["moran", "아이고, 깨어났구나! 마을 어귀에 쓰러져 있던 걸 나그네가 업어 왔단다."], ["raon", "……종소리를 따라왔어요. 그런데 갑자기 뚝 끊겼어요."], ["moran", "너도 들었구나. 우리 마을 종은 밤 짐승을 쫓는 종이야. 그게 보름 전부터 울리지 않아."], ["moran", "들판 말랑이까지 사나워졌단다. 무기를 든 걸 보니 부탁해도 되겠니? 일곱 마리만 쫓아 다오."], ["raon", "재워 주신 값은 할게요."]],
      wait: [["moran", "오른쪽 길로 나가면 하늬 들판이란다. 다치면 작은 종 곁에서 쉬렴."]],
      done: [["moran", "벌써 다녀왔어? 솜씨가 보통이 아니구나."], ["raon", "말랑이들이 겁에 질려 있었어요. 뭔가에 쫓겨 온 것 같았어요."], ["moran", "역시 종 때문이야. 대장간 무쇠한테 가 보렴. 종탑에 오르려면 무기부터 손봐야지."]] },
    { id: "m2", name: "사라진 쇳덩이", from: "musoe", to: "musoe", at: "field", goal: { take: "쇳덩이", foe: "thief", rate: .85, n: 6 }, text: "들도둑에게서 쇳덩이 여섯 개 되찾기", gift: { xp: 60, gold: 80, ore: 3, gear: ["sword", 1, 2] },
      ask: [["musoe", "무기 좀 보자. ……이걸로 뭘 잡은 거냐, 두부?"], ["raon", "말랑이요."], ["musoe", "비슷하군. 새로 벼려 주고 싶은데 들도둑 놈들이 쇠를 몽땅 훔쳐 갔다. 들판 안쪽에 있을 거다."], ["musoe", "쇳덩이 여섯 개만 찾아와라. 그럼 제대로 된 무기를 주마."]],
      wait: [["musoe", "초록 두건 쓴 놈들이다. 칼을 치켜들면 옆으로 굴러라."]],
      done: [["musoe", "오, 내 쇠! 약속은 지킨다. 받아라, 황동으로 만든 거다."], ["musoe", "이제부터 쇳조각을 가져오면 장비 자리를 벼려 주마. 자리에 새기는 거라 장비를 바꿔도 안 없어진다."], ["raon", "고마워요. 이제 종탑으로 갈게요."], ["musoe", "가기 전에 달래부터 만나 봐라. 아까부터 울상이더라."]] },
    { id: "m3", name: "숲으로 간 아이", from: "dallae", to: "dolmi", at: "forest", goal: { kill: "mane", n: 1 }, text: "잿빛 숲 깊은 곳에서 은빛갈기 물리치고 돌미 찾기", gift: { xp: 120, gold: 150, gear: ["coat", 1, 2] },
      ask: [["dallae", "{me} 님, 돌미가 없어졌어요! 종을 고치겠다고 혼자 숲에 갔나 봐요."], ["raon", "혼자서요?"], ["dallae", "숲에는 은빛갈기가 있어요. 원래는 길 잃은 사람을 데려다주던 늑대인데, 종이 멎은 뒤로 눈이 붉어졌어요."], ["dallae", "제발 돌미를 찾아 주세요. 들판 북쪽 길이 숲으로 이어져요."]],
      wait: [["dallae", "들판 북쪽 끝에 숲으로 가는 길이 있어요. 부디 조심하세요."]],
      done: [["dolmi", "우아! 그 큰 늑대를 이겼어!"], ["raon", "다친 데는 없어? 왜 혼자 왔어."], ["dolmi", "은빛갈기는 나쁜 애가 아니야. 종소리가 안 들려서 아픈 거래. 해솔 할머니가 그랬어."], ["raon", "해솔 할머니?"], ["dolmi", "종지기 할머니! 종탑에 사는데…… 요즘은 문을 안 열어 줘. 이거 할머니가 준 외투인데 형아 줄게!"], ["dolmi", "아, 형아 아니면 누나야? 암튼 멋져! 나는 집에 갈게. 길은 내가 더 잘 알아!"]] },
    { id: "m4", name: "멎은 종탑", from: "moran", to: "gate", at: "tower", goal: { seal: 3 }, text: "종탑의 붉은 봉인 세 개를 깨고 꼭대기 문 열기", gift: { xp: 160, gold: 120 },
      ask: [["moran", "돌미를 데려와 줘서 고맙다. ……해솔 이야기를 들었구나."], ["moran", "해솔은 내 언니란다. 오십 년 동안 혼자 종을 쳤지. 보름 전 큰 밤이 왔을 때도."], ["raon", "큰 밤이요?"], ["moran", "종으로도 못 쫓는 어둠이야. 언니는 그걸 자기 몸에 가두고 문을 걸어 잠근 것 같아."], ["moran", "종탑은 잿빛 숲 북쪽에 있어. 붉은 봉인 셋을 깨면 꼭대기 문이 열릴 게다. 부탁한다, {me}."]],
      wait: [["moran", "잿빛 숲 북쪽 끝이 종탑이란다. 물약은 넉넉히 챙겼니?"]], done: [] },
    { id: "m5", name: "마지막 종소리", from: "", to: "keeper", at: "top", goal: { kill: "warden", n: 1 }, text: "종탑 꼭대기에서 종지기 만나기", gift: { xp: 300, gold: 500, gear: ["sword", 4, 3] }, ask: [], wait: [],
      done: [["keeper", "……조용하구나. 머릿속이 이렇게 조용한 건 보름 만이야."], ["raon", "큰 밤은 사라졌어요. 이제 괜찮아요."], ["keeper", "밤은 사라지지 않는단다. 다만 종소리가 들리면, 아침까지 기다릴 힘이 나는 거지."], ["keeper", "모란은 잘 있니? 오십 년이나 미안하단 말을 못 했어."], ["raon", "직접 하세요. 마을까지 모셔다드릴게요."], ["keeper", "그러자꾸나. 그 전에, 네가 한번 쳐 보렴. 네가 따라온 그 종이란다."]] },
    { id: "m6", name: "안개를 삼킨 뱀", from: "keeper", to: "naru", at: "marsh", goal: { kill: "imugi", n: 1 }, text: "안개 늪 동쪽 끝에서 이무기 물리치기", gift: { xp: 900, gold: 900, ore: 10, set: "mist" },
      ask: [["keeper", "왔구나, {me}. 종은 잘 울리는데…… 밤이 덜 물러갔어."], ["raon", "큰 밤은 우리가 이겼잖아요."], ["keeper", "쫓겨나면서 세 조각으로 쪼개졌단다. 하나는 늪으로, 하나는 눈 덮인 고개로, 하나는 불타는 골짜기로."], ["keeper", "조각을 삼킨 짐승은 점점 커질 게다. 들판 남쪽으로 늪길이 열렸으니, 뱃사공 나루를 찾아가 보렴."], ["raon", "이번엔 끝까지 쫓아갈게요."]],
      wait: [["keeper", "들판 남쪽 빈터에서 아래로 내려가면 안개 늪이란다."]],
      done: [["naru", "허, 이무기를 이겼단 말이오? 십 년 만에 안개가 걷히는구먼."], ["raon", "뱀 속에서 검은 조각이 나와서 사라졌어요."], ["naru", "그놈이 용이 되고 싶어 그걸 삼켰다오. 이건 이무기가 품고 있던 거니 가지시오."]] },
    { id: "m7", name: "얼어붙은 고개", from: "naru", to: "seol", at: "snow", goal: { kill: "golem", n: 1 }, text: "눈꽃 고개 꼭대기에서 서리 거인 물리치기", gift: { xp: 2000, gold: 1600, ore: 14, set: "frost" },
      ask: [["naru", "다음 조각은 동쪽 눈꽃 고개로 날아갔소. 거기 산지기 설이라는 아이가 혼자 있을 텐데."], ["raon", "혼자서요?"], ["naru", "고개를 지킨다고 내려오질 않는다오. 늪 동쪽 끝으로 나가면 바로 눈길이오. 털옷 단단히 여미시오."]],
      wait: [["naru", "늪 동쪽 끝으로 나가면 눈꽃 고개라오."]],
      done: [["seol", "거인이…… 멈췄어. 원래는 길 잃은 사람을 업어다 주던 착한 돌이었는데."], ["raon", "이제 쉴 수 있을 거예요."], ["seol", "고마워. 이거, 거인 가슴에서 나온 눈꽃이야. 안 녹더라. 너 가져."]] },
    { id: "m8", name: "아홉 번째 꼬리", from: "seol", to: "keeper", at: "ember", goal: { kill: "fox", n: 1 }, text: "불씨 골짜기 꼭대기에서 아홉꼬리 물리치고 해솔에게 돌아가기", gift: { xp: 5000, gold: 4000, ore: 20, set: "cinder" },
      ask: [["seol", "마지막 조각은 산 너머로 갔어. 밤마다 저쪽 하늘이 빨개."], ["seol", "아홉꼬리야. 사람을 홀리는 게 아니라, 무서운 꿈을 대신 먹어 주던 여우였는데. 너무 많이 먹었나 봐."], ["raon", "꿈을 돌려주고 올게요."], ["seol", "고개 북쪽 끝으로 내려가면 불씨 골짜기야. 꼭 돌아와."]],
      wait: [["seol", "북쪽 끝이 불씨 골짜기야. 바닥이 붉으면 밟지 마."]],
      done: [["keeper", "하늘이 맑아졌더구나. 네가 해낸 줄 알았단다."], ["raon", "여우가 가면서 웃었어요. 오늘 밤엔 아무도 나쁜 꿈을 안 꿀 거래요."], ["keeper", "종도, 늑대도, 여우도 모두 밤을 대신 짊어졌던 게지. 이제 나눠 들자꾸나."], ["keeper", "네가 이긴 짐승들의 소리가 이 종에 남았단다. 그리우면 언제든 불러 보렴. 부를수록 더 세게 울릴 게다."]] },
    { id: "m9", name: "바다로 떨어진 별", from: "keeper", to: "sogeum", at: "coast", goal: { kill: "lightcrab", n: 1 }, text: "별똥 바닷가 끝에서 등대게 물리치기", gift: { xp: 9000, gold: 6000, ore: 24, set: "tide" },
      ask: [["keeper", "{me}, 요즘 새벽이 늦게 오는 걸 느꼈니? 어제는 종을 세 번 더 쳐야 날이 밝더구나."], ["raon", "하늘에 별도 줄었어요. 어젯밤엔 하나가 바다로 떨어지는 걸 봤어요."], ["keeper", "큰 밤 조각은 다 없어졌는데도 그렇다면…… 그 밤이 원래 누구 것이었는지 알아봐야겠구나."], ["keeper", "마을 서쪽 바닷길에 물이 빠졌단다. 해녀 소금이 별을 건지고 있다니 만나 보렴."], ["raon", "바다는 처음이에요. 다녀올게요!"]],
      wait: [["keeper", "마을 서쪽 끝으로 나가면 바닷길이란다."]],
      done: [["sogeum", "세상에, 등대게를 잠재웠네! 별을 등대 불인 줄 알고 업고 다녔지 뭐야."], ["raon", "별을 내려놓더니 꼭 안고 잠들었어요."], ["sogeum", "혼자 섬인 척하느라 외로웠나 봐. 이건 그 애 등에 끼어 있던 거야. 네가 써."]] },
    { id: "m10", name: "물거울 궁", from: "sogeum", to: "noeul", at: "reef", goal: { kill: "medusa", n: 1 }, text: "물거울 궁 깊은 곳에서 물거울 여왕 물리치기", gift: { xp: 18000, gold: 9000, ore: 28, set: "coral" },
      ask: [["sogeum", "건진 별들이 다 같은 말을 해. 「고래가 아파요」 하고."], ["raon", "고래요?"], ["sogeum", "바다 밑에 가라앉은 궁이 있어. 거기 여왕이 하늘을 비추는 거울을 갖고 있거든. 근데 요즘은 아무도 안 돌려보내."], ["sogeum", "바닷가 북쪽 물길로 들어가면 돼. 숨? 이 조개를 물고 있으면 괜찮아. 나만 믿어."]],
      wait: [["sogeum", "바닷가 북쪽 끝이 물길이야. 조개는 꼭 물고!"]],
      done: [["noeul", "거울이 다시 맑아졌네요. 저는 별지기 노을이에요. 여왕님이 저를 숨겨 주고 계셨어요."], ["raon", "숨겨 줬다고요? 가둔 게 아니라?"], ["noeul", "하늘이 무너질까 봐요. 여왕님도 겁이 나셨던 거예요. ……거울 속을 보세요. 저기, 별고래예요."], ["raon", "저렇게 큰데, 울고 있네요."]] },
    { id: "m11", name: "아침을 업은 고래", from: "noeul", to: "keeper", at: "sky", goal: { kill: "whale", n: 1 }, text: "별뜰 꼭대기에서 별고래를 달래고 해솔에게 돌아가기", gift: { xp: 40000, gold: 15000, ore: 36, set: "cosmos" },
      ask: [["noeul", "별고래는 밤을 등에 업고 하늘을 건너요. 다 건너면 등에서 아침이 내려오죠."], ["noeul", "그런데 보름 넘게 누가 밤을 붙들고 있었고, 조각조각 떼어 갔잖아요. 업을 것이 없어지니 어디로 가야 할지 잊어버렸어요."], ["raon", "……큰 밤이 나쁜 게 아니라, 길을 잃은 짐이었네요."], ["noeul", "네. 고래는 지금 아무거나 업으려고 별을 떨어뜨리고 있어요. 궁 꼭대기 물기둥이 별뜰로 이어져요. 깨워 주세요."]],
      wait: [["noeul", "궁 북쪽 끝 물기둥을 타면 별뜰이에요. 고래가 숨을 들이쉬면 멀리 떨어지세요."]],
      done: [["keeper", "오늘 새벽은 종을 한 번밖에 안 쳤는데 날이 밝더구나."], ["raon", "고래가 다시 밤을 업었어요. 이번엔 무겁지 않대요. 별들이 같이 든다고."], ["keeper", "오십 년 동안 나는 밤을 쫓는 줄로만 알았지. 배웅하는 일이었구나."], ["raon", "그럼 오늘 저녁 종은 같이 쳐요. 잘 다녀오라고."]] },
    { id: "m12", name: "대답 없는 대숲", from: "keeper", to: "daesol", at: "bamboo", goal: { kill: "tiger", n: 1 }, text: "속삭이는 대숲 끝에서 산군과 겨루기", gift: { xp: 70000, gold: 24000, ore: 40, set: "tiger" },
      ask: [["keeper", "{me}, 달력으로는 벌써 봄이란다. 그런데 산에 꽃이 하나도 안 피었어."], ["raon", "아침은 돌아왔는데 봄은 안 온 거예요?"], ["keeper", "이상한 건 그것만이 아니야. 달래가 어제 약초 이름을 잊었단다. 돌미는 제 고양이를 한참이나 「야」 하고 부르더구나."], ["raon", "……저도 아까 들판 꽃 이름이 안 떠올랐어요."], ["keeper", "마을 북쪽 대숲에 옛 서고로 가는 길이 있단다. 이름이 새고 있다면 거기부터야. 숲을 지키는 산군이 순순히 비켜 주진 않을 게다."]],
      wait: [["keeper", "마을 북쪽 언덕길로 올라가면 대숲이란다."]],
      done: [["daesol", "허, 산군이 길을 비켰군. 내 평생 처음 보는 일이야."], ["raon", "무서운 분인 줄 알았는데, 마지막엔 제 이름을 물어봤어요."], ["daesol", "숲에 드는 사람 이름을 하나하나 외우는 게 저 양반 일이거든. 요즘 자꾸 잊으니까 겁이 나서 다 막은 게지."], ["daesol", "자, 범 털로 엮은 거야. 이름은…… 이름이 뭐였더라. 아무튼 튼튼해."]] },
    { id: "m13", name: "먹빛 서고", from: "daesol", to: "geul", at: "archive", goal: { kill: "worm", n: 1 }, text: "먹빛 서고 깊은 곳에서 천자벌레 물리치기", gift: { xp: 110000, gold: 32000, ore: 46, set: "inky" },
      ask: [["daesol", "대숲 끝에 돌문 하나 있지? 거기가 서고야. 세상 모든 이름이 적힌 책이 있다고들 해."], ["raon", "그 책이 잘못된 걸까요?"], ["daesol", "밤마다 사각사각 소리가 나. 처음엔 대나무 자라는 소린 줄 알았지. 근데 대나무는 트림을 안 하거든."], ["raon", "……뭔가가 책을 먹고 있네요."]],
      wait: [["daesol", "북쪽 끝 돌문이야. 불 조심하고. 책이 많으니까."]],
      done: [["geul", "조용히. ……아, 이제 괜찮습니다. 서고지기 글샘입니다. 책장 뒤에 스무 날 있었습니다."], ["raon", "벌레가 울면서 책장을 토해 냈어요. 배가 고팠던 게 아니래요."], ["geul", "압니다. 저 아이는 글자를 좋아합니다. 다 외우면 저도 이름이 생길 줄 알았답니다. 아무도 지어 준 적이 없거든요."], ["raon", "그럼 지어 주면 되죠. 음…… 「책갈피」 어때요?"], ["geul", "……방금 꼬리를 흔들었습니다. 장부에 적겠습니다. 책갈피."]] },
    { id: "m14", name: "이름을 부르는 봄", from: "geul", to: "keeper", at: "garden", goal: { kill: "plum", n: 1 }, text: "꽃담 정원에서 매화 할미를 깨우고 해솔에게 돌아가기", gift: { xp: 200000, gold: 50000, ore: 60, set: "plum" },
      ask: [["geul", "이름은 거의 돌아왔습니다. 그런데 봄은 아직입니다."], ["raon", "왜요?"], ["geul", "해마다 봄이면 매화 할미가 꽃을 하나하나 이름으로 부릅니다. 불린 꽃부터 핍니다. 올해는 이름이 떠오르지 않아서, 틀리게 부를까 봐 눈을 감아 버리셨습니다."], ["raon", "틀리면 다시 부르면 되는데."], ["geul", "그 말을, 가서 해 주십시오. 서고 북문이 정원입니다. 꽃보라가 온 바닥을 덮을 때는 붉지 않은 자리를 찾으십시오."]],
      wait: [["geul", "서고 북문으로 나가면 꽃담 정원입니다."]],
      done: [["keeper", "{me}! 창밖을 보렴. 오늘 아침 매화가 다 피었구나."], ["raon", "할머니가 첫 꽃을 부르는데 목소리가 떨렸어요. 그래서 같이 불렀어요. 모란, 달래, 소금, 노을……."], ["keeper", "그건 꽃이 아니라 사람 이름 아니니."], ["raon", "할머니가 그러셨어요. 봄에 피는 건 다 꽃이래요."], ["keeper", "……그래. 그럼 네 이름도 불렸겠구나."]] }
  ];
  const SIDE = [
    { id: "s1", name: "달래의 약초", from: "dallae", to: "dallae", after: 1, goal: { take: "달빛 약초", spot: "herb", n: 5 }, text: "들판에서 달빛 약초 다섯 포기 캐기", gift: { xp: 45, gold: 60, pot: 3 }, ask: [["dallae", "약초가 다 떨어졌어요. 들판에 분홍 꽃이 핀 달빛 약초가 있는데, 다섯 포기만 캐다 주실래요?"], ["raon", "눈에 띄면 가져올게요."]], wait: [["dallae", "분홍 꽃이 핀 풀이에요. 들판 여기저기에 있어요."]], done: [["dallae", "이렇게 많이! 바로 물약으로 달여 드릴게요."]] },
    { id: "s2", name: "토끼 뿔 모으기", from: "haru", to: "haru", after: 1, goal: { take: "토끼 뿔", foe: "rabbit", rate: .7, n: 5 }, text: "뿔토끼에게서 뿔 다섯 개 얻기", gift: { xp: 60, gold: 70, gear: ["charm", 1, 1] }, ask: [["haru", "여, 살아났군. 업어 오느라 허리가 나갈 뻔했소."], ["raon", "고마워요. 갚을 일이 있을까요?"], ["haru", "뿔토끼 뿔이 허리에 좋다던데. 놈들은 곧장 달려드니 벽 앞에서 피하면 저 혼자 기절한다오."]], wait: [["haru", "뿔 다섯 개. 벽이나 나무 앞에서 피해 보시오."]], done: [["haru", "이야, 허리가 벌써 펴지는 기분이오. 이건 길에서 주운 목걸이인데, 가지시오."]] },
    { id: "s5", name: "도망친 고양이", from: "dolmi", to: "dolmi", after: 3, goal: { cat: 1, n: 3 }, text: "숨어 버린 고양이 나비를 따라가 잡기", gift: { xp: 90, gold: 150, ore: 5, gear: ["ring", 2, 2] }, ask: [["dolmi", "나비가 또 도망갔어! 내 고양이 말이야."], ["raon", "어디로 갔는데?"], ["dolmi", "마을 등불 밑에서 야옹 소리가 났어. 근데 걔는 한 번에 안 잡혀. 끝까지 쫓아가야 해!"]], wait: [["dolmi", "나비는 주황색이야. 가까이 가면 또 도망갈걸?"]], done: [["dolmi", "나비야! 어디 갔었어!"], ["dolmi", "나비가 이걸 물고 왔네. 반짝이니까 {me} 줄게!"]] },
    { id: "s6", name: "낡은 보물 지도", from: "haru", to: "haru", after: 2, goal: { dig: 1, n: 1 }, text: "보물 지도를 따라가 땅을 파기", gift: { xp: 80, gold: 100, ore: 4 }, ask: [["haru", "길에서 주운 보물 지도가 있는데, 나는 허리가 이래서 말이오."], ["haru", "가까워질수록 지도가 뜨거워진다더군. 뜨거운 데서 파 보시오. 나온 건 다 가지고."], ["raon", "그럼 제가 다녀올게요."]], wait: [["haru", "왼쪽 위 부탁 칸을 보면 얼마나 가까운지 알 수 있소."]], done: [["haru", "진짜였구먼! 앞으로도 지도가 나오거든 놓치지 마시오. 괴물들이 가끔 지니고 있다오."]] },
    { id: "s3", name: "투덜대는 버섯", from: "dallae", to: "dallae", after: 3, goal: { kill: "shroom", n: 6 }, text: "잿빛 숲의 투덜버섯 여섯 마리 물리치기", gift: { xp: 120, gold: 140, pot: 3, ore: 3 }, ask: [["dallae", "숲 버섯들이 독을 뿜어서 약초가 다 시들고 있어요. 여섯 마리만 혼내 주세요."]], wait: [["dallae", "버섯이 부풀면 독이 세 갈래로 날아와요. 사이로 구르세요!"]], done: [["dallae", "숲 냄새가 한결 맑아졌어요. 고마워요!"]] },
    { id: "s7", name: "시끄러운 밤", from: "naru", to: "naru", after: 5, goal: { kill: "frog", n: 8 }, text: "안개 늪의 늪개구리 여덟 마리 물리치기", gift: { xp: 700, gold: 700, ore: 8, set: "mist" }, ask: [["naru", "개구리 놈들이 밤새 울어서 잠을 못 잔다오. 여덟 마리만 조용히 시켜 주시오."]], wait: [["naru", "뛰어오르기 전에 납작 엎드리니, 그때 구르시오."]], done: [["naru", "이제 살겠구먼. 이건 배 밑에서 건진 건데, 물안개 냄새가 난다오."]] },
    { id: "s8", name: "눈사람 싸움", from: "seol", to: "seol", after: 6, goal: { kill: "yeti", n: 4 }, text: "눈꽃 고개의 털보 눈사람 넷 물리치기", gift: { xp: 1600, gold: 1200, ore: 10, set: "frost" }, ask: [["seol", "털보들이 내 눈사람을 자꾸 부숴. 넷만 혼내 줄래?"]], wait: [["seol", "두 팔을 들면 물러나. 땅이 울리거든."]], done: [["seol", "고마워! 새 눈사람은 너 닮게 만들었어."]] },
    { id: "s9", name: "기억의 종소리", from: "keeper", to: "keeper", after: 6, goal: { hunt: 1, n: 3 }, text: "기억의 종으로 우두머리를 세 번 다시 이기기", gift: { xp: 1500, gold: 1500, ore: 12, set: "oath" }, ask: [["keeper", "종에 남은 소리로 옛 짐승을 다시 부를 수 있단다. 세 번만 겨뤄 보겠니? 종도 연습이 필요하거든."]], wait: [["keeper", "내게 말을 걸거나, 작은 종에서도 부를 수 있단다."]], done: [["keeper", "소리가 훨씬 깊어졌구나. 이건 내가 젊을 때 입던 거란다."]] },
    { id: "s10", name: "반짝이는 모래", from: "sogeum", to: "sogeum", after: 8, goal: { take: "별조각", spot: "glow", n: 6 }, text: "별똥 바닷가에서 별조각 여섯 개 줍기", gift: { xp: 6000, gold: 3000, ore: 16, set: "tide" }, ask: [["sogeum", "모래밭에 별조각이 흩어졌어. 밟으면 따가우니까 여섯 개만 주워 줄래?"], ["raon", "발밑을 잘 볼게요."]], wait: [["sogeum", "노랗게 반짝이는 거야. 갈매기가 물어 가기 전에!"]], done: [["sogeum", "따뜻하지? 이걸로 등잔을 만들 거야. 너는 이거 가져."]] },
    { id: "s11", name: "도시락 도둑", from: "sogeum", to: "sogeum", after: 9, goal: { kill: "gull", n: 10 }, text: "별똥 바닷가의 욕심쟁이 갈매기 열 마리 물리치기", gift: { xp: 9000, gold: 4000, ore: 14, set: "tide" }, ask: [["sogeum", "갈매기들이 내 도시락을 또 채 갔어! 열 마리만 혼내 줘."]], wait: [["sogeum", "하얗고 뻔뻔하게 생긴 애들이야."]], done: [["sogeum", "주먹밥은 지켰다! 하나 먹을래? 이것도 가져가고."]] },
    { id: "s12", name: "궁을 지키는 이들", from: "noeul", to: "noeul", after: 10, goal: { kill: "coralg", n: 6 }, text: "물거울 궁의 산호 병사 여섯 쉬게 하기", gift: { xp: 16000, gold: 7000, ore: 20, set: "coral" }, ask: [["noeul", "산호 병사들은 백 년째 근무 중이에요. 여왕님이 쉬라고 하셔도 말을 안 들어요. 여섯만 재워 주세요."]], wait: [["noeul", "창을 내리찍으면 바닥에 줄이 생겨요. 줄 사이로 피하세요."]], done: [["noeul", "이제야 코 고는 소리가 들리네요. 여왕님이 드리래요."]] },
    { id: "s13", name: "떡방아 소리", from: "noeul", to: "noeul", after: 11, goal: { kill: "moonhare", n: 8 }, text: "별뜰의 달토끼 여덟 마리와 겨루기", gift: { xp: 30000, gold: 12000, ore: 26, set: "cosmos" }, ask: [["noeul", "달토끼들이 기운이 남아서 별뜰을 다 뛰어다녀요. 여덟 마리만 지치게 놀아 주세요."]], wait: [["noeul", "귀를 뒤로 젖히면 곧 달려들어요."]], done: [["noeul", "떡을 한 말이나 보내왔어요! 이건 떡 상자 밑에 있던 거예요."]] },
    { id: "s14", name: "비도 안 오는데", from: "daesol", to: "daesol", after: 11, goal: { kill: "brella", n: 10 }, text: "속삭이는 대숲의 외다리 우산 열 개 접어 주기", gift: { xp: 50000, gold: 18000, ore: 28, set: "tiger" }, ask: [["daesol", "버린 우산들이 도깨비가 돼서 밤새 뛰어. 비도 안 오는데 말이야. 열 개만 접어 줘."]], wait: [["daesol", "다리가 하나라 콩콩 소리가 나. 소리부터 들어."]], done: [["daesol", "조용해졌네. 살은 멀쩡하니 고쳐서 마을에 나눠 줄 거야. 이건 품삯."]] },
    { id: "s15", name: "되돌아온 책장", from: "geul", to: "geul", after: 13, goal: { kill: "crane", n: 12 }, text: "먹빛 서고의 종이학 열두 마리 펴 주기", gift: { xp: 90000, gold: 26000, ore: 34, set: "inky" }, ask: [["geul", "책장 몇 장이 스스로 종이학이 되어 날아다닙니다. 열두 장만 펴서 돌려주십시오."]], wait: [["geul", "접힌 자국은 괜찮습니다. 저는 접힌 책도 좋아합니다."]], done: [["geul", "열두 장, 맞습니다. 한 장에 당신 이야기가 적혀 있군요. 그건 읽지 않았습니다. ……조금 읽었습니다."]] },
    { id: "s16", name: "가위질 소동", from: "geul", to: "geul", after: 13, goal: { kill: "shears", n: 10 }, text: "꽃담 정원의 가위 나비 열 마리 물리치기", gift: { xp: 120000, gold: 30000, ore: 38, set: "plum" }, ask: [["geul", "가위 나비들이 꽃봉오리를 피기도 전에 잘라 갑니다. 열 마리만 말려 주십시오."]], wait: [["geul", "두 번 이어서 달려듭니다. 첫 번째에 안심하지 마십시오."]], done: [["geul", "봉오리가 남았습니다. 올해 가장 늦게 필 꽃에 당신 이름을 적어 두었습니다."]] },
    { id: "s17", name: "정원사의 휴가", from: "geul", to: "geul", after: 14, goal: { kill: "petalg", n: 12 }, text: "꽃담 정원의 꽃병정 열둘 쉬게 하기", gift: { xp: 180000, gold: 42000, ore: 46, set: "plum" }, ask: [["geul", "꽃병정들은 봄이 왔는데도 겨울 근무표를 들고 있습니다. 열둘만 쉬게 해 주십시오."]], wait: [["geul", "근무표를 새로 적는 중입니다. 휴가 칸이 넓습니다."]], done: [["geul", "모두 낮잠을 자러 갔습니다. 당신 칸에도 「휴가」라고 적어 두었습니다."]] },
    { id: "s4", name: "녹슨 갑옷", from: "musoe", to: "musoe", after: 4, goal: { kill: "guard", n: 3 }, text: "종탑의 녹슨 파수꾼 셋 쓰러뜨리기", gift: { xp: 260, gold: 260, ore: 6, gear: ["coat", 3, 2] }, ask: [["musoe", "종탑 파수꾼 갑옷은 내 할아버지가 만든 거다. 이제 쉬게 해 줘라. 셋이다."], ["raon", "제가 끝내 줄게요."]], wait: [["musoe", "웬만큼 때려선 안 흔들린다. 바닥이 붉어지면 물러나라."]], done: [["musoe", "고맙다. ……할아버지도 이제 쉬시겠지. 이건 내가 만든 옷이다."]] }
  ];
  const IDLE = {
    moran: [["moran", "종이 다시 울리면 좋겠구나."]], musoe: [["musoe", "쇳조각만 가져와라. 뭐든 벼려 주마."]], dallae: [["dallae", "물약은 넉넉히 챙기셨어요?"]], haru: [["haru", "맞기 직전에 구르면 상대 빈틈이 보인다오. 그때 때리면 아주 아프지."]], dolmi: [["dolmi", "나도 크면 {me}처럼 여행할 거야!"]], keeper: [["keeper", "저녁마다 종을 치마. 어디에 있든 들리도록."]], naru: [["naru", "물길은 내가 봐 둘 테니, 뭍은 당신이 봐 주시오. 물약도 좀 있다오."]], seol: [["seol", "추우면 물약 마셔. 달래 언니가 보내 준 거야."]], sogeum: [["sogeum", "파도가 세 번 치면 숨을 쉬어. 물약도 있으니 챙겨 가."]], noeul: [["noeul", "별은 하나하나 이름이 있어요. 아까 하나를 당신 이름으로 바꿨어요. 비밀이에요."]], daesol: [["daesol", "대나무는 속이 비어서 잘 안 부러져. 사람도 좀 비우고 살아야지. 물약은 채우고."]], geul: [["geul", "책갈피가 오늘은 동시집을 읽었습니다. 먹지 않고요. 물약이 필요하시면 저쪽 서랍입니다."]]
  };
  const AFTER = { moran: [["moran", "오십 년 만에 언니랑 저녁을 먹었단다. 다 네 덕이야."]], musoe: [["musoe", "종에 간 금은 내가 때웠다. 소리가 더 좋아졌지?"]], dallae: [["dallae", "은빛갈기가 어제 마을까지 약초를 물어다 줬어요!"]], haru: [["haru", "이제 떠날까 했는데, 종소리가 좋아서 며칠 더 묵으려오."]] };
  const INTRO = [["", "먼 길을 걷던 {me:은} 밤마다 종소리를 들었어요."], ["", "그 소리를 따라가면 어둠도 무섭지 않았어요."], ["", "그런데 어느 밤, 종소리가 뚝 끊겼어요."], ["", "그리고 어둠이 {me:을} 덮쳤어요……."]];
  const ENDING = [["", "{me:이} 줄을 당기자, 맑은 종소리가 들판과 숲을 지나 멀리 퍼졌어요."], ["", "은빛갈기의 눈이 맑아졌고, 말랑이들은 들판으로 돌아갔어요."], ["", "그날 밤 하늬마을 사람들은 보름 만에 불을 끄고 잤어요."], ["", "길 위의 누군가도, 오늘 밤 이 소리를 듣고 있을 거예요."], ["", "하늬 연대기 첫 번째 이야기 「멎은 종」 끝"]];

  const ENDING2 = [["", "그날 밤, 늪에는 달이 비쳤고 고개에는 별이 내렸고 골짜기의 불은 화롯불만큼 작아졌어요."], ["", "{me:은} 종지기 자매 곁에 앉아 처음으로 끝까지 종소리를 들었어요."], ["", "길은 아직 많이 남아 있지만, 이제 어디서 종소리가 나는지는 알아요."], ["", "하늬 연대기 두 번째 이야기 「세 조각의 밤」 끝"]];
  const ENDING3 = [["", "그날 저녁, 종소리가 들판과 늪과 고개를 지나 바다 끝까지 갔어요."], ["", "커다란 그림자가 별을 가득 업고 천천히 하늘을 건넜어요. 아무도 무서워하지 않았어요."], ["", "돌미가 손을 흔들었어요. 「잘 다녀와! 아침에 봐!」"], ["", "{me:은} 신발 끈을 다시 묶었어요. 아직 안 가 본 길이 많거든요."], ["", "하늬 연대기 세 번째 이야기 「아침을 업은 고래」 끝"]];
  /* 꿈길. 방 열 개, 방을 비울 때마다 힘 하나. 힘은 이번 꿈에서만 남는다. max = 겹치는 횟수 */
  const DREAM = {
    hp: 1430, hpUp: 1.186, atk: 135, atkUp: 1.085, xp: 31, xpUp: 1.188, gold: 45, goldUp: 1.1,
    rooms: { fight: ["싸움", "힘 하나", "#ff8c7a"], elite: ["정예", "힘 둘 · 좋은 장비", "#ffb02e"], treasure: ["보물", "상자 셋", "#ffe27a"], rest: ["샘", "체력을 채우고 힘 하나", "#7fe0f0"], boss: ["우두머리", "힘 둘 · 세트 조각", "#ff5a6c"], wake: ["깨어나기", "마을로", "#ffffff"], deeper: ["더 깊은 꿈", "한 단계 위로 · 힘은 그대로", "#c49af5"] },
    pow: {
      edge: { name: "날 선 꿈", icon: "blades", max: 9, text: "공격이 20% 올라요." },
      skill: { name: "선명한 꿈", icon: "chain", max: 9, text: "기술 피해가 30% 올라요." },
      vit: { name: "든든한 잠", icon: "vit", max: 5, text: "체력이 30% 오르고, 그만큼 바로 채워요." },
      crit: { name: "샛별 눈", icon: "eye", max: 5, text: "치명타가 10% 더 자주 터져요." },
      critx: { name: "깊이 찌르기", icon: "snipe", max: 5, text: "치명타 피해가 50% 올라요." },
      cool: { name: "맑은 머리", icon: "orb", max: 4, text: "기술 대기가 12% 줄어요." },
      haste: { name: "잰걸음", icon: "boots", max: 3, text: "걸음이 15% 빨라져요." },
      suck: { name: "달콤한 꿈", icon: "hp", max: 3, text: "준 피해의 4%만큼 체력이 차요." },
      twice: { name: "겹그림자", icon: "clone", max: 3, text: "기본 공격이 한 번 더 따라 나가요. 피해는 35%." },
      split: { name: "갈라지는 바람", icon: "e", max: 3, text: "기본 공격 세 번마다 칼바람 셋이 날아가요." },
      bolt: { name: "소나기구름", icon: "bolt", max: 3, text: "1.2초마다 가까운 적에게 벼락이 쳐요." },
      orbit: { name: "칼의 고리", icon: "orbit", max: 3, text: "칼 두 자루가 둘레를 늘 돌아요." },
      cat: { name: "꿈 고양이", icon: "cat", max: 3, text: "고양이 한 마리가 따라다니며 별을 던져요." },
      boom: { name: "폭죽 꿈", icon: "fire", max: 3, text: "쓰러진 적이 크게 터져요." },
      burn: { name: "꺼지지 않는 꿈", icon: "flame", max: 3, text: "때린 적이 3초 동안 타요." },
      frost: { name: "서릿발", icon: "snow", max: 3, text: "때리면 10%로 얼려요." },
      guard: { name: "두꺼운 이불", icon: "coat", max: 3, text: "방마다 처음 두 번은 맞아도 아프지 않아요." },
      thorn: { name: "가시 이불", icon: "trap", max: 3, text: "맞으면 둘레를 세게 되갚아요." },
      step: { name: "꿈결 걸음", icon: "smoke", max: 3, text: "구른 자리에서 물결이 터져요." },
      heal: { name: "옹달샘", icon: "herb", max: 3, text: "방을 비울 때마다 체력이 25% 더 차요." },
      rage: { name: "마지막 힘", icon: "shout", max: 2, text: "체력이 절반 아래면 피해가 60% 올라요." },
      giant: { name: "거인 사냥꾼", icon: "quake", max: 3, text: "우두머리와 정예에게 주는 피해가 40% 올라요." },
      gold: { name: "금빛 꿈", icon: "gold", max: 2, text: "금화를 두 배로 줍고, 전설과 세트가 잘 나와요." },
      spring: { name: "마르지 않는 샘", icon: "mp", max: 1, text: "기술의 기력 소모가 절반이 돼요." },
      finish: { name: "꿈의 끝", icon: "shadow", max: 1, text: "체력이 25% 아래인 보통 적은 바로 쓰러져요." },
      again: { name: "다시 꾸는 꿈", icon: "spi", max: 1, text: "쓰러져도 한 번은 절반의 체력으로 일어나요." }
    }
  };
  /* 보석. 장비가 아니라 자리에 박힌다. up은 한 단계마다 느는 값(%). 같은 것 셋을 합치면 한 단계 위 */
  const GEMS = {
    ruby: { name: "홍옥", stat: "atk", up: 3, text: "공격", col: ["#7a1a2c", "#e0454f", "#ffb0a8"] },
    jade: { name: "비취", stat: "hp", up: 4, text: "체력", col: ["#1f5a3a", "#3fb870", "#b8f4c8"] },
    topaz: { name: "황옥", stat: "critX", up: 7, text: "치명타 피해", col: ["#a8661c", "#ffb02e", "#fff2b0"] },
    azure: { name: "청옥", stat: "skill", up: 5, text: "기술 피해", col: ["#1f3f8c", "#4585e0", "#b8dcff"] },
    violet: { name: "자수정", stat: "cool", up: 1.2, text: "기술 대기 줄임", col: ["#4a2a8c", "#9a6ae8", "#e6d0ff"] },
    amber: { name: "호박", stat: "rich", up: 6, text: "금화 · 경험", col: ["#7a4a1c", "#d9822f", "#ffd9a0"] },
    lunar: { name: "월장석", stat: "pack", up: 5, text: "동료와 부른 친구 피해", col: ["#5a5a7a", "#b8c0e0", "#ffffff"] }
  };
  /* 자리마다 구멍 셋. 벼린 만큼 열린다 */
  const HOLES = [0, 6, 12], GEMMAX = 9;
  /* 동료. need 만나는 조건, perk 데리고 다닐 때 늘 받는 힘 [이름, 처음 값, 레벨마다], hit 공격 배수 */
  const PALS = {
    pup: { name: "삽살이", need: s => s.main >= 1, how: "첫 큰 부탁을 끝내면 따라와요", perk: ["gold", 15, 3], text: "금화를 %만큼 더 주워 와요", hit: .55, gap: 1 },
    nabi: { name: "나비", need: s => !!(s.side.s5 && s.side.s5.st === 2), how: "부탁 「도망친 고양이」를 끝내면 따라와요", perk: ["crit", 4, .35], text: "치명타가 % 더 잘 터져요", hit: .5, gap: .8 },
    bunny: { name: "달토끼", need: s => s.deep >= 10, how: "밤의 탑 10층을 넘으면 따라와요", perk: ["cool", 5, .35], text: "기술 대기가 % 줄어요", hit: .6, gap: 1 },
    kit: { name: "꼬마 여우", need: s => !!s.got["boss:fox"], how: "아홉꼬리를 이기면 따라와요", perk: ["skill", 12, 1.4], text: "기술 피해가 % 올라요", hit: .7, gap: 1 },
    drake: { name: "꼬마 용", need: s => s.dream >= 3, how: "꿈길 3단계를 끝내면 따라와요", perk: ["atk", 8, .8], text: "공격이 % 올라요", hit: .8, gap: 1.1 },
    whalet: { name: "아기 고래", need: s => s.main >= 11, how: "세 번째 이야기를 끝내면 따라와요", perk: ["hp", 14, 1.2], text: "체력이 % 올라요", hit: .8, gap: 1.2 },
    cub: { name: "꼬마 범", need: s => s.main >= 14, how: "네 번째 이야기를 끝내면 따라와요", perk: ["critX", 20, 2], text: "치명타 피해가 % 올라요", hit: 1, gap: .9 }
  };
  /* 마을 가꾸기. 금화를 내면 자라고 모든 직업이 함께 받는다. up = 한 단계마다 */
  const TOWN = {
    drill: { name: "훈련장", icon: "atk", max: 30, up: 1, text: "공격 +%" },
    garden: { name: "약초밭", icon: "herb", max: 30, up: 1, text: "체력 +%" },
    belfry: { name: "작은 종각", icon: "callbell", max: 30, up: 2, text: "얻는 경험 +%" },
    well: { name: "소원 우물", icon: "glow", max: 30, up: 2, text: "전설과 세트가 % 더 잘 나와요" },
    smithy: { name: "무쇠의 화로", icon: "ore", max: 15, up: 1, text: "벼리기 성공 확률 +%" },
    moon: { name: "달맞이 단", icon: "moon", max: 15, up: 1, text: "", at: [[1, "꿈길에서 힘 다시 뽑기가 반값"], [5, "꿈길에서 힘을 넷 가운데 골라요"], [10, "꿈길에 힘 하나를 지니고 들어가요"], [15, "꿈길에 힘 둘을 지니고 들어가요"]] }
  };
  const PALMAX = 30;
  const ENDING4 = [["", "그해 봄은 조금 늦었지만, 오래 머물렀어요."], ["", "마을 사람들은 길에서 마주칠 때마다 서로 이름을 불렀어요. 틀리면 웃고, 다시 불렀어요."], ["", "돌미는 고양이를 「나비야」 하고 불렀고, 나비는 처음으로 한 번에 돌아봤어요."], ["", "서고 맨 끝 장부에는 새 이름이 한 줄 늘었어요. 「책갈피」. 그리고 그 옆에, {me}."], ["", "하늬 연대기 네 번째 이야기 「이름을 부르는 봄」 끝"]];
  window.DATA = { TOWN, GEMS, HOLES, GEMMAX, PALS, PALMAX, DREAM, TUNE, MODES, JOBS, PASSIVE, STAT, PLAN, DEEP, LEGENDS, STARS, PACKS, CATS, FOES, GEAR, RANKS, EXTRA, NPCS, MAIN, SIDE, IDLE, AFTER, INTRO, ENDING, ENDING2, ENDING3, ENDING4, SETS, LAIR, HUNT, RUNES, PATHAT, RUNEAT };
})();

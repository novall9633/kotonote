/* 두 번째 전직. 레벨 50부터 직업마다 두 갈래 가운데 하나를 고른다.
   mod 늘 붙는 힘 · sp 갈래만의 힘(game.js가 이 이름을 본다) · skills 새 기술 셋(b1 · b2 · b3)
   새 부품: aura 몸을 따라다니는 자리 · meteor 하늘에서 크게 하나 · beam 뻗는 빛 · sever 보이는 적을 한꺼번에
            totem 세워 두는 것 · swarm 스스로 찾아가는 떼 · wall 줄지은 불 · halt 시간 멈춤 */
(function () {
  "use strict";
  const AT = [50, 60, 72];
  const WAYS = {
    sword: [
      { name: "천검객", icon: "skyfall", col: "#8fc4ff", text: "하늘에 칼을 띄워 두고 부리는 검. 벨수록 칼이 쏟아져요.", mod: { atk: 10, crit: 6 }, modText: "공격 +10%, 치명타 +6%", sp: "sky", spText: "기술로 열 번 맞힐 때마다 하늘에서 칼 세 자루가 떨어져요",
        skills: {
          b1: { name: "일섬", type: "sever", icon: "sever", mp: 26, cd: 9, mul: 5.6, r: 230, look: "slash", text: "칼을 넣는 순간, 보이는 적이 모두 한꺼번에 베여요. 그동안은 안 맞아요.", more: "한 번 더 베여요." },
          b2: { name: "검의 비행", type: "swarm", icon: "swordfly", mp: 28, cd: 10, mul: 1.7, n: 10, upN: 16, shot: { kind: "blade", v: 270, life: 1.6, home: 1, rad: 11, pierce: 1 }, text: "등 뒤에 떠오른 칼 열 자루가 적을 찾아 날아가요.", more: "열여섯 자루가 날아가요." },
          b3: { name: "천검 낙하", type: "meteor", icon: "skyfall", mp: 44, cd: 20, mul: 10, r: 88, look: "sword", text: "하늘만 한 칼을 떨어뜨려요. 꽂힌 자리에 칼바람이 남아요.", more: "작은 칼 넷이 더 떨어져요." } } },
      { name: "성기사", icon: "shield", col: "#ffe27a", text: "빛을 두른 방패. 앞에 서서 버티며 되갚아요.", mod: { def: 25, hp: 20 }, modText: "방어 +25%, 체력 +20%", sp: "aegis", spText: "7초마다 빛의 방패가 생겨 한 번 막아 주고, 막으면 둘레가 터지며 체력이 조금 차요",
        skills: {
          b1: { name: "빛의 고리", type: "aura", icon: "halo", mp: 26, cd: 14, mul: .62, r: 64, dur: 8, heal: .008, look: "holy", text: "여덟 초 동안 발밑의 빛이 따라다녀요. 닿은 적은 아프고 나는 체력이 차요.", more: "더 넓게 빛나요." },
          b2: { name: "방패 돌진", type: "dash", icon: "shield", mp: 20, cd: 6, mul: 7.5, stun: 1.2, boom: 54, text: "방패를 앞세워 뚫고 지나가요. 부딪힌 적은 멈추고, 멈춘 자리가 터져요.", more: "이 기술로 쓰러뜨리면 바로 또 쓸 수 있어요." },
          b3: { name: "심판의 기둥", type: "storm", icon: "pillar", mp: 42, cd: 17, mul: 1.9, n: 10, upN: 15, r: 36, look: "holy", text: "빛기둥 열 개가 적마다 내리꽂혀요.", more: "열다섯 개가 내리꽂혀요." } } }],
    bow: [
      { name: "질풍사수", icon: "galeshot", col: "#8ff0b8", text: "바람보다 빠른 활. 쉬지 않고 쏘며 뛰어다녀요.", mod: { spd: 12, atk: 6 }, modText: "걸음 +12%, 공격 +6%", sp: "gust", spText: "기본 공격을 쏠 때마다 바람 화살 하나가 뒤따라가요",
        skills: {
          b1: { name: "회오리 화살", type: "lance", icon: "galeshot", mp: 22, cd: 7, mul: 1.6, shot: { kind: "gale", v: 170, life: 1.4, pierce: 1, rad: 26, again: .17 }, text: "회오리가 천천히 나아가며 지나는 적을 여러 번 베어요.", more: "세 갈래로 나아가요.", upN: 3, fan: .7 },
          b2: { name: "화살 소나기", type: "swarm", icon: "arrowswarm", mp: 28, cd: 9, mul: 1.7, n: 16, upN: 24, shot: { kind: "arrow", v: 320, life: 1.2, home: 1 }, text: "화살 열여섯 대가 스스로 적을 찾아가요.", more: "스물네 대가 찾아가요." },
          b3: { name: "폭풍의 눈", type: "aura", icon: "eyewind", mp: 40, cd: 17, mul: .95, r: 96, dur: 7, buff: { spd: 25 }, look: "wind", text: "일곱 초 동안 큰 회오리가 나를 따라다녀요. 그동안 걸음이 25% 빨라져요.", more: "더 넓게 불어요." } } },
      { name: "별빛 사냥꾼", icon: "startotem", col: "#ffd45e", text: "멀리서 끝내는 활. 거리를 벌릴수록 세져요.", mod: { crit: 8, critX: 20 }, modText: "치명타 +8%, 치명타 피해 +20%", sp: "far", spText: "멀리 있는 적일수록 더 아파요. 끝까지 멀면 50%까지",
        skills: {
          b1: { name: "별빛 줄기", type: "beam", icon: "starbeam", mp: 26, cd: 8, mul: .92, n: 10, upN: 15, len: 235, w: 9, look: "star", text: "활에서 별빛이 곧게 뻗어 나가요. 걸으면서 방향을 틀 수 있어요.", more: "더 오래 뻗어요." },
          b2: { name: "포탑 쇠뇌", type: "totem", icon: "startotem", pet: "ballista", mp: 28, cd: 14, mul: .72, dur: 14, gap: .45, shot: { kind: "lance", v: 460, life: .55, pierce: 1, rad: 11 }, text: "열네 초 동안 스스로 쏘는 쇠뇌를 세워요.", more: "두 대를 세워요." },
          b3: { name: "유성 화살", type: "meteor", icon: "comet", mp: 42, cd: 18, mul: 9.4, r: 80, look: "star", text: "쏘아 올린 화살이 별이 되어 떨어져요.", more: "작은 별 넷이 더 떨어져요." } } }],
    staff: [
      { name: "별의 현자", icon: "clock", col: "#b8a0ff", text: "별과 시간을 읽는 지팡이. 기술이 기술을 불러요.", mod: { skill: 15, mp: 20 }, modText: "기술 피해 +15%, 기력 +20%", sp: "flow", spText: "기술을 쓸 때마다 다른 기술의 남은 대기가 10% 줄어요",
        skills: {
          b1: { name: "유성", type: "meteor", icon: "meteor", mp: 28, cd: 9, mul: 5, r: 72, look: "rock", text: "불타는 돌을 떨어뜨려요. 떨어진 자리가 타올라요.", more: "작은 돌 넷이 더 떨어져요." },
          b2: { name: "별의 강", type: "beam", icon: "starriver", mp: 28, cd: 8, mul: .95, n: 10, upN: 15, len: 215, w: 13, look: "magic", text: "지팡이에서 별의 강이 흘러나와요. 걸으면서 방향을 틀 수 있어요.", more: "더 오래 흘러요." },
          b3: { name: "시간 멈춤", type: "halt", icon: "clock", mp: 46, cd: 22, mul: 20, dur: 3, upN: 4.2, r: 240, text: "세 초 동안 나 말고 모두 멈춰요. 풀리는 순간 한꺼번에 터져요. 우두머리는 느려져요.", more: "네 초 남짓 멈춰요." } } },
      { name: "정령술사", icon: "trine", col: "#ff9d6a", text: "불 · 얼음 · 벼락을 번갈아 부리는 지팡이.", mod: { skill: 12, cool: 6 }, modText: "기술 피해 +12%, 모든 기술 대기 -6%", sp: "trine", spText: "기술마다 불 · 얼음 · 벼락이 차례로 실려요. 태우고, 얼리고, 옆으로 튀어요",
        skills: {
          b1: { name: "불의 벽", type: "wall", icon: "wallfire", mp: 26, cd: 10, mul: .18, n: 7, upN: 11, r: 17, dur: 6, text: "앞에 불의 벽을 세워요. 날아오는 것도 태워 막아요.", more: "더 길게 서요." },
          b2: { name: "정령 탑", type: "totem", icon: "spire", pet: "spire", mp: 28, cd: 14, mul: .85, dur: 14, gap: .5, zap: 1, text: "열네 초 동안 가까운 적에게 벼락을 쏘는 탑을 세워요.", more: "두 개를 세워요." },
          b3: { name: "원소 폭주", type: "swarm", icon: "trine", mp: 44, cd: 16, mul: 3.1, n: 15, upN: 22, kinds: ["fox", "ice", "bolt"], shot: { kind: "fox", v: 250, life: 1.7, home: 1, rad: 10, boom: 26 }, text: "불 · 얼음 · 벼락 열다섯이 적을 찾아가 터져요.", more: "스물두 개가 찾아가요." } } }],
    twin: [
      { name: "밤의 주인", icon: "nightveil", col: "#a884ff", text: "쓰러진 것들의 그림자를 거느리는 밤.", mod: { atk: 8, pack: 20 }, modText: "공격 +8%, 그림자들의 피해 +20%", sp: "legion", spText: "쓰러뜨린 적이 넷 중 하나꼴로 그림자가 되어 여덟 초 동안 함께 싸워요 (다섯까지)",
        skills: {
          b1: { name: "그림자 무리", type: "pet", icon: "legion", pet: "shade", mp: 30, cd: 15, mul: .4, n: 3, upN: 5, dur: 12, gap: .5, shot: { kind: "dagger", v: 330, life: .6, home: 1 }, text: "그림자 셋이 열두 초 동안 단검을 던져요.", more: "그림자 다섯이 나와요." },
          b2: { name: "어둠 고리", type: "aura", icon: "darkring", mp: 24, cd: 13, mul: .72, r: 60, dur: 7, look: "dark", text: "일곱 초 동안 어둠이 따라다니며 닿는 적을 갉아먹어요.", more: "더 넓게 퍼져요." },
          b3: { name: "밤의 장막", type: "sever", icon: "nightveil", mp: 44, cd: 18, mul: 7.5, r: 250, look: "night", crit: 1, text: "세상이 까매진 사이 보이는 적을 모두 베어요. 반드시 치명타예요.", more: "한 번 더 베어요." } } },
      { name: "칼바람 무희", icon: "bladestorm", col: "#ff8aa8", text: "춤추듯 돌고 흩뿌리는 칼. 구를수록 신이 나요.", mod: { spd: 8, crit: 6 }, modText: "걸음 +8%, 치명타 +6%", sp: "dance", spText: "구르면 단검 여섯이 흩어지고, 구르기를 더 자주 쓸 수 있어요",
        skills: {
          b1: { name: "칼날 떼", type: "swarm", icon: "daggerswarm", mp: 24, cd: 8, mul: 1.45, n: 14, upN: 21, shot: { kind: "dagger", v: 330, life: 1.1, home: 1 }, text: "단검 열네 자루가 스스로 적을 찾아가요.", more: "스물한 자루가 찾아가요." },
          b2: { name: "회전 난무", type: "spin", icon: "bladestorm", mp: 26, cd: 7, mul: 1.25, hits: 7, r: 60, text: "춤추듯 돌며 둘레를 일곱 번 베어요. 돌면서도 걸을 수 있어요.", more: "둘레의 적을 끌어당겨요." },
          b3: { name: "천 개의 단검", type: "rain", icon: "daggerrain", mp: 42, cd: 16, mul: 1.5, n: 16, r: 88, look: "dagger", text: "하늘이 단검으로 가득 차서 쏟아져요.", more: "더 넓게 쏟아지고 맞은 적이 비틀거려요." } } }],
    spear: [
      { name: "창룡", icon: "dragontwin", col: "#7fe8c4", text: "용과 한 몸이 된 창. 곁에 늘 작은 용이 있어요.", mod: { atk: 8, def: 12 }, modText: "공격 +8%, 방어 +12%", sp: "wyrm", spText: "작은 용이 늘 곁에서 불을 뿜어요",
        skills: {
          b1: { name: "용의 불길", type: "beam", icon: "drake", mp: 24, cd: 8, mul: .95, n: 10, upN: 15, len: 135, w: 24, look: "fire", burn: 1, text: "창끝에서 용의 불길이 뿜어 나와요. 맞은 적은 타올라요.", more: "더 오래 뿜어요." },
          b2: { name: "용 내리꽂기", type: "leap", icon: "dragonfall", mp: 26, cd: 9, mul: 5, r: 84, drakes: 6, text: "높이 뛰어 용처럼 내리꽂아요. 작은 용 여섯이 사방으로 퍼져요.", more: "이 기술로 쓰러뜨리면 바로 또 쓸 수 있어요." },
          b3: { name: "쌍룡승천", type: "lance", icon: "dragontwin", mp: 46, cd: 18, mul: 3, n: 2, fan: .55, shot: { kind: "dragon", v: 200, life: 1.5, pierce: 1, rad: 30, again: .19 }, text: "용 두 마리가 나란히 휩쓸고 지나가요.", more: "네 마리가 나가요.", upN: 4 } } },
      { name: "번개창", icon: "boltspear", col: "#ffe27a", text: "벼락을 부르는 창. 창끝에서 번개가 튀어요.", mod: { crit: 6, spd: 6 }, modText: "치명타 +6%, 걸음 +6%", sp: "volt", spText: "창끝에 맞히면 벼락이 옆 적 둘에게 튀어요",
        skills: {
          b1: { name: "번개 꽂기", type: "totem", icon: "boltspear", pet: "rod", mp: 24, cd: 12, mul: .7, dur: 12, gap: .45, zap: 1, text: "벼락 맞은 창을 꽂아요. 열두 초 동안 둘레에 벼락을 튀겨요.", more: "두 자루를 꽂아요." },
          b2: { name: "번개 돌격", type: "dash", icon: "boltdash", mp: 20, cd: 5, mul: 3, bolts: 1.6, text: "번개가 되어 뚫고 지나가요. 지나친 적마다 벼락이 떨어져요.", more: "이 기술로 쓰러뜨리면 바로 또 쓸 수 있어요." },
          b3: { name: "벼락 창비", type: "storm", icon: "boltrain", mp: 42, cd: 15, mul: 1.35, n: 14, upN: 20, r: 38, text: "벼락 열네 줄기가 창처럼 쏟아져요.", more: "스무 줄기가 쏟아져요." } } }],
    caller: [
      { name: "숲의 왕", icon: "crown", col: "#9ae07a", text: "숲이 모두 따르는 임금. 친구들이 더 크고 세요.", mod: { hp: 12, pack: 25 }, modText: "체력 +12%, 친구들의 피해 +25%", sp: "grove", spText: "부른 친구가 다섯 초 더 머물고, 부를 때마다 체력이 3% 차요",
        skills: {
          b1: { name: "사슴 정령", type: "pet", icon: "deer", pet: "deer", mp: 28, cd: 14, mul: 1.35, dur: 14, gap: 1, bite: 1, mend: .035, text: "사슴 정령이 열네 초 동안 뿔로 받고, 두 초마다 체력을 채워 줘요.", more: "두 배로 자주 받아요." },
          b2: { name: "벌떼", type: "swarm", icon: "bees", mp: 26, cd: 9, mul: 1.45, n: 16, upN: 24, shot: { kind: "bee", v: 210, life: 2.1, home: 1, rad: 9 }, text: "벌 열여섯 마리가 적을 찾아가 쏘아요.", more: "스물네 마리가 찾아가요." },
          b3: { name: "산신령 범", type: "pet", icon: "tigercall", pet: "tiger", mp: 46, cd: 20, mul: 1.35, dur: 15, gap: .9, bite: 1, slam: 58, text: "산신령의 범이 열다섯 초 동안 앞발로 내리쳐요. 둘레가 다 맞아요.", more: "두 배로 자주 내리쳐요." } } },
      { name: "혼불지기", icon: "lampcall", col: "#8fd8ff", text: "길 잃은 불빛을 모으는 등불. 불빛이 저절로 따라가요.", mod: { skill: 15, mp: 15 }, modText: "기술 피해 +15%, 기력 +15%", sp: "lantern", spText: "기본 공격을 할 때마다 혼불 둘이 더 날아가요",
        skills: {
          b1: { name: "등불 탑", type: "totem", icon: "lampcall", pet: "lamp", mp: 26, cd: 13, mul: .8, dur: 14, gap: .5, shot: { kind: "wisp", v: 240, life: 1, home: 1, boom: 30 }, text: "열네 초 동안 혼불을 쏘는 등불을 세워요.", more: "두 개를 세워요." },
          b2: { name: "혼불 물결", type: "beam", icon: "soulwave", mp: 28, cd: 8, mul: .92, n: 10, upN: 15, len: 190, w: 16, look: "soul", text: "등불에서 혼불이 물결쳐 나가요. 걸으면서 방향을 틀 수 있어요.", more: "더 오래 물결쳐요." },
          b3: { name: "달맞이", type: "meteor", icon: "moonfall", mp: 44, cd: 18, mul: 11, r: 94, look: "moon", heal: .12, text: "커다란 달이 내려앉아요. 달빛에 체력도 조금 차요.", more: "작은 달 넷이 더 내려와요." } } }]
  };
  Object.keys(WAYS).forEach(j => WAYS[j].forEach(w => Object.keys(w.skills).forEach((k, i) => { w.skills[k].lv = AT[i]; })));
  Object.assign(window.DATA, { WAYS: WAYS, WAYAT: AT[0] });
})();

/* 지도 열다섯 장과 겨루는 곳 둘. 꽉 찬 숲(또는 바위)에서 시작해 빈터와 길을 파낸다.
   그래서 길은 늘 이어지고, 벽은 저절로 나무가 된다.
   칸 번호: 0 풀 1 흙길 2 물 3 벽 4 돌바닥 5 나무다리 */
(function () {
  "use strict";
  const T = 16, hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  function Land(id, name, w, h, theme, seed) {
    const m = { id, name, w, h, theme, seed, tile: new Uint8Array(w * h).fill(3), solid: new Uint8Array(w * h).fill(1), props: [], npcs: [], exits: [], spawns: [], things: [] };
    const at = (x, y) => y * w + x, ok = (x, y) => x >= 0 && y >= 0 && x < w && y < h, base = theme === "tower" ? 4 : 0, EDGE = { coast: 1, reef: 1, sky: 1 };
    const L = {
      m,
      open(cx, cy, rx, ry) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2); if (d < 1 - hash(x, y, seed) * .16) { m.tile[at(x, y)] = base; m.solid[at(x, y)] = 0; } } return L; },
      room(x0, y0, rw, rh) { for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) if (ok(x, y)) { m.tile[at(x, y)] = base; m.solid[at(x, y)] = 0; } return L; },
      // 꺾인 선을 따라 넓이 n만큼. t를 주면 그 칸으로 칠한다
      lane(pts, n, t) { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 || 1; for (let j = 0; j <= k; j++) { const cx = x0 + (x1 - x0) * j / k, cy = y0 + (y1 - y0) * j / k; for (let y = Math.floor(cy - n / 2 + .5); y < cy + n / 2 + .25; y++) for (let x = Math.floor(cx - n / 2 + .5); x < cx + n / 2 + .25; x++) if (ok(x, y)) { const i2 = at(x, y); m.tile[i2] = t === undefined ? (m.tile[i2] === 3 ? base : m.tile[i2]) : (t === 1 && (m.tile[i2] === 2 || m.tile[i2] === 5) ? 5 : t); m.solid[i2] = 0; } } } return L; },
      pool(cx, cy, rx, ry) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2) < 1 && m.tile[at(x, y)] !== 3) { m.tile[at(x, y)] = 2; m.solid[at(x, y)] = 1; } return L; },
      river(pts, n) { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let j = 0; j <= k; j++) { const cx = Math.round(x0 + (x1 - x0) * j / k), cy = Math.round(y0 + (y1 - y0) * j / k); for (let y = cy; y < cy + n; y++) for (let x = cx; x < cx + n; x++) if (ok(x, y)) { m.tile[at(x, y)] = 2; m.solid[at(x, y)] = 1; } } } return L; },
      prop(k, x, y, o) { const p = Object.assign({ k, x: x * T + 8, y: y * T + 14 }, { o: o || {} }); m.props.push(p); if (!(o && o.soft)) { const fw = k === "house" ? 2 : k === "gate" ? 1 : k === "well" ? 1 : 0, fh = k === "house" ? 2 : 1; for (let j = 0; j < fh; j++) for (let i = -fw; i <= fw; i++) if (ok(x + i, y - j)) m.solid[at(x + i, y - j)] = 1; } return L; },
      thing(k, id, x, y, o) { m.things.push(Object.assign({ k, id: m.id + ":" + id, x: x * T + 8, y: y * T + 13 }, o)); if (k !== "herb" && k !== "glow" && k !== "mirror" && ok(x, y)) m.solid[at(x, y)] = 1; if (k === "gate") [-1, 1].forEach(i => { m.solid[at(x + i, y)] = 1; }); return L; },
      npc(id, x, y, when) { m.npcs.push({ id, x: x * T + 8, y: y * T + 12, when }); return L; },
      exit(x, y, ew, eh, to, tx, ty, need, why) { m.exits.push({ x: x * T, y: y * T, w: ew * T, h: eh * T, to, tx: tx * T + 8, ty: ty * T + 12, need, why }); return L; },
      foes(kind, x, y, n, r) { m.spawns.push({ kind, x: x * T + 8, y: y * T + 8, n, r: r * T }); return L; },
      // 빈터에 드문드문 꾸미기
      sprinkle(k, rate, o) { for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if (m.tile[at(x, y)] === base && !m.solid[at(x, y)] && hash(x, y, seed + k.length * 7 + k.charCodeAt(0)) < rate) { let near = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = at(x + i, y + j); if (m.tile[q] === 1 || m.tile[q] === 5 || (m.solid[q] && m.tile[q] !== 3)) near = 1; } if (!near && !m.things.concat(m.npcs).some(p => Math.abs(p.x - x * T - 8) < 40 && Math.abs(p.y - y * T - 8) < 40)) L.prop(k, x, y, typeof o === "function" ? o(x, y) : o); } return L; },
      // 낚시터. 물가의 풀밭 한 칸 가운데 종(없으면 near)에서 가장 가까운 곳. 길과 물건에서는 떨어뜨린다
      pier(near) { const o = near ? { x: near[0] * T, y: near[1] * T } : m.things.find(t => t.k === "bell"); let best = null, bd = 1e9; for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { if (m.tile[at(x, y)] !== base || m.solid[at(x, y)]) continue; const d = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(q => m.tile[at(x + q[0], y + q[1])] === 2 && ok(x + q[0] * 2, y + q[1] * 2) && m.tile[at(x + q[0] * 2, y + q[1] * 2)] === 2); if (!d) continue; let bad = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (ok(x + i, y + j) && (m.tile[at(x + i, y + j)] === 1 || m.tile[at(x + i, y + j)] === 5)) bad = 1; const X = x * T + 8, Y = y * T + 13; if (bad || m.things.concat(m.npcs).some(p => Math.hypot(p.x - X, p.y - Y) < 46)) continue; const s = Math.hypot(X - o.x, Y - o.y); if (s < bd) { bd = s; best = { x, y, d }; } } if (best) m.things.push({ k: "pier", id: m.id + ":pier", x: best.x * T + 8, y: best.y * T + 13, d: best.d, wx: (best.x + best.d[0] * 2) * T + 8, wy: (best.y + best.d[1] * 2) * T + 8 }); return L; },
      done() { const EDGE2 = { bamboo: r => ({ k: "bamboo", o: { s: Math.floor(r * 40) % 3 } }), archive: r => ({ k: "shelf", o: { s: Math.floor(r * 40) % 4 } }), garden: r => r < .78 ? { k: "plumtree", o: { s: Math.floor(r * 50) % 3 } } : { k: "hedge" } };
        if (EDGE[theme]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.tile[at(x, y)] === 3) { let rim = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (ok(x + i, y + j) && m.tile[at(x + i, y + j)] !== 3) rim = 1; const r = hash(x, y, seed + 5), p = { x: x * T + 8 + Math.round(hash(x, y, 8) * 4 - 2), y: y * T + 14, wall: 1 }; if (theme === "coast" ? (x + (y % 2)) % 2 : theme === "reef" ? (x + (y % 2)) % 2 : !rim || (x + y) % 2) continue; m.props.push(Object.assign(p, theme === "coast" ? r < .5 ? { k: "palm", o: { s: Math.floor(r * 40) % 3 } } : { k: "rock", o: { v: "sand" } } : theme === "reef" ? r < .72 ? { k: "coral", o: { v: Math.floor(r * 50) % 4, s: Math.floor(r * 90) % 3 } } : { k: "kelp", o: { s: Math.floor(r * 40) % 3 } } : { k: "cloud", o: { s: Math.floor(r * 40) % 3 } })); }
        if (theme !== "tower" && !EDGE[theme]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.tile[at(x, y)] === 3 && (x + (y % 2)) % 2 === 0) { const r = hash(x, y, seed + 5); if (EDGE2[theme]) { m.props.push(Object.assign({ o: {}, x: x * T + 8 + (theme === "archive" ? 0 : Math.round(hash(x, y, 8) * 4 - 2)), y: y * T + 14, wall: 1 }, EDGE2[theme](r))); continue; } m.props.push({ k: ({ forest: r < .72 ? "pine" : r < .86 ? "dead" : "tree", marsh: r < .5 ? "tree" : r < .8 ? "reed" : "dead", snow: r < .85 ? "pine" : "icicle", ember: r < .82 ? "crag" : "dead" })[theme] || "tree", x: x * T + 8 + Math.round(hash(x, y, 8) * 4 - 2), y: y * T + 14, wall: 1, o: theme === "marsh" ? { v: r < .5 ? "marsh" : "", s: Math.floor(r * 20) % 3 } : theme === "snow" ? { v: "snow" } : theme === "ember" ? { v: r < .82 ? "" : "char", s: Math.floor(r * 30) % 4 } : theme === "forest" ? { v: "ash", s: r < .86 ? 0 : 1 } : { v: r > .93 ? (theme === "village" ? "pink" : "gold") : "green", s: Math.floor(r * 3) } }); } return m; }
    };
    return L;
  }

  const MAPS = {};
  /* 하늬마을 */
  MAPS.village = Land("village", "하늬마을", 42, 32, "village", 3)
    .open(20, 16, 18, 13.5).lane([[20, 16], [41, 16]], 4)
    .pool(20, 25.5, 4, 2.2)
    .lane([[20, 16], [41, 16]], 2, 1).lane([[10, 11], [10, 16], [20, 16]], 2, 1).lane([[20, 9], [20, 16]], 2, 1).lane([[30, 11], [30, 16]], 2, 1).lane([[11, 22], [20, 16]], 2, 1).lane([[29, 23], [24, 16]], 2, 1).lane([[27, 18], [27, 31]], 3).lane([[27, 17], [27, 31]], 1, 1)
    .prop("house", 10, 10, { v: "red" }).prop("house", 20, 8, { v: "blue", sign: "smith" }).prop("house", 30, 10, { v: "green", sign: "herb" }).prop("house", 9, 22, { v: "blue" }).prop("house", 31, 23, { v: "red" })
    .prop("well", 16, 14).prop("lamp", 14, 18).prop("lamp", 27, 14).prop("lamp", 36, 14).prop("sign", 37, 18).prop("stump", 24, 9).prop("fence", 6, 13).prop("fence", 7, 13).prop("fence", 34, 20).prop("fence", 35, 20)
    .prop("tree", 14, 21, { v: "pink" }).prop("tree", 26, 21, { v: "pink" }).prop("tree", 25, 12, { v: "pink", s: 1 })
    .thing("bell", "b", 23, 18)
    .npc("moran", 12, 12).npc("musoe", 22, 10).npc("dallae", 28, 12).npc("haru", 18, 18).npc("dolmi", 17, 22, S => S.main >= 3).npc("keeper", 13, 13, S => S.end)
    .thing("mirror", "dream", 32, 18, { need: 5 }).lane([[0, 16], [10, 16]], 4).lane([[0, 16], [10, 16]], 2, 1).exit(41, 14, 1, 5, "field", 2, 20).exit(0, 14, 1, 5, "coast", 61, 20, 8, "바닷길에 물이 가득 차 있어요. 아직은 건널 수 없어요.").lane([[15, 0], [15, 11]], 4).lane([[15, 0], [15, 15]], 2, 1).exit(13, 0, 5, 1, "bamboo", 46, 53, 11, "대숲 길이 안개에 잠겨 있어요. 봄이 와야 걷힐 것 같아요.").exit(26, 31, 3, 1, "home", 12, 3).prop("sign", 25, 24)
    // 가꾼 만큼 생기는 것들. town: [무엇, 몇 단계부터]
    .prop("dummy", 34, 13, { soft: 1, town: ["drill", 1] }).prop("dummy", 36, 12, { soft: 1, town: ["drill", 8] }).prop("flag", 33, 11, { soft: 1, s: 0, town: ["drill", 15] })
    .prop("bed", 26, 11, { soft: 1, s: 0, town: ["garden", 1] }).prop("bed", 34, 22, { soft: 1, s: 1, town: ["garden", 8] }).prop("bed", 12, 24, { soft: 1, s: 2, town: ["garden", 15] })
    .prop("chimes", 25, 18, { soft: 1, town: ["belfry", 1] }).prop("flag", 21, 19, { soft: 1, s: 1, town: ["belfry", 8] }).prop("flag", 26, 19, { soft: 1, s: 1, town: ["belfry", 15] })
    .prop("wish", 13, 14, { soft: 1, s: 0, town: ["well", 1] }).prop("wish", 18, 12, { soft: 1, s: 1, town: ["well", 8] }).prop("bed", 15, 12, { soft: 1, s: 1, town: ["well", 15] })
    .prop("anvil", 24, 11, { soft: 1, town: ["smithy", 1] }).prop("flag", 17, 9, { soft: 1, s: 2, town: ["smithy", 8] })
    .prop("wish", 30, 19, { soft: 1, s: 2, town: ["moon", 1] }).prop("wish", 34, 19, { soft: 1, s: 2, town: ["moon", 5] })
    .sprinkle("bush", .03, (x, y) => ({ f: (x + y) % 2 })).pier().done();

  /* 내 집. 꾸미는 것과 밭은 저장된 대로 game.js가 얹는다 */
  MAPS.home = Land("home", "내 집", 38, 28, "village", 7)
    .open(19, 15, 17, 12).lane([[12, 0], [12, 8]], 4).pool(28, 21, 5.4, 3)
    .lane([[12, 0], [12, 11], [26, 11]], 2, 1)
    .prop("house", 26, 9, { v: "green" }).prop("sign", 15, 4).thing("hearth", "cook", 21, 10).thing("craft", "deck", 31, 10).exit(11, 0, 3, 1, "village", 27, 28).pier([22, 21]).done();
  MAPS.home.start = { x: 12 * T + 8, y: 3 * T + 12 }; MAPS.home.plots = [13, 15, 17].flatMap(y => [6, 8, 10, 12].map(x => ({ x: x * T + 8, y: y * T + 13, tx: x, ty: y })));

  /* 하늬 들판 */
  MAPS.field = Land("field", "하늬 들판", 66, 42, "field", 11)
    .open(9, 20, 9, 7).open(22, 14, 9, 7).open(22, 29, 10, 8).open(37, 21, 9, 8).open(52, 29, 10, 8).open(54, 13, 9, 8).open(39, 7, 6, 4).open(40, 35, 6, 4)
    .lane([[0, 20], [14, 20], [22, 15], [36, 20], [50, 25], [54, 13], [54, 0]], 5).lane([[12, 21], [22, 29], [36, 24]], 5).lane([[37, 20], [39, 8]], 4).lane([[40, 34], [49, 30]], 4).lane([[22, 29], [40, 35]], 3).lane([[40, 35], [40, 41]], 4)
    .river([[29, 0], [29, 10], [30, 18], [30, 27], [29, 36], [29, 41]], 3)
    .lane([[0, 20], [14, 20], [22, 16], [36, 20], [50, 25], [54, 14], [54, 0]], 2, 1).lane([[14, 20], [22, 28], [36, 24]], 2, 1).lane([[24, 30], [36, 34], [40, 36], [40, 41]], 2, 1)
    .pool(55, 32, 3.5, 2)
    .prop("sign", 5, 18).prop("sign", 51, 3).prop("stump", 20, 11).prop("fence", 8, 25).prop("fence", 9, 25).prop("fence", 10, 25).prop("lamp", 4, 23)
    .thing("bell", "b1", 8, 17).thing("bell", "b2", 57, 8)
    .thing("chest", "c1", 39, 5, { tier: 0 }).thing("chest", "c2", 42, 36, { tier: 1 }).thing("chest", "c3", 60, 27, { tier: 1 })
    .thing("herb", "h1", 17, 11).thing("herb", "h2", 25, 11).thing("herb", "h3", 16, 31).thing("herb", "h4", 26, 33).thing("herb", "h5", 37, 7).thing("herb", "h6", 38, 27).thing("herb", "h7", 48, 32).thing("herb", "h8", 60, 14)
    .foes("slime", 19, 13, 4, 3.5).foes("slime", 21, 29, 4, 4).foes("rabbit", 24, 30, 2, 3).foes("rabbit", 37, 20, 3, 4).foes("slime", 39, 8, 3, 2).foes("thief", 52, 28, 4, 4).foes("thief", 54, 14, 3, 4).foes("rabbit", 41, 35, 2, 2)
    .exit(0, 17, 1, 7, "village", 39, 16).exit(51, 0, 7, 1, "forest", 26, 56, 2, "마을 사람들이 숲은 위험하다고 했어요. 먼저 부탁받은 일을 끝내요.").exit(37, 41, 7, 1, "marsh", 26, 2, 5, "짙은 안개 때문에 앞이 안 보여요. 아직 갈 때가 아니에요.")
    .sprinkle("bush", .02, (x, y) => ({ f: (x + y) % 2 })).sprinkle("rock", .012).sprinkle("tree", .012, (x, y) => ({ v: "green", s: x % 3 })).pier().done();

  /* 잿빛 숲 */
  MAPS.forest = Land("forest", "잿빛 숲", 54, 60, "forest", 29)
    .open(26, 54, 8, 5).open(14, 44, 8, 6).open(39, 43, 8, 6).open(13, 28, 7, 7).open(41, 27, 7, 7).open(27, 34, 6, 4).open(27, 15, 12, 9).open(47, 14, 4, 4)
    .lane([[26, 59], [26, 54], [14, 44], [13, 28], [20, 18]], 4).lane([[26, 53], [39, 43], [41, 27], [34, 18]], 4).lane([[14, 42], [27, 34], [40, 42]], 3).lane([[27, 14], [27, 0]], 4).lane([[36, 14], [47, 14]], 3).lane([[27, 34], [13, 28]], 3)
    .lane([[26, 59], [26, 54], [15, 44], [13, 29], [21, 18]], 1, 1).lane([[26, 53], [38, 43], [41, 28], [33, 18]], 1, 1).lane([[27, 14], [27, 0]], 2, 1)
    .pool(10, 46, 3, 2).pool(44, 29, 3, 2)
    .prop("sign", 29, 55).prop("sign", 24, 5).prop("stump", 25, 33).prop("rock", 18, 12, { v: "ash" }).prop("rock", 36, 18, { v: "ash" }).prop("dead", 20, 9).prop("dead", 35, 10)
    .thing("bell", "b1", 23, 54).thing("bell", "b2", 24, 23).thing("chest", "c1", 48, 12, { tier: 2 }).thing("chest", "c2", 28, 32, { tier: 1 }).thing("chest", "c3", 8, 25, { tier: 2 })
    .npc("dolmi", 27, 9, S => S.main === 2 && S.mst === 1 && S.mn >= 1)
    .foes("wolf", 15, 43, 3, 4).foes("shroom", 39, 42, 3, 4).foes("wolf", 40, 44, 2, 3).foes("shroom", 14, 28, 3, 4).foes("wolf", 41, 26, 3, 4).foes("shroom", 27, 34, 2, 3).foes("wolf", 13, 27, 1, 3)
    .foes("mane", 27, 15, 1, 0)
    .exit(23, 59, 7, 1, "field", 54, 2).exit(24, 0, 7, 1, "tower", 22, 60, 3, "검은 안개가 길을 막고 있어요. 촌장님과 먼저 이야기해요.")
    .sprinkle("bush", .03, { v: "ash" }).sprinkle("rock", .02, { v: "ash" }).pier().done();

  /* 종탑 */
  MAPS.tower = Land("tower", "멎은 종탑", 46, 66, "tower", 41)
    .room(16, 52, 13, 11).room(20, 44, 5, 9).room(14, 34, 17, 11).room(3, 36, 9, 9).room(11, 39, 4, 3).room(34, 34, 9, 10).room(30, 38, 5, 3).room(20, 25, 5, 10).room(15, 15, 15, 11).room(4, 14, 8, 11).room(11, 18, 5, 3).room(34, 14, 8, 11).room(29, 18, 6, 3).room(20, 7, 5, 9).room(17, 4, 11, 6)
    .prop("pillar", 18, 55).prop("pillar", 26, 55).prop("pillar", 18, 59).prop("pillar", 26, 59).prop("pillar", 17, 37).prop("pillar", 27, 37).prop("pillar", 17, 42).prop("pillar", 27, 42).prop("pillar", 18, 18).prop("pillar", 26, 18).prop("pillar", 18, 23).prop("pillar", 26, 23)
    .prop("torch", 21, 53).prop("torch", 23, 53).prop("torch", 15, 35).prop("torch", 29, 35).prop("torch", 4, 37).prop("torch", 41, 35).prop("torch", 16, 16).prop("torch", 28, 16).prop("torch", 5, 15).prop("torch", 40, 15).prop("torch", 18, 6).prop("torch", 26, 6)
    .thing("bell", "b1", 24, 60).thing("bell", "b2", 25, 8).thing("seal", "s1", 6, 39).thing("seal", "s2", 39, 38).thing("seal", "s3", 38, 18)
    .thing("chest", "c1", 7, 17, { tier: 3 }).thing("chest", "c2", 41, 42, { tier: 2 }).thing("chest", "c3", 4, 43, { tier: 2 }).thing("gate", "g", 22, 4)
    .foes("bat", 22, 48, 2, 2).foes("bones", 22, 39, 3, 4).foes("lamp", 8, 41, 2, 2).foes("bones", 7, 39, 1, 2).foes("bones", 38, 39, 2, 3).foes("bat", 39, 37, 2, 2).foes("bat", 22, 29, 3, 2).foes("guard", 22, 20, 1, 1).foes("lamp", 21, 22, 2, 4).foes("guard", 7, 20, 1, 1).foes("guard", 37, 21, 1, 1).foes("bones", 38, 19, 2, 2).foes("bones", 22, 12, 2, 1)
    .exit(20, 62, 5, 1, "forest", 27, 2).room(20, 62, 5, 1).done();

  /* 꼭대기 */
  MAPS.top = Land("top", "종탑 꼭대기", 34, 28, "tower", 53)
    .open(17, 13, 13, 9).room(15, 20, 5, 7)
    .prop("pillar", 8, 9).prop("pillar", 26, 9).prop("pillar", 8, 17).prop("pillar", 26, 17).prop("torch", 12, 6).prop("torch", 22, 6).prop("torch", 14, 22).prop("torch", 20, 22)
    .thing("bell", "b", 15, 24).foes("warden", 17, 10, 1, 0).npc("keeper", 17, 10, S => S.main === 4 && S.mn >= 1)
    .exit(15, 26, 5, 1, "tower", 22, 7).done();

  /* 안개 늪 */
  MAPS.marsh = Land("marsh", "안개 늪", 62, 46, "marsh", 71)
    .open(26, 6, 8, 5).open(13, 15, 9, 7).open(31, 19, 8, 6).open(49, 13, 8, 7).open(15, 33, 9, 7).open(35, 34, 8, 6).open(50, 31, 9, 8)
    .lane([[26, 0], [26, 6], [13, 15], [15, 33], [35, 34], [50, 31]], 4).lane([[26, 6], [31, 19], [49, 13], [51, 31]], 4).lane([[31, 19], [35, 34]], 3).lane([[50, 31], [61, 31]], 4)
    .pool(9, 13, 3.5, 2.4).pool(17, 18, 3, 1.8).pool(34, 21, 3.5, 2).pool(53, 11, 3, 2).pool(11, 37, 3, 1.8).pool(19, 31, 3, 2).pool(37, 37, 3.5, 1.8).pool(20, 6, 2.5, 1.6)
    .lane([[26, 0], [26, 6], [31, 18], [34, 33], [50, 31], [61, 31]], 2, 1).lane([[26, 6], [14, 15], [15, 32], [34, 34]], 2, 1).lane([[31, 18], [48, 14], [50, 30]], 2, 1)
    .prop("sign", 29, 3).prop("lamp", 23, 8).prop("stump", 12, 29).prop("dead", 43, 13).prop("reed", 40, 33)
    .thing("bell", "b1", 23, 5).thing("bell", "b2", 43, 28).thing("chest", "c1", 7, 17, { tier: 4 }).thing("chest", "c2", 54, 15, { tier: 4 }).thing("chest", "c3", 38, 31, { tier: 4 })
    .npc("naru", 29, 7, S => !(S.main === 5 && S.mn >= 1) && !(S.main === 6 && !S.mst)).npc("naru", 47, 30, S => (S.main === 5 && S.mn >= 1) || (S.main === 6 && !S.mst))
    .foes("frog", 13, 15, 4, 4).foes("wisp", 31, 17, 3, 3).foes("reed", 48, 13, 3, 3).foes("reed", 15, 34, 3, 4).foes("frog", 33, 33, 3, 3).foes("wisp", 16, 26, 2, 2).foes("frog", 50, 22, 2, 2)
    .foes("imugi", 51, 31, 1, 0)
    .exit(23, 0, 7, 1, "field", 40, 38).exit(61, 28, 1, 7, "snow", 2, 50, 6, "눈보라가 길을 막고 있어요. 이무기부터 물리치고 나루와 이야기해요.")
    .sprinkle("reed", .035, (x, y) => ({ s: (x + y) % 3 })).sprinkle("bush", .015, { v: "marsh" }).pier().done();

  /* 눈꽃 고개 */
  MAPS.snow = Land("snow", "눈꽃 고개", 58, 58, "snow", 83)
    .open(8, 50, 8, 6).open(24, 46, 9, 7).open(44, 48, 9, 7).open(46, 31, 8, 7).open(28, 29, 9, 7).open(11, 26, 8, 8).open(16, 10, 10, 7).open(41, 12, 11, 9)
    .lane([[0, 50], [8, 50], [24, 46], [44, 48], [46, 31], [28, 29], [11, 26], [16, 10], [41, 12]], 4).lane([[24, 46], [28, 29]], 3).lane([[46, 31], [41, 12], [41, 0]], 4)
    .pool(26, 27, 3, 2).pool(48, 45, 3, 2).pool(13, 8, 3, 1.8)
    .lane([[0, 50], [8, 50], [24, 46], [43, 48], [45, 32], [28, 30], [12, 26], [16, 11], [40, 12]], 2, 1).lane([[24, 46], [28, 30]], 2, 1).lane([[41, 12], [41, 0]], 2, 1)
    .prop("sign", 5, 47).prop("lamp", 13, 47).prop("stump", 22, 42).prop("rock", 32, 32, { v: "snow" }).prop("icicle", 34, 8).prop("icicle", 48, 8).prop("icicle", 35, 17).prop("icicle", 48, 17)
    .thing("bell", "b1", 9, 47).thing("bell", "b2", 23, 8).thing("chest", "c1", 49, 51, { tier: 4 }).thing("chest", "c2", 7, 29, { tier: 4 }).thing("chest", "c3", 50, 28, { tier: 4 })
    .npc("seol", 11, 50, S => !(S.main === 6 && S.mn >= 1) && !(S.main === 7 && !S.mst)).npc("seol", 38, 14, S => (S.main === 6 && S.mn >= 1) || (S.main === 7 && !S.mst))
    .foes("hare", 24, 45, 4, 4).foes("yeti", 43, 47, 1, 2).foes("hare", 42, 49, 2, 3).foes("crystal", 46, 31, 3, 3).foes("yeti", 29, 30, 2, 4).foes("crystal", 12, 24, 3, 4).foes("hare", 16, 12, 3, 4).foes("yeti", 18, 10, 1, 2)
    .foes("golem", 41, 11, 1, 0)
    .exit(0, 47, 1, 7, "marsh", 58, 31).exit(38, 0, 7, 1, "ember", 30, 50, 7, "뜨거운 바람이 길을 막아요. 서리 거인부터 물리치고 설과 이야기해요.")
    .sprinkle("pine", .012, { v: "snow" }).sprinkle("rock", .014, { v: "snow" }).sprinkle("icicle", .01).pier().done();

  /* 불씨 골짜기 */
  MAPS.ember = Land("ember", "불씨 골짜기", 60, 54, "ember", 97)
    .open(30, 48, 9, 5).open(13, 40, 9, 7).open(46, 39, 9, 7).open(30, 32, 9, 6).open(11, 23, 8, 7).open(49, 22, 8, 8).open(30, 12, 13, 9)
    .lane([[30, 53], [30, 48], [13, 40], [11, 23], [30, 12]], 4).lane([[30, 48], [46, 39], [49, 22], [30, 12]], 4).lane([[13, 40], [30, 32], [46, 39]], 3)
    .pool(16, 43, 3, 1.8).pool(49, 42, 3, 1.8).pool(27, 30, 3, 1.6).pool(46, 18, 3, 1.8).pool(8, 20, 2.6, 1.8)
    .lane([[30, 53], [30, 48], [14, 40], [12, 24], [28, 14]], 2, 1).lane([[30, 48], [45, 39], [49, 23], [32, 14]], 2, 1).lane([[14, 40], [30, 33], [45, 39]], 2, 1)
    .prop("sign", 33, 50).prop("torch", 25, 47).prop("torch", 35, 46).prop("crag", 20, 9).prop("crag", 40, 9).prop("crag", 22, 17).prop("crag", 38, 17)
    .thing("bell", "b1", 26, 49).thing("bell", "b2", 35, 32).thing("chest", "c1", 7, 42, { tier: 4 }).thing("chest", "c2", 53, 24, { tier: 4 }).thing("chest", "c3", 8, 26, { tier: 4 })
    .foes("lizard", 13, 39, 3, 4).foes("crow", 46, 38, 4, 4).foes("coal", 30, 33, 2, 3).foes("lizard", 32, 34, 2, 3).foes("crow", 12, 24, 3, 3).foes("coal", 11, 22, 1, 2).foes("lizard", 48, 23, 2, 3).foes("coal", 48, 21, 1, 2)
    .foes("fox", 30, 11, 1, 0)
    .exit(27, 53, 7, 1, "snow", 41, 2)
    .sprinkle("rock", .025, { v: "char" }).sprinkle("dead", .01, { v: "char" }).pier().done();

  /* 별똥 바닷가 */
  MAPS.coast = Land("coast", "별똥 바닷가", 64, 46, "coast", 109)
    .open(55, 20, 9, 7).open(40, 14, 10, 8).open(38, 31, 10, 8).open(22, 21, 9, 8).open(21, 36, 9, 7).open(9, 31, 8, 7).open(9, 13, 9, 9)
    .lane([[63, 20], [55, 20], [40, 14], [22, 20], [9, 14], [9, 0]], 4).lane([[55, 20], [38, 30], [21, 34], [9, 31], [9, 14]], 4).lane([[22, 20], [21, 34]], 3).lane([[40, 14], [38, 30]], 3)
    .pool(53, 25, 5, 2.4).pool(44, 9, 4.5, 2.4).pool(33, 35, 4, 2.4).pool(44, 34, 3.5, 2.2).pool(18, 41, 5, 2).pool(26, 17, 3, 1.8).pool(5, 34, 2.4, 2)
    .lane([[63, 20], [55, 20], [40, 15], [23, 21], [10, 15], [9, 0]], 2, 1).lane([[54, 20], [39, 30], [22, 34], [10, 30]], 2, 1)
    .prop("sign", 59, 17).prop("boat", 50, 17).prop("boat", 30, 30).prop("lamp", 57, 17).prop("palm", 36, 18, { s: 1 }).prop("palm", 15, 26, { s: 2 }).prop("palm", 47, 14, { s: 0 })
    .thing("bell", "b1", 55, 17).thing("bell", "b2", 16, 20).thing("chest", "c1", 34, 9, { tier: 4 }).thing("chest", "c2", 43, 29, { tier: 4 }).thing("chest", "c3", 27, 38, { tier: 4 })
    .thing("glow", "g1", 49, 22).thing("glow", "g2", 36, 12).thing("glow", "g3", 42, 18).thing("glow", "g4", 35, 27).thing("glow", "g5", 41, 27).thing("glow", "g6", 19, 24).thing("glow", "g7", 16, 35).thing("glow", "g8", 7, 28)
    .npc("sogeum", 52, 18, S => !(S.main === 8 && S.mn >= 1) && !(S.main === 9 && !S.mst)).npc("sogeum", 13, 17, S => (S.main === 8 && S.mn >= 1) || (S.main === 9 && !S.mst))
    .foes("gull", 41, 13, 3, 4).foes("crabby", 38, 29, 4, 4).foes("pirate", 22, 21, 3, 4).foes("crabby", 20, 34, 2, 3).foes("gull", 22, 35, 2, 3).foes("pirate", 9, 31, 2, 3).foes("gull", 34, 15, 2, 3)
    .foes("lightcrab", 9, 11, 1, 0)
    .exit(63, 17, 1, 7, "village", 3, 16).exit(6, 0, 7, 1, "reef", 28, 51, 9, "물살이 너무 세요. 등대게부터 잠재우고 소금과 이야기해요.")
    .sprinkle("shell", .03, (x, y) => ({ s: (x + y) % 3, soft: 1 })).sprinkle("rock", .01, { v: "sand" }).pier().done();

  /* 물거울 궁 */
  MAPS.reef = Land("reef", "물거울 궁", 56, 56, "reef", 127)
    .open(28, 49, 9, 6).open(13, 41, 9, 7).open(43, 41, 9, 7).open(28, 33, 9, 7).open(11, 27, 8, 8).open(45, 26, 8, 8).open(28, 13, 14, 10)
    .lane([[28, 55], [28, 49], [13, 41], [11, 27], [27, 14]], 4).lane([[28, 49], [43, 41], [45, 26], [29, 14]], 4).lane([[28, 49], [28, 13], [28, 0]], 4)
    .pool(9, 44, 3, 1.8).pool(47, 45, 3, 1.8).pool(22, 31, 2.4, 1.6).pool(34, 36, 2.4, 1.6).pool(49, 23, 2.6, 1.8)
    .lane([[28, 55], [28, 34], [28, 14], [28, 0]], 3, 4).lane([[28, 49], [14, 41], [12, 28], [26, 15]], 2, 1).lane([[28, 49], [42, 41], [44, 27], [30, 15]], 2, 1).lane([[21, 13], [35, 13]], 9, 4)
    .prop("pearl", 23, 46).prop("pearl", 33, 46).prop("column", 24, 38).prop("column", 32, 38).prop("column", 24, 28).prop("column", 32, 28).prop("column", 19, 9).prop("column", 37, 9).prop("column", 19, 18).prop("column", 37, 18).prop("pearl", 24, 7).prop("pearl", 32, 7)
    .thing("bell", "b1", 24, 50).thing("bell", "b2", 23, 35).thing("chest", "c1", 7, 40, { tier: 4 }).thing("chest", "c2", 49, 40, { tier: 4 }).thing("chest", "c3", 7, 24, { tier: 4 })
    .npc("noeul", 24, 21, S => (S.main === 9 && S.mn >= 1) || S.main >= 10)
    .foes("jelly", 13, 41, 3, 4).foes("puffer", 43, 41, 3, 4).foes("coralg", 28, 33, 2, 2).foes("jelly", 27, 39, 2, 2).foes("puffer", 12, 28, 2, 3).foes("coralg", 11, 25, 1, 2).foes("jelly", 45, 26, 3, 4).foes("coralg", 43, 29, 1, 2)
    .foes("medusa", 28, 12, 1, 0)
    .exit(25, 55, 7, 1, "coast", 9, 3).exit(25, 0, 7, 1, "sky", 30, 50, 10, "물기둥이 멈춰 있어요. 여왕을 달래고 노을과 이야기해요.")
    .sprinkle("kelp", .03, (x, y) => ({ s: (x + y) % 3 })).sprinkle("coral", .015, (x, y) => ({ v: (x * 3 + y) % 4, s: 2 })).pier().done();

  /* 별뜰 */
  MAPS.sky = Land("sky", "별뜰", 60, 56, "sky", 139)
    .open(30, 49, 8, 5).open(14, 42, 8, 6).open(46, 42, 8, 6).open(11, 27, 8, 7).open(49, 27, 8, 7).open(30, 31, 8, 6).open(30, 12, 15, 10)
    .lane([[30, 54], [30, 49], [14, 42], [11, 27], [28, 14]], 3).lane([[30, 49], [46, 42], [49, 27], [32, 14]], 3).lane([[14, 42], [30, 31], [46, 42]], 3).lane([[30, 31], [30, 14]], 3)
    .pool(12, 44, 2.6, 1.6).pool(48, 44, 2.6, 1.6).pool(52, 24, 2.4, 1.6).pool(8, 24, 2.4, 1.6)
    .lane([[30, 54], [30, 49], [15, 42], [12, 28], [28, 14]], 2, 1).lane([[30, 49], [45, 42], [48, 28], [32, 14]], 2, 1).lane([[15, 42], [30, 32], [45, 42]], 2, 1).lane([[30, 32], [30, 14]], 2, 1)
    .prop("sign", 33, 50).prop("moonstone", 26, 46).prop("moonstone", 35, 46).prop("moonstone", 19, 8).prop("moonstone", 41, 8).prop("moonstone", 19, 17).prop("moonstone", 41, 17).prop("moonstone", 27, 28).prop("moonstone", 33, 28)
    .thing("bell", "b1", 27, 51).thing("bell", "b2", 34, 33).thing("chest", "c1", 9, 40, { tier: 4 }).thing("chest", "c2", 51, 40, { tier: 4 }).thing("chest", "c3", 54, 29, { tier: 4 })
    .foes("starbit", 14, 41, 3, 4).foes("moonhare", 46, 41, 3, 4).foes("comet", 30, 30, 3, 3).foes("moonhare", 12, 27, 3, 3).foes("starbit", 49, 27, 3, 3).foes("comet", 20, 20, 2, 2).foes("starbit", 40, 20, 2, 2)
    .foes("whale", 30, 11, 1, 0)
    .exit(27, 54, 7, 1, "reef", 28, 3)
    .sprinkle("starflower", .05, (x, y) => ({ s: (x + y) % 3, soft: 1 })).pier().done();

  /* 기억의 종. 이긴 우두머리를 다시 불러 겨루는 곳 */
  MAPS.arena = Land("arena", "기억의 종소리", 40, 32, "tower", 61)
    .open(20, 16, 16, 11).room(11, 9, 18, 14)
    .prop("pillar", 9, 11).prop("pillar", 31, 11).prop("pillar", 9, 21).prop("pillar", 31, 21).prop("torch", 14, 7).prop("torch", 26, 7).prop("torch", 7, 16).prop("torch", 33, 16)
    .thing("bell", "b", 20, 24).done();

  /* 밤의 탑. 한 층씩 끝없이 오르는 곳. 적은 층에 맞춰 game.js가 불러낸다 */
  MAPS.deep = Land("deep", "밤의 탑", 36, 30, "tower", 67)
    .open(18, 15, 14, 10).room(8, 8, 20, 14)
    .prop("pillar", 11, 11).prop("pillar", 25, 11).prop("pillar", 11, 19).prop("pillar", 25, 19).prop("torch", 14, 9).prop("torch", 22, 9).prop("torch", 8, 15).prop("torch", 28, 15)
    .thing("bell", "b", 15, 21).thing("gate", "g", 18, 8).done();

  /* 꿈길. 방마다 새로 만드는 지도. 아래에서 시작해 위쪽 문으로 나간다 */
  window.makeDream = R => {
    let i = 0; const r = (a, b) => a + hash(i++, 3, R.seed) * (b - a), th = R.theme, tw = th === "tower", L = Land("dream", "꿈길", 44, 38, th, R.seed % 997 + 1), P = [[22, 31], [22, 18], [22, 7]], calm = R.kind === "treasure" || R.kind === "rest", s = R.kind === "boss" ? 0 : Math.floor(r(0, 4.99));
    L.open(22, 31, 7, 4.5).open(22, 8, 10, 5);
    if (calm) L.open(22, 18, 9, 7); else if (s === 0) L.open(22, 18, 17, 10); else if (s === 1) L.open(12, 18, 9, 8).open(32, 18, 9, 8).lane([[12, 18], [32, 18]], 7); else if (s === 2) L.open(22, 18, 17, 10).pool(22, 18, 6, 3.4); else if (s === 3) L.open(22, 13, 15, 6).open(22, 24, 15, 6).lane([[13, 14], [13, 24]], 5).lane([[31, 14], [31, 24]], 5); else L.open(12, 23, 9, 6).open(32, 23, 9, 6).open(22, 13, 12, 6).lane([[12, 23], [22, 13], [32, 23], [12, 23]], 6);
    if (s !== 2 || calm) L.lane(P, 6);
    if (!tw && !calm) for (let k = Math.floor(r(0, 4)); k > 0; k--) L.pool(r(8, 36), r(13, 25), r(1.6, 3.2), r(1.2, 2.2));
    if (s === 2 && !calm) L.lane([[22, 31], [22, 24], [12, 18], [22, 11], [22, 7]], 3, tw ? 4 : 1).lane([[22, 24], [32, 18], [22, 11]], 3, tw ? 4 : 1); else L.lane(P, 3, tw ? 4 : 1);
    if (tw) [[14, 12], [30, 12], [14, 24], [30, 24]].forEach(p => { if (L.m.tile[p[1] * 44 + p[0]] !== 3) L.prop(r(0, 1) < .5 ? "pillar" : "torch", p[0], p[1]); });
    L.thing("bell", "b", 18, 31); if (R.kind === "treasure") [[18, 18], [22, 16], [26, 18]].forEach((p, k) => L.thing("chest", "c" + k, p[0], p[1], { tier: 4 })); if (R.kind === "rest") L.thing("spring", "s", 22, 17);
    if (!tw) L.sprinkle(...({ field: ["bush", .03, (x, y) => ({ f: (x + y) % 2 })], forest: ["bush", .03, { v: "ash" }], marsh: ["reed", .025, (x, y) => ({ s: (x + y) % 3 })], snow: ["rock", .02, { v: "snow" }], ember: ["rock", .02, { v: "char" }], coast: ["shell", .04, (x, y) => ({ s: (x + y) % 3, soft: 1 })], reef: ["kelp", .03, (x, y) => ({ s: (x + y) % 3 })], sky: ["starflower", .05, (x, y) => ({ s: (x + y) % 3, soft: 1 })], bamboo: ["bush", .03, (x, y) => ({ f: (x + y) % 2 })], archive: ["scrolls", .03, (x, y) => ({ s: (x + y) % 2 })], garden: ["petals", .09, (x, y) => ({ s: (x * 3 + y) % 5, soft: 1 })] })[th]);
    return L.done();
  };

  /* 속삭이는 대숲. 구불구불한 외길 */
  MAPS.bamboo = Land("bamboo", "속삭이는 대숲", 60, 58, "bamboo", 151)
    .open(46, 49, 8, 5.5).open(28, 47, 9, 6).open(10, 43, 7, 8).open(14, 27, 9, 7).open(33, 31, 9, 7).open(50, 28, 7, 8).open(45, 11, 10, 7).open(18, 11, 15, 9)
    .lane([[46, 57], [46, 49], [28, 47], [10, 43], [14, 27], [33, 31], [50, 28], [45, 11], [18, 11], [18, 0]], 4).lane([[28, 47], [33, 31]], 3)
    .pool(23, 44, 3, 1.8).pool(38, 34, 3.4, 2).pool(50, 10, 3, 2).pool(8, 30, 2.6, 1.8)
    .lane([[46, 57], [46, 49], [28, 48], [11, 43], [14, 28], [33, 30], [50, 28], [44, 11], [18, 12], [18, 0]], 2, 1)
    .prop("sign", 49, 51).prop("lantern", 43, 51).prop("lantern", 32, 45).prop("lantern", 12, 38).prop("lantern", 19, 29).prop("lantern", 38, 28).prop("lantern", 47, 23).prop("lantern", 10, 7).prop("lantern", 26, 7).prop("lantern", 10, 16).prop("lantern", 26, 16)
    .thing("bell", "b1", 43, 47).thing("bell", "b2", 48, 15).thing("chest", "c1", 6, 47, { tier: 4 }).thing("chest", "c2", 10, 23, { tier: 4 }).thing("chest", "c3", 54, 32, { tier: 4 })
    .npc("daesol", 49, 47, S => !(S.main === 11 && S.mn >= 1) && !(S.main === 12 && !S.mst)).npc("daesol", 21, 16, S => (S.main === 11 && S.mn >= 1) || (S.main === 12 && !S.mst))
    .foes("sprout", 28, 46, 4, 4).foes("brella", 10, 43, 3, 3).foes("sprout", 14, 27, 3, 4).foes("cub", 33, 31, 3, 4).foes("brella", 50, 27, 3, 3).foes("cub", 45, 11, 3, 4).foes("brella", 36, 29, 2, 2)
    .foes("tiger", 17, 10, 1, 0)
    .exit(43, 57, 7, 1, "village", 15, 3).exit(15, 0, 7, 1, "archive", 28, 55, 12, "돌문이 꿈쩍도 안 해요. 산군을 이기고 대솔과 이야기해요.")
    .sprinkle("bush", .03, (x, y) => ({ f: (x + y) % 2 })).pier().done();

  /* 먹빛 서고. 네모난 방과 곧은 복도 */
  MAPS.archive = Land("archive", "먹빛 서고", 56, 60, "archive", 163)
    .room(20, 48, 17, 9).room(4, 38, 14, 11).room(39, 38, 14, 11).room(19, 31, 19, 10).room(4, 19, 14, 12).room(39, 19, 14, 12).room(13, 4, 31, 17)
    .lane([[28, 59], [28, 52], [11, 52], [11, 25], [28, 13]], 4).lane([[28, 52], [46, 52], [46, 25], [28, 13]], 4).lane([[28, 52], [28, 13], [28, 0]], 4).lane([[11, 36], [46, 36]], 3)
    .lane([[28, 59], [28, 0]], 3, 4).lane([[11, 52], [46, 52]], 2, 4).lane([[11, 52], [11, 25]], 2, 4).lane([[46, 52], [46, 25]], 2, 4).lane([[11, 36], [46, 36]], 2, 4).lane([[20, 12], [37, 12]], 10, 4)
    .prop("candle", 22, 50).prop("candle", 34, 50).prop("candle", 6, 41).prop("candle", 50, 41).prop("candle", 21, 33).prop("candle", 35, 33).prop("candle", 6, 22).prop("candle", 50, 22).prop("candle", 16, 7).prop("candle", 40, 7).prop("candle", 16, 18).prop("candle", 40, 18).prop("book", 22, 54).prop("book", 35, 54).prop("book", 8, 47).prop("book", 43, 47)
    .thing("bell", "b1", 24, 54).thing("bell", "b2", 24, 34).thing("chest", "c1", 5, 44, { tier: 4 }).thing("chest", "c2", 51, 44, { tier: 4 }).thing("chest", "c3", 51, 28, { tier: 4 })
    .npc("geul", 33, 17, S => (S.main === 12 && S.mn >= 1) || S.main >= 13)
    .foes("crane", 11, 43, 3, 4).foes("inkb", 46, 43, 3, 4).foes("brusher", 28, 36, 3, 4).foes("crane", 11, 25, 2, 3).foes("brusher", 13, 27, 1, 2).foes("inkb", 46, 25, 3, 4).foes("crane", 44, 24, 2, 3)
    .foes("worm", 28, 11, 1, 0)
    .exit(25, 59, 7, 1, "bamboo", 18, 3).exit(25, 0, 7, 1, "garden", 31, 53, 13, "문 너머가 얼어붙어 있어요. 벌레를 달래고 글샘과 이야기해요.")
    .sprinkle("scrolls", .035, (x, y) => ({ s: (x + y) % 2 })).done();

  /* 꽃담 정원. 가운데 큰 못을 끼고 도는 길 */
  MAPS.garden = Land("garden", "꽃담 정원", 62, 58, "garden", 179)
    .open(31, 50, 10, 6).open(31, 31, 23, 13).open(9, 29, 7, 9).open(53, 29, 7, 9).open(31, 10, 16, 9)
    .lane([[31, 57], [31, 50], [31, 42], [15, 38], [10, 29], [18, 21], [31, 17], [31, 10]], 4).lane([[31, 42], [47, 38], [52, 29], [44, 21], [31, 17]], 4)
    .pool(31, 31, 11, 5.5).pool(16, 48, 2.4, 1.4)
    .lane([[31, 57], [31, 42], [16, 37], [11, 29], [19, 21], [31, 18], [31, 10]], 2, 1).lane([[31, 42], [46, 37], [51, 29], [43, 21], [31, 18]], 2, 1).lane([[31, 42], [31, 18]], 3, 1)
    .prop("sign", 35, 52).prop("lantern", 25, 47).prop("lantern", 37, 47).prop("lantern", 18, 31).prop("lantern", 44, 31).prop("lantern", 19, 6).prop("lantern", 43, 6).prop("lantern", 20, 14).prop("lantern", 42, 14).prop("plumtree", 25, 41, { s: 0 }).prop("plumtree", 37, 41, { s: 1 }).prop("plumtree", 24, 21, { s: 2 }).prop("plumtree", 38, 21, { s: 0 })
    .thing("bell", "b1", 27, 52).thing("bell", "b2", 27, 20).thing("chest", "c1", 5, 34, { tier: 4 }).thing("chest", "c2", 57, 34, { tier: 4 }).thing("chest", "c3", 40, 42, { tier: 4 })
    .foes("deer", 17, 36, 3, 4).foes("shears", 46, 36, 3, 4).foes("petalg", 31, 41, 2, 3).foes("deer", 10, 27, 2, 3).foes("shears", 52, 27, 2, 3).foes("petalg", 21, 22, 2, 3).foes("shears", 42, 22, 3, 3)
    .foes("plum", 31, 10, 1, 0)
    .exit(28, 57, 7, 1, "archive", 28, 3)
    .sprinkle("petals", .09, (x, y) => ({ s: (x * 3 + y) % 5, soft: 1 })).pier().done();

  window.MAPS = MAPS; window.MAPORDER = ["village", "field", "forest", "tower", "top", "marsh", "snow", "ember", "coast", "reef", "sky", "bamboo", "archive", "garden"];
})();

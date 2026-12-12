// Backgammon. Squatch (player 1, brown pieces, bottom edge) and Mops (player 2, white pieces, top edge). The points are shared, so the
// board stays; Mops's animal, speech, pieces (horn mark) and big-stack counts are turned 180 for the player at the top; the dice (the
// roll / pass target) sit at the edge of whoever's turn it is, turned for the top player, and the hit box follows the drawing; each end
// of the end card shows the result for that player. Taps stay at the drawn spots. Also plays one whole game in each mode.
export async function run(h) {
  const { page } = h;
  const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, mode: s.mode, turn: s.turn, phase: s.phase, busy: s.busy, anims: s.anims.length, sel: s.sel, rem: s.rem.slice(), legal: s.legal.map((m) => ({ from: m.from, to: m.to, die: m.die })), result: s.result ? { winner: s.result.winner, gammon: s.result.gammon, points: s.result.points, mode: s.result.mode } : null, pos: { s: s.pos.s.slice(), m: s.pos.m.slice() } }; });
  const btn = (id) => page.evaluate((k) => { const b = window.__game._S.buttons.find((x) => x.id === k); return b && { x: b.x, y: b.y, w: b.w, h: b.h }; }, id);
  const press = async (id) => { const b = await btn(id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const spotXY = (spot) => page.evaluate((k) => window.__game._spot(k), spot);
  const spotFor = (side, k) => page.evaluate(([a, b]) => window.__game._spotFor(a, b), [side, k]);
  const tapSpot = async (spot) => { const p = await spotXY(spot); await h.tap(p.x, p.y); };
  const byId = (s, id) => s && s.items.find((i) => i.id === id);
  const fast = () => page.evaluate(() => { const t = window.__game._tuning; Object.assign(t, { rollMs: 60, mopsThinkMs: 30, mopsAfterRollMs: 30, mopsMoveGapMs: 20, slideMs: 40, hitFlyMs: 40, turnEndMs: 30, passMs: 80, endCardDelayMs: 60, endCardTapGuardMs: 80 }); });
  const boxes = () => page.evaluate(() => { const l = window.__game._L(); return { board: { x: l.bx - 7, y: l.by - 7, w: l.bw + 14, h: l.bh + 14 }, trayM: l.trayM, trayS: l.trayS, bar: { x: l.bx, y: l.barY, w: l.bw, h: l.barH } }; });
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // every one of Mops's lines, one at a time: the bubble (name tag included) must stay clear of the board, the bar, both trays and the dice
  const bubbleClear = async (label, shotLabel) => {
    const bx = await boxes();
    const words = await page.evaluate(() => Object.entries(window.__game._words).filter(([k]) => /^m[A-Z]/.test(k)).map(([, v]) => v));
    const bad = [];
    for (const text of words) {
      await page.evaluate((t) => { const s = window.__game._S; s.bubble = { text: t, until: Infinity, at: -1e9, prio: 1 }; }, text);
      await h.sleep(90);
      const r = await page.evaluate(() => window.__game._S.bubbleRect);
      const dice = await page.evaluate(() => window.__game._diceBox());
      const two = (await h.seats()).two;
      const targets = { board: bx.board, trayM: bx.trayM, trayS: bx.trayS, ...(two ? { dice } : {}) };
      if (!r) { bad.push({ text, why: "no box" }); continue; }
      for (const [k, b] of Object.entries(targets)) if (hit(r, b)) bad.push({ text, k, r, b });
      if (r.x < 0 || r.y < 0 || r.x + r.w > h.W || r.y + r.h > h.H) bad.push({ text, why: "off screen", r });
    }
    h.check(`${label}: all ${words.length} of Mops's lines are drawn clear of the board, trays and dice at ${h.W}x${h.H}`, words.length >= 8 && bad.length === 0, bad.slice(0, 3));
    if (shotLabel) { await page.evaluate((t) => { window.__game._S.bubble = { text: t, until: Infinity, at: -1e9, prio: 1 }; }, words[words.length - 1]); await h.sleep(120); await h.shot(shotLabel); }
    await page.evaluate(() => { window.__game._S.bubble = null; });
  };
  const idle = (turn) => h.until((t) => { const s = window.__game._S; return s.screen === "play" && s.turn === t && !s.busy && !s.anims.length && s.phase === "roll"; }, 8000, turn);
  // one move by tapping the piece's spot then the target spot, the way a finger would
  const oneMove = async () => {
    const st = await S();
    const m = st.legal[0];
    if (st.sel !== m.from) { await tapSpot(await spotFor(st.turn, m.from)); await h.sleep(40); }
    await tapSpot(await spotFor(st.turn, m.to));
    await h.sleep(80);
  };
  // whoever's turn it is plays on by taps only, until the end card shows
  const playToEnd = async (label) => {
    const t0 = Date.now();
    let taps = 0;
    while (Date.now() - t0 < 90000) {
      const st = await S();
      if (st.screen === "end") return { ok: true, taps };
      if (st.screen !== "play" || st.busy || st.anims) { await h.sleep(40); continue; }
      const human = st.mode === "two" || st.turn === 1;
      if (!human) { await h.sleep(40); continue; }
      if (st.phase === "roll" || st.phase === "nomove") { await tapSpot("dice"); taps++; await h.sleep(60); }
      else if (st.phase === "move" && st.legal.length) { await oneMove(); taps++; }
      else await h.sleep(40);
    }
    return { ok: false, taps };
  };

  // ---- the NORMAL / HARD buttons on the start screen, same words and behaviour as the other shelf games ----
  const lv = () => page.evaluate(() => window.__game._tuning.mopsLevel);
  h.check("the start screen has NORMAL and HARD buttons, NORMAL on", !!(await btn("lvl-normal")) && !!(await btn("lvl-hard")) && (await lv()) === "normal");
  await h.shot("start");
  await press("lvl-hard");
  h.check("HARD turns Mops's real search on", (await lv()) === "hard");
  await press("lvl-normal");
  h.check("NORMAL puts it back", (await lv()) === "normal");

  // ---- VS MOPS: nothing is turned ----
  await fast();
  await press("mode-mops");
  h.check("VS MOPS starts", await idle(1));
  await h.sleep(200);
  const v = await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "piece-0"] });
  const dv = await page.evaluate(() => { const d = window.__game._diceBox(), l = window.__game._L(); return { d, bar: l.diceR }; });
  h.check("VS MOPS: the dice are in the bar, as they were", dv.d.x === dv.bar.x && dv.d.y === dv.bar.y, dv);
  const lay = await page.evaluate(() => { const l = window.__game._L(); return { by: l.by, bh: l.bh, tm: l.trayM, ts: l.trayS }; });
  h.check("VS MOPS: Mops's home tray is at the top edge (above the board), Squatch's at the bottom", lay.tm.y + lay.tm.h < lay.by && lay.ts.y > lay.by + lay.bh, lay);
  const vt = await h.seats();
  h.check("VS MOPS: both trays are drawn, nothing turned", vt.items.filter((i) => /^tray-/.test(i.id)).length === 2, vt.items.filter((i) => /^tray-/.test(i.id)));
  await bubbleClear("VS MOPS", "vs-bubble");
  await h.sleep(100);
  await h.shot("vs");

  // ---- 2 PLAYERS ----
  await h.reopen();
  await fast();
  await press("mode-two");
  h.check("2 PLAYERS starts and waits for player 1 to roll", await idle(1));
  await h.sleep(200);
  const s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["piece", "count", "bubble"], must: ["animal-0", "animal-1", "piece-0", "dice"] });
  const a1 = byId(s, "animal-1"), a0 = byId(s, "animal-0"), d0 = byId(s, "dice");
  h.check("Mops stands on the top edge, turned 180", a1 && a1.y < 60 && a1.rot === 180, a1);
  h.check("Squatch stands on the bottom edge, not turned", a0 && a0.y > h.H - 100 && a0.rot === 0, a0);
  const pieces = s.items.filter((i) => /^piece-\d+$/.test(i.id));
  h.check("30 pieces: Mops's 15 turned 180, Squatch's 15 upright", pieces.length === 30 && pieces.filter((i) => i.seat === 1).length === 15 && pieces.filter((i) => i.seat === 1).every((i) => i.rot === 180) && pieces.filter((i) => i.seat === 0).every((i) => i.rot === 0), { n: pieces.length });
  h.check("on player 1's turn the dice are at the bottom edge, upright", d0 && d0.seat === 0 && d0.rot === 0 && d0.y > h.H / 2 + 200, d0);
  const bxs = await boxes(), dbox = await page.evaluate(() => window.__game._diceBox());
  h.check("the bottom dice clear the board, the bar and both trays, and stay on screen", !hit(dbox, bxs.board) && !hit(dbox, bxs.trayS) && !hit(dbox, bxs.trayM) && dbox.y + dbox.h <= h.H, { dbox, bxs });
  const trays = s.items.filter((i) => /^tray-/.test(i.id));
  h.check("each player's home tray is at their own edge: Squatch's upright at the bottom, Mops's turned 180 at the top", trays.length === 2 && trays.some((i) => i.seat === 1 && i.rot === 180 && i.y < bxs.board.y) && trays.some((i) => i.seat === 0 && i.rot === 0 && i.y > bxs.board.y + bxs.board.h), trays);
  await bubbleClear("2 PLAYER, player 1's turn", "two-p1-bubble");
  h.check("the bar's middle no longer holds the dice", (await page.evaluate(() => window.__game._spotAt(195, window.__game._L().barY + 20))) !== "dice");
  await h.shot("two-p1-turn");

  // a tap in the bar's middle (where the dice used to be) does not roll; a tap on the dice at the edge does
  const barMid = { x: 195, y: await page.evaluate(() => window.__game._L().barY + 24) };
  await h.tap(barMid.x, barMid.y);
  await h.sleep(150);
  h.check("a tap where the dice used to be, in the bar, does not roll", (await S()).phase === "roll");
  await page.evaluate(() => window.__game._forceRoll(3, 1));
  await tapSpot("dice");
  h.check("a tap on the dice at player 1's edge rolls", await h.until(() => window.__game._S.phase === "move", 4000));
  const rolled = await h.seats();
  h.check("the rolled dice (3 and 1) are drawn at player 1's edge", rolled.items.some((i) => i.id === "dice" && i.seat === 0), rolled.items.filter((i) => i.id === "dice"));

  // player 1 plays both dice by tapping the pieces where they are drawn
  let st = await S();
  const before = JSON.stringify(st.pos);
  for (let i = 0; i < 2; i++) { await oneMove(); await h.until(() => !window.__game._S.busy && !window.__game._S.anims.length, 3000); }
  st = await S();
  h.check("player 1's two taps-and-targets moved pieces, and the turn passes to Mops", JSON.stringify(st.pos) !== before && (await idle(-1)), { turn: st.turn, phase: st.phase });
  await h.sleep(250);
  const s2 = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["piece", "count", "bubble"], must: ["animal-0", "animal-1", "dice"] });
  const d1 = byId(s2, "dice");
  h.check("on player 2's turn the dice moved to the top edge, turned 180", d1 && d1.seat === 1 && d1.rot === 180 && d1.y < h.H / 2 - 200, d1);
  await bubbleClear("2 PLAYER, player 2's turn", "two-p2-bubble");
  await h.shot("two-p2-turn");

  // the old (bottom) dice no longer roll on player 2's turn; the top ones do
  const old = await page.evaluate(() => { const l = window.__game._L(); return { x: l.bx + l.bw / 4, y: l.trayS.y + l.trayS.h / 2 }; });
  await h.tap(old.x, old.y);
  await h.sleep(150);
  h.check("on player 2's turn a tap on the bottom edge does not roll", (await S()).phase === "roll");
  await page.evaluate(() => window.__game._forceRoll(6, 2));
  await tapSpot("dice");
  h.check("a tap on the dice at the top edge rolls for player 2", await h.until(() => window.__game._S.phase === "move" || window.__game._S.phase === "nomove", 4000));
  st = await S();
  if (st.phase === "move") {
    // a tap on one of Squatch's spots does nothing for Mops
    const sq = st.pos.s.findIndex((n, k) => k >= 1 && k <= 24 && n > 0);
    const posB = JSON.stringify(st.pos);
    await tapSpot(await spotFor(1, sq));
    await h.sleep(250);
    h.check("a tap on the other player's piece does nothing", JSON.stringify((await S()).pos) === posB && (await S()).sel === null, { sel: (await S()).sel });
    await oneMove();
    h.check("player 2 moves a piece by tapping where it is drawn", await h.until((b) => JSON.stringify({ s: window.__game._S.pos.s, m: window.__game._S.pos.m }) !== b, 4000, JSON.stringify({ s: JSON.parse(posB).s, m: JSON.parse(posB).m })));
  }
  // let this turn finish
  await page.evaluate(() => { window.__game._setPos(window.__game._S.pos, -1); });
  await idle(-1);

  // bearing off: pieces fly to their owner's own tray, and a tap on that tray is what moves them
  const home = await page.evaluate(() => { const bg = window.__game._bg, p = bg.initial("standard"); p.s = p.s.map(() => 0); p.m = p.m.map(() => 0); Object.assign(p.s, { 0: 6, 1: 3, 2: 2, 3: 2, 5: 2 }); Object.assign(p.m, { 0: 7, 1: 3, 2: 2, 4: 2, 6: 1 }); return p; });
  for (const who of [1, -1]) {
    await page.evaluate(([p, t]) => { window.__game._setPos(p, t); window.__game._tuning.slideMs = 700; }, [home, who]);
    await idle(who);
    await page.evaluate(() => window.__game._forceRoll(1, 2));
    await tapSpot("dice");
    await h.until(() => window.__game._S.phase === "move", 4000);
    const off0 = (await S()).pos[who === 1 ? "s" : "m"][0];
    const st0 = await S();
    const m = st0.legal.find((x) => x.to === 0);
    h.check(`${who === 1 ? "Squatch" : "Mops"} can bear off with a 1 or 2`, !!m, st0.legal);
    if (!m) continue;
    await tapSpot(await spotFor(who, m.from)); await h.sleep(60);
    await tapSpot(await spotFor(who, 0));       // tap the tray itself
    await h.sleep(330);
    const fly = await page.evaluate(() => window.__game._S.anims.map((a) => ({ x1: a.x1, y1: a.y1, side: a.side })));
    const tray = await page.evaluate((w) => { const l = window.__game._L(), r = w === 1 ? l.trayS : l.trayM; return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, who);
    h.check(`${who === 1 ? "Squatch" : "Mops"}'s borne-off piece flies to their own tray`, fly.length === 1 && Math.abs(fly[0].x1 - tray.x) < 1 && Math.abs(fly[0].y1 - tray.y) < 1, { fly, tray });
    await h.shot(who === 1 ? "two-bearoff-p1" : "two-bearoff-p2");
    await h.until(() => !window.__game._S.anims.length, 3000);
    h.check(`${who === 1 ? "Squatch" : "Mops"}'s tray count went up by one`, (await S()).pos[who === 1 ? "s" : "m"][0] === off0 + 1, (await S()).pos);
    await page.evaluate(() => { window.__game._tuning.slideMs = 40; });
  }

  // a stack of 6 or more: its count is turned with its owner (put 7 of Mops's on one point, 7 of Squatch's on another)
  const stacks = await page.evaluate(() => { const bg = window.__game._bg, p = bg.initial("standard"); p.s = p.s.map(() => 0); p.m = p.m.map(() => 0); p.s[6] = 7; p.m[18] = 7; return p; });
  await page.evaluate((p) => window.__game._setPos(p, 1), stacks);
  await h.sleep(300);
  const cs = await h.seats();
  const counts = cs.items.filter((i) => /^count-/.test(i.id));
  h.check("a Mops stack's count is turned 180, a Squatch stack's is upright", counts.length === 2 && counts.some((i) => i.seat === 1 && i.rot === 180) && counts.some((i) => i.seat === 0 && i.rot === 0), counts);
  await h.shot("two-stacks");

  // a piece on the bar, picked: its ring and its count follow the same rule; bar piece spots still tap
  const bar = await page.evaluate(() => { const bg = window.__game._bg, p = bg.initial("standard"); p.s[25] = 1; p.s[6] -= 1; return p; });
  await page.evaluate((p) => window.__game._setPos(p, 1), bar);
  await idle(1);
  await page.evaluate(() => window.__game._forceRoll(2, 4));
  await tapSpot("dice");
  h.check("with a piece on the bar the roll still works", await h.until(() => window.__game._S.phase === "move", 4000));
  await h.sleep(200);

  // ---- one whole game in each mode, by taps, on the quick layout ----
  for (const mode of ["mops", "two"]) {
    await h.reopen();
    await fast();
    await page.evaluate(() => { window.__game._tuning.layout = "quick"; });
    await press(mode === "mops" ? "mode-mops" : "mode-two");
    h.check(`${mode === "mops" ? "VS MOPS" : "2 PLAYER"} full game starts`, await h.until(() => window.__game._S.screen === "play", 4000));
    const r = await playToEnd(mode);
    h.check(`${mode === "mops" ? "VS MOPS" : "2 PLAYER"}: the game plays to the end card by taps`, r.ok, r);
    if (!r.ok) continue;
    await h.sleep(300);
    const fin = await S();
    h.check(`${mode}: the result is Squatch's or Mops's, and the pieces really are home`, fin.result && (fin.result.winner === 1 || fin.result.winner === -1) && (fin.result.winner === 1 ? fin.pos.s[0] === 9 : fin.pos.m[0] === 9), { result: fin.result, home: [fin.pos.s[0], fin.pos.m[0]] });
    const e = await h.seats();
    const res = e.items.filter((i) => i.id === "result");
    if (mode === "two") {
      h.check("the end card shows a result at each edge: player 1's upright at the bottom, player 2's turned at the top", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < h.H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > h.H / 2), res);
      const again = await btn("again"), back = await btn("back"), ry = res.map((i) => i.y);
      h.check("the buttons sit between the two results", again && back && again.y > Math.min(...ry) && back.y + back.h < Math.max(...ry), { again, back, ry });
      await h.shot("two-end");
    } else {
      h.check("VS MOPS end card: one result, nothing turned", res.length === 0 && e.items.every((i) => i.rot === 0), res);
      await h.shot("vs-end");
    }
    await h.sleep(300);
    await press("back");
    await h.sleep(200);
    const rep = await page.evaluate(() => window.__lastResult || null);
    const want = fin.result.winner === 1 ? 100 + (fin.result.gammon ? 50 : 0) : 0;
    h.check(`${mode}: BACK TO SHIP reports the result to the leg (won, passed, points)`, !!rep && rep.won === (fin.result.winner === 1) && rep.passed === true && rep.points >= want && rep.points === fin.result.points, { rep, fin: fin.result });
  }

  // ---- a short landscape phone (844x390): the NORMAL / HARD row must not sit on the two start cards ----
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 });
  await h.reopen();
  await h.sleep(300);
  const bt = await page.evaluate(() => Object.fromEntries(window.__game._S.buttons.map((b) => [b.id, { x: b.x, y: b.y, w: b.w, h: b.h }])));
  const clash = [];
  for (const a of ["mode-mops", "mode-two"]) for (const b of ["lvl-normal", "lvl-hard", "rules", "skip"]) if (bt[a] && bt[b] && hit(bt[a], bt[b])) clash.push([a, b]);
  h.check("844x390: the two start cards, NORMAL / HARD, HOW TO PLAY and SKIP do not overlap", !!bt["lvl-normal"] && !!bt["mode-two"] && clash.length === 0, { clash, bt });
  await h.shot("start-landscape");
  await page.setViewport({ width: h.W, height: h.H, deviceScaleFactor: 1 });
}

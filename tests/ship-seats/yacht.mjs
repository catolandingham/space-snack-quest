// Yacht: the score sheet is shared (both read it, rows tapped by the turn player). Per player: Squatch (bottom) and Mops (top, turned 180
// about his feet, with his speech bubble), the ROLL button and rolls-left dots (at the edge of whoever's turn it is), the KEEP labels and
// the turn prompt (turned for the turn player), and on the end card each player's own half (animal, result, score).
export async function run(h) {
  const { page } = h;
  const G = () => page.evaluate(() => { const S = window.__game._S; return { screen: S.screen, mode: S.mode, turn: S.turn, rolled: S.rolled, rolling: !!S.rolling, rollsLeft: S.rollsLeft, done: S.done, sheet: S.sheet }; });
  const lay = () => page.evaluate(() => { const L = window.__game._L(); return { roll: L.roll, roll2: L.roll2, dice: L.dice, tray: L.tray, rows: window.__game._S.buttons.filter((b) => b.id.startsWith("cat-")).map((b) => ({ id: b.id, x: b.x + b.w / 2, y: b.y + b.h / 2 })) }; });
  const btn = (id) => page.evaluate((i) => { const b = window.__game._S.buttons.find((x) => x.id === i); return b && { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h }; }, id);
  const fast = () => page.evaluate(() => { window.__game._setRng && window.__game._setRng(() => 0.5); });
  const rollOnce = async () => { const b = await btn("roll"); await h.tap(b.x, b.y); return h.until(() => window.__game._S.rolled && !window.__game._S.rolling, 6000); };
  const start = async (id) => { const b = await btn(id); await h.tap(b.x, b.y); };

  // VS MOPS: nothing is turned
  await start("mode-mops");
  h.check("VS MOPS starts", await h.until(() => window.__game._S.screen === "play", 4000));
  await h.sleep(300);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "roll"] });
  await h.shot("vs");

  // 2 PLAYERS
  await h.reopen();
  await start("mode-two");
  h.check("2 PLAYERS starts", await h.until(() => window.__game._S.mode === "two" && window.__game._S.screen === "play", 4000));
  await fast();
  await h.sleep(300);
  const s1 = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["turn", "keep"], must: ["animal-0", "animal-1", "roll", "turn"] });
  const by = (s, id) => s && s.items.find((i) => i.id === id);
  h.check("Mops stands on the top edge, turned 180", by(s1, "animal-1") && by(s1, "animal-1").y < 40 && by(s1, "animal-1").rot === 180, by(s1, "animal-1"));
  h.check("Squatch stands on the bottom edge, upright", by(s1, "animal-0") && by(s1, "animal-0").y > h.H - 20 && by(s1, "animal-0").rot === 0, by(s1, "animal-0"));
  h.check("ROLL is at player 1's edge, upright, and the turn prompt faces player 1", by(s1, "roll").seat === 0 && by(s1, "roll").y > h.H / 2 && by(s1, "roll").rot === 0 && by(s1, "turn").seat === 0 && by(s1, "turn").rot === 0, [by(s1, "roll"), by(s1, "turn")]);
  await h.shot("two-p1-turn");

  // player 1: a tap on the (top) ROLL position does nothing; a tap on the real ROLL rolls; then a row is tapped to score
  let L = await lay();
  await h.tap(L.roll2.x + L.roll2.w / 2, L.roll2.y + L.roll2.h / 2);
  await h.sleep(300);
  h.check("a tap where player 2's ROLL would be does nothing on player 1's turn", (await G()).rolled === false && (await G()).rollsLeft === 3, await G());
  h.check("player 1's tap on ROLL rolls", await rollOnce(), await G());
  h.check("one roll is used", (await G()).rollsLeft === 2, await G());
  await h.sleep(300);
  L = await lay();
  h.check("rows are tappable", L.rows.length > 0, L.rows);
  const row = L.rows.find((r) => r.id === "cat-choice") || L.rows[0];
  await h.tap(row.x, row.y);
  h.check("player 1's tap on a row scores it", await h.until(() => window.__game._S.done.s === 1, 3000), await G());
  h.check("then it is player 2's turn", await h.until(() => window.__game._S.turn === -1 && !window.__game._S.busy, 6000), await G());
  await h.sleep(400);

  // player 2: ROLL at the top edge, turned 180
  const s2 = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["turn", "keep"], must: ["roll", "turn"] });
  h.check("ROLL moved to player 2's edge (top), turned 180, clear of SKIP and ?", by(s2, "roll").seat === 1 && by(s2, "roll").y < h.H / 3 && by(s2, "roll").rot === 180 && by(s2, "roll").y > 60, by(s2, "roll"));
  h.check("the turn prompt faces player 2 (turned 180)", by(s2, "turn").seat === 1 && by(s2, "turn").rot === 180, by(s2, "turn"));
  await h.shot("two-p2-turn");
  L = await lay();
  const b0 = await btn("roll");
  h.check("the ROLL hit box is where the turned button is drawn (top)", b0 && Math.abs(b0.y - (L.roll2.y + L.roll2.h / 2)) < 1 && b0.y < 200, b0);
  await h.tap(L.roll.x + L.roll.w / 2, L.roll.y + L.roll.h / 2);
  await h.sleep(300);
  h.check("a tap at the bottom ROLL spot does nothing on player 2's turn", (await G()).rolled === false, await G());
  await h.tap(b0.x, b0.y);
  h.check("player 2's tap on the top ROLL rolls", await h.until(() => window.__game._S.rolled && !window.__game._S.rolling, 6000), await G());
  await h.sleep(300);
  // keep a die by tapping it, then the KEEP label faces player 2
  const d = (await lay()).dice[0];
  await h.tap(d.x + d.w / 2, d.y + d.h / 2);
  await h.sleep(250);
  const sk = await h.seats();
  const keep = sk.items.find((i) => i.id === "keep");
  h.check("player 2 keeps a die; its KEEP label is turned 180", keep && keep.seat === 1 && keep.rot === 180, keep);
  await h.shot("two-p2-keep");
  L = await lay();
  const row2 = L.rows.find((r) => r.id === "cat-choice") || L.rows[0];
  await h.tap(row2.x, row2.y);
  h.check("player 2's tap on a row scores it", await h.until(() => window.__game._S.done.m === 1, 3000), await G());
  h.check("back to player 1", await h.until(() => window.__game._S.turn === 1, 6000), await G());

  // a Mops line shows turned, at the top
  await page.evaluate(() => { const S = window.__game._S; S.bubble = { text: "Weeee, nice one!", until: performance.now() + 60000, at: performance.now() - 1000, prio: 9 }; });
  await h.sleep(300);
  const sb = (await h.seats()).items.find((i) => i.id === "bubble");
  h.check("Mops's speech bubble is player 2's: turned 180", sb && sb.seat === 1 && sb.rot === 180, sb);
  await h.shot("two-bubble");

  // end card
  await page.evaluate(() => { const S = window.__game._S; S.result = { won: true, winner: 1, mode: "two", points: 0, s: 188, m: 143 }; S.screen = "end"; S.endShownAt = performance.now() - 5000; S.bubble = { text: "Good game!", until: performance.now() + 60000, at: performance.now() - 1000, prio: 9 }; });
  await h.sleep(300);
  const se = await h.seats();
  const res = se.items.filter((i) => i.id.startsWith("result"));
  h.check("the end card shows a result at each edge: player 2's turned at the top, player 1's upright at the bottom", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < h.H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > h.H / 2), res);
  await h.shot("two-end");
  const again = await btn("again");
  h.check("the end card buttons sit in the middle", again && Math.abs(again.y - h.H / 2) < 120, again);
}

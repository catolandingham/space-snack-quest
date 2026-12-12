// Reversi, 2 PLAYER mode: Squatch (player 1, chocolate cookies) at the bottom edge, Mops (player 2, frosted cookies) at the top edge.
// Belongs to a player: their animal, their cookie count, their NO MOVES! / PASS, Mops's speech bubble, and the result on the end card.
// The tray and the cookies on it are shared and stay as they are.
export async function run(h) {
  const { page } = h;
  const H = h.H;
  const btn = async (id) => (await page.evaluate(() => window.__game._buttons())).find((b) => b.id === id);
  const press = async (id) => { const b = await btn(id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const st = () => page.evaluate(() => { const S = window.__game._S; return { screen: S.screen, mode: S.mode, turn: S.turn, busy: S.busy, passFor: S.passFor, legal: S.legal.map((m) => m.k), board: Array.from(S.board) }; });
  const cell = (k) => page.evaluate((k) => window.__game._cell(k), k);
  const tapCell = async (k) => { const p = await cell(k); await h.tap(p.x, p.y); };
  const item = (s, id) => s && s.items.filter((i) => i.id === id);
  const cnt = (b, v) => b.filter((x) => x === v).length;
  const fast = () => page.evaluate(() => { TUNING.mopsThinkMs = 50; TUNING.dropMs = 40; TUNING.flipMs = 30; TUNING.overDelayMs = 100; });
  const waitIdle = (turn) => h.until((t) => { const S = window.__game._S; return S.screen === "play" && S.turn === t && !S.busy && !S.anims.length; }, 8000, turn);
  const setBoard = (arr, turn) => page.evaluate((a, t) => window.__game._setBoard(a, t), arr, turn);

  // VS MOPS: nothing is turned
  await fast();
  await press("mode-mops");
  h.check("VS MOPS starts", await h.until(() => window.__game._S.screen === "play"));
  await h.sleep(200);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "score-0", "score-1", "hint"] });
  await h.shot("vs");

  // 2 PLAYER
  await h.reopen();
  await fast();
  await press("mode-two");
  h.check("2 PLAYER starts with Squatch to move", await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two" && window.__game._S.turn === 1 && !window.__game._S.busy));
  await h.sleep(250);
  const s1 = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["bubble"], must: ["animal-0", "animal-1", "score-0", "score-1", "hint", "bubble"] });
  const mops = item(s1, "animal-1")[0], sq = item(s1, "animal-0")[0];
  h.check("Mops stands on the top edge, turned 180", mops && mops.y < 60 && mops.rot === 180, mops);
  h.check("Squatch stands on the bottom edge, upright", sq && sq.y > H - 60 && sq.rot === 0, sq);
  const sc1 = item(s1, "score-1")[0], sc0 = item(s1, "score-0")[0];
  h.check("Mops's count is at the top, turned; Squatch's at the bottom, upright", sc1.rot === 180 && sc1.y < H / 2 && sc0.rot === 0 && sc0.y > H / 2, { sc1, sc0 });
  const bub = item(s1, "bubble")[0];
  h.check("Mops's speech bubble is Mops's and turned 180 (drawn about the middle of the screen, so it reports the middle; the picture shows where it sits)", bub && bub.seat === 1 && bub.rot === 180, bub);
  const L = await page.evaluate(() => { const l = window.__game._L(); return { board: l.board, skip: l.skip, scoreTop: l.scoreTop, score: l.score }; });
  h.check("the top count sits between the top animal's row and the tray, clear of the tray", L.scoreTop.y + L.scoreTop.h < L.board.y && L.scoreTop.y > L.skip.y + L.skip.h, L);
  await h.shot("two-p1-turn");

  // player 1 taps a lit square
  const t0 = await st();
  h.check("Squatch has squares to use", t0.turn === 1 && t0.legal.length > 0, t0);
  const bad = [...Array(64).keys()].find((k) => t0.board[k] === 0 && !t0.legal.includes(k));
  await tapCell(bad); await h.sleep(150);
  h.check("a tap on a square that flips nothing does nothing", JSON.stringify((await st()).board) === JSON.stringify(t0.board));
  const k1 = t0.legal[0];
  await tapCell(k1);
  h.check("player 1's tap on a lit square puts a chocolate cookie there", await h.until((k) => window.__game._S.board[k] === 1, 3000, k1));
  h.check("then it is Mops's turn", await waitIdle(-1), await st());
  await h.sleep(150);
  const t1 = await st();
  h.check("Squatch's count rose (4 cookies on the tray for him became more)", cnt(t1.board, 1) > cnt(t0.board, 1), { before: cnt(t0.board, 1), after: cnt(t1.board, 1) });
  await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["bubble"], must: ["animal-0", "animal-1", "score-0", "score-1"] });
  await h.shot("two-p2-turn");
  // player 2 taps a lit square: a tap on a square that only Squatch could use does nothing for him; the right one lands
  const k2 = t1.legal[0];
  h.check("Mops has squares to use", t1.turn === -1 && t1.legal.length > 0, t1);
  await tapCell(k2);
  h.check("player 2's tap on a lit square puts a frosted cookie there", await h.until((k) => window.__game._S.board[k] === -1, 3000, k2));
  h.check("then it is Squatch's turn again", await waitIdle(1), await st());

  // a pass: Mops cannot move, so NO MOVES! and PASS are at Mops's edge, turned 180, and a tap on PASS there hands the turn on
  const E = () => new Array(64).fill(0);
  let b = E(); b[0] = 1; b[1] = -1; b[56] = 1; b[57] = -1;
  await setBoard(b, 1);
  await h.sleep(150);
  await tapCell(2);
  h.check("Squatch plays; Mops has no move, so he is to pass", await h.until(() => window.__game._S.passFor === -1, 4000), await st());
  await h.sleep(250);
  const sp = await h.seats();
  const pass = item(sp, "pass");
  h.check("NO MOVES! and PASS are at Mops's edge: turned 180, top half", pass.length === 1 && pass[0].seat === 1 && pass[0].rot === 180 && pass[0].y < H / 2, pass);
  const pb = await btn("pass");
  h.check("the PASS button is clear of SKIP and ? and the tray", pb && pb.y >= L.skip.y + L.skip.h && pb.y + pb.h < L.scoreTop.y, { pb, skip: L.skip, scoreTop: L.scoreTop });
  await h.shot("two-p2-pass");
  // a tap on Squatch's side of the screen (where his PASS would be) does nothing
  const sqPass = await page.evaluate(() => { const l = window.__game._L(); return l.act; });
  await h.tap(sqPass.x + sqPass.w / 2, sqPass.y + sqPass.h / 2); await h.sleep(150);
  h.check("a tap at the bottom (Squatch's PASS place) does nothing while Mops is to pass", (await st()).passFor === -1);
  await h.tap(pb.x + pb.w / 2, pb.y + pb.h / 2);
  h.check("Mops's tap on PASS hands the turn to Squatch", await h.until(() => window.__game._S.passFor === 0 && window.__game._S.turn === 1, 3000), await st());

  // and the other way: Squatch cannot move, so his NO MOVES! and PASS are at the bottom, upright
  b = E(); b[0] = -1; b[1] = 1; b[56] = -1; b[57] = 1;
  await setBoard(b, -1);
  await h.sleep(200);
  await tapCell(2);
  h.check("Mops plays; Squatch has no move, so he is to pass", await h.until(() => window.__game._S.passFor === 1, 4000), await st());
  await h.sleep(250);
  const sp2 = await h.seats();
  const pass2 = item(sp2, "pass");
  h.check("NO MOVES! and PASS are at Squatch's edge: upright, bottom half", pass2.length === 1 && pass2[0].seat === 0 && pass2[0].rot === 0 && pass2[0].y > H / 2, pass2);
  await h.shot("two-p1-pass");
  const pb2 = await btn("pass");
  await h.tap(pb2.x + pb2.w / 2, pb2.y + pb2.h / 2);
  h.check("Squatch's tap on PASS hands the turn to Mops", await h.until(() => window.__game._S.passFor === 0 && window.__game._S.turn === -1, 3000), await st());

  // the end card: each result and count at its own edge, buttons in the middle
  await page.evaluate(() => {
    const S = window.__game._S;
    S.result = { winner: 1, mode: "two", counts: { 1: 40, "-1": 24 }, points: 140 };
    S.bubble = { text: "More cookies than me. Good game, kiddo.", until: Infinity, at: 0, prio: 9 };
    S.screen = "end"; S.endShownAt = -1e9; S.busy = true; S.sMood = "cheer"; S.mMood = "lose"; S.sMoodUntil = Infinity; S.mMoodUntil = Infinity;
  });
  await h.sleep(300);
  const e = await h.seats();
  const res = item(e, "result");
  h.check("the end card shows a result at each edge: Mops's turned at the top, Squatch's upright at the bottom", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > H / 2), res);
  const bs = await page.evaluate(() => window.__game._buttons());
  const again = bs.find((x) => x.id === "again"), back = bs.find((x) => x.id === "back"), sw = bs.find((x) => x.id === "switch");
  const topY = Math.min(...res.map((i) => i.y)), botY = Math.max(...res.map((i) => i.y));
  h.check("the three buttons sit between the two results", [again, sw, back].every((x) => x && x.y > topY && x.y + x.h < botY), { bs, topY, botY });
  await h.shot("two-end");
  await h.tap(again.x + again.w / 2, again.y + again.h / 2);
  h.check("PLAY AGAIN starts a new 2 PLAYER game, the loser (Mops) first", await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two" && window.__game._S.turn === -1, 3000), await st());
}

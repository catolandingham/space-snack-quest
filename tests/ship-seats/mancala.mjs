// Snack Cake Mancala. Pits 0-5 and store 6 are player 1's (bottom), pits 7-12 and store 13 are player 2's (top).
// The board runs down the middle in two columns, so pit numbers belong to a seat by their turn, not by being in a half;
// the animal, the stores, the lifted-cakes count and the tap prompt sit at each player's own edge.
// Real-board layout (Brian, 2026-12-12, "Yeah, thanks, Mancala."): from each seat, that player's pits are the column on their
// right, their store is at the far end of that column (on their right), and sowing runs counter-clockwise.
//   Seat 0 (bottom, upright):  right column, pit 0 nearest ... pit 5, then store 6 at the top-right.
//   Seat 1 (top, turned 180):  screen-left column (their right), pit 7 nearest ... pit 12, then store 13 at the bottom-left.
// the real-board checks, from both seats; `two` is true in 2 PLAYER mode
async function realBoard(h, label, two) {
  const { page, W } = h;
  const lay = await page.evaluate(() => { const l = window.__game._layout(); return { R: l.R, W: l.W, H: l.H, ib: { x: l.L.bx, w: l.L.bw } }; });
  const c = (i) => ({ x: lay.R[i].x + lay.R[i].w / 2, y: lay.R[i].y + lay.R[i].h / 2 });
  const mid = lay.ib.x + lay.ib.w / 2;
  // "right" as seen from a seat: seat 0 looks up the screen (right = screen right); seat 1 looks down it (right = screen left)
  const onRight = (seat, i) => (seat === 0 ? c(i).x > mid + 20 : c(i).x < mid - 20); // clear of the middle line
  h.check(`${label}: seat 0 (bottom) sees its store 6 on its right`, onRight(0, 6), c(6));
  h.check(`${label}: seat 1 (top) sees its store 13 on its right`, onRight(1, 13), c(13));
  h.check(`${label}: seat 0's six pits are the column on its right`, [0, 1, 2, 3, 4, 5].every((i) => onRight(0, i)));
  h.check(`${label}: seat 1's six pits are the column on its right`, [7, 8, 9, 10, 11, 12].every((i) => onRight(1, i)));
  // each row runs away from its owner toward its store, and the last pit touches the store
  const up = [0, 1, 2, 3, 4, 5, 6].map((i) => c(i).y);
  const down = [7, 8, 9, 10, 11, 12, 13].map((i) => c(i).y);
  h.check(`${label}: seat 0's row runs away from seat 0 (pit 0 nearest, store 6 at the far end)`, up.every((y, k) => k === 0 || y < up[k - 1]), up);
  h.check(`${label}: seat 1's row runs away from seat 1 (pit 7 nearest, store 13 at the far end)`, down.every((y, k) => k === 0 || y > down[k - 1]), down);
  const adj = (a, b) => { const A = lay.R[a], B = lay.R[b]; const gapY = Math.max(A.y - (B.y + B.h), B.y - (A.y + A.h)); const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x); return gapY >= 0 && gapY < 24 && ox > 0; };
  h.check(`${label}: pit 5 touches store 6, pit 12 touches store 13`, adj(5, 6) && adj(12, 13));
  // sowing order 0..13 is counter-clockwise on the screen (shoelace in screen coordinates: negative = counter-clockwise)
  let area = 0;
  for (let i = 0; i < 14; i++) { const a = c(i), b = c((i + 1) % 14); area += a.x * b.y - b.x * a.y; }
  h.check(`${label}: sowing order 0..13 goes counter-clockwise on the screen`, area < 0, area);
  // a cake sown from pit i lands in the pit drawn next in that ring, going counter-clockwise from each seat
  // pit i is across from pit 12-i (same height, other column)
  h.check(`${label}: pit i sits across from pit 12-i`, [0, 1, 2, 3, 4, 5].every((i) => Math.abs(c(i).y - c(12 - i).y) < 1 && Math.abs(c(i).x - c(12 - i).x) > 20));
  void W;
}

// the sowing rules: the opponent's store is skipped, 48 cakes always, a ring of 14 (page-side functions)
async function rulesRing(h) {
  const r = await h.page.evaluate(() => {
    const out = {};
    const b = newBoard(4);
    b[0] = 20; // seat 0 sows 20: must skip 13, pass 6, wrap onto 7..12, then 0..5
    const m0 = playMove(b, 0, 0);
    out.skip0 = !m0.path.includes(13) && m0.path.includes(6);
    out.order0 = m0.path.slice(0, 8).join(",");
    const b1 = newBoard(4); b1[7] = 20;
    const m1 = playMove(b1, 1, 7);
    out.skip1 = !m1.path.includes(6) && m1.path.includes(13);
    out.order1 = m1.path.slice(0, 8).join(",");
    // a random fuzz: 300 games for each of two random players, 48 cakes every move, Mops's pick always legal
    let bad = 0, illegal = 0, moves = 0, games = 0, unfinished = 0;
    let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    for (let gi = 0; gi < 300; gi++) {
      let bd = newBoard(4), p = gi % 2; games++;
      for (let n = 0; n < 400; n++) {
        const lm = legalMoves(bd, p);
        if (!lm.length) break;
        const pit = (gi % 3 === 0) ? mopsChoose(bd, p, "normal", rnd) : (gi % 3 === 1 ? mopsChoose(bd, p, "hard", rnd) : lm[Math.floor(rnd() * lm.length)]);
        if (!lm.includes(pit)) illegal++;
        const m = playMove(bd, p, pit); moves++;
        const tot = (m.ended ? m.final : m.board).reduce((a, x) => a + x, 0);
        if (tot !== 48) bad++;
        bd = m.ended ? m.final : m.board;
        if (m.ended) break;
        if (!m.extra) p = 1 - p;
        if (n === 399) unfinished++;
      }
    }
    return Object.assign(out, { bad, illegal, moves, games, unfinished });
  });
  h.check("rules: seat 0 sows 0,1,2..6 then 7..12, skipping store 13 (" + r.order0 + ")", r.skip0 && r.order0 === "1,2,3,4,5,6,7,8", r);
  h.check("rules: seat 1 sows 7..12, 13, then 0..5, skipping store 6 (" + r.order1 + ")", r.skip1 && r.order1 === "8,9,10,11,12,13,0,1", r);
  h.check(`rules: ${r.games} scripted games (${r.moves} moves) keep all 48 cakes every move`, r.bad === 0, r);
  h.check("rules: Mops's pick (normal and hard) is always a legal pit", r.illegal === 0, r);
  h.check("rules: every scripted game reaches its end", r.unfinished === 0, r);
}

// play one whole game by tapping the pit drawn on screen (found from the page's own seat report), and count cakes every move
async function fullGame(h, label, mode) {
  const { page } = h;
  await page.evaluate(() => { window.__game._tuning.timeScale = 0.02; });
  let moves = 0, wrong = 0, lost = 0, stuck = false;
  let t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const ph = await page.evaluate(() => window.__game._g.phase);
    if (ph === "over") break;
    if (ph !== "await") { await h.sleep(40); continue; }
    const s = await page.evaluate(() => { const g = window.__game._g; return { turn: g.turn, pits: g.pits.map((p) => p.length), hand: g.hand.length, ok: window.__game._legalNow() }; });
    if (!s.ok) { await h.sleep(40); continue; }
    const total = s.pits.reduce((a, x) => a + x, 0) + s.hand;
    if (total !== 48) lost++;
    const mine = s.turn === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
    const legal = mine.filter((i) => s.pits[i] > 0);
    const pit = legal[(moves * 7 + 3) % legal.length]; // not always the same pit
    const seats = await h.seats();
    const it = seats.items.find((i) => i.id === "pit-" + pit);
    if (!it) { wrong++; break; }
    // tap where the pit is drawn
    await h.tap(it.x, it.y);
    const took = await h.until((p) => window.__game._g.pits[p].length === 0 || window.__game._g.phase === "over", 4000, pit);
    if (!took) { wrong++; }
    moves++;
    await h.sleep(60);
    if (mode === "vs") await h.until(() => ["await", "over"].includes(window.__game._g.phase) && window.__game._g.turn === 0, 15000);
    else await h.until(() => ["await", "over"].includes(window.__game._g.phase), 15000);
  }
  const fin = await page.evaluate(() => { const g = window.__game._g; return { phase: g.phase, total: g.pits.reduce((a, p) => a + p.length, 0) + g.hand.length, result: g.result }; });
  h.check(`${label}: a whole game played to the end by tapping (${moves} taps)`, fin.phase === "over" && !stuck, fin);
  h.check(`${label}: every tap on a drawn pit scooped that pit`, wrong === 0, wrong);
  h.check(`${label}: 48 cakes between pits and hand at every turn`, lost === 0, lost);
}

export async function run(h) {
  const { page } = h;
  const lay = () => page.evaluate(() => { const l = window.__game._layout(); return { R: l.R, buttons: l.buttons.map((b) => ({ label: b.label, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
  const st = () => page.evaluate(() => { const g = window.__game._g; return { phase: g.phase, turn: g.turn, mode: g.mode, screen: g.screen, pits: g.pits.map((p) => p.length), hint: g.hintShown }; });
  const press = async (label) => { const b = (await lay()).buttons.find((x) => x.label === label); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  await page.evaluate(() => { window.__game._tuning.timeScale = 0.12; });

  // VS MOPS: nothing is turned
  await press("VS MOPS");
  h.check("VS MOPS starts", await h.until(() => window.__game._g.phase === "await"));
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "store-6", "store-13"] });
  await realBoard(h, "VS MOPS", false);
  await h.shot("vs");

  // 2 PLAYERS
  await h.reopen();
  await page.evaluate(() => { window.__game._tuning.timeScale = 0.12; });
  await press("2 PLAYERS");
  h.check("2 PLAYERS starts and waits for player 1", await h.until(() => window.__game._g.phase === "await" && window.__game._g.mode === "two"));
  await h.until(() => window.__seats().items.some((i) => i.id === "hint"), 3000); // (__seats() is the last full frame; wait for a frame drawn after the deal, when the prompt is up)
  const s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["pit", "store"], must: ["animal-0", "animal-1", "store-6", "store-13", "hint"] });
  const byId = (id) => s && s.items.find((i) => i.id === id);
  h.check("Mops stands on the top edge, turned 180", byId("animal-1") && byId("animal-1").y < 60 && byId("animal-1").rot === 180, byId("animal-1"));
  h.check("Squatch stands on the bottom edge, not turned", byId("animal-0") && byId("animal-0").y > H(h) - 60 && byId("animal-0").rot === 0, byId("animal-0"));
  h.check("each store sits at the far end of its owner's column: player 2's (turned 180) at the bottom-left, player 1's (upright) at the top-right", byId("store-13").y > H(h) / 2 && byId("store-13").x < h.W / 2 && byId("store-13").rot === 180 && byId("store-6").y < H(h) / 2 && byId("store-6").x > h.W / 2 && byId("store-6").rot === 0, [byId("store-6"), byId("store-13")]);
  h.check("the tap prompt is at player 1's edge, upright", byId("hint") && byId("hint").seat === 0 && byId("hint").y > H(h) / 2 && byId("hint").rot === 0, byId("hint"));
  await realBoard(h, "2 PLAYER", true);
  await rulesRing(h);
  await h.shot("two-p1-turn");

  // player 1 taps pit 0 (its 4 cakes end in pit 4, so the turn passes)
  let { R } = await lay();
  const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  await h.tap(...mid(R[0]));
  h.check("player 1's tap on pit 0 scoops it", await h.until(() => window.__game._g.pits[0].length === 0 && window.__game._g.phase === "anim", 4000));
  const handSeat = await h.seats();
  h.check("while it flies, the lifted-cakes count is player 1's (upright)", handSeat.items.some((i) => i.id === "hand" && i.seat === 0 && i.rot === 0), handSeat.items.filter((i) => i.id === "hand"));
  h.check("then it is player 2's turn", await h.until(() => window.__game._g.phase === "await" && window.__game._g.turn === 1, 15000), await st());

  await page.evaluate(() => { window.__game._g.hintShown = true; }); // (the prompt shows on the first move only; show it again for player 2)
  await h.sleep(250);
  const s2 = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["pit", "store"], must: ["hint"] });
  const hint2 = s2 && s2.items.find((i) => i.id === "hint");
  h.check("the tap prompt moved to player 2's edge, turned 180", hint2 && hint2.seat === 1 && hint2.y < H(h) / 2 && hint2.rot === 180, hint2);
  await h.shot("two-p2-turn");

  // player 2 taps pit 12 (the far end of their column, next to their store); a tap on one of player 1's pits does nothing
  ({ R } = await lay());
  const before = (await st()).pits.slice();
  await h.tap(...mid(R[1]));
  await h.sleep(300);
  h.check("a tap on player 1's pit during player 2's turn does nothing", (await st()).pits[1] === before[1] && (await st()).phase === "await");
  await h.tap(...mid(R[12]));
  h.check("player 2's tap on pit 12 scoops it", await h.until(() => window.__game._g.pits[12].length === 0 && window.__game._g.phase === "anim", 4000));
  const hand2 = await h.seats();
  h.check("while it flies, the lifted-cakes count is player 2's (turned 180)", hand2.items.some((i) => i.id === "hand" && i.seat === 1 && i.rot === 180), hand2.items.filter((i) => i.id === "hand"));
  h.check("then it is player 1's turn again", await h.until(() => window.__game._g.phase === "await" && window.__game._g.turn === 0, 15000), await st());

  // the end card: both results turned for their player
  await page.evaluate(() => { const g = window.__game._g; g.result = { sq: 30, mo: 18, winner: 0 }; g.phase = "over"; g.screen = "over"; });
  await h.sleep(250);
  const e = await h.seats();
  const res = e.items.filter((i) => i.id === "result");
  h.check("the end card shows a result at each edge: player 1's upright at the bottom, player 2's turned at the top", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < H(h) / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > H(h) / 2), res);
  await h.shot("two-end");

  // whole games, tapping only where the pits are drawn
  await h.reopen();
  await press("2 PLAYERS");
  await h.until(() => window.__game._g.phase === "await", 8000);
  await fullGame(h, "2 PLAYER full game", "two");
  await h.reopen();
  await press("VS MOPS");
  await h.until(() => window.__game._g.phase === "await", 8000);
  await fullGame(h, "VS MOPS full game", "vs");
}
function H(h) { return h.H; }

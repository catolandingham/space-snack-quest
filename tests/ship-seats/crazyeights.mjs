// Crazy Eights keeps pass-the-phone in 2 PLAYERS mode: each hand is secret, and a cover screen ("PASS TO ...") hides the table
// between turns, so nothing is turned to face the top player. This test plays a turn for each side and checks that
// nothing reports a 180 turn and that taps land where things are drawn.
export async function run(h) {
  const { page } = h;
  const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, mode: s.mode, turn: s.turn, phase: s.phase, hs: s.G.hands.s.length, hm: s.G.hands.m.length, pile: s.G.pile.length }; });
  const btn = (id) => page.evaluate((i) => { const b = window.__game._S.buttons.find((x) => x.id === i); return b && { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, id);
  const noTurn = async (label) => { const s = await h.seats(); h.check(`${label}: nothing is turned 180 (pass-the-phone, no flip)`, !s || s.items.every((i) => i.rot === 0), s && s.items.filter((i) => i.rot !== 0)); };
  const setup = (turn) => page.evaluate((t) => window.__game._setup({ mode: "two", turn: t, top: ["donut", 3], suit: "donut", s: [["donut", 5], ["cookie", 7], ["pickle", 2]], m: [["donut", 9], ["icepop", 4], ["pickle", 6]], draw: [["cookie", 2], ["cookie", 3]] }), turn);
  const myCard = (n) => page.evaluate((k) => { const S = window.__game._S, hand = S.G.hands[S.turn].find((x) => x.n === k); const c = hand && S.cards.find((x) => x.id === hand.id && x.mine); return c && { x: c.x + (c.visW || c.w) / 2, y: c.y + c.h / 2 }; }, n);

  await page.evaluate(() => { window.__game._newGame("mops", "s"); });
  await h.sleep(500);
  await noTurn("VS MOPS");
  await h.shot("vs");

  await h.reopen();
  const b = await btn("mode-two");
  await h.tap(b.x, b.y);
  h.check("2 PLAYERS starts", await h.until(() => window.__game._S.mode === "two" && window.__game._S.screen === "play", 5000));
  await setup("s");
  await h.sleep(500);
  h.check("the table is covered first (PASS screen, no hand drawn)", (await S()).phase === "pass" && (await page.evaluate(() => window.__game._S.cards.length)) === 0, await S());
  await noTurn("first pass screen");
  { const r0 = await btn("ready"); await h.tap(r0.x, r0.y); }
  await h.sleep(500);
  h.check("player 1's turn, hand shown", (await S()).phase === "turn" && !!(await myCard(5)), await S());
  await noTurn("player 1's turn");
  await h.shot("two-p1-turn");
  const c5 = await myCard(5);
  await h.tap(c5.x, c5.y);
  h.check("player 1's tap plays the 5 of donuts", await h.until(() => window.__game._S.G.hands.s.length === 2, 4000), await S());
  h.check("then the cover screen asks to pass the phone", await h.until(() => window.__game._S.phase === "pass", 8000), await S());
  await h.sleep(300);
  await noTurn("pass screen");
  await h.shot("two-pass");
  const ready = await btn("ready");
  await h.tap(ready.x, ready.y);
  h.check("READY shows player 2's hand, same orientation as before", await h.until(() => window.__game._S.phase === "turn" && window.__game._S.turn === "m", 4000), await S());
  await h.sleep(300);
  await noTurn("player 2's turn");
  await h.shot("two-p2-turn");
  const c9 = await myCard(9);
  await h.tap(c9.x, c9.y);
  h.check("player 2's tap plays the 9 of donuts", await h.until(() => window.__game._S.G.hands.m.length === 2, 4000), await S());

  await page.evaluate(() => { const s = window.__game._S; s.G.hands.m = []; });
  await h.sleep(200);
  await page.evaluate(() => { window.__game._S.result = { winner: -1, mode: "two", points: 0 }; window.__game._S.screen = "end"; });
  await h.sleep(300);
  await noTurn("end card");
  await h.shot("two-end");
}

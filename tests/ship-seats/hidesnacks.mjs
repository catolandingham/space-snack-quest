// Hide the Snacks. Hidden-information game: each player hides crates on their own hold, and the screen between turns says
// "PASS TO ..." and covers both holds. The phone is handed over, so face-to-face does not suit it (it would show one
// player's hiding places to the person sitting opposite). 2 PLAYER stays pass-the-phone and nothing is turned. The test
// plays a hide and a shot for each side and asserts that no item is ever reported turned 180.
export async function run(h) {
  const { page } = h;
  const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, mode: s.mode, turn: s.turn, placing: s.placing, viewer: s.viewer, shots: { ...s.shots }, shotDone: s.shotDone, pass: s.pass && { ...s.pass }, buttons: s.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
  const press = async (id, timeout = 6000) => {
    let b = null;
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) { b = (await S()).buttons.find((x) => x.id === id); if (b) break; await h.sleep(60); }
    h.check(`button "${id}" is on screen`, !!b);
    if (b) await h.tap(b.x + b.w / 2, b.y + b.h / 2);
  };
  const noTurn = async (label) => {
    const s = await h.seats();
    h.check(`${label}: nothing is turned 180 (pass-the-phone, one upright view)`, !s || s.items.every((i) => i.rot === 0), s && s.items);
  };
  const cell = (k) => page.evaluate((k) => window.__game._cell("big", k), k);

  // VS MOPS
  await press("mode-mops");
  h.check("VS MOPS starts", await h.until(() => window.__game._S.mode === "mops" && window.__game._S.screen === "place"));
  await noTurn("VS MOPS");
  await h.shot("vs");

  // 2 PLAYER
  await h.reopen();
  await press("mode-two");
  h.check("2 PLAYER starts on the PASS screen that covers both holds", await h.until(() => window.__game._S.screen === "pass" && window.__game._S.mode === "two"));
  await noTurn("pass screen");
  await h.shot("two-pass");
  await press("imready");
  h.check("player 1 hides their crates", await h.until(() => window.__game._S.screen === "place" && window.__game._S.placing === 1));
  await noTurn("player 1 hides");
  await h.shot("two-p1-hide");
  await press("ready");
  h.check("hand-over to player 2 to hide", await h.until(() => window.__game._S.screen === "pass" && window.__game._S.pass.kind === "place"));
  await press("imready");
  h.check("player 2 hides their crates", await h.until(() => window.__game._S.screen === "place" && window.__game._S.placing === -1));
  await noTurn("player 2 hides");
  await h.shot("two-p2-hide");
  await press("ready");
  h.check("hand-over to the first shooter", await h.until(() => window.__game._S.screen === "pass" && window.__game._S.pass.kind === "shoot"));
  await press("imready");
  h.check("player 1's turn to shoot", await h.until(() => window.__game._S.screen === "play" && window.__game._S.turn === 1));
  await noTurn("player 1 shoots");
  await h.shot("two-p1-turn");
  const b1 = await S(); const a = await cell(0);
  await h.tap(a.x, a.y);
  h.check("player 1's tap on a square fires a shot", await h.until(() => window.__game._S.shots[1] === 1 && window.__game._S.shotDone, 4000), await S());
  await press("done");
  h.check("DONE hands over to player 2", await h.until(() => window.__game._S.screen === "pass" || (window.__game._S.screen === "play" && window.__game._S.turn === -1)));
  if ((await S()).screen === "pass") { await noTurn("pass to player 2"); await press("imready"); }
  h.check("player 2's turn to shoot", await h.until(() => window.__game._S.screen === "play" && window.__game._S.turn === -1));
  await noTurn("player 2 shoots");
  await h.shot("two-p2-turn");
  const c = await cell(5);
  await h.tap(c.x, c.y);
  h.check("player 2's tap on a square fires a shot", await h.until(() => window.__game._S.shots[-1] === 1, 4000), await S());

  // end card
  await page.evaluate(() => { const s = window.__game._S; s.result = { winner: -1, mode: "two", shots: { 1: 20, "-1": 18 }, points: 0 }; s.screen = "end"; s.endShownAt = performance.now() - 5000; });
  await h.sleep(300);
  await noTurn("end card");
  await h.shot("two-end");
}

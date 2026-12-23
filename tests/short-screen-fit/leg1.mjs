// Ship Leg 1 (Stormtop to the gas stop), opened on its own: the take-off, the card (OK), the cabin, the talk with Mops, the shelf
// of games, a game's stand-in page (DONE), the cutscene, the arrival (NEXT) and the small end card (PLAY AGAIN).
export const url = "/ship/leg1.html";
export async function run(h) {
  const { page } = h;
  const L = (f, arg) => page.evaluate(f, arg);
  const phase = (p) => h.until((p) => window.__shipLeg.debug().phase === p, 12000, p);
  // take-off: only a watch-only stretch; SKIP comes up 3 s in
  await h.until(() => (window.__shipLeg.debug().buttons || []).some((b) => b.id === "skip") || window.__shipLeg.debug().phase === "card", 9000);
  if ((await L(() => window.__shipLeg.debug().phase)) === "takeoff") await h.checkpoint("take-off (SKIP · trip)", { need: ["skip"], settle: 100 });
  await phase("card");
  await h.checkpoint("card (OK)", { need: ["ok", "skip"] });
  await h.press("ok");
  await phase("cabin");
  await h.checkpoint("cabin before the talk (tag TALK · Mops)", { need: ["skip", "tag"], settle: 600 });
  // the talk: tap Mops, he comes over and speaks (the bubble waits for taps)
  const m = await L(() => window.__shipLeg.debug().rects.mops), r = await h.controls();
  await h.tapAt(r.ox + (m.x + m.w / 2) * r.k, r.oy + (m.y + Math.min(m.h / 2, 40)) * r.k);
  await h.until(() => window.__shipLeg.debug().talkI >= 0, 8000);
  await h.checkpoint("talk with Mops", { need: ["skip"], settle: 500 });
  await L(() => { const s = document.querySelector("canvas").__leg; s.bubble = null; s.talkI = -1; s.talked = true; });
  await h.checkpoint("cabin after the talk (tag LOOK · shelf, DONE PLAYING)", { need: ["skip", "doneplaying", "tag"], settle: 500 });
  // the shelf of games
  await L(() => { const s = document.querySelector("canvas").__leg; s.phase = "shelf"; s.shelfSeen = true; });
  await h.checkpoint("shelf of games", { need: ["game0", "game4", "walkaway"], settle: 300 });
  await h.press("game0");
  await h.until(() => window.__shipLeg.debug().phase === "game", 3000);
  await h.checkpoint("a game (stand-in page: DONE)", { need: ["done"], settle: 300 });
  await h.press("done");
  await phase("cabin");
  await L(() => { const s = document.querySelector("canvas").__leg; s.backAt = 0; });
  await h.checkpoint("cabin after a game", { need: ["doneplaying"], settle: 1500 });
  // the cutscene (SKIP · scene) and the landing
  await L(() => { window.__shipLeg.jumpCut(2); document.querySelector("canvas").__leg.cut.all = 10; });
  await h.checkpoint("cutscene", { need: ["skip"], settle: 400 });
  await L(() => { const s = document.querySelector("canvas").__leg; s.phase = "arrived"; s.t = 1; });
  await h.checkpoint("arrival (NEXT)", { need: ["next", "skip"], settle: 400 });
  await h.press("next");
  await h.until(() => !!window.__shipLegEnded, 4000);
  await h.checkpoint("end card (PLAY AGAIN)", { need: ["again"], settle: 300 });
}

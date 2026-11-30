/**
 * FIX 25 and 41 (Brian 2026-11-28).
 *   25: "once you are in your bedroom, if security comes in, it doesn't seem like they can actually catch you. You just
 *       walk around and they keep shining the flashlight on you." At home, a beam that holds Squatch about half a
 *       second catches him, even while he keeps walking; then the catch moment (the guard steps up, a hand on his
 *       shoulder, wordless, plays itself) and the LOCKUP card. Under the bed, no catch.
 *   41: "their cones are their flashlights": every guard carries a lit flashlight and his cone is its beam, always
 *       shown (the hall's guards, the bay's, the home guard even while he stands talking).
 *   node tests/guard-catch-moment.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const art = await import(join(root, "src", "modules", "party-art.js"));
const alarm = await import(join(root, "src", "modules", "party-alarm.js"));
const bay = await import(join(root, "src", "modules", "bay-watch.js"));
const sizes = await import(join(root, "src", "modules", "room-sizes.js"));
const g = await startGame({ port: 9947, name: "guard-catch-moment" });

// ---------- 41, the shared pieces: every guard drawing holds a flashlight; every guard cone is its beam ----------
{
  const size = { half: 0.42, len: 210 };
  const cones = ["hall", "hangar", "passage"].map((room) => {
    const a = { guards: [{ x: 400, y: 500, a: 0, room }], place: room === "hall" ? "" : undefined };
    const c = room === "hall" ? alarm.guardCones(a, size)[0] : null;
    return { room, c };
  });
  const hc = cones[0].c,
    k = (sizes.adultPxFor("hall") * 1.02) / 100;
  g.check("41: the party's guard drawing (every guard: hall, lunch, evening, bays, home) holds his lit flashlight", art.LOOKS.guard.torch === true);
  g.check("41: a hall guard's cone is his flashlight's beam, always shown, starting at the flashlight in his hand, along the floor", !!hc && hc.beam === true && hc.always === true && Math.abs(hc.ox - (400 + art.TORCH.x * k)) < 0.01 && Math.abs(hc.oy - (500 + art.TORCH.y * k)) < 0.01 && hc.a === 0, hc);
  const bc = bay.guardCone({ x: 300, y: 400, a: Math.PI, f: -1 }),
    kb = (sizes.adultPxFor("hangar") * 1.02) / 100;
  g.check("41: a bay guard's cone starts at his flashlight too", bc.beam === true && Math.abs(bc.ox - (300 - art.TORCH.x * kb)) < 0.01 && Math.abs(bc.oy - (400 + art.TORCH.y * kb)) < 0.01, bc);
}

// ---------- 25: home after an alarm, he keeps walking in the beam ----------
async function home(underBed) {
  const { page, ctx, errors } = await g.open("?beat=party:P7");
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(800);
  const r = await page.evaluate((underBed) => {
    const ss = window.__ss,
      n = ss.op,
      S = window.SSQ;
    const jail = () => (n.cur && n.cur.id === "jail" ? n.cur : n.q.find((q) => q.id === "jail")) || null;
    // he runs home through his door
    for (let i = 0; i < 30 * 30 && !(n.room === "closet" && n.ch1PartyNow.alarm && n.ch1PartyNow.alarm.homeGuard && n.ch1PartyNow.alarm.homeGuard.door > 1); i++) {
      n.room === "hall" && n.ctrl && i % 10 === 0 && ss.tapAt(477, 605);
      ss.tick(1 / 30);
    }
    const p = n.ch1PartyNow,
      gd = p.alarm && p.alarm.homeGuard;
    if (!gd) return { home: false };
    let moment = null,
      card = null,
      held = 0,
      i = 0,
      beamHeld = 0;
    if (underBed) ((p.pose = "bed"), n.sqPose !== undefined);
    // Squatch keeps walking about in front of the guard, always in his beam (well beyond his reach): before the
    // fix, the guard walked after him and never caught him
    for (; i < 30 * 6 && !card; i++) {
      const G = p.alarm && p.alarm.homeGuard;
      if (G && n.ctrl) {
        const d = 150 + 20 * Math.sin(i / 7);
        G.a = 0.15 * Math.sin(i / 9) + (underBed ? Math.PI : Math.PI);
        n.sq.x = G.x + Math.cos(G.a) * d;
        n.sq.y = G.y + Math.sin(G.a) * d * 0.3;
        n.sq.moving = true;
        G.sees || (beamHeld += 1);
      }
      ss.tick(1 / 30);
      const m = S.catchMomentNow && S.catchMomentNow();
      m && !moment && (moment = { ...m, cur: n.cur && n.cur.k, at: i });
      // (art audit D1: at full reach, his own arm's hand is on Squatch's shoulder, and Squatch's own wide eyes are drawn)
      if (m && moment && !moment.full) {
        ss.drawFrame();
        const q = S.catchMomentNow();
        q && q.hand && q.hand.reach >= 1 && (moment.full = { gap: Math.hypot(q.hand.x - q.hand.tx, q.hand.y - q.hand.ty), wide: q.wide });
      }
      m && n.cur && n.cur.k === "card" && (held = -1);
      card = n.cur && n.cur.id === "jail" ? n.cur : null;
    }
    return { home: true, moment, card: card && { text: card.text, cause: card.cause, at: i }, waiting: !!jail(), phase: p.alarm && p.alarm.phase, held, room: n.room };
  }, underBed);
  return { r, ctx, errors };
}
{
  const { r, ctx, errors } = await home(false);
  g.check("25: he ran home and the guard followed", r.home === true, r);
  g.check("25: walking about in the home guard's beam, he is caught: the catch moment (the guard steps up, no tap) comes first", !!r.moment && r.moment.cur === "until" && !r.moment.own, r);
  g.check("25: then the LOCKUP card naming a guard (\"A guard saw him.\"), at home", !!r.card && r.card.text === "LOCKUP" && r.card.cause === "A guard saw him." && r.room === "closet" && r.held === 0, r);
  g.check("25: the guard stepped up beside Squatch in the moment (his hand on his shoulder)", !!r.moment, r.moment);
  g.check("art audit D1: his own far arm reaches Squatch's shoulder (hand within 8 px of it), and Squatch shows his own wide-eyed face", !!r.moment && !!r.moment.full && r.moment.full.gap < 8 && r.moment.full.wide, r.moment && r.moment.full);
  g.check("no page errors (caught at home)", errors.length === 0, errors);
  await ctx.close();
}
{
  const { r, ctx, errors } = await home(true);
  g.check("25: under the bed, the beam on him for 6 seconds does not catch him", r.home && !r.moment && !r.card && !r.waiting && r.phase !== "caught", r);
  g.check("no page errors (under the bed)", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("guard-catch-moment");

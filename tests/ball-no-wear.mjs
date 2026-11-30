/**
 * While Squatch is a ball, nothing he wears is drawn, and the ball keeps its own eyes.
 * The dark lines that read as glasses were the fur-tuft outlines of the ball itself, stroked across his eyes.
 * Those stay on the scallops; the ball is painted over them; the eyes are drawn last.
 * Worn pieces (shades, hat, the two toy boomerangs worn as horns, Mops's beard, the spare jacket, Hawaiian shirt, and
 * the party outfit) are drawn by one rule (src/modules/ball-wear.js): not while he is a ball, and again when he stands.
 * The goat disguise of pickup day is checked both ways it is drawn (the older program's drawSquatch and
 * disguise-art.js drawDisguisedSquatch), and in the bay where he wears it.
 *   SSQ_PORT_OFFSET=2500 node tests/ball-no-wear.mjs
 * On main the fur-tuft stroke still crosses the eyes, and drawSquatch still paints each worn piece on a ball.
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9941, name: "ball-no-wear" });
const phone = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

const FUR = [107, 58, 28];
const INK = [30, 36, 48];
const near = (p, rgb, d = 18) => Math.abs(p[0] - rgb[0]) + Math.abs(p[1] - rgb[1]) + Math.abs(p[2] - rgb[2]) < d;

{
  const { page, errors } = await g.open("?beat=escape:duck", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const ball = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 200;
    c.height = 200;
    const ctx = c.getContext("2d");
    const eng = window.SSQ.engine();
    eng.ball.drawOn(ctx, 100, 120, 2);
    const at = (x, y) => {
      const p = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
      return [p[0], p[1], p[2]];
    };
    // local units, scale 2, origin (100, 120). The eyes and a spot the tuft stroke used to cross, between them.
    const k = 2,
      ox = 100,
      oy = 120,
      pt = (x, y) => at(ox + x * k, oy + y * k);
    return {
      leftEye: pt(-7, -2),
      rightEye: pt(7, -2),
      leftShine: pt(-5.5, -3.4),
      rightShine: pt(8.4, -3.4),
      between: pt(0, -3),
    };
  });
  const shine = (p) => p[0] > 230 && p[1] > 230 && p[2] > 230;
  const ink = (p) => near(p, INK, 24);
  const fur = (p) => near(p, FUR, 30);
  g.check("the ball's own eyes are still drawn (dark eyes, white shine)", ink(ball.leftEye) && ink(ball.rightEye) && shine(ball.leftShine) && shine(ball.rightShine), ball);
  g.check("the fur-tuft lines no longer cross between his eyes (they read as glasses)", fur(ball.between) && !ink(ball.between), ball);
  g.check("no page errors", errors.length === 0, errors);
}

{
  const { page } = await g.open("?ch=1", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const wear = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      eng = window.SSQ.engine();
    const proto = CanvasRenderingContext2D.prototype;
    const origFill = proto.fill,
      origStroke = proto.stroke,
      origArcTo = proto.arcTo;
    let arcTo = false,
      tan = 0,
      counts = {};
    proto.arcTo = function (...a) {
      arcTo = true;
      return origArcTo.apply(this, a);
    };
    proto.fill = function (...a) {
      const s = String(this.fillStyle);
      if (s === "#1e2430" && arcTo) counts.shades = (counts.shades || 0) + 1;
      if (s === "#2b3a67") counts.hat = (counts.hat || 0) + 1;
      if (s === "#f4f5f8") counts.beard = (counts.beard || 0) + 1; // Mops's own beard, worn on Squatch (pickup-people-art.js)
      if (s === "#3478f6") counts.jacket = (counts.jacket || 0) + 1;
      if (s === "#ff8a3d") counts.hawaiian = (counts.hawaiian || 0) + 1;
      arcTo = false;
      return origFill.apply(this, a);
    };
    proto.stroke = function (...a) {
      const k = String(this.strokeStyle);
      // the horns are the two toy boomerangs, one red and one blue (disguise-art.js); the old tan horns are gone
      if (k === "#e23b3b" || k === "#3d8cf0") counts.horns = (counts.horns || 0) + 1;
      if (k === "#c9ad84") counts.tanHorns = (counts.tanHorns || 0) + 1;
      return origStroke.apply(this, a);
    };
    const c = document.createElement("canvas");
    c.width = 300;
    c.height = 300;
    const ctx = c.getContext("2d");
    const pieces = {
      shades: { shades: true },
      hat: { hat: true },
      horns: { horns: true },
      beard: { goatBeard: true },
      jacket: { jacket: true },
      hawaiian: { hawaiian: true },
    };
    const key = { shades: "shades", hat: "hat", horns: "horns", beard: "beard", jacket: "jacket", hawaiian: "hawaiian" };
    const out = {};
    for (const pose of ["ball", "stand"]) {
      out[pose] = {};
      n.sqPose = pose;
      for (const [name, opts] of Object.entries(pieces)) {
        counts = {};
        ctx.clearRect(0, 0, 300, 300);
        eng.drawSquatch(ctx, 150, 220, 3, { f: 1, ...opts });
        out[pose][name] = counts[key[name]] || 0;
        tan += counts.tanHorns || 0;
      }
    }
    n.sqPose = "stand";
    proto.fill = origFill;
    proto.stroke = origStroke;
    proto.arcTo = origArcTo;
    const log = window.SSQ.takeBallWearLog ? window.SSQ.takeBallWearLog() : [];
    return { out, tan, logged: log.filter((q) => q.drew === false).map((q) => q.id) };
  });
  for (const name of ["shades", "hat", "horns", "beard", "jacket", "hawaiian"]) {
    g.check(`a ball draws no ${name}`, wear.out.ball[name] === 0, wear.out.ball);
    g.check(`standing draws the ${name} again`, wear.out.stand[name] > 0, wear.out.stand);
  }
  g.check("the old tan horns are never drawn: the horns are the two toy boomerangs", wear.tan === 0, wear.tan);
}

// The goat disguise of pickup day (art/ch1-polish): the two toy boomerangs worn as horns, Mops's own beard on his chin
// and the spare jacket. Counted as pixels of each piece's own colour, so it does not matter which drawer painted them.
const DISGUISE_COUNT = `(ctx, x0, y0, w, h) => {
  const d = ctx.getImageData(x0, y0, w, h).data;
  const n = { redBoomerang: 0, blueBoomerang: 0, beard: 0, jacket: 0, fur: 0, shine: 0 };
  const is = (i, r, g, b, tol) => Math.abs(d[i] - r) < tol && Math.abs(d[i + 1] - g) < tol && Math.abs(d[i + 2] - b) < tol;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    if (is(i, 0xe2, 0x3b, 0x3b, 5)) n.redBoomerang++;
    if (is(i, 0x3d, 0x8c, 0xf0, 5)) n.blueBoomerang++;
    if (is(i, 0xf4, 0xf5, 0xf8, 2)) n.beard++;
    if (is(i, 0x34, 0x78, 0xf6, 5)) n.jacket++;
    if (is(i, 107, 58, 28, 2)) n.fur++;
    if (d[i] > 250 && d[i + 1] > 250 && d[i + 2] > 250) n.shine++;
  }
  return n;
}`;
const WORN = ["redBoomerang", "blueBoomerang", "beard", "jacket"];
const allWorn = (n) => WORN.every((id) => n[id] > 20);
const noneWorn = (n) => WORN.every((id) => n[id] === 0);

{
  // The rule itself, on a blank canvas: both ways the disguise is drawn (the older program's drawSquatch, and
  // disguise-art.js drawDisguisedSquatch that the pickup day uses), live and as a picture of him standing.
  const { page, errors } = await g.open("?ch=1", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const rule = await page.evaluate((countSrc) => {
    const count = eval(countSrc);
    const n = window.__ss.op,
      eng = window.SSQ.engine();
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = 480;
    const ctx = c.getContext("2d");
    const outfit = { jacket: true, horns: true, goatBeard: true };
    const drawers = {
      engine: (o) => eng.drawSquatch(ctx, 200, 440, 7, o),
      disguise: (o) => window.SSQ.drawDisguisedSquatch(ctx, 200, 440, 7, o),
    };
    const out = {};
    window.SSQ.takeBallWearLog();
    for (const [name, draw] of Object.entries(drawers))
      for (const pose of ["ball", "stand"])
        for (const f of [1, -1])
          for (const picture of [false, true]) {
            n.sqPose = pose;
            ctx.clearRect(0, 0, 400, 480);
            draw({ f, ...outfit, picture });
            const log = window.SSQ.takeBallWearLog();
            out[[name, pose, f, picture ? "picture" : "live"].join(" ")] = { ...count(ctx, 0, 0, 400, 480), drew: log.filter((q) => q.drew).map((q) => q.id), left: log.filter((q) => !q.drew).map((q) => q.id) };
          }
    n.sqPose = "stand";
    return out;
  }, DISGUISE_COUNT);
  for (const name of ["engine", "disguise"])
    for (const f of [1, -1]) {
      const at = (pose, kind) => rule[[name, pose, f, kind].join(" ")];
      const side = f > 0 ? "facing right" : "facing left";
      const ball = at("ball", "live");
      g.check(`${name}, ${side}: a ball wears no boomerangs, no beard and no jacket`, noneWorn(ball) && ball.drew.length === 0 && ["jacket", "horns", "goatBeard"].every((id) => ball.left.includes(id)), ball);
      g.check(`${name}, ${side}: standing, the boomerangs, the beard and the jacket are back`, allWorn(at("stand", "live")) && at("stand", "live").left.length === 0, at("stand", "live"));
      g.check(`${name}, ${side}: a picture of him standing keeps them while he is a ball (a tape, a reflection)`, allWorn(at("ball", "picture")) && allWorn(at("stand", "picture")), at("ball", "picture"));
    }
  g.check("no page errors (the disguise rule)", errors.length === 0, errors);
}

for (const step of ["toscan", "botbleat"]) {
  // Pickup day, in the loading bay in the whole goat disguise (the walk to the scanner, and bleating at the robot):
  // the game's own frame, standing, rolled into a ball, and standing again.
  const { page, errors } = await g.open("?beat=pickup:" + step, phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const bay = await page.evaluate((countSrc) => {
    const count = eval(countSrc);
    const ss = window.__ss,
      n = ss.op;
    for (let i = 0; i < 20; i++) ss.tick(0.05);
    // Mops stands clear of the box round Squatch, so the only white beard in it is the one Squatch wears
    n.mo.x = 760;
    const look = () => {
      window.SSQ.takeBallWearLog();
      ss.drawFrame();
      const canvas = document.querySelector("canvas");
      const s = n.sq;
      const x0 = Math.max(0, Math.round(s.x - 70)),
        y0 = Math.max(0, Math.round(s.y - 150));
      const got = count(canvas.getContext("2d"), x0, y0, Math.min(140, canvas.width - x0), Math.min(165, canvas.height - y0));
      return { ...got, drew: window.SSQ.takeBallWearLog().filter((q) => q.drew).map((q) => q.id), pose: n.sqPose, costume: !!n.costumeOn, room: n.room };
    };
    const stood = look();
    n.sqPose = "ball";
    const rolled = look();
    n.sqPose = "stand";
    const again = look();
    return { stood, rolled, again };
  }, DISGUISE_COUNT);
  g.check(`pickup day (${step}): in the bay in the goat disguise, standing, the boomerangs, the beard and the jacket are drawn`, bay.stood.costume && bay.stood.room === "hangar" && allWorn(bay.stood), bay.stood);
  g.check(`pickup day (${step}): rolled into a ball, nothing but his fur and his eyes: no boomerangs, no beard, no jacket`, noneWorn(bay.rolled) && bay.rolled.drew.length === 0 && bay.rolled.fur > 30 && bay.rolled.shine >= 2, bay.rolled);
  g.check(`pickup day (${step}): standing again, the boomerangs, the beard and the jacket are back`, allWorn(bay.again), bay.again);
  g.check(`no page errors (pickup day, ${step})`, errors.length === 0, errors);
}

{
  const { page } = await g.open("?beat=party:P6", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const party = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    const tick = (k = 1) => {
      for (let i = 0; i < k; i++) {
        n.cur && (n.cur.k === "bub" || n.cur.k === "card" || n.cur.k === "cutaway") && (n.bt || 0) > 0 && ((n.bt = 1), ss.opTap());
        ss.tick(0.05);
      }
    };
    for (let i = 0; i < 160 && !(n.ctrl && !n.cur); i++) tick(2);
    const hatNear = () => {
      ss.drawFrame();
      const canvas = document.querySelector("canvas");
      const ctx = canvas.getContext("2d");
      const s = n.sq,
        box = 80;
      let hat = 0,
        fur = 0,
        white = 0;
      const x0 = Math.max(0, Math.round(s.x - box)),
        y0 = Math.max(0, Math.round(s.y - 140)),
        w = Math.min(box * 2, canvas.width - x0),
        h = Math.min(150, canvas.height - y0);
      const img = ctx.getImageData(x0, y0, w, h).data;
      for (let i = 0; i < img.length; i += 4) {
        const r = img[i],
          g = img[i + 1],
          b = img[i + 2];
        // the top hat's crown (#2b2f3c), the ball's fur (#6b3a1c), the ball's eye shine
        if (r === 43 && g === 47 && b === 60) hat++;
        if (r === 107 && g === 58 && b === 28) fur++;
        if (r > 240 && g > 240 && b > 240) white++;
      }
      return { hat, fur, white, x: s.x, y: s.y };
    };
    const stood = hatNear();
    n.sqPose = "ball";
    const rolled = hatNear();
    n.sqPose = "stand";
    const again = hatNear();
    return { stood, rolled, again };
  });
  g.check("at the party, standing in his costume, the top hat is drawn", party.stood.hat > 20, party.stood);
  g.check("at the party, rolled into a ball, the top hat is not drawn and the ball keeps its eyes", party.rolled.hat === 0 && party.rolled.fur > 30 && party.rolled.white >= 2, party.rolled);
  g.check("at the party, standing again, the top hat is back", party.again.hat > 20, party.again);
}

await g.finish("ball-no-wear");

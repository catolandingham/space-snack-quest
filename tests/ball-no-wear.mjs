/**
 * While Squatch is a ball, nothing he wears is drawn, and the ball keeps its own eyes.
 * The dark lines that read as glasses were the fur-tuft outlines of the ball itself, stroked across his eyes.
 * Those stay on the scallops; the ball is painted over them; the eyes are drawn last.
 * Worn pieces (shades, hat, horns, beard, jacket, Hawaiian shirt, and the party outfit) are drawn by one
 * rule (src/modules/ball-wear.js): not while he is a ball, and again when he stands.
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
      counts = {};
    proto.arcTo = function (...a) {
      arcTo = true;
      return origArcTo.apply(this, a);
    };
    proto.fill = function (...a) {
      const s = String(this.fillStyle);
      if (s === "#1e2430" && arcTo) counts.shades = (counts.shades || 0) + 1;
      if (s === "#2b3a67") counts.hat = (counts.hat || 0) + 1;
      if (s === "#f7f4ee") counts.beard = (counts.beard || 0) + 1;
      if (s === "#3478f6") counts.jacket = (counts.jacket || 0) + 1;
      if (s === "#ff8a3d") counts.hawaiian = (counts.hawaiian || 0) + 1;
      arcTo = false;
      return origFill.apply(this, a);
    };
    proto.stroke = function (...a) {
      if (String(this.strokeStyle) === "#c9ad84") counts.horns = (counts.horns || 0) + 1;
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
      }
    }
    n.sqPose = "stand";
    proto.fill = origFill;
    proto.stroke = origStroke;
    proto.arcTo = origArcTo;
    const log = window.SSQ.takeBallWearLog ? window.SSQ.takeBallWearLog() : [];
    return { out, logged: log.filter((q) => q.drew === false).map((q) => q.id) };
  });
  for (const name of ["shades", "hat", "horns", "beard", "jacket", "hawaiian"]) {
    g.check(`a ball draws no ${name}`, wear.out.ball[name] === 0, wear.out.ball);
    g.check(`standing draws the ${name} again`, wear.out.stand[name] > 0, wear.out.stand);
  }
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

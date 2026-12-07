/**
 * The party night's own drawings (party plan section 5, V1 to V15), drawn by the game on top of the locked hall
 * picture, which never changes. Every drawing here is shown to Brian on the picture sheet before it counts as his
 * look (tools/party-sheet.mjs). Positions are game positions (960 x 640) unless a function says otherwise.
 *
 * People drawn here (the bartender, the guards, the Croc Boys) are in the approved guests' style: flat colours, a
 * dark outline, a big round head and a rounded body, at the approved sheet's proportions (the teal guest is the
 * grown-up: head about a fifth of the height). The six approved guests themselves are pictures (guests.js).
 * Words come only from party-lines.js.
 */
import { catchReachAt } from "./catch-reach.js";
import { highlightLine, highlightBox } from "./outline.js";
import { drawNamedGlow } from "./named-glow.js";
import { questionLook } from "./party-question.js";
import { partyLine } from "./party-lines.js";
import { drawShirt, drawShirtSleeves } from "./party-shirt-art.js";
import { ballHidesWear, noteWorn } from "./ball-wear.js";
import { SQUATCH_LOOK } from "./squatch-art.js";

export const INK = "#1e2430";
const TAU = Math.PI * 2;

// ---------- small shapes ----------
export function rr(ctx, x, y, w, h, r, fill, line) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (line) ((ctx.lineWidth = line), (ctx.strokeStyle = INK), ctx.stroke());
}
export function oval(ctx, x, y, rx, ry, fill, line) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, TAU);
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (line) ((ctx.lineWidth = line), (ctx.strokeStyle = INK), ctx.stroke());
}
export function line(ctx, pts, color, w) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}
/** Bold words drawn on the picture (the banner, the meter): at least 18 game pixels, so 14 on a phone-held tablet. */
export function words(ctx, text, x, y, size, color, align = "center", weight = 900) {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---------- people in the approved style ----------
/**
 * A person with feet at (x, y), `h` game pixels tall, facing us (`f` -1 turns them). `look` picks the colours and
 * the extras: { skin, shirt, pants, shoes, hair, cap, apron, badge, crocs, croc (a crocodile head), instrument,
 * armUp (0 to 1, one arm raised: dancing or pulling), lean (radians: his upper body leans forward from the hips),
 * headTurn (-1 to 1: his eyes, mouth and cap peak turn back or forward), torch (he holds a flashlight at his chest,
 * pointing the way he faces: TORCH), eyesShut (closed, curved lids), stripe (pajama stripes of that colour), nightcap ({ fill, stripe, band, pom }), reach ({ a, len }: his far arm reaching out, a radians from hanging) }.
 */
export function drawPerson(ctx, x, y, h, look, f = 1, t = 0) {
  // (the catch moment: the catching guard's own far arm reaches to Squatch's shoulder, catch-reach.js)
  const caught = look && look.torch && !look.reach ? catchReachAt(x, y) : null;
  caught && (look = { ...look, reach: caught });
  const k = h / 100,
    lw = Math.max(1, h * 0.022),
    bob = Math.sin(t * 2 + x * 0.01) * h * 0.012;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(k * (f < 0 ? -1 : 1), k);
  const ow = lw / k;
  oval(ctx, 0, 1, 16, 3, "rgba(30,36,48,.16)");
  if (look.croc) {
    // a thick crocodile tail behind the legs, with darker bumps along it
    ctx.beginPath();
    ctx.moveTo(-4, -40);
    ctx.quadraticCurveTo(-20, -30, -34, -4);
    ctx.quadraticCurveTo(-30, -2, -26, -6);
    ctx.quadraticCurveTo(-14, -24, 4, -30);
    ctx.closePath();
    ctx.fillStyle = "#3fae4a";
    ctx.fill();
    ctx.lineWidth = ow;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (const [tx, ty] of [
      [-14, -31],
      [-21, -23],
      [-27, -14],
    ])
      oval(ctx, tx, ty, 2, 1.4, "#2a7a33");
  }
  // legs and shoes. `look.sit`: a seated pose from the same parts (Brian 2026-11-29, card night); (x, y) is the seat.
  const shoe = look.crocs ? "#3fae4a" : look.shoes || "#2b2f3c";
  if (look.sit) {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 5, -4);
      ctx.rotate(1.05);
      rr(ctx, -4, 0, 8, 20, 2, look.pants || "#3a3f52", ow);
      ctx.restore();
      ctx.save();
      ctx.translate(16 + s * 3, 10);
      rr(ctx, -4, 0, 8, 16, 2, look.pants || "#3a3f52", ow);
      oval(ctx, 0, 16, 7, 3.5, shoe, ow);
      if (look.crocs) for (const sx of [-2, 2]) oval(ctx, sx, 15.5, 0.9, 0.9, "#1e5a25");
      ctx.restore();
    }
    ctx.translate(0, 34); // standing hips were at -34: body and head sit on the seat
  } else {
    rr(ctx, -9, -34, 8, 32, 2, look.pants || "#3a3f52", ow);
    rr(ctx, 1, -34, 8, 32, 2, look.pants || "#3a3f52", ow);
    if (look.stripe)
      for (const lx of [-9, 1]) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(lx, -34, 8, 32, 2);
        ctx.clip();
        for (let yy = -33; yy < -3; yy += 7) (ctx.fillStyle = look.stripe), ctx.fillRect(lx - 1, yy, 10, 3.2);
        ctx.restore();
      }
    oval(ctx, -6, -1, 7, 3.5, shoe, ow);
    oval(ctx, 6, -1, 7, 3.5, shoe, ow);
    if (look.crocs) for (const sx of [-8, -4, 4, 8]) oval(ctx, sx, -1.5, 0.9, 0.9, "#1e5a25");
  }
  // leaning in to look: everything above the hips tips forward (the way he faces)
  const lean = look.lean || 0,
    turn = (look.headTurn || 0) * 4;
  ctx.save();
  if (lean) (ctx.translate(0, -34), ctx.rotate(lean), ctx.translate(0, 34));
  // arms (behind the body), body
  const up = look.armUp || 0;
  if (look.reach) {
    // his far arm reaching out (the catch moment's hand on Squatch's shoulder): `a` radians from hanging, `len` long
    ctx.save();
    ctx.translate(-17.5, -68);
    ctx.rotate(look.reach.a);
    rr(ctx, -3.5, -2, 7, look.reach.len, 3, look.sleeve || look.shirt, ow);
    oval(ctx, 0, look.reach.len, 3.6, 3.6, look.skin, ow);
    ctx.restore();
  } else {
    rr(ctx, -21, -70, 7, 30, 3, look.sleeve || look.shirt, ow);
    oval(ctx, -17.5, -38, 3.6, 3.6, look.skin, ow);
  }
  if (!look.torch) {
    ctx.save();
    ctx.translate(17.5, -68);
    ctx.rotate(-up * 2.6);
    rr(ctx, -3.5, -2, 7, 30, 3, look.sleeve || look.shirt, ow);
    oval(ctx, 0, 30, 3.6, 3.6, look.skin, ow);
    ctx.restore();
  }
  rr(ctx, -15, -72, 30, 40, 7, look.shirt, ow);
  if (look.stripe) {
    // pajama stripes across the shirt (sleepwalker.js): bands of `stripe` colour, inside the shirt's outline
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-15, -72, 30, 40, 7);
    ctx.clip();
    for (let yy = -68; yy < -32; yy += 8) (ctx.fillStyle = look.stripe), ctx.fillRect(-16, yy, 32, 3.6);
    ctx.restore();
  }
  if (look.croc) for (let i = 0; i < 4; i++) oval(ctx, -15, -68 + i * 9, 2.2, 3, "#2a7a33", ow * 0.6); // ridges down his back
  if (look.bandShirt) {
    // the band's matching shirt: a white stripe with a little crocodile tooth zig-zag
    rr(ctx, -15, -58, 30, 7, 1, "#fffdf8");
    line(ctx, [-12, -54, -9, -57, -6, -54, -3, -57, 0, -54, 3, -57, 6, -54, 9, -57, 12, -54], "#3fae4a", 1.4);
  }
  if (look.apron) {
    rr(ctx, -11, -62, 22, 36, 3, "#fffdf8", ow * 0.8);
    rr(ctx, -6, -48, 12, 7, 2, "#e8e2d4", ow * 0.6);
    line(ctx, [-11, -62, -6, -72], INK, ow * 0.7);
    line(ctx, [11, -62, 6, -72], INK, ow * 0.7);
  }
  if (look.badge) oval(ctx, 7, -62, 2.6, 2.6, "#ffcf33", ow * 0.7);
  if (look.instrument === "guitar") {
    ctx.save();
    ctx.translate(2, -48);
    ctx.rotate(-0.55);
    oval(ctx, -4, 4, 9, 7, "#e07b00", ow);
    oval(ctx, -4, 4, 2.5, 2.5, INK);
    rr(ctx, 3, 1.5, 22, 4, 1, "#8b5a3c", ow);
    ctx.restore();
  } else if (look.instrument === "keytar") {
    rr(ctx, -20, -52, 40, 9, 2, "#e5533d", ow);
    for (let i = -16; i <= 14; i += 5) rr(ctx, i, -50, 3, 5, 0.5, "#fffdf8");
  }
  if (look.torch) {
    // his near arm bent across his chest, the flashlight in his hand (a grey barrel, a wide head, a lit lens)
    ctx.save();
    ctx.translate(15, -66);
    ctx.rotate(0.55);
    rr(ctx, -3.5, -2, 7, 19, 3, look.sleeve || look.shirt, ow);
    ctx.restore();
    rr(ctx, TORCH.x - 13, TORCH.y - 2.2, 9, 4.4, 1.5, "#8a93a3", ow);
    rr(ctx, TORCH.x - 5, TORCH.y - 3.6, 5, 7.2, 1.5, "#5c6472", ow);
    oval(ctx, TORCH.x, TORCH.y, 1.6, 3.4, "#fff3a8", ow * 0.8);
    oval(ctx, TORCH.x - 10, TORCH.y + 0.5, 3.4, 3.4, look.skin, ow);
  }
  // head
  const hy = -84,
    hr = 12;
  if (look.croc) {
    // A crocodile head seen side on (Brian 2026-11-24: "they don't look like crocs"): a long flat snout, longer
    // than the head is tall, a row of white zig-zag teeth along the jaw, two bumpy eyes on top, nostril bumps at
    // the tip, and darker green ridges along the head.
    const G = "#3fae4a",
      D = "#2a7a33";
    rr(ctx, -13, hy - 9, 22, 19, 7, G, ow); // the back of the head
    rr(ctx, 2, hy - 3, 34, 8, 3, G, ow); // upper jaw: long and flat
    rr(ctx, 2, hy + 5, 31, 6, 3, G, ow); // lower jaw
    // teeth: a white zig-zag where the jaws meet
    ctx.beginPath();
    ctx.moveTo(5, hy + 5);
    for (let i = 0; i < 7; i++) (ctx.lineTo(7 + i * 4, hy + 8.2), ctx.lineTo(9 + i * 4, hy + 5));
    ctx.closePath();
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.lineWidth = ow * 0.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // nostril bumps at the snout tip
    oval(ctx, 32, hy - 4, 2.6, 2, G, ow * 0.8);
    oval(ctx, 32.5, hy - 4.4, 0.9, 0.7, INK);
    // eyes on bumps on top of the head
    for (const ex of [-6, 2]) {
      oval(ctx, ex, hy - 10, 4.4, 4.2, G, ow);
      oval(ctx, ex, hy - 10.5, 2.4, 2.4, "#fffdf8");
      oval(ctx, ex + 0.8, hy - 10.5, 1.3, 1.6, INK);
    }
    // darker ridges along the head and snout
    for (const [rx, ry] of [
      [-11, -4],
      [-8, 0],
      [8, -3],
      [14, -3],
      [20, -3],
    ])
      oval(ctx, rx, hy + ry, 1.6, 1.1, D);
  } else {
    oval(ctx, 0, hy, hr, hr, look.skin, ow);
    if (look.hair) {
      ctx.beginPath();
      ctx.arc(0, hy - 1, hr, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fillStyle = look.hair;
      ctx.fill();
      ctx.lineWidth = ow;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    if (look.bun) oval(ctx, 0, hy - hr - 3, 5, 4, look.hair || "#4a3020", ow);
    if (look.antennae) {
      line(ctx, [-4, hy - hr, -5, hy - hr - 8], INK, ow);
      line(ctx, [4, hy - hr, 5, hy - hr - 8], INK, ow);
    }
    // his face: turned with `headTurn` (the eyes, the mouth, the cap's peak and its badge slide the way he looks)
    // (`squint`: staring at Squatch, party-stare.js, Brian 2026-11-28: slanted lids in place of round eyes)
    for (const ex of [-4, 4])
      look.eyesShut ? (ctx.beginPath(), ctx.arc(ex + turn, hy + 0.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI), (ctx.lineWidth = 1.5), (ctx.strokeStyle = INK), ctx.stroke()) : look.squint ? line(ctx, [ex + turn - 2.6, hy + 1 - 0.8 * Math.sign(ex), ex + turn + 2.6, hy + 1 + 0.8 * Math.sign(ex)], INK, 1.6) : oval(ctx, ex + turn, hy + 1, 1.8, 1.8, INK);
    ctx.beginPath();
    ctx.arc(turn * 0.7, hy + 4, 3.5, 0.3, Math.PI - 0.3);
    ctx.lineWidth = ow * 0.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (look.nightcap) {
      // a floppy striped nightcap, its tip and white pom-pom drooping to the back (sleepwalker.js)
      const NC = look.nightcap;
      ctx.beginPath();
      ctx.moveTo(12.5, hy - 8);
      ctx.bezierCurveTo(13, hy - 24, -2, hy - 27, -13, hy - 19);
      ctx.bezierCurveTo(-19, hy - 15, -24, hy - 8, -24, hy + 1);
      ctx.bezierCurveTo(-18, hy - 6, -13, hy - 8, -12.5, hy - 8);
      ctx.closePath();
      ctx.fillStyle = NC.fill;
      ctx.fill();
      ctx.save();
      ctx.clip();
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(10 - i * 8, hy - 30);
        ctx.lineTo(4 - i * 8, hy + 3);
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = NC.stripe;
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(12.5, hy - 8);
      ctx.bezierCurveTo(13, hy - 24, -2, hy - 27, -13, hy - 19);
      ctx.bezierCurveTo(-19, hy - 15, -24, hy - 8, -24, hy + 1);
      ctx.bezierCurveTo(-18, hy - 6, -13, hy - 8, -12.5, hy - 8);
      ctx.closePath();
      ctx.lineWidth = ow;
      ctx.strokeStyle = INK;
      ctx.stroke();
      rr(ctx, -13, hy - 10, 26, 5.5, 2.5, NC.band, ow);
      oval(ctx, -24, hy + 3.5, 4.4, 4.4, NC.pom, ow);
    }
    if (look.cap) {
      rr(ctx, -12, hy - hr - 1, 24, 7, 3, look.cap, ow);
      rr(ctx, -2 + turn * 1.2, hy - hr + 3, 17, 3.5, 1.5, look.cap, ow);
      oval(ctx, turn, hy - hr + 2, 2, 2, "#ffcf33");
    }
  }
  ctx.restore();
  ctx.restore();
}

// The flashlight a guard holds at his chest (drawPerson `torch`): where its front is, in the person's own units
// (feet at 0, up negative, x the way he faces). His search cone is drawn as its beam from here.
export const TORCH = Object.freeze({ x: 15, y: -52 });

// The new cast's looks (party plan V3 and V4).
export const LOOKS = Object.freeze({
  bartender: { skin: "#e7b48f", shirt: "#e5533d", pants: "#3a3f52", hair: "#4a3020", bun: true, apron: true },
  // (torch: every guard carries his lit flashlight, always; Brian 2026-11-28, #41: "they're always carrying their flashlights")
  guard: { skin: "#c98b62", shirt: "#2f5fb3", pants: "#24407a", cap: "#1d3770", badge: true, torch: true },
  // The Croc Boys: look B, crocodiles in Crocs (Brian 2026-11-24, docs/approved-art/party/).
  band: [
    { croc: true, skin: "#3fae4a", shirt: "#ffcf33", pants: "#2b2f3c", crocs: true, instrument: "guitar" },
    { croc: true, skin: "#3fae4a", shirt: "#3478f6", pants: "#2b2f3c", crocs: true, instrument: "keytar" },
    { croc: true, skin: "#3fae4a", shirt: "#e5533d", pants: "#2b2f3c", crocs: true, instrument: "drum" },
  ],
});

/**
 * The mic stand (a PLACEHOLDER drawing, Brian 2026-11-26): a thin grey pole on a round foot at (x, y), with the mic
 * at about a grown-up's mouth height (`h` tall). `carried`: tipped over in Isfred's hand as he walks it over.
 */
export function drawMicStand(ctx, x, y, h, carried) {
  const k = h / 100;
  ctx.save();
  ctx.translate(x, y);
  carried && ctx.rotate(-0.35);
  ctx.scale(k, k);
  oval(ctx, 0, 0, 9, 2.6, "#4a505c", 1.2);
  line(ctx, [0, 0, 0, -62], "#4a505c", 3);
  line(ctx, [0, -62, 6, -70], "#4a505c", 2.6);
  rr(ctx, 4, -78, 6, 10, 3, "#2b2f3c", 1.2);
  ctx.restore();
}
/** A small drum on a stand in front of the third band member. */
export function drawDrum(ctx, x, y, h) {
  const k = h / 100;
  rr(ctx, x - 13 * k, y - 32 * k, 26 * k, 18 * k, 4 * k, "#e5533d", Math.max(1, 2 * k));
  oval(ctx, x, y - 32 * k, 13 * k, 3.5 * k, "#fffdf8", Math.max(1, 2 * k));
  line(ctx, [x - 8 * k, y - 14 * k, x - 12 * k, y], INK, Math.max(1, 2 * k));
  line(ctx, [x + 8 * k, y - 14 * k, x + 12 * k, y], INK, Math.max(1, 2 * k));
}

/** The three Croc Boys standing at their spots; `playing` makes them bob and strum. `looks` is for the picture sheet. */
export function drawBand(ctx, spots, h, t, playing, looks = LOOKS.band, gone = null, pose = false, beat = null) {
  spots.forEach((s, i) => {
    if (gone && gone[i]) return;
    // `beat`: beats since their song began (the song's bpm): all three bob together, up on each beat (Brian
    // 2026-11-26, showing 7 at 0:18: "I don't think it's super obvious that the music's coming from the Croc Boys")
    const jump = !playing ? 0 : beat != null ? Math.abs(Math.cos(Math.PI * beat)) ** 3 * h * 0.06 : Math.abs(Math.sin(t * 6 + i)) * h * 0.04;
    // `pose`: the song is over and they pose for the crowd, an arm up high (the group photo's first step)
    const armUp = pose ? 0.95 : playing && i === 0 ? 0.3 + 0.2 * Math.sin(t * 8) : 0;
    drawPerson(ctx, s.x, s.y - jump, h, { ...looks[i], armUp }, 1, playing ? t : 0);
    looks[i].instrument === "drum" && drawDrum(ctx, s.x, s.y, h);
  });
}

/** The gap in the photo's front row, outlined on the floor where Squatch's feet go (`r` across), pulsing gently. */
export function drawGapGlow(ctx, x, y, r, t) {
  // the one highlight (outline.js): a dashed gold ellipse round the place on the floor, no glow (Brian 2026-11-26)
  ctx.save();
  highlightLine(ctx, t);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.3, r * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---------- the banner (V1) ----------
/** The one cloth banner on two ropes from the ceiling over the stage. `glow` (0 to 1) lights it when a line names it. */
export function drawBanner(ctx, box, glow, t = 0) {
  const { x0, x1, y0, y1 } = box,
    w = x1 - x0,
    sag = 6;
  line(ctx, [x0 + 14, 0, x0 + 14, y0 + 4], INK, 2);
  line(ctx, [x1 - 14, 0, x1 - 14, y0 + 4], INK, 2);
  ctx.save();
  // The cloth: a gentle sag along the bottom edge.
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1);
  ctx.quadraticCurveTo(x0 + w / 2, y1 + sag, x0, y1);
  ctx.closePath();
  ctx.fillStyle = "#3478f6";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
  // while a line names it: the soft white glow (named-glow.js; yellow is only where to act; Brian 2026-11-28, two kinds of light: "a soft white glow for things")
  glow > 0 && drawNamedGlow(ctx, { x0, y0, x1, y1: y1 + sag }, t, 6);
  const mid = y0 + (y1 - y0) * 0.33,
    low = y0 + (y1 - y0) * 0.72;
  rr(ctx, x0 + 34, low - 12, w - 68, 24, 4, "#fffdf8");
  // At least 18 game pixels: 14 CSS pixels on an upright tablet (tests/canvas-text.mjs).
  words(ctx, partyLine("banner-1"), x0 + w / 2, mid, 19, "#ffffff");
  words(ctx, partyLine("banner-2"), x0 + w / 2, low + 1, 18, "#e5533d");
  // a little robot doodle at each end
  for (const rx of [x0 + 17, x1 - 17]) {
    rr(ctx, rx - 8, mid - 4, 16, 13, 3, "#dfe4ea", 1.5);
    oval(ctx, rx - 3.5, mid + 2, 1.6, 1.6, INK);
    oval(ctx, rx + 3.5, mid + 2, 1.6, 1.6, INK);
    line(ctx, [rx, mid - 4, rx, mid - 10], INK, 1.5);
    oval(ctx, rx, mid - 11, 2, 2, "#e5533d");
    rr(ctx, rx - 6, mid + 11, 12, 12, 2, "#dfe4ea", 1.5);
  }
}

// ---------- the door at home (V2) ----------
/**
 * Music notes drifting in under (and round) Squatch's home door, and the door's edge thumping to the beat. `faint`:
 * the band heard next door (Brian 2026-11-26, "We should see music notes floating in from the door"): three paler,
 * smaller notes drifting in low under the door, and no thump.
 */
export function drawDoorNotes(ctx, door, t, opts) {
  const faint = !!(opts && opts.faint),
    cx = (door.x0 + door.x1) / 2,
    beat = Math.max(0, Math.sin(t * Math.PI * 2 * 2)) ** 6;
  // thump lines at the door edge
  if (!faint)
    for (const s of [-1, 1]) line(ctx, [door.x0 - 4 - beat * 8, (door.y0 + door.y1) / 2 + s * 20, door.x0 - 12 - beat * 14, (door.y0 + door.y1) / 2 + s * 30], "rgba(30,36,48," + (0.25 + 0.6 * beat) + ")", 3);
  const colors = ["#ff5fa8", "#3478f6", "#e07b00", "#2bc48a"],
    n = faint ? 3 : 4;
  for (let i = 0; i < n; i++) {
    const k = (t * (faint ? 0.3 : 0.45) + i / n) % 1,
      x = cx - k * (faint ? 110 : 150),
      y = door.y1 - (faint ? 8 : 18) - k * (faint ? 30 : 60) + Math.sin(k * 9 + i) * (faint ? 5 : 8),
      a = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
    ctx.save();
    ctx.globalAlpha = a * (faint ? 0.5 : 1);
    drawNote(ctx, x, y, faint ? 7 : 9, colors[i]);
    ctx.restore();
  }
}
/** One music note, as a shape (a head and a stem with a flag). */
export function drawNote(ctx, x, y, s, color) {
  oval(ctx, x, y, s * 0.6, s * 0.45, color, 2);
  line(ctx, [x + s * 0.55, y, x + s * 0.55, y - s * 1.6, x + s * 1.1, y - s * 1.2], INK, 2);
}

// ---------- the flyer (V11) ----------
/** A Bleep-Bloop flyer: white paper with a robot doodle, `s` across, turned by `rot`. */
export function drawFlyer(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -s / 2, -s * 0.65, s, s * 1.3, 2, "#fffdf8", Math.max(1, s * 0.08));
  rr(ctx, -s * 0.25, -s * 0.4, s * 0.5, s * 0.38, 1.5, "#3478f6");
  oval(ctx, -s * 0.1, -s * 0.22, s * 0.05, s * 0.05, "#fffdf8");
  oval(ctx, s * 0.1, -s * 0.22, s * 0.05, s * 0.05, "#fffdf8");
  line(ctx, [-s * 0.3, s * 0.15, s * 0.3, s * 0.15], "#e5533d", Math.max(1, s * 0.08));
  line(ctx, [-s * 0.3, s * 0.35, s * 0.2, s * 0.35], "#8a93a3", Math.max(1, s * 0.06));
  ctx.restore();
}

// ---------- the vent (V9): its pull is drawn by vent-pull.js ----------
/** The colours of a tuft: a dark Squatch-brown puff (soft, see-through edge) and its stray hairs. Brian picked this one (C3), 2026-12-06. */
export const TUFT_LOOK = Object.freeze({ core: [112, 82, 56], edge: [96, 66, 42], hairs: ["#4e3220", "#5e3d26"], hair2: "#3f281a" });
// A tuft's stray hairs: fixed shapes (no randomness), so a tuft holds still frame to frame.
const tuftNoise = (i, a) => Math.sin(i * 12.9898 + a * 78.233) * 0.5 + 0.5;
function tuftHair(ctx, x0, y0, x1, y1, bend, color, w) {
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend,
    my = (y0 + y1) / 2 + (x1 - x0) * bend;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.stroke();
}
/**
 * A tuft of Squatch's fur, `s` across: a soft dust-bunny puff (four overlapping radial gradients that fade to nothing at the
 * edge, no outline, no solid fill) with eight stray single hairs reaching out past it (Brian, 2026-12-06: "Fur in the vent
 * looks like poop :/", then "C is best but can you make it darker?", then he picked C3).
 */
export function drawTuft(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  const L = TUFT_LOOK;
  for (const [px, py, pr, al] of [[-0.14, 0.06, 0.3, 0.55], [0.15, 0.04, 0.28, 0.55], [0, -0.1, 0.3, 0.6], [0.02, 0.1, 0.26, 0.5]]) {
    const gr = ctx.createRadialGradient(px * s, py * s, 0, px * s, py * s, pr * s);
    gr.addColorStop(0, `rgba(${L.core},${Math.min(1, al + 0.35)})`);
    gr.addColorStop(0.6, `rgba(${L.edge},${al})`);
    gr.addColorStop(1, `rgba(${L.edge},0)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(px * s, py * s, pr * s, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3,
      r0 = s * 0.18,
      r1 = s * (0.46 + tuftNoise(i, 8) * 0.2);
    tuftHair(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1, (tuftNoise(i, 9) - 0.5) * 0.9, L.hairs[i % 2], Math.max(0.8, s * 0.03));
  }
  tuftHair(ctx, -s * 0.1, -s * 0.05, s * 0.12, -s * 0.12, 0.4, L.hair2, Math.max(0.8, s * 0.028));
  ctx.restore();
}

// ---------- warnings (V15) ----------
/**
 * The big warning sign over Squatch: a white disc with a red edge, about his head's height across twice over, with
 * `inside` (a function drawing the warning's own icon, centred, `s` across) in it. It pops in with `k` (0 to 1).
 */
export function drawWarning(ctx, x, y, s, inside, k = 1, t = 0) {
  const pop = 0.7 + 0.3 * Math.min(1, k) + 0.05 * Math.sin(t * 12);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  oval(ctx, 0, 0, s * 0.62, s * 0.62, "#fffdf8");
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.strokeStyle = "#e5533d";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.58);
  ctx.lineTo(0, s * 0.8);
  ctx.lineTo(s * 0.12, s * 0.58);
  ctx.fillStyle = "#e5533d";
  ctx.fill();
  inside(ctx, s * 0.8);
  ctx.restore();
}
/** "?" or "!" over a watcher: at least as tall as Squatch's head, in a white bubble so it reads on any floor. */
export function drawMark(ctx, x, y, mark, size, t = 0, q = null) {
  // a "?" that fills in (party-question.js): no white bubble, small and pale growing to full and dark
  if (mark === "?" && q) {
    const L = questionLook(q.k),
      fs = size * 0.85 * L.scale;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, q.a));
    ctx.font = `900 ${fs}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(1.5, fs * 0.12);
    ctx.strokeStyle = INK;
    ctx.strokeText("?", x, y + size * 0.04);
    ctx.fillStyle = L.color;
    ctx.fillText("?", x, y + size * 0.04);
    ctx.restore();
    return;
  }
  const s = size,
    wob = mark === "!" ? Math.sin(t * 18) * s * 0.05 : 0;
  ctx.save();
  ctx.translate(x + wob, y);
  oval(ctx, 0, 0, s * 0.46, s * 0.56, "#fffdf8", Math.max(1.5, s * 0.07));
  words(ctx, mark, 0, s * 0.04, s * 0.85, mark === "!" ? "#e5533d" : "#d99a00");
  ctx.restore();
}
/** "FUR!" shouted by whoever saw him: a jagged shout burst over their head. */
export function drawShout(ctx, x, y, t) {
  const s = 1 + 0.06 * Math.sin(t * 20);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      r = i % 2 ? 26 : 36;
    ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffcf33";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  words(ctx, partyLine("guest-fur"), 0, 1, 22, "#e5533d");
  ctx.restore();
}

// ---------- the wall alarm (V12) ----------
/**
 * The red FUR alarm's light flashing (drawn over the locked picture's alarm, `box`), and the bell's ring lines.
 */
export function drawAlarmFlash(ctx, box, t) {
  const on = Math.sin(t * 14) > 0;
  const cx = (box.x0 + box.x1) / 2,
    cy = (box.y0 + box.y1) / 2;
  if (on) {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70);
    g.addColorStop(0, "rgba(255,60,40,.55)");
    g.addColorStop(1, "rgba(255,60,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 70, cy - 70, 140, 140);
  }
  for (const s of [-1, 1])
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 16 + i * 9 + (on ? 3 : 0), s < 0 ? Math.PI * 0.75 : -Math.PI * 0.25, s < 0 ? Math.PI * 1.25 : Math.PI * 0.25);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#e5533d";
      ctx.stroke();
    }
}
/**
 * The close-up of a hand pulling the alarm, filling a `w` x `h` screen: the locked hall's own alarm, enlarged from
 * `picture` (its box `src` in picture pixels), and the guest's hand pulling the handle down (`k` 0 to 1).
 */
export function drawAlarmCloseUp(ctx, w, h, picture, src, k, t) {
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, w, h);
  const s = Math.min(w / (src.x1 - src.x0 + 40), h / (src.y1 - src.y0 + 60)) * 0.8,
    cw = (src.x1 - src.x0) * s,
    ch = (src.y1 - src.y0) * s,
    x = (w - cw) / 2,
    y = (h - ch) / 2 - h * 0.05;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (picture && picture.complete && picture.naturalWidth) ctx.drawImage(picture, src.x0, src.y0, src.x1 - src.x0, src.y1 - src.y0, x, y, cw, ch);
  else rr(ctx, x, y, cw, ch, 8, "#e5533d", 4);
  ctx.restore();
  const on = Math.sin(t * 14) > 0 && k >= 1;
  if (on) {
    const g = ctx.createRadialGradient(w / 2, y + ch / 2, 10, w / 2, y + ch / 2, Math.max(w, h) * 0.6);
    g.addColorStop(0, "rgba(255,60,40,.45)");
    g.addColorStop(1, "rgba(255,60,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // The hand: a guest's teal sleeve coming up from the bottom, the brown hand's fingers hooked over the handle,
  // pulling it down.
  const hx = x + cw * 0.5,
    hy = y + ch * (0.5 + 0.2 * Math.min(1, k)),
    a = Math.max(26, cw * 0.2);
  rr(ctx, hx - a * 0.55, hy + a * 0.35, a * 1.1, h - hy, a * 0.3, "#4b9a92", 5);
  rr(ctx, hx - a * 0.62, hy - a * 0.2, a * 1.24, a * 0.85, a * 0.35, "#8b5a3c", 5);
  for (let i = 0; i < 4; i++) rr(ctx, hx - a * 0.6 + i * a * 0.31, hy - a * 0.62, a * 0.27, a * 0.6, a * 0.13, "#8b5a3c", 4);
  if (k >= 1) for (const sx of [-1, 1]) line(ctx, [w / 2 + sx * cw * 0.62, y + ch * 0.3, w / 2 + sx * cw * 0.8, y + ch * 0.2], "#e5533d", 6);
}

// ---------- lights (V10) ----------
// The room's light while the band plays its first song: a soft pink tint over the hall (the three songs' colours are
// party-dance.js SONG_LIGHTS).
export const SONG_LIGHT = "rgba(255,95,168,.16)";
/** The lights dimmed, the dance spotlight on the floor at `spot`, the song's colour over the room. */
export function drawPartyLights(ctx, spot, t, dim = 1, color = SONG_LIGHT) {
  ctx.save();
  ctx.fillStyle = `rgba(12,16,32,${0.32 * dim})`;
  ctx.beginPath();
  ctx.rect(0, 0, 960, 640);
  ctx.ellipse(spot.x, spot.y, spot.rx, spot.ry, 0, 0, TAU, true);
  ctx.fill("evenodd");
  ctx.globalAlpha = Math.min(1, dim);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 960, 640);
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(spot.x, spot.y, 4, spot.x, spot.y, spot.rx);
  g.addColorStop(0, "rgba(255,250,210,.38)");
  g.addColorStop(1, "rgba(255,250,210,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(spot.x, spot.y, spot.rx, spot.ry, 0, 0, TAU);
  ctx.fill();
  // the beam from above
  ctx.fillStyle = `rgba(255,250,210,${0.08 + 0.03 * Math.sin(t * 3)})`;
  ctx.beginPath();
  ctx.moveTo(spot.x - 18, 0);
  ctx.lineTo(spot.x + 18, 0);
  ctx.lineTo(spot.x + spot.rx, spot.y);
  ctx.lineTo(spot.x - spot.rx, spot.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- the camera (V14) ----------
// The camera's body sits this far above the tripod's feet; its lens is this far out along the way it points.
const CAMERA = Object.freeze({ up: 40, aimUp: 46, lens: 17 });
const cameraAngle = (x, y, aim) => Math.atan2(aim.y - (y - CAMERA.aimUp), aim.x - x);
/** The front of the camera's lens (game position), for a tripod standing at `tripod` and pointing at `aim`. */
export function cameraLens(tripod, aim) {
  const a = cameraAngle(tripod.x, tripod.y, aim);
  return { x: tripod.x + Math.cos(a) * CAMERA.lens, y: tripod.y - CAMERA.up + Math.sin(a) * CAMERA.lens };
}
/** The camera on its tripod, standing at (x, y) and pointing at `aim`. */
export function drawTripod(ctx, x, y, aim) {
  const a = cameraAngle(x, y, aim);
  line(ctx, [x, y - 34, x - 14, y], "#6b6256", 3);
  line(ctx, [x, y - 34, x + 13, y], "#6b6256", 3);
  line(ctx, [x, y - 34, x + 1, y + 4], "#6b6256", 3);
  ctx.save();
  ctx.translate(x, y - CAMERA.up);
  ctx.rotate(a);
  rr(ctx, -12, -8, 22, 15, 3, "#1e2430", 2);
  rr(ctx, 9, -5, 8, 9, 2, "#8fdcff", 2);
  ctx.restore();
}

// ---------- the outfit (P5) ----------
// Closet colours. Yellow means only "go here and act", except the rain boots, which Brian put back yellow on purpose
// (2026-12-07). Nothing else in this closet is yellow.
/**
 * His eyes and mouth, in his own units (feet at 0, up is negative). The same numbers drawSquatchArt and the room
 * use, so a patch, a snorkel and a mustache land on the face he actually has, standing or walking.
 */
export function squatchFace() {
  const q = SQUATCH_LOOK,
    P = -q.leg - q.bodyH - q.head * 0.75;
  return { eyeX: q.head * 0.27, eyeY: P + q.head * 0.12, eyeR: 1.5, mouthY: P + q.head * 0.38, mouthR: 2.2 };
}
/**
 * The curly-Q mustache, measured in the same units as its width `w`. The two loops reach the ends of the box
 * (±w/2). `top` is the high point of a curl above the piece's centre (up is negative). `barY` is the thick middle.
 */
export function stacheLayout(w) {
  const R = w * 0.145,
    bar = w * 0.15,
    cy = -R * 0.08;
  // The loops sit above the bar. `top` is the high point of a curl (up is negative).
  return { R, cx: w * 0.5 - R, cy, ring: R * 0.46, bar, barY: R * 0.72, top: cy - R - w * 0.025 };
}
/** The frog mask, in the same units as its width. The bulgy eyes are `eyeY` above the piece's centre. */
export function frogLayout(w) {
  const h = w * 0.85,
    eyeR = w * 0.15;
  return { h, eyeX: w * 0.24, eyeY: -h * 0.3, eyeR };
}
const BOW_RED = "#e23b4a",
  BOW_KNOT = "#c41830",
  PANT_BLUE = "#3478f6",
  PANT_BAND = "#2a62d0",
  DRESS_PINK = "#ff5fa8",
  FLIPPER = "#2ec4d6",
  FLIPPER_DARK = "#1493a8",
  BUNNY = "#ff8ac4",
  BUNNY_EAR = "#ff5fa8",
  MASK_DARK = "#1e2430";
// Where the eye-patch oval sits inside its drawing (a fraction of the width, to the right of centre).
const PATCH_OX = 0.16;
// Where each snorkel lens sits (a fraction of the width, either side of centre).
const LENS_OX = 0.2;
/**
 * The dress-up pieces, each drawn centred in a box `w` across. Natural height is `w * h`. They are big real
 * things, drawn the same in the closet, on Squatch in the dress-up, and on Squatch in the hall. `h` stays at or
 * under the top hat's 0.95 so the dance still frames every piece he can wear on his head.
 * Brian 2026-12-07: the yellow boots are back, plus a cape, a traffic cone and silly boxers. Seventeen in all.
 */
export const PIECES = Object.freeze([
  { id: "beanie", h: 0.85 },
  { id: "tophat", h: 0.95 },
  { id: "frog", h: 0.85 },
  { id: "stache", h: 0.7 },
  { id: "shades", h: 0.38 },
  { id: "snorkel", h: 0.95 },
  { id: "patch", h: 0.42 },
  { id: "bow", h: 0.48 },
  { id: "shirt", h: 0.8 },
  { id: "dress", h: 0.95 },
  { id: "pants", h: 0.95 },
  { id: "flippers", h: 0.5 },
  { id: "slippers", h: 0.7 },
  { id: "boots", h: 0.62 },
  { id: "cape", h: 0.85 },
  { id: "cone", h: 0.95 },
  { id: "boxers", h: 0.62 },
]);
/** The pieces on one spot, bottom layer first. A plain string (an older outfit) is a stack of one. */
export function pieceStack(outfit, spot) {
  const v = outfit && outfit[spot];
  if (Array.isArray(v)) return v.filter(Boolean);
  return v ? [v] : [];
}
/**
 * True when `spot` is covered. A stack covers it once. The dress on the body or the legs covers both of those
 * spots (shoulders to knees), unless that spot is in `lost` (a knocked-off spot, party-outfit.js).
 */
export function spotCovered(outfit, spot, lost) {
  const gone = lost || [];
  if (!gone.includes(spot) && pieceStack(outfit, spot).length) return true;
  if (spot !== "body" && spot !== "legs") return false;
  for (const s of ["body", "legs"]) {
    if (gone.includes(s)) continue;
    if (pieceStack(outfit, s).includes("dress")) return true;
  }
  return false;
}
/** True when the party shirt is on his body (under something else counts: the sleeves are his arms). */
export function bodyWearsShirt(outfit) {
  return pieceStack(outfit, "body").includes("shirt");
}
/**
 * One piece, centred at (x, y), `w` across, turned by `rot`. `onBody`: the shirt is on his body, so its long
 * sleeves are drawn along his arms by drawOutfit (party-shirt-art.js); on its own it hangs with its sleeves down.
 */
export function drawPiece(ctx, id, x, y, w, rot = 0, onBody = false) {
  const p = PIECES.find((q) => q.id === id);
  if (!p) return;
  const h = w * p.h,
    lw = Math.max(1, w * 0.045);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (id === "tophat") {
    rr(ctx, -w * 0.5, h * 0.3, w, h * 0.18, h * 0.08, "#1e2430", lw);
    rr(ctx, -w * 0.3, -h * 0.5, w * 0.6, h * 0.84, h * 0.06, "#2b2f3c", lw);
    rr(ctx, -w * 0.3, h * 0.12, w * 0.6, h * 0.14, 0, "#e5533d");
  } else if (id === "shades") {
    rr(ctx, -w * 0.48, -h * 0.3, w * 0.42, h * 0.75, h * 0.3, "#1e2430", lw);
    rr(ctx, w * 0.06, -h * 0.3, w * 0.42, h * 0.75, h * 0.3, "#1e2430", lw);
    line(ctx, [-w * 0.06, -h * 0.1, w * 0.06, -h * 0.1], "#1e2430", lw * 1.5);
    line(ctx, [-w * 0.36, -h * 0.1, -w * 0.24, h * 0.05], "#8a93a3", lw);
    line(ctx, [w * 0.18, -h * 0.1, w * 0.3, h * 0.05], "#8a93a3", lw);
  } else if (id === "shirt") {
    drawShirt(ctx, w, h, lw, onBody);
  } else if (id === "beanie") {
    // a knit cap with a red propeller. The propeller stays inside the box (the dance frames him by `h`).
    oval(ctx, 0, h * 0.02, w * 0.36, h * 0.36, PANT_BLUE, lw);
    rr(ctx, -w * 0.4, h * 0.08, w * 0.8, h * 0.28, h * 0.1, PANT_BAND, lw);
    ctx.save();
    ctx.translate(0, -h * 0.22);
    ctx.rotate(-0.6);
    rr(ctx, -w * 0.4, -h * 0.07, w * 0.8, h * 0.14, h * 0.07, BOW_RED, lw);
    ctx.restore();
    oval(ctx, 0, -h * 0.22, w * 0.08, h * 0.09, BOW_KNOT, lw);
  } else if (id === "frog") {
    // An original cartoon frog mask: a bright green face, two bulgy eyes up top, a wide smile, two nostrils
    // and a thin strap. Not any known frog. The eyes sit at lay.eyeY, so worn on the face they are just
    // above his own (wearAnchor). No yellow.
    const lay = frogLayout(w);
    rr(ctx, -w * 0.5, lay.eyeY - w * 0.04, w, w * 0.08, w * 0.04, "#1f6b34", lw * 0.7);
    oval(ctx, 0, h * 0.08, w * 0.4, h * 0.36, "#3cbf4e", lw);
    oval(ctx, 0, h * 0.16, w * 0.26, h * 0.16, "#6dce78", lw * 0.65);
    ctx.beginPath();
    ctx.moveTo(-w * 0.22, h * 0.16);
    ctx.quadraticCurveTo(0, h * 0.36, w * 0.22, h * 0.16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(lw * 1.2, w * 0.04);
    ctx.lineCap = "round";
    ctx.stroke();
    oval(ctx, -w * 0.07, h * 0.06, w * 0.026, h * 0.028, INK);
    oval(ctx, w * 0.07, h * 0.06, w * 0.026, h * 0.028, INK);
    for (const s of [-1, 1]) {
      oval(ctx, s * lay.eyeX, lay.eyeY, lay.eyeR, lay.eyeR, "#fffdf8", lw);
      oval(ctx, s * lay.eyeX, lay.eyeY + lay.eyeR * 0.1, lay.eyeR * 0.42, lay.eyeR * 0.42, INK);
      oval(ctx, s * lay.eyeX - s * lay.eyeR * 0.22, lay.eyeY - lay.eyeR * 0.22, lay.eyeR * 0.14, lay.eyeR * 0.14, "#fffdf8");
    }
  } else if (id === "bow") {
    // a red bow with a red knot (Brian 2026-12-06: the yellow knot goes)
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * w * 0.08, 0);
      ctx.quadraticCurveTo(s * w * 0.22, -h * 0.55, s * w * 0.48, -h * 0.22);
      ctx.quadraticCurveTo(s * w * 0.5, 0, s * w * 0.48, h * 0.22);
      ctx.quadraticCurveTo(s * w * 0.22, h * 0.55, s * w * 0.08, 0);
      ctx.closePath();
      ctx.fillStyle = BOW_RED;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    rr(ctx, -w * 0.09, -h * 0.32, w * 0.18, h * 0.64, w * 0.05, BOW_KNOT, lw);
  } else if (id === "stache") {
    // A curly-Q handlebar. The thick middle lies on the lips. Each side sweeps out and curls up into a round
    // loop, with the peach showing in the middle of the Q. The stroke is a fraction of the width, never a
    // 1-unit floor (that is what made the old worn one a blob).
    const lay = stacheLayout(w),
      ink = w * 0.04,
      hole = Math.max(lay.R * 0.32, lay.R - lay.ring);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      const x = s * lay.cx;
      // the sweep from the bar up into the loop
      ctx.beginPath();
      ctx.moveTo(s * lay.cx * 0.35, lay.barY);
      ctx.quadraticCurveTo(s * lay.cx * 0.85, lay.barY - lay.bar * 0.1, x + s * lay.R * 0.15, lay.cy + lay.R * 0.55);
      ctx.strokeStyle = "#141414";
      ctx.lineWidth = lay.bar * 0.72;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = ink;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, lay.cy, lay.R, 0, Math.PI * 2);
      ctx.arc(x, lay.cy, hole, 0, Math.PI * 2, true);
      ctx.fillStyle = "#141414";
      ctx.fill("evenodd");
      ctx.strokeStyle = INK;
      ctx.lineWidth = ink;
      ctx.beginPath();
      ctx.arc(x, lay.cy, lay.R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, lay.cy, hole, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    const y0 = lay.barY - lay.bar * 0.48,
      y1 = lay.barY + lay.bar * 0.55,
      x1 = lay.cx * 0.72;
    ctx.moveTo(-x1, y0);
    ctx.quadraticCurveTo(0, y0 - lay.bar * 0.35, x1, y0);
    ctx.arc(x1, lay.barY, (y1 - y0) * 0.5, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(0, y1 + lay.bar * 0.45, -x1, y1);
    ctx.arc(-x1, lay.barY, (y1 - y0) * 0.5, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = "#141414";
    ctx.fill();
    ctx.lineWidth = ink;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (id === "snorkel") {
    // a swim mask plus a J-shaped tube. The two lenses sit on the vertical middle, a fifth of the width
    // either side of centre, so worn on the face they cover his two eyes and the tube runs up one side.
    for (const s of [-1, 1]) {
      oval(ctx, s * w * LENS_OX, 0, w * 0.16, h * 0.14, "#1478c4", lw);
      oval(ctx, s * w * LENS_OX, 0, w * 0.1, h * 0.09, "#dff6ff", lw * 0.55);
    }
    line(ctx, [-w * 0.06, 0, w * 0.06, 0], "#1478c4", lw * 1.6);
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.04);
    ctx.quadraticCurveTo(w * 0.5, h * 0.08, w * 0.48, -h * 0.28);
    ctx.quadraticCurveTo(w * 0.46, -h * 0.5, w * 0.3, -h * 0.46);
    ctx.lineWidth = Math.max(2, lw * 2.4);
    ctx.strokeStyle = "#0e5f9c";
    ctx.lineCap = "round";
    ctx.stroke();
    oval(ctx, w * 0.3, -h * 0.48, w * 0.07, h * 0.07, "#ff4d6a", lw);
  } else if (id === "patch") {
    // a strap through the middle and one oval to the right of centre. Worn on the face, that oval is put
    // on one eye and the strap runs across the head at eye height (wearAnchor).
    line(ctx, [-w * 0.5, 0, w * 0.5, 0], INK, lw * 1.8);
    oval(ctx, w * PATCH_OX, 0, w * 0.12, Math.min(h * 0.42, w * 0.14), MASK_DARK, lw);
  } else if (id === "dress") {
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, -h * 0.46);
    ctx.quadraticCurveTo(0, -h * 0.22, w * 0.26, -h * 0.46);
    ctx.lineTo(w * 0.2, -h * 0.18);
    ctx.lineTo(w * 0.46, h * 0.48);
    ctx.lineTo(-w * 0.46, h * 0.48);
    ctx.lineTo(-w * 0.2, -h * 0.18);
    ctx.closePath();
    ctx.fillStyle = DRESS_PINK;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
  } else if (id === "pants") {
    rr(ctx, -w * 0.42, -h * 0.5, w * 0.84, h * 0.18, h * 0.04, PANT_BAND, lw);
    for (const s of [-1, 1]) rr(ctx, s * w * 0.04 - (s < 0 ? w * 0.36 : 0), -h * 0.36, w * 0.36, h * 0.86, w * 0.08, PANT_BLUE, lw);
  } else if (id === "flippers") {
    // one pair, solid across his feet, so the gap between his feet is the flippers and not his fur
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, -h * 0.15);
    ctx.lineTo(-w * 0.22, -h * 0.48);
    ctx.lineTo(w * 0.22, -h * 0.48);
    ctx.lineTo(w * 0.48, -h * 0.15);
    ctx.lineTo(w * 0.5, h * 0.45);
    ctx.lineTo(-w * 0.5, h * 0.45);
    ctx.closePath();
    ctx.fillStyle = FLIPPER;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.stroke();
    line(ctx, [0, -h * 0.48, 0, -h * 0.08], INK, lw);
    for (const s of [-1, 1]) rr(ctx, s * w * 0.28 - w * 0.12, -h * 0.42, w * 0.24, h * 0.28, h * 0.08, FLIPPER_DARK, lw * 0.7);
  } else if (id === "slippers") {
    for (const s of [-1, 1]) {
      const x = s * w * 0.24;
      oval(ctx, x - w * 0.08, -h * 0.16, w * 0.06, h * 0.2, BUNNY, lw);
      oval(ctx, x + w * 0.08, -h * 0.16, w * 0.06, h * 0.2, BUNNY, lw);
      oval(ctx, x - w * 0.08, -h * 0.14, w * 0.03, h * 0.1, BUNNY_EAR);
      oval(ctx, x + w * 0.08, -h * 0.14, w * 0.03, h * 0.1, BUNNY_EAR);
      oval(ctx, x, h * 0.12, w * 0.2, h * 0.28, BUNNY, lw);
      oval(ctx, x, h * 0.1, w * 0.09, h * 0.12, "#fffdf8");
      oval(ctx, x - w * 0.035, h * 0.06, w * 0.018, h * 0.025, INK);
      oval(ctx, x + w * 0.035, h * 0.06, w * 0.018, h * 0.025, INK);
      oval(ctx, x, h * 0.14, w * 0.02, h * 0.018, BUNNY_EAR);
    }
  } else if (id === "boots") {
    // Brian 2026-12-07: the yellow rain boots are back, and they are the one yellow thing in the closet.
    for (const s of [-1, 1]) {
      rr(ctx, s * w * 0.27 - w * 0.17, -h * 0.5, w * 0.3, h * 0.8, w * 0.04, "#ffcf33", lw);
      rr(ctx, s * w * 0.27 - w * 0.17 + (s > 0 ? 0 : -w * 0.08), h * 0.15, w * 0.38, h * 0.35, h * 0.12, "#ffcf33", lw);
      line(ctx, [s * w * 0.27 - w * 0.17, -h * 0.25, s * w * 0.27 + w * 0.13, -h * 0.25], "#d9a514", lw);
    }
  } else if (id === "cape") {
    // a cape behind him. The middle stays empty, so his chest (already drawn) shows through and the cloth
    // reads as hanging behind him. Two long curtains flare past his sides, a tail hangs below, and a collar
    // with a clasp sits at the neck. Funny over a hat or snapped on his head. Red, with a blue clasp.
    const wing = (s) => {
      ctx.beginPath();
      ctx.moveTo(s * w * 0.12, -h * 0.46);
      ctx.quadraticCurveTo(s * w * 0.42, -h * 0.4, s * w * 0.48, -h * 0.08);
      ctx.quadraticCurveTo(s * w * 0.52, h * 0.16, s * w * 0.38, h * 0.42);
      ctx.quadraticCurveTo(s * w * 0.28, h * 0.5, s * w * 0.2, h * 0.26);
      ctx.quadraticCurveTo(s * w * 0.26, -h * 0.02, s * w * 0.18, -h * 0.3);
      ctx.quadraticCurveTo(s * w * 0.14, -h * 0.42, s * w * 0.06, -h * 0.46);
      ctx.closePath();
      ctx.fillStyle = "#e23b4a";
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.lineJoin = "round";
      ctx.stroke();
    };
    wing(-1);
    wing(1);
    ctx.beginPath();
    ctx.moveTo(-w * 0.08, h * 0.2);
    ctx.quadraticCurveTo(-w * 0.12, h * 0.4, 0, h * 0.5);
    ctx.quadraticCurveTo(w * 0.12, h * 0.4, w * 0.08, h * 0.2);
    ctx.closePath();
    ctx.fillStyle = "#c42338";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.24, -h * 0.5);
    ctx.quadraticCurveTo(-w * 0.08, -h * 0.34, 0, -h * 0.4);
    ctx.quadraticCurveTo(w * 0.08, -h * 0.34, w * 0.24, -h * 0.5);
    ctx.quadraticCurveTo(0, -h * 0.46, -w * 0.24, -h * 0.5);
    ctx.closePath();
    ctx.fillStyle = "#c42338";
    ctx.fill();
    ctx.stroke();
    oval(ctx, 0, -h * 0.44, w * 0.045, h * 0.04, "#3478f6", lw);
  } else if (id === "cone") {
    // an orange traffic cone: a tall point, two white bands, a square base. Orange, never yellow.
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.5);
    ctx.lineTo(w * 0.28, h * 0.3);
    ctx.lineTo(-w * 0.28, h * 0.3);
    ctx.closePath();
    ctx.fillStyle = "#e86a12";
    ctx.fill();
    ctx.save();
    ctx.clip();
    rr(ctx, -w * 0.4, -h * 0.02, w * 0.8, h * 0.1, 0, "#fffdf8");
    rr(ctx, -w * 0.4, h * 0.14, w * 0.8, h * 0.09, 0, "#fffdf8");
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.5);
    ctx.lineTo(w * 0.28, h * 0.3);
    ctx.lineTo(-w * 0.28, h * 0.3);
    ctx.closePath();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
    rr(ctx, -w * 0.38, h * 0.28, w * 0.76, h * 0.18, h * 0.05, "#e86a12", lw);
  } else if (id === "boxers") {
    // silly kid boxers: a purple waistband at the top, two short legs, big polka dots. No yellow.
    // On his head, drawOutfit turns this half a turn, so the waistband sits on his forehead and the legs stick up.
    rr(ctx, -w * 0.46, -h * 0.5, w * 0.92, h * 0.24, h * 0.1, "#5b4fd6", lw);
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * 0.3);
    ctx.lineTo(w * 0.46, -h * 0.3);
    ctx.lineTo(w * 0.46, h * 0.02);
    ctx.quadraticCurveTo(w * 0.36, h * 0.02, w * 0.32, h * 0.5);
    ctx.lineTo(w * 0.06, h * 0.5);
    ctx.quadraticCurveTo(w * 0.02, h * 0.08, 0, -h * 0.02);
    ctx.quadraticCurveTo(-w * 0.02, h * 0.08, -w * 0.06, h * 0.5);
    ctx.lineTo(-w * 0.32, h * 0.5);
    ctx.quadraticCurveTo(-w * 0.36, h * 0.02, -w * 0.46, h * 0.02);
    ctx.closePath();
    ctx.fillStyle = "#7eb6ff";
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
    for (const [fx, fy, c] of [
      [-0.26, -0.16, "#ff5fa8"],
      [0.24, -0.14, "#2bc48a"],
      [0.02, -0.18, "#3478f6"],
      [0.18, 0.16, "#fffdf8"],
      [-0.18, 0.18, "#ff8ac4"],
    ])
      oval(ctx, w * fx, h * fy, w * 0.07, h * 0.09, c);
  }
  ctx.restore();
}

/**
 * Where the four body spots are on Squatch, in his own units (feet at 0, up is negative; squatch-art.js shapes):
 * the middle of the spot and how wide a piece is drawn there. A head piece sits on top of his head.
 */
export const BODY_SPOTS = Object.freeze({
  head: { x: 0, y: -47, w: 26, sit: true },
  face: { x: 0, y: -29, w: 21 },
  body: { x: 0, y: -14, w: 25 },
  legs: { x: 0, y: -3, w: 21 },
});
/** Where one piece sits on him, in his units: feet pieces on the legs sit on his feet; the dress on the body or the legs spans shoulders to knees. */
/** Where a worn piece is placed, in his units. Tests use this to check a patch and a snorkel land on the eyes. */
export function wornSpot(id, spot) {
  return wearAnchor(id, spot);
}
/**
 * Extra turn for a worn piece, in radians. Boxers on the head flip upside down (a kid pulled them on like a hat).
 * Every other piece, and boxers on any other spot, stay as drawn.
 */
export function pieceTurn(id, spot) {
  return id === "boxers" && spot === "head" ? Math.PI : 0;
}
function wearAnchor(id, spot) {
  const s = BODY_SPOTS[spot],
    piece = PIECES.find((q) => q.id === id),
    hr = piece ? piece.h : 0.5;
  if (id === "dress" && (spot === "body" || spot === "legs")) {
    const width = 23,
      hh = width * 0.88,
      bottom = -4;
    return { x: 0, y: bottom - hh / 2, w: width, shirtBody: false };
  }
  // long pants, flippers, bunny slippers and the yellow boots: the bottom of the drawing sits on his feet
  if (spot === "legs" && (id === "pants" || id === "flippers" || id === "slippers" || id === "boots")) {
    const width = id === "flippers" ? 24 : id === "pants" ? 16 : id === "boots" ? 20 : 18,
      hh = width * hr,
      bottom = 2.2;
    return { x: 0, y: bottom - hh / 2, w: width, shirtBody: false };
  }
  if (spot === "legs" && id === "boxers") return { x: 0, y: -6.5, w: 16, shirtBody: false };
  if (spot === "head" && id === "boxers") {
    // pieceTurn flips these, so the waistband is the bottom of the drawing. That band sits on the forehead
    // and the two legs stick up past the crown.
    const width = 22,
      hh = width * hr,
      band = -39;
    return { x: 0, y: band - hh * 0.38, w: width, shirtBody: false };
  }
  if (spot === "head" && id === "cone") {
    // the square base rests on the crown and the point sticks up. Narrower than his head, so it is a cone.
    const width = 18,
      hh = width * hr,
      bottom = -45;
    return { x: 0, y: bottom - hh / 2, w: width, shirtBody: false };
  }
  if (spot === "body" && id === "cape") {
    // wider than he is, from the shoulders to below his feet, so the side curtains show past him
    const width = 38,
      hh = width * hr,
      top = -23;
    return { x: 0, y: top + hh / 2, w: width, shirtBody: false };
  }
  // the bow sits at the neck. The patch, snorkel, frog mask and mustache use his real eyes and mouth.
  if (spot === "face" && id === "bow") return { x: 0, y: -19, w: 14, shirtBody: false };
  if (spot === "face" && (id === "patch" || id === "snorkel" || id === "frog" || id === "stache")) {
    const f = squatchFace();
    if (id === "patch") {
      const width = 28;
      return { x: f.eyeX - width * PATCH_OX, y: f.eyeY, w: width, shirtBody: false };
    }
    // 1.8 times his smile, so the Q curls stick out past the smile and stay inside the peach. The bar is on the lips.
    if (id === "stache") {
      const width = f.mouthR * 2 * 1.8,
        lay = stacheLayout(width);
      return { x: 0, y: f.mouthY + 0.25 - lay.barY, w: width, shirtBody: false };
    }
    // the frog's bulgy eyes sit just above his own
    if (id === "frog") {
      const width = 17,
        lay = frogLayout(width);
      return { x: 0, y: f.eyeY - 0.7 - lay.eyeY, w: width, shirtBody: false };
    }
    // snorkel and the helmet: lenses a fifth of the width from the middle, so that width puts them on his eyes
    return { x: 0, y: f.eyeY, w: f.eyeX / LENS_OX, shirtBody: false };
  }
  const hh = s.w * hr;
  return { x: s.x, y: s.sit ? s.y - hh / 2 + 3 : s.y, w: s.w, shirtBody: spot === "body" && id === "shirt" };
}
/** Every piece he has on, in the order to draw them (first worn underneath). No `order` list: legs, then body, face, head. */
function wearDrawItems(outfit) {
  const items = [];
  for (const spot of ["legs", "body", "face", "head"]) pieceStack(outfit, spot).forEach((id, i) => items.push({ id, spot, i }));
  const order = outfit && Array.isArray(outfit.order) ? outfit.order : null;
  if (!order || !order.length) return items;
  return items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
/**
 * Draws the outfit on Squatch standing at feet (x, y), `scale` game pixels to his unit, facing `f`. `outfit` is
 * { head, face, body, legs } -> a piece id, "", or a list of ids bottom to top, plus `order` (first worn first)
 * when the dress-up built it. Later pieces draw on top. The shirt on his body has long sleeves down his arms,
 * drawn last (over what he wears, as his arms are): `opts.arms` is how his arms are drawn (squatch-art.js armEnds;
 * left out, at rest; walkArms for the room's walking Squatch), `opts.pawLine` and `opts.pawR` his paws' outline and size.
 */
export function drawOutfit(ctx, x, y, scale, outfit, f = 1, opts = {}) {
  // While he is a ball, nothing he wears is drawn (ball-wear.js). A picture of him standing passes picture:true.
  const items = wearDrawItems(outfit);
  const hidden = ballHidesWear(opts && opts.picture);
  for (const it of items) noteWorn(it.id, !hidden);
  if (hidden) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (f < 0 ? -1 : 1), scale);
  for (const it of items) {
    const { id, spot } = it,
      at = wearAnchor(id, spot),
      // (`hatTip`: the piece on his head tipped over, radians; the octopus's first hug knocks it askew)
      tip = (spot === "head" ? (opts && opts.hatTip) || 0 : 0) + pieceTurn(id, spot),
      top = pieceStack(outfit, spot).at(-1),
      tg = opts && opts.tug && opts.tug.spot === spot && id === top ? opts.tug : null;
    if (tg) {
      // the vent tugs the top piece: it lifts off him, leans toward the grille's side and flutters (party-vent.js ventTug)
      const fl = Math.sin(tg.t * 34) * tg.k,
        hx = tg.ux * (f < 0 ? -1 : 1) < 0 ? -1 : 1;
      ctx.save();
      ctx.translate(hx * 8 * tg.k + fl * 1.5, -2 * tg.k - Math.abs(fl) * 1.5);
      drawPiece(ctx, id, at.x, at.y, at.w, tip + hx * 0.45 * tg.k + fl * 0.22, at.shirtBody);
      ctx.restore();
    } else drawPiece(ctx, id, at.x, at.y, at.w, tip, at.shirtBody);
  }
  const o = opts || {};
  bodyWearsShirt(outfit) && drawShirtSleeves(ctx, o.arms || null, Math.max(1, BODY_SPOTS.body.w * 0.045), o);
  ctx.restore();
}

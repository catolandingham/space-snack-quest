/**
 * The party guests, drawn from the six pictures Brian approved on Nov 8 (docs/approved-art/guests/README.md;
 * Squatchbot #1349, his pick for the party: "The six approved Nov 8 pictures").
 *
 * The older program places six guests by kind (CH1_GUESTS in 12-ch1-redesign.js); each kind gets one picture.
 * A picture that has not loaded yet, or failed to load, is not drawn, and the older program draws its own
 * guest in its place, so the party never has a gap.
 */

import { drawAlienWorker, alienWorkerHeadTop } from "./alien-workers.js";

const DIR = "docs/approved-art/guests/";
// The three alien workers (Dot, Bob and Lou, alien-workers.js) are guests at the party too (Brian 2026-11-28). They are
// drawn, not pictures: guest id -> which worker. PENDING Brian's yes on their look.
export const WORKER_GUESTS = Object.freeze({ "worker-dot": "dot", "worker-bob": "bob", "worker-lou": "lou" });
// A worker guest's height against the teal guest (a grown-up): their heads at a grown-up's height, Bob taller, Lou shorter.
const WORKER_GUEST_K = 0.9;
// Guest id -> picture file. Ids are what the sight cones are called too (party-watch.js).
export const GUEST_ART = {
  teal: "teal.png",
  camera: "camera.png",
  backpack: "backpack.png",
  stilt: "stilt.png",
  "octopus-guest": "octopus.png",
  robot: "robot.png",
};
// The older program's guest kinds -> which approved guest stands there.
export const GUEST_FOR_KIND = {
  hair: "teal",
  hat: "camera",
  croc: "backpack",
  antenna: "stilt",
  blob: "octopus-guest",
  spots: "robot",
};
// The teal guest is a grown-up's height; the others keep their heights from the approved sheet.
export const TEAL_PX = 622;

// Where each picture's eyes are (picture pixels: middle x, y, radius) and the skin round them, so a guest can squint
// while he stares at Squatch (party-stare.js; Brian 2026-11-28). Measured from the approved pictures.
export const GUEST_EYES = Object.freeze({
  teal: { skin: "#a8704e", eyes: [[105, 124, 11], [141, 124, 11]] },
  camera: { skin: "#e4ba94", eyes: [[105, 79, 11], [141, 79, 11]] },
  backpack: { skin: "#8ca8bc", eyes: [[90, 118, 11], [129, 118, 11]] },
  stilt: { skin: "#ba96d2", eyes: [[107, 112, 13], [137, 112, 13]] },
  "octopus-guest": { skin: "#dc7896", eyes: [[93, 154, 16], [153, 154, 16]] },
  robot: { skin: "#dce0e8", eyes: [[108, 99, 15], [162, 99, 15]] },
});

export function createGuestArt() {
  const images = {};
  if (typeof Image !== "undefined")
    for (const [id, file] of Object.entries(GUEST_ART)) {
      const img = new Image();
      img.src = DIR + file;
      images[id] = img;
    }
  return {
    /** The approved guest for one of the older program's kinds, or null. */
    idFor(kind) {
      return GUEST_FOR_KIND[kind] || null;
    },
    /**
     * Draws the guest standing at feet (x, y), the teal guest `adultPx` tall, bobbing gently with `time`.
     * Returns false when the picture is not ready, so the caller draws its own guest instead.
     */
    draw(ctx, kind, x, y, adultPx, time) {
      return this.drawId(ctx, GUEST_FOR_KIND[kind], x, y, adultPx, time);
    },
    /**
     * The same, by guest id (GUEST_ART). `dance` (0 to 1) makes them do the robot dance with a partner: they lean
     * toward the partner (`lean`, -1 left or 1 right) and both snap through the same stiff moves in step, mirrored,
     * with the same bounce, so the two read as a pair at phone size.
     */
    drawId(ctx, id, x, y, adultPx, time, dance = 0, lean = 0, stare = null) {
      if (WORKER_GUESTS[id]) {
        // the alien workers: the same bob, the dance's lean and cheering arms, the stare's lean and squint
        const t = time || 0,
          bob = (1 - dance) * Math.sin(t * 2 + x * 0.01) * 1.5 - dance * Math.abs(Math.sin(t * 5)) * 6,
          tilt = dance * (lean * 0.12 + Math.round(Math.sin(t * 2.5)) * 0.16 * (lean || 1));
        drawAlienWorker(ctx, WORKER_GUESTS[id], x, y + bob, adultPx * WORKER_GUEST_K, {
          f: lean < 0 ? -1 : 1,
          arms: dance > 0.5 && Math.sin(t * 2.5) > 0 ? "up" : "down",
          tip: tilt + ((stare && stare.tip) || 0),
          squint: (stare && stare.squint) || 0,
        });
        return true;
      }
      const img = images[id];
      if (!img || !img.complete || !img.naturalWidth) return false;
      const t = time || 0,
        k = adultPx / TEAL_PX,
        w = img.naturalWidth * k,
        h = img.naturalHeight * k,
        bob = (1 - dance) * Math.sin(t * 2 + x * 0.01) * 1.5 - dance * Math.abs(Math.sin(t * 5)) * 6,
        tilt = dance * (lean * 0.12 + Math.round(Math.sin(t * 2.5)) * 0.16 * (lean || 1));
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y + 2, w * 0.4, 4, 0, 0, 7);
      ctx.fillStyle = "rgba(30,36,48,.16)";
      ctx.fill();
      ctx.translate(x, y);
      // `stare` ({ tip, squint }, party-stare.js): he leans in toward Squatch (`tip`, radians) and squints (`squint`, 0
      // to 1: the skin comes down over the top of each eye, with a dark lid line)
      ctx.rotate(tilt + ((stare && stare.tip) || 0));
      ctx.drawImage(img, -w / 2, -h + bob, w, h);
      const sq = stare && stare.squint > 0 && GUEST_EYES[id];
      if (sq)
        for (const [ex, ey, er] of sq.eyes) {
          const cx = -w / 2 + ex * k,
            cy = -h + bob + ey * k,
            r = (er + 1) * k,
            lid = cy - r + 1.2 * r * stare.squint;
          ctx.fillStyle = sq.skin;
          ctx.fillRect(cx - r, cy - r - k, 2 * r, lid - (cy - r - k));
          // (the lids slant down toward his nose)
          const slant = 0.25 * r * (ex < img.naturalWidth / 2 ? 1 : -1);
          ctx.beginPath();
          ctx.moveTo(cx - r, lid - slant);
          ctx.lineTo(cx + r, lid + slant);
          ctx.lineWidth = Math.max(1.5, 4 * k);
          ctx.strokeStyle = "#22242c";
          ctx.stroke();
        }
      ctx.restore();
      return true;
    },
    /**
     * Only the top of a guest's approved picture, down to row `cut` (picture pixels), standing at feet (x, y) as
     * drawId draws it when not dancing: the octopus's head, hat and collar while his arms are thrown out
     * (party-octopus-art.js draws the arms). Returns false when the picture is not ready.
     */
    drawTop(ctx, id, x, y, adultPx, time, cut) {
      if (WORKER_GUESTS[id]) return this.drawId(ctx, id, x, y, adultPx, time);
      const img = images[id];
      if (!img || !img.complete || !img.naturalWidth) return false;
      const k = adultPx / TEAL_PX,
        w = img.naturalWidth * k,
        h = img.naturalHeight * k,
        bob = Math.sin((time || 0) * 2 + x * 0.01) * 1.5;
      ctx.drawImage(img, 0, 0, img.naturalWidth, cut, x - w / 2, y - h + bob, w, cut * k);
      return true;
    },
    /** How tall the guest is drawn, in game pixels, with the teal guest `adultPx` tall (heights from the approved sheet). */
    height(id, adultPx) {
      if (WORKER_GUESTS[id]) return alienWorkerHeadTop(WORKER_GUESTS[id], adultPx * WORKER_GUEST_K);
      const img = images[id];
      return img && img.naturalHeight ? (img.naturalHeight * adultPx) / TEAL_PX : adultPx;
    },
  };
}

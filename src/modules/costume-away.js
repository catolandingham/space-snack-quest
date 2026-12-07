/**
 * No more costumes (round 9, fix 43; Brian 2026-11-28, his pick "1) for costume": "otherwise kid gets confused why he
 * can't put on costumes later on in the game"). After the party talk and the TV story, before the bedtime story, at home:
 *   the party's costume lies in a heap on the floor by Mops (every piece the kid chose, the hat on top, a lost one too:
 *   fix 6's hat is in that pile); Mops takes it in his mouth (a chomp), walks to his place beside the crate bed, flicks
 *   it up onto the top of the closet with a toss of his head (it lands there with a pop), says "No more costumes.
 *   Ever." (mops-no-costumes, approved; waits for NEXT) and walks back. Every walk is the bedtime story's own route
 *   (bedtime-story.js BEDTIME_WALKS.mops), there and back, so nobody walks through anything.
 * From then on the hat pokes up over the closet's top in every home scene (the taller closet on Day 2 too), and the
 * closet only ever opens for the Guardian Box. The state is the party's own field (ch1PartyNow.away), so the chapter
 * reset clears it; with no party record (a Day 2 link) the pile is on the closet top from the start of Day 2.
 * The older program reaches this through the bedtime story's steps (bedtime-story.js steps()).
 * Everything here is PLACEHOLDER timing and size, for Brian.
 */
import { drawPiece, pieceStack } from "./party-art.js";
import { partyLine } from "./party-lines.js";
import { TALL_BOX } from "./tall-closet.js";
import { createPartySound } from "./party-sound.js";

// Where the heap lies (in front of Mops at the TV evening's end), Mops's mouth from his feet at home (scale 3, facing
// left: the slip's place, escape.js mopsSlip), the closet's top (the locked home picture's wardrobe: picture row 250,
// columns 47..222; Day 2's taller closet: tall-closet.js TALL_BOX), how big each piece is drawn, and the times.
export const COSTUME_AWAY = Object.freeze({
  heap: Object.freeze({ x: 726, y: 566 }),
  mouth: Object.freeze({ dx: 66, dy: 90 }),
  top: Object.freeze({ x: 104, day1: 193, day2: TALL_BOX.y0 }),
  w: 40,
  bite: 0.35,
  toss: 0.75,
  arc: 120,
  walk: 150,
});
// What is in the heap when the kid's outfit is not known (a link straight to the TV story or to Day 2).
const DEFAULT_PILE = Object.freeze(["shirt", "pants", "tophat"]);
// Stacked bottom to top, so the hat is always on top. Only pieces the closet still has.
const STACK = Object.freeze(["shirt", "cape", "dress", "pants", "boxers", "boots", "flippers", "slippers", "bow", "shades", "stache", "snorkel", "patch", "frog", "cone", "beanie", "tophat"]);

/** The pieces in the pile, bottom to top: every piece the kid chose (lost ones too), or the default pile. */
export function pileOf(party) {
  const o = (party && party.outfit) || null,
    ids = o ? ["head", "face", "body", "legs"].flatMap((s) => pieceStack(o, s)) : [];
  const list = ids.length ? ids : [...DEFAULT_PILE];
  return STACK.filter((id) => list.includes(id));
}
/** True once the costume is on the closet top: Mops put it there, or it is Day 2 or later. */
export function costumeAwayNow(get) {
  const p = get("ch1PartyNow");
  return !!((p && p.away) || get("ch1Day2"));
}

/** The pile, its hat on top, centred at (x, y) (its bottom), each piece `w` across. */
function drawCostumePile(ctx, ids, x, y, w) {
  let at = y;
  ids.forEach((id, i) => {
    const tilt = (i % 2 ? -1 : 1) * 0.12;
    const h = id === "tophat" ? w * 0.95 : w * 0.45;
    drawPiece(ctx, id, x + (i % 2 ? -4 : 4), at - h / 2, w, tilt);
    at -= id === "tophat" ? h : w * 0.28;
  });
}

export function createCostumeAway(bridge) {
  const E = () => bridge.engine();
  const sound = createPartySound(() => bridge.engine());
  let S = null;
  const record = { steps: [] };
  const note = (s) => record.steps.push(s);
  const mops = () => E().pos("mops");
  const mouth = (m) => ({ x: m.x + (m.f || -1) * COSTUME_AWAY.mouth.dx, y: m.y - COSTUME_AWAY.mouth.dy });
  const topY = () => (E().get("ch1Day2") ? COSTUME_AWAY.top.day2 : COSTUME_AWAY.top.day1);

  function walkRoute(pts) {
    let i = 0;
    return E().until((dt) => {
      while (i < pts.length && E().step("mops", pts[i].x, pts[i].y, COSTUME_AWAY.walk, dt || 0)) i++;
      if (i < pts.length) return false;
      E().still("mops");
      return true;
    });
  }

  /** The queue steps: the heap, the bite, the walk, the toss, the line, the walk back. `route` is the bedtime walk. */
  function steps(route) {
    const e = E(),
      start = route.from,
      there = route.via;
    return [
      e.run(() => {
        S = { phase: "floor", t: 0, pile: pileOf(e.get("ch1PartyNow")) };
        record.steps = [];
        note("floor");
        // (a cut from the TV story's last card: Mops is where the bedtime story starts him, the heap at his feet)
        e.set("moPose", "stand");
        e.set("sqPose", "stand");
        e.set("ctrl", false);
        e.set("act", null);
        e.set("ch1Chip", "");
        e.chipNow && e.chipNow();
        e.place("mops", start.x, start.y);
        e.face("mops", -1);
        e.face("sq", 1);
      }),
      e.until((dt) => ((S.t += dt || 0), S.t >= 0.6)),
      e.run(() => ((S.phase = "bite"), (S.t = 0), note("bite"), sound.one("fwip"))),
      e.until((dt) => ((S.t += dt || 0), S.t >= COSTUME_AWAY.bite)),
      e.run(() => ((S.phase = "carry"), note("carry"))),
      walkRoute(there),
      e.run(() => {
        e.face("mops", -1);
        e.face("sq", -1);
        const m = mouth(mops());
        S.phase = "toss";
        S.t = 0;
        S.from = m;
        note("toss");
        sound.one("fwip");
      }),
      e.until((dt) => ((S.t += dt || 0), S.t >= COSTUME_AWAY.toss)),
      e.run(() => {
        S.phase = "top";
        note("top");
        sound.one("pop");
        const p = e.get("ch1PartyNow");
        e.set("ch1PartyNow", { ...(p || { scene: "done" }), away: true });
      }),
      e.say("mops", partyLine("mops-no-costumes")),
      e.run(() => note("line")),
      walkRoute([...there].reverse().slice(1).concat([start])),
      e.run(() => {
        e.face("mops", -1);
        note("back");
        S = null;
      }),
    ];
  }

  // The pile in the room's one back-to-front list (room-model.js addDepthSource): on the floor, in his mouth, in the
  // air, and on the closet top (behind everyone: the wardrobe is at the back wall).
  function pileItems(room, ctx) {
    const e = E();
    if (!e || room !== "closet" || !ctx) return [];
    // (a ↺ or the chapter reset cleared the queue mid-way: this moment ends with it)
    S && !e.current() && (S = null);
    const w = COSTUME_AWAY.w;
    if (S && S.phase !== "top") {
      const m = mops(),
        mo = mouth(m),
        pile = S.pile;
      if (S.phase === "floor") return [{ y: COSTUME_AWAY.heap.y, d: () => drawCostumePile(ctx, pile, COSTUME_AWAY.heap.x, COSTUME_AWAY.heap.y, w) }];
      if (S.phase === "bite") {
        const k = Math.min(1, S.t / COSTUME_AWAY.bite);
        return [{ y: m.y + 0.01, d: () => drawCostumePile(ctx, pile, COSTUME_AWAY.heap.x + (mo.x - COSTUME_AWAY.heap.x) * k, COSTUME_AWAY.heap.y + (mo.y + 20 - COSTUME_AWAY.heap.y) * k, w * (1 - 0.3 * k)) }];
      }
      if (S.phase === "carry") return [{ y: m.y + 0.01, d: () => drawCostumePile(ctx, pile, mo.x, mo.y + 20, w * 0.7) }];
      if (S.phase === "toss") {
        const k = Math.min(1, S.t / COSTUME_AWAY.toss),
          x = S.from.x + (COSTUME_AWAY.top.x - S.from.x) * k,
          y = S.from.y + 20 + (topY() - S.from.y - 20) * k - Math.sin(Math.PI * k) * COSTUME_AWAY.arc;
        return [{ y: 1e5, d: () => drawCostumePile(ctx, pile, x, y, w * (0.7 + 0.3 * k)) }];
      }
    }
    if (!costumeAwayNow(e.get)) return [];
    const pile = S ? S.pile : pileOf(e.get("ch1PartyNow"));
    return [{ y: -1e5, d: () => drawOnTop(ctx, pile) }];
  }
  // On the closet top it sits behind the top edge: only what pokes up over it shows (the hat, a scarf end).
  function drawOnTop(ctx, pile) {
    const y = topY();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -400, 960, y + 400);
    ctx.clip();
    drawCostumePile(ctx, pile, COSTUME_AWAY.top.x, y + 14, COSTUME_AWAY.w);
    ctx.restore();
    record.top = { x: COSTUME_AWAY.top.x, y: Math.round(y), pile: [...pile] };
  }
  bridge.addDepthSource && bridge.addDepthSource(pileItems);

  return {
    steps,
    /** Tests: the steps seen, what is being drawn, and where the pile last sat on the closet top. */
    debug: () => ({ phase: S ? S.phase : "", steps: [...record.steps], top: record.top || null, away: costumeAwayNow(E().get) }),
  };
}

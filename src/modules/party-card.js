/**
 * The "more to find" card (Brian 2026-11-24, his click "Choice card after hiding"; his words: "you don't know if you
 * discovered everything at the party or not"). It shows once Squatch is under his bed after an alarm, the whole
 * phone screen: the party's four games as pictures in a 2 by 2 grid (the ones he found filled in, the rest as "?"
 * shapes that flip to a hint when tapped) and two big buttons, "Back to the party" and "Keep going"; with everything
 * found, its other line and only "Keep going". The hallway doorway is not one of the things. Words come from
 * party-lines.js. Screen pixels.
 */
import { partyLine } from "./party-lines.js";
import { rr, oval, line, words, INK, drawNote, drawPerson, LOOKS } from "./party-art.js";
import { drawPuffs } from "./party-free-art.js";
import { drawNamedGlow } from "./named-glow.js";

// The party's games, in the order shown (Brian 2026-12-08, Snack Quest Chat: "Dance, Snacks, Hit Balloon, Parkour";
// "yes but remember to show hints about what to do so parkour would just be octopus"). The group photo and the conga
// are no longer in the party.
export const CARD_THINGS = Object.freeze(["dance", "snacks", "balloon", "parkour"]);

/**
 * Which of the party's own done-flags (`p.done`, party-game-starts.js finishGame) find each tile. The dance tile is
 * either dance (the teal guest's or Isfred's: the same dance screen). Parkour is the octopus's game: the run sets
 * `done.octopus` when it ends (party-parkour.js). Hit Balloon sets `done.balloon` (party-game-starts.js startBalloon).
 */
export const CARD_DONE = Object.freeze({
  dance: Object.freeze(["dance", "official"]),
  snacks: Object.freeze(["snacks"]),
  balloon: Object.freeze(["balloon"]),
  parkour: Object.freeze(["octopus"]),
});

/** Which things he has found: { dance: true, ... }, and whether that is all of them. */
export function found(done) {
  const got = Object.fromEntries(CARD_THINGS.map((k) => [k, !!done && CARD_DONE[k].some((d) => !!done[d])]));
  return { got, all: CARD_THINGS.every((k) => got[k]) };
}

/** Where everything on the card sits on a screen `w` by `h`: the title, the four tiles (two rows of two) and the buttons. */
export function cardLayout(w, h, all) {
  const m = Math.max(16, Math.round(w * 0.05)),
    gap = 26,
    tile = Math.max(64, Math.min(132, Math.floor((Math.min(w, 520) - m * 2 - gap) / 2), Math.floor((h * 0.44 - gap) / 2))),
    top = Math.round(h * 0.2),
    row = (n, y) => Array.from({ length: n }, (_, i) => ({ x: w / 2 - ((n - 1) * (tile + gap)) / 2 + i * (tile + gap), y })),
    spots = [...row(2, top + tile / 2), ...row(2, top + tile * 1.5 + gap)],
    bw = Math.min(w - m * 2, 340),
    bh = Math.max(64, Math.round(h * 0.085)),
    by = top + tile * 2 + gap + Math.round(h * 0.05);
  const buttons = all ? [{ id: "keep", x: w / 2 - bw / 2, y: by, w: bw, h: bh }] : [{ id: "back", x: w / 2 - bw / 2, y: by, w: bw, h: bh }, { id: "keep", x: w / 2 - bw / 2, y: by + bh + 16, w: bw, h: bh }];
  return { w, h, title: { x: w / 2, y: Math.round(h * 0.1), size: Math.max(22, Math.round(Math.min(w, 520) * 0.066)), wide: w - m * 2 }, tile, tiles: CARD_THINGS.map((id, i) => ({ id, ...spots[i] })), buttons };
}

/** The button under the finger at (x, y): "back", "keep" or "". */
export function cardButtonAt(L, x, y) {
  const b = L.buttons.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
  return b ? b.id : "";
}

/** The tile under the finger at (x, y): its thing's id, or "". */
export function cardTileAt(L, x, y) {
  const t = L.tiles.find((q) => Math.abs(x - q.x) <= L.tile / 2 && Math.abs(y - q.y) <= L.tile / 2);
  return t ? t.id : "";
}

// PLACEHOLDER for Brian: how long a "?" tile shows its hint before it turns back (seconds).
export const CARD_HINT_SECONDS = 3;

/**
 * A tap on tile `id` at time `now` (seconds). Brian 2026-11-28 (fix 19): a "?" tile flips to a dark outline, a
 * picture hint with no words (since 2026-12-08: who to go to for that game, HINTS below); a second tap (or
 * CARD_HINT_SECONDS) turns it back. Found tiles do nothing.
 */
export function tapCardTile(card, id, now) {
  if (!card || !id || card.got[id]) return false;
  card.hint = card.hint && card.hint.id === id ? null : { id, at: now };
  return true;
}
/** The tile showing its hint at time `now`, or "". */
export function cardHintNow(card, now) {
  const hnt = card && card.hint;
  return hnt && now - hnt.at < CARD_HINT_SECONDS ? hnt.id : "";
}

// ---------- the four pictures (each drawn in a box `s` across, centred on 0, 0) ----------
// `art`: { squatch (ctx, x, y, scale), guest (ctx, id, x, y, tall), isfred (ctx, x, y, tall), suited (ctx, x, y, scale) }
// from the game. Every Squatch in them is in what he has on now (Brian 2026-12-07).
const PICTURES = {
  // the dance: Squatch in the pink spotlight with music notes
  dance(ctx, s, art) {
    oval(ctx, 0, s * 0.3, s * 0.4, s * 0.1, "rgba(255,95,168,.45)");
    art.squatch(ctx, 0, s * 0.32, s / 86);
    drawNote(ctx, -s * 0.3, -s * 0.22, s * 0.11, "#ff5fa8");
    drawNote(ctx, s * 0.3, -s * 0.3, s * 0.11, "#3478f6");
  },
  // the snacks: a little pyramid of the snack cakes on the counter
  snacks(ctx, s) {
    rr(ctx, -s * 0.4, s * 0.24, s * 0.8, s * 0.1, 4, "#c9b6a0", 2);
    const r = s * 0.12;
    [[-2, 0], [0, 0], [2, 0], [-1, 1], [1, 1], [0, 2]].forEach(([i, row]) => {
      const x = i * r * 1.05,
        y = s * 0.24 - r * 0.8 - row * r * 1.5;
      oval(ctx, x, y, r, r * 0.8, "#6b4428", 2);
      oval(ctx, x, y - r * 0.22, r * 0.72, r * 0.4, "#f4e3c1");
    });
  },
  // Hit Balloon: Squatch and the robot guest, the balloon up between them (hit-balloon.html's own balloon)
  balloon(ctx, s, art) {
    art.guest(ctx, "robot", s * 0.2, s * 0.44, s * 0.74);
    art.squatch(ctx, -s * 0.22, s * 0.44, s / 118);
    drawBalloon(ctx, -s * 0.02, -s * 0.24, s * 0.11);
  },
  // Spacesuit Parkour: Squatch in his spacesuit running, the suited octopus reaching after him (spacesuit-parkour-art.js)
  parkour(ctx, s, art) {
    oval(ctx, 0, s * 0.42, s * 0.42, s * 0.06, "rgba(36,48,68,.35)");
    art.octopusSuited(ctx, -s * 0.22, s * 0.42, s / 250);
    art.suited(ctx, s * 0.18, s * 0.42, s / 300);
  },
};

/** Hit Balloon's balloon (hit-balloon.html drawBalloonAt, still): the red balloon with its shine, knot and string. */
function drawBalloon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.1 + 2);
  ctx.quadraticCurveTo(x, y + r + r * 0.7, x, y + r + r * 1.2);
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.18, y + r * 1.1 + 2);
  ctx.lineTo(x + r * 0.18, y + r * 1.1 + 2);
  ctx.lineTo(x, y + r * 1.1 - r * 0.12);
  ctx.closePath();
  ctx.fillStyle = "#e5533d";
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.strokeStyle = INK;
  ctx.stroke();
  oval(ctx, x, y, r * 0.95, r * 1.1, "#e06b7a", Math.max(2, r * 0.1));
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.2, r * 0.3, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fill();
}

// The hints (Brian 2026-12-08: "remember to show hints about what to do"): who to go to, as a dark outline. Each is
// the person whose TALK button starts that game (party-game-starts.js GAMES): Isfred for the dance (TALK · Isfred),
// the bartender for the snacks (TALK · bartender), the robot guest for Hit Balloon (TALK · robot). Parkour's hint is
// the octopus ("parkour would just be octopus"): TALK · octopus starts the run. It is the octopus picture the card
// had before (Brian 2026-11-28: his arms drooping, tired, and a small Squatch running off).
const HINTS = {
  dance(ctx, s, art) {
    art.isfred(ctx, 0, s * 0.44, s * 0.82);
  },
  snacks(ctx, s) {
    drawPerson(ctx, 0, s * 0.41, s * 0.8, LOOKS.bartender);
  },
  balloon(ctx, s, art) {
    art.guest(ctx, "robot", 0, s * 0.44, s * 0.84);
  },
  parkour(ctx, s, art) {
    art.guest(ctx, "octopus-guest", -s * 0.18, s * 0.4, s * 0.66);
    art.squatch(ctx, s * 0.3, s * 0.38, s / 190);
    for (const y of [0.1, 0.2, 0.3]) line(ctx, [s * 0.02, s * y, s * 0.12, s * y], INK, 2);
  },
};
// what the hint adds over the dark outline, in light (the octopus's huffs)
const HINT_LIGHT = {
  parkour(ctx, s, t) {
    drawPuffs(ctx, -s * 0.08, -s * 0.12, t);
  },
};

// The hint: `id`'s picture drawn as one dark shape on a pale tile `s` across (drawn off to the side, then filled dark).
function drawCardHint(ctx, id, s, art, t) {
  const px = Math.ceil(s * 2),
    off = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(px, px) : Object.assign(document.createElement("canvas"), { width: px, height: px }),
    c = off.getContext("2d");
  c.scale(2, 2);
  c.translate(s / 2, s / 2);
  HINTS[id](c, s, art);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = INK;
  c.fillRect(0, 0, px, px);
  ctx.drawImage(off, -s / 2, -s / 2, s, s);
  HINT_LIGHT[id] && HINT_LIGHT[id](ctx, s, t);
}

/**
 * Draws the card. `st`: { got, all, pressed ("back", "keep" or ""), hint }; `art` as above; `now` in seconds.
 * A found thing is its picture on a light tile; one not found yet is a dark tile with a big "?" that glows soft
 * white, or, tapped, its hint.
 */
export function drawCard(ctx, L, st, art, now = 0) {
  const hint = cardHintNow(st, now);
  ctx.fillStyle = "#1e2430";
  ctx.fillRect(0, 0, L.w, L.h);
  // the title, on two lines if the screen is narrow
  const title = partyLine(st.all ? "card-all" : "card-more");
  ctx.save();
  ctx.font = `900 ${L.title.size}px system-ui, sans-serif`;
  const fits = ctx.measureText(title).width <= L.title.wide,
    cut = title.lastIndexOf(" ", Math.ceil(title.length * 0.55)),
    rows = fits ? [title] : [title.slice(0, cut), title.slice(cut + 1)];
  ctx.restore();
  rows.forEach((r, i) => words(ctx, r, L.title.x, L.title.y + i * L.title.size * 1.15, L.title.size, "#fffdf8"));
  for (const t of L.tiles) {
    const s = L.tile,
      got = st.got[t.id];
    rr(ctx, t.x - s / 2, t.y - s / 2, s, s, 14, got ? "#fffdf8" : "#3a4458", 3);
    ctx.save();
    ctx.translate(t.x, t.y);
    if (got) {
      ctx.beginPath();
      ctx.roundRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6, 11);
      ctx.clip();
      PICTURES[t.id](ctx, s, art);
    } else if (hint === t.id) {
      rr(ctx, -s / 2, -s / 2, s, s, 14, "#c9d2e3", 3);
      drawCardHint(ctx, t.id, s, art, now);
    } else {
      // a "?" not found yet glows soft white and breathes, so it reads as something to tap (Brian 2026-11-28: "make
      // it glow white ... That would be fine")
      const k = 1 + 0.05 * Math.sin(now * 3);
      ctx.scale(k, k);
      words(ctx, "?", 0, s * 0.04, Math.round(s * 0.62), "#8b97ad");
    }
    ctx.restore();
    got || drawNamedGlow(ctx, { x0: t.x - s / 2, y0: t.y - s / 2, x1: t.x + s / 2, y1: t.y + s / 2 }, now, 2);
  }
  for (const b of L.buttons) {
    const main = b.id === (st.all ? "keep" : "back"),
      down = st.pressed === b.id ? 2 : 0;
    rr(ctx, b.x, b.y + down, b.w, b.h, b.h / 2, main ? "#2bc48a" : "#fffdf8", 3);
    words(ctx, partyLine(b.id === "back" ? "button-party-on" : "button-keep"), b.x + b.w / 2, b.y + b.h / 2 + down + 1, Math.max(22, Math.round(b.h * 0.36)), main ? "#ffffff" : INK);
  }
}

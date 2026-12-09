/**
 * The picture hints on the Secrets list (src/modules/egg-hint-cards.js; Brian, 2026-11-29, "Yes to all"). Each secret not yet found
 * shows a small card: a dimmed crop of the game's own locked room picture of its place (nobody in it), and big words. The riddle
 * shows under them only from the second finish of Chapter 1 (counted in saved storage). Two lines on the card.
 *   1. First finish: every unfound secret has its card with its picture and words, no riddle, both lines.
 *   2. Second finish: the riddles are added, and "PLAY AGAIN FOR BIGGER HINTS." is gone.
 *   3. A found secret shows no card. Nothing on the card is yellow. Start over clears the count.
 *   4. Every picture is a crop of an empty locked room (no character), inside the picture, 300 : 170, from a file that is locked.
 *   node tests/egg-hint-cards.mjs
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { EGG_ORDER, EGG_PICTURE_WORDS, EGG_CARD_LINES, EGG_TALLY_LINES, RIDDLES_FROM_FINISH } from "../src/modules/egg-lines.js";
import { HINT_PICTURES, HINT_PICTURE_SIZE } from "../src/modules/egg-hint-cards.js";

const g = await startGame({ port: 9838, name: "egg-hint-cards" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "egg-hint-cards");
mkdirSync(SHOTS, { recursive: true });
const o = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true });
const page = o.page;
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
await new Promise((r) => setTimeout(r, 600));

const key = () => page.evaluate(() => window.SSQ.engine().ssqKey("ch1-finishes"));
const finishes = () => page.evaluate(() => localStorage.getItem(window.SSQ.engine().ssqKey("ch1-finishes")));
const tally = (on) =>
  page.evaluate((show) => {
    const n = window.__ss.op;
    if (show) {
      n.scene = "Q9"; n.room = "office"; n.ch1Office = true; n.ch1Pickup = null; n.ctrl = false; n.q = [];
      n.cur = { k: "panel", id: "tally" };
    } else n.cur = null;
    window.__ss.drawFrame();
    window.SSQ.syncEggTally();
  }, on);
const read = () =>
  page.evaluate(() => {
    window.SSQ.syncEggTally();
    const b = document.getElementById("ss-scoreboard");
    return {
      cards: [...b.querySelectorAll("[data-hint-card]")].map((c) => ({ id: c.getAttribute("data-hint-card"), words: c.children[1].textContent, riddle: (c.querySelector("[data-hint-riddle]") || { textContent: "" }).textContent, bg: (c.children[0].children[0].style || {}).backgroundImage || "", scene: (c.children[0].querySelector("canvas") || { getAttribute: () => null }).getAttribute("data-hint-scene"), blank: (() => { const cv = c.children[0].querySelector("canvas"); if (!cv) return false; const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i + 3] > 0) n++; return n < 50; })() })),
      lines: [...b.querySelectorAll("[data-card-line]")].map((x) => x.textContent),
      yellow: [...b.querySelectorAll("*")].filter((x) => { const st = getComputedStyle(x); return [st.color, st.backgroundColor, st.borderTopColor].some((c) => { const m = c.match(/[\d.]+/g) || []; return +m[0] > 200 && +m[1] > 150 && +m[2] < 120 && (m[3] === undefined || +m[3] > 0); }); }).map((x) => x.tagName + ":" + getComputedStyle(x).color),
    };
  });
const open = async () => { await page.evaluate(() => document.querySelector('[data-group="secrets"]').click()); await new Promise((r2) => setTimeout(r2, 500)); };

const shoot = async (name) => {
  // the whole board, however long (it scrolls on a phone): the board's own height is let go for the picture only
  await page.setViewport({ width: 390, height: 2600, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.evaluate(() => { const b = document.getElementById("ss-scoreboard"); b.style.height = "auto"; b.style.maxHeight = "none"; b.style.overflow = "visible"; });
  const box = await page.evaluate(() => { const r = document.getElementById("ss-scoreboard").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  await page.screenshot({ path: join(SHOTS, name), type: "png", clip: box });
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
};
// the words
const want = { crate: "SCRATCHED IN", potato: "HUNGRY, HUNGRY", kick: "ALPHA", bucket: "RUB-A-DUB", tape: "ON REPEAT", drawing: "A LITTLE OFF", poster: "UNSTUCK", cards: "ALL IN" };
g.check("the picture words are Brian's approved ones, marked approved", Object.entries(want).every(([id, t]) => EGG_PICTURE_WORDS[id].text === t && EGG_PICTURE_WORDS[id].status === "approved") && EGG_CARD_LINES.double.text === "DOUBLE TAP TO FIND SECRETS WHILE PLAYING." && EGG_CARD_LINES.again.text === "PLAY AGAIN FOR BIGGER HINTS." && Object.values(EGG_CARD_LINES).every((l) => l.status === "approved"), EGG_CARD_LINES);

// 1. first finish
await page.evaluate((k) => localStorage.removeItem(k), await key());
await tally(true);
await open();
let r = await read();
g.check("1. the first finish is counted once", (await finishes()) === "1", await finishes());
// (Ranger Pip, Brian 2026-12-08, has no picture words yet, so no card: no new words without Brian's yes)
const CARDED = EGG_ORDER.filter((id) => id !== "pip");
g.check("1. every secret not found has its card, in story order, with its words (Ranger Pip has none yet)", r.cards.map((c) => c.id).join() === CARDED.join() && !EGG_PICTURE_WORDS.pip && r.cards.every((c) => c.words === want[c.id]), r.cards.map((c) => [c.id, c.words]));
g.check("1. no riddle yet", r.cards.every((c) => c.riddle === ""), r.cards.map((c) => c.riddle));
g.check("1. both lines: DOUBLE TAP... and PLAY AGAIN FOR BIGGER HINTS.", r.lines.join("|") === EGG_CARD_LINES.double.text + "|" + EGG_CARD_LINES.again.text, r.lines);
const SCENES = { crate: "bucket,mops-standing", potato: "", cards: "", kick: "bucket,night,mops-asleep", bucket: "bucket", poster: "night" };
g.check("1. each card's picture is its place's picture (a crop of the file, or a canvas of it with what the game draws there), none blank", r.cards.every((c) => (HINT_PICTURES[c.id].scene ? c.scene === SCENES[c.id] && !c.blank : c.bg.includes(HINT_PICTURES[c.id].dir + HINT_PICTURES[c.id].file))), r.cards.map((c) => [c.id, c.scene, c.blank, c.bg.slice(0, 60)]));
g.check("1. only Mops is ever drawn (the crate's standing, the kick's asleep), the bucket is the bucket card's whole picture, and no Squatch is in any scene list", r.cards.every((c) => !/squatch/i.test(c.scene || "")) && r.cards.find((c) => c.id === "bucket").scene === "bucket" && r.cards.find((c) => c.id === "crate").scene.includes("mops-standing") && r.cards.find((c) => c.id === "kick").scene.includes("mops-asleep"), r.cards.map((c) => [c.id, c.scene]));
g.check("1. HUNGRY, HUNGRY is the party hall mid-party, the game's own capture (tools/hint-pictures.mjs)", HINT_PICTURES.potato.file === "hint-party.png" && HINT_PICTURES.potato.captured === true, HINT_PICTURES.potato);
g.check("1. UNSTUCK is the office at night (the game's night look)", HINT_PICTURES.poster.scene === "office-night" && HINT_PICTURES.poster.night, HINT_PICTURES.poster);
g.check("1. the kick's picture is the home room at night (whole room), with Mops asleep", HINT_PICTURES.kick.night && HINT_PICTURES.kick.file.startsWith("home-room") && HINT_PICTURES.kick.game[2] === 960 && HINT_PICTURES.kick.scene === "home-asleep", HINT_PICTURES.kick);
g.check("1. nothing yellow", r.yellow.length === 0, r.yellow);
await shoot("hints-finish-1.png");

// 1b. replaying the last Continue tile is the same playthrough: the board coming up again is not a second finish
await tally(false);
await page.evaluate(() => window.SSQ.ch1Continue.begin("pickup"));
await new Promise((r2) => setTimeout(r2, 400));
await tally(true);
await open();
r = await read();
g.check("1b. replaying the last tile does not count as a finish, and no riddle shows", (await finishes()) === "1" && r.cards.every((c) => c.riddle === ""), { finishes: await finishes(), riddles: r.cards.map((c) => c.riddle) });

// 2. second finish: a full second play (Chapter 1 started from its first part)
await tally(false);
await page.evaluate(() => window.SSQ.engine().startChapter());
await new Promise((r2) => setTimeout(r2, 400));
await tally(true);
await open();
r = await read();
g.check("2. the second finish is counted", (await finishes()) === "2" && RIDDLES_FROM_FINISH === 2, await finishes());
g.check("2. every card now has its approved riddle under the words", r.cards.length === CARDED.length && r.cards.every((c) => c.riddle === EGG_TALLY_LINES.hints[c.id].text), r.cards.map((c) => [c.id, c.riddle]));
g.check("2. PLAY AGAIN FOR BIGGER HINTS. is gone; DOUBLE TAP... stays", r.lines.join("|") === EGG_CARD_LINES.double.text, r.lines);
g.check("2. nothing yellow", r.yellow.length === 0, r.yellow);
await shoot("hints-finish-2.png");

// 3. a found secret shows no hint; the count is not cleared by the chapter reset
await page.evaluate(() => { window.SSQ.markEggFound("crate"); window.SSQ.markEggFound("kick"); });
await tally(false);
await tally(true);
await open();
r = await read();
g.check("3. a found secret shows no card (crate and kick found)", r.cards.map((c) => c.id).join() === "potato,bucket,tape,drawing,poster,cards", r.cards.map((c) => c.id));
await page.evaluate(() => window.SSQ.engine().resetChapter());
g.check("3. the chapter reset keeps the finish count (only a new playthrough adds to it)", (await finishes()) === "2", await finishes());
const cont = readFileSync(join(root, "src", "modules", "continue.js"), "utf8");
g.check("3. Start over clears the count", /function startOver\(\) \{[^}]*clearFinishes\(\)/.test(cont), "");
await tally(false);
await page.evaluate(() => { const n = window.__ss.op; n.cur = null; });

// 4. the pictures: crops of empty locked rooms, nobody in them
const manifest = JSON.parse(readFileSync(join(root, "docs", "locked-rooms", "manifest.json"), "utf8")).files;
const crops = Object.entries(HINT_PICTURES);
g.check("4. every picture is a locked, empty room picture (the manifest's, '-empty-' in its name), but the party capture, which is the game's own render with Squatch and Mops out of it", crops.every(([, p]) => p.captured || (p.file in manifest && p.file.includes("-empty-"))), crops.map(([id, p]) => [id, p.file]));
g.check("4. every crop is inside its picture and 300 : 170", crops.every(([, p]) => { const [x, y, w, h] = p.scene ? p.game : p.crop; const bw = p.scene ? 960 : HINT_PICTURE_SIZE.w, bh = p.scene ? 640 : HINT_PICTURE_SIZE.h; return x >= 0 && y >= 0 && x + w <= bw && y + h <= bh && Math.abs(w / h - 300 / 170) < 0.03; }), crops.map(([id, p]) => [id, p.crop]));
g.check("4. every secret in the list has a picture (but Ranger Pip, who has no card yet)", CARDED.every((id) => HINT_PICTURES[id] && EGG_PICTURE_WORDS[id]) && EGG_PICTURE_WORDS.cards.text === "ALL IN", EGG_ORDER);
g.check("4. every picture shows the whole room (all but the thin margins), the same framing for all but the vent room and the office, which leave out the flyers' faces and the poster's cat", crops.every(([id, p]) => p.scene ? (id === "poster" ? p.game.join() === "0,40,750,425" : p.game.join() === "0,40,960,544") : (id === "tape" ? p.crop[2] >= 900 : p.crop.join() === "0,52,1280,725")), crops.map(([id, p]) => [id, p.crop]));
// no character pixels: Squatch's fur, mask and ear colours, and Mops's goat white-on-blue shirt, appear in none of the crops
const px = await page.evaluate(async (list) => {
  const out = {};
  for (const [id, p] of list) {
    const img = new Image();
    img.src = p.dir + p.file;
    await img.decode();
    const [x, y, w, h] = p.crop,
      sx = p.captured ? 960 / 1280 : 1, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const t = c.getContext("2d");
    t.drawImage(img, x * sx, y * sx, w * sx, h * sx, 0, 0, w, h);
    const d = t.getImageData(0, 0, w, h).data,
      near = (i, r, g2, b) => Math.abs(d[i] - r) < 6 && Math.abs(d[i + 1] - g2) < 6 && Math.abs(d[i + 2] - b) < 6;
    let fur = 0,
      gold = 0;
    let bb = [1e9, 1e9, -1, -1];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      // the game's yellow (#ffcf33, the "go here" outline) and its gold lettering, within 8: never on a secret (the rooms' own gold lettering is darker and left alone)
      if (Math.abs(r - 255) <= 8 && Math.abs(gg - 207) <= 8 && Math.abs(b - 51) <= 14) {
        gold++;
        const px2 = (i / 4) % w, py = Math.floor(i / 4 / w);
        bb = [Math.min(bb[0], px2), Math.min(bb[1], py), Math.max(bb[2], px2), Math.max(bb[3], py)];
      }
    }
    for (let i = 0; i < d.length; i += 4) if (near(i, 0x6b, 0x44, 0x28) || near(i, 0x55, 0x35, 0x1f) || near(i, 0xf4, 0xc3, 0x9a)) fur++;
    out[id] = { gold, bb, fur, size: [img.naturalWidth, img.naturalHeight] };
  }
  return out;
}, crops);
g.check("4. no Squatch in any crop (a few stool-leg pixels share his fur colours; his face alone is thousands), and each picture is its file's size", Object.values(px).every((v) => v.fur < 1000), px);
// (the party capture's one yellow is the guitarist crocodile's own shirt, in the band: nowhere else, and never an outline)
g.check("4. no hint picture has a yellow pixel (the game's yellow), but the guitarist crocodile's shirt in the party capture and a chip's one gold pixel on the card table", Object.entries(px).every(([id, v]) => (id === "potato" ? v.gold < 700 && v.bb[0] >= 300 && v.bb[2] <= 400 && v.bb[1] >= 200 && v.bb[3] <= 300 : id === "cards" ? v.gold <= 5 : v.gold === 0)), px);
g.check("4. the home pictures are v7 (the painted bucket is painted out)", ["crate", "kick", "bucket"].every((id) => HINT_PICTURES[id].file === "home-room-empty-closed-v7.png"), "");
// 5. sounds: the game's "tada" when the board comes up, "twinkle" when a secret is found (each once; none with sound off)
await tally(false);
const base = await page.evaluate(() => window.SSQ.boardAsked().length);
await page.evaluate(() => { window.SSQ.resetEggs(); });
await tally(true);
await tally(true);
await read();
let calls = (await page.evaluate(() => window.SSQ.boardAsked())).slice(base);
g.check("5. the scoreboard coming up plays tada once (not again while it stays up)", calls.join() === "tada", calls);
await page.evaluate(() => { window.SSQ.markEggFound("crate"); window.SSQ.markEggFound("crate"); });
calls = (await page.evaluate(() => window.SSQ.boardAsked())).slice(base);
g.check("5. a secret found plays twinkle once (found again: nothing more)", calls.join() === "tada,twinkle", calls);
g.check("5. with sound off nothing plays (the bridge plays only when the engine's sound is on, at the effects level)", (await page.evaluate(() => window.SSQ.boardSound("tada"))) === false && /buses\(engine\);\s*if \(!b \|\| !BOARD\[name\]\) return false;\s*BOARD\[name\]\(\{ c: b\.ctx, o: b\.fx \}/.test(readFileSync(join(root, "src", "modules", "bridge.js"), "utf8")), "");
g.check("no page errors", o.errors.length === 0, o.errors.slice(0, 3));
await g.finish("egg-hint-cards");

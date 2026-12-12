/**
 * The Mars letter is out, the vent wall is flyers, and the note goes into the Guardian Box (Brian, 2026-12-05, Snack Quest
 * Chat; branch fix/mars-letter-out):
 *   a  "I asked Mars. Mars said no.", "Maybe Mars was wrong." and "But those cakes..." and the letter's picture are gone
 *   b  on escape night LOOK · wall is a close-up of the board in the locked vent room picture (v2: the HAVE YOU SEEN? flyers, the
 *      crossed-out planets), then, by itself (no words, nothing to tap, 2 to 4 seconds, rule 3), his beard writing the note like a
 *      quill, dipped in an ink pot twice; the picture ends on the written sheet with the pot
 *   c  at the end of the night a wordless picture shows Mops laying the note in the Guardian Box; on pickup morning there is no
 *      note on the pillow: OPEN · box shows the note already inside (a pink corner still showing), then READ · note
 *   d  in the fight, "I looked. For years. Everywhere." follows "Squatch. There are no other Sasquatches."
 *   e  the vent room picture is locked as v2 (Brian 2026-12-05, "B: remove NO letter"): no letter, no string, the game paints
 *      v2, v1 stays unchanged in the folder, and v2 differs from v1 only in the letter's box
 *   node tests/mars-letter-out.mjs
 */
import { join } from "node:path";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const g = await startGame({ port: 9737, name: "mars-letter-out" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true };
const { ESCAPE_LINES } = await import(M("escape-lines.js"));
const { EVENING_LINES } = await import(M("evening-lines.js"));
const CA = await import(M("cutaway.js"));
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l.text]));

// a: the lines and the letter's picture are gone (source, words, cutaway)
{
  const dir = join(root, "src", "modules");
  const all = readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
  const words = ["Mars said no", "Maybe Mars was wrong", "But those cakes", "MARS LOST & FOUND"];
  g.check("a: the Mars letter's lines are in no module (none of the three lines, none of the letter's words)", words.every((w) => !all.includes(w)), words.filter((w) => all.includes(w)));
  g.check("a: no line, chip or button for the letter, and no WRITE · note on the vent desk", ["letter", "mops-asked", "mops-cooks", "mops-wrong", "chip-note", "button-note"].every((id) => !(id in W)), Object.keys(W).filter((k) => /letter|asked|cooks|wrong|note$/.test(k)));
  g.check("a: the letter's close-up picture is gone (no esletter cutaway)", CA.cutawaySteps("esletter").length === 0 && CA.cutawaySteps("eswall").length === 1);
  g.check("a: nothing is left in src/game about it", !readFileSync(join(root, "src", "game", "12-ch1-redesign.js"), "utf8").includes("Mars said no"));
}

// b: the board close-up, then his beard writing the note (behaviour: pixels drawn, text calls counted)
{
  const { page, errors } = await g.open("?beat=escape:wall", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  const o = await page.evaluate(async () => {
    const ss = window.__ss, n = ss.op, S = () => n.ch1Escape;
    const cv = document.querySelector("canvas"), k = cv.width / 960, ctx = cv.getContext("2d");
    const px = (x0, y0, x1, y1) => ctx.getImageData(Math.round(x0 * k), Math.round(y0 * k), Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)).data;
    const near = (d, r, g, b, tol = 10) => { let c = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - r) <= tol && Math.abs(d[i + 1] - g) <= tol && Math.abs(d[i + 2] - b) <= tol) c++; return c; };
    let texts = 0;
    const ft = CanvasRenderingContext2D.prototype.fillText, st = CanvasRenderingContext2D.prototype.strokeText;
    CanvasRenderingContext2D.prototype.fillText = function (...a) { texts++; return ft.apply(this, a); };
    CanvasRenderingContext2D.prototype.strokeText = function (...a) { texts++; return st.apply(this, a); };
    const press = () => { ss.tick(0.05); const a = ss.offerNow(); a && a.f && a.f(); ss.tick(0.05); return a ? a.verb + " · " + a.cap : ""; };
    const out = { press: press(), seen: [], frames: [], wallHeld: 0 };
    // the board: the cutaway's pixels against the locked picture's own crop (the same crop, drawn here)
    const im = new Image(); im.src = "/docs/locked-rooms/vent-room-empty-v2.png"; await im.decode();
    const ref = document.createElement("canvas"); ref.width = 960; ref.height = 640;
    const rc = ref.getContext("2d");
    let wallT = 0, tapped = false;
    for (let i = 0; i < 500; i++) {
      const c = n.cur;
      if (c && c.k === "cutaway") {
        if (!out.seen.length || out.seen[out.seen.length - 1] !== c.id) out.seen.push(c.id);
        if (c.id === "eswall") {
          // The close-up draws the locked picture once it has loaded; until then it draws the old hand-drawn board (escape-art.js wallPanel).
          // The picture is asked for with CORS now (picture-cutout.js roomImage, 2026-12-08), so it is not ready in the same frame, and this loop does
          // not yield by itself: give the page time to load it before the frames are judged.
          ss.drawFrame();
          const drawnNow = window.SSQ.cutaway.last();
          if (!(drawnNow && drawnNow.fromPicture) && (out.loadWaits = (out.loadWaits || 0) + 1) < 100) { await new Promise((r) => setTimeout(r, 50)); continue; }
          const before = texts;
          ss.drawFrame();
          out.wallTexts = Math.max(out.wallTexts || 0, texts - before);
          wallT += 0.05;
          if (!out.board) {
            // the crop the game takes: picture pixels 740,55 520 x 390, 600 tall, centred
            const w = (600 * 520) / 390; rc.fillStyle = "#c3c9d4"; rc.fillRect(0, 0, 960, 640); rc.drawImage(im, 740, 55, 520, 390, (960 - w) / 2, 20, w, 600);
            // compare at the game canvas's own scale: sample the same points
            let diff = 0, cnt = 0;
            for (let y = 40; y < 600; y += 7) for (let x = 150; x < 810; x += 7) {
              const G = ctx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data, R = rc.getImageData(x, y, 1, 1).data;
              diff += Math.abs(G[0] - R[0]) + Math.abs(G[1] - R[1]) + Math.abs(G[2] - R[2]); cnt++;
            }
            out.board = { meanDiff: +(diff / cnt / 3).toFixed(2), flyerRed: near(px(150, 40, 810, 600), 229, 83, 61, 14), texts };
          }
          // nobody taps for 4 seconds of game time: it waits for NEXT
          if (wallT >= 4 && !tapped) { tapped = true; out.wallHeld = wallT; ((n.bt = 1), ss.opTap()); }
        } else if (c.id === "esbeard") {
          const before = texts;
          ss.drawFrame();
          out.beardTexts = (out.beardTexts || 0) + (texts - before);
          const f = {
            white: near(px(300, 0, 820, 330), 244, 245, 248, 6),
            potHole: near(px(850, 400, 930, 476), 244, 245, 248, 6),
            blueSheet: near(px(190, 150, 780, 480), 43, 58, 103, 12),
            pot: near(px(844, 476, 932, 560), 43, 58, 103, 12),
          };
          out.frames.push(f);
          out.auto = c.auto;
          out.texts = texts;
        }
      } else if (c && c.k === "bub") out.bubble = c.b.text;
      ss.tick(0.05);
      if (S().step === "toys" && n.ctrl && !n.cur) break;
    }
    out.after = { step: S().step, ctrl: n.ctrl, cur: !!n.cur };
    return out;
  });
  const F = o.frames, first = F[0], last = F[F.length - 1];
  const dips = F.reduce((c, f, i) => c + (f.potHole > 40 && !(F[i - 1] && F[i - 1].potHole > 40) ? 1 : 0), 0);
  g.check("b: LOOK · wall, the board close-up (waits for NEXT), then by itself his beard writing, then the toy bin is next", o.press === W["button-wall"] && JSON.stringify(o.seen) === JSON.stringify(["eswall", "esbeard"]) && o.after.step === "toys" && o.after.ctrl && !o.bubble, o);
  g.check("b: the close-up is the locked v2 picture's own pixels (the same crop drawn beside it differs by under 3 levels on average), with the flyers' red in it, and it is still there after 4 seconds with nobody tapping", o.board && o.board.meanDiff < 3 && o.board.flyerRed > 200 && o.wallHeld >= 4, o.board);
  g.check("b: the beard picture draws no text at all (wordless), and the board close-up draws only the one NEXT label (its own words are the picture's pixels)", o.beardTexts === 0 && o.wallTexts <= 1, { beard: o.beardTexts, wall: o.wallTexts });
  g.check("b: the beard picture plays by itself for 2 to 4 seconds (rule 3): about 0.05 s a frame, nobody taps it", o.auto >= 2 && o.auto <= 4 && F.length >= 40 && F.length <= 82, { auto: o.auto, frames: F.length });
  g.check("b: it opens with his beard already in (white pixels at the top), a blank sheet (no ink on it) and the ink pot", first && first.white > 500 && first.blueSheet === 0 && first.pot > 500, first);
  g.check("b: the beard reaches the pot's mouth twice (a dip, then a dip again midway) and the ink lines build up on the sheet", dips === 2 && F.some((f) => f.blueSheet > 400) && F[Math.floor(F.length / 2)].blueSheet > first.blueSheet, { dips });
  g.check("b: it ends on the written sheet: the ink lines are all there, the pot is still there, and the beard is gone (a clear last frame)", last && last.blueSheet >= Math.max(...F.map((f) => f.blueSheet)) * 0.98 && last.blueSheet > 800 && last.white === 0 && last.pot > 500, last);
  g.check("b: nothing to tap and no words step in the beard picture", CA.cutawaySteps("esbeard").length === 1 && CA.cutawaySteps("esbeard")[0].auto > 0);
  g.check("b: no page errors", errors.length === 0, errors);
  await page.close();
}

// c1: the end of the night, then pickup morning
{
  const { page, errors } = await g.open("?beat=escape:closet", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  const o = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    const press = () => { ss.tick(0.05); const a = ss.offerNow(); a && a.f && a.f(); ss.tick(0.05); return a ? a.verb + " · " + a.cap : ""; };
    const seen = [], out = { acts: [] };
    const P = window.SSQ.beat("ch1-escape").place;
    n.sq.x = P.HOME.closet.x;
    n.sq.y = P.HOME.closet.y;
    out.acts.push(press()); // OPEN · closet
    out.acts.push(press()); // PUT IN · box
    let boxT = 0;
    for (let i = 0; i < 3000 && n.ch1Step !== "pk-box"; i++) {
      const c = n.cur;
      if (c && c.k === "cutaway") {
        if (!seen.length || seen[seen.length - 1].id !== c.id) seen.push({ id: c.id, auto: c.auto || 0 });
        if (c.id === "esnotebox") { boxT += 0.05; ss.drawFrame(); out.noteBox = { ...window.SSQ.cutaway.last() }; }
        // NEXT on the pictures with words; never on the wordless one
        if (!c.auto) ((n.bt = 1), ss.opTap());
      } else if (c && (c.k === "bub" || c.k === "card")) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    out.seen = seen;
    out.boxSeconds = +boxT.toFixed(2);
    out.end = n.ch1Step;
    return out;
  });
  const ids = o.seen.map((s) => s.id);
  const nb = o.seen.find((s) => s.id === "esnotebox");
  g.check("c: the night ends with the slip in the box, then a wordless picture of Mops laying the note in the Guardian Box, then pickup morning", ids.join() === "esbox,esnotebox" && o.end === "pk-box", { seen: o.seen, end: o.end, acts: o.acts });
  g.check("c: that picture plays by itself 2 to 4 seconds and ends with the note lying in the box, the hoof gone, the pink corner still showing", nb && nb.auto >= 2 && nb.auto <= 4 && o.boxSeconds >= 2 && o.boxSeconds <= 4.1 && o.noteBox && o.noteBox.noteDown && o.noteBox.hoofAway, { nb, boxSeconds: o.boxSeconds, last: o.noteBox });
  g.check("c: no page errors at night's end", errors.length === 0, errors);
  await page.close();
}
{
  const { page, errors } = await g.open("?beat=pickup:box", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  const o = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-pickup"), d = () => B.debug();
    const press = () => { ss.tick(0.05); const a = ss.offerNow(); a && a.f && a.f(); ss.tick(0.05); return a ? a.verb + " · " + a.cap : ""; };
    const out = {};
    for (let i = 0; i < 40; i++) ss.tick(0.1);
    ss.drawFrame();
    out.step0 = d().state.step;
    out.chip0 = n.ch1Chip;
    const sp = ss.spotsNow().find((q) => q && q.r > 0);
    n.sq.x = sp.x;
    n.sq.y = sp.y;
    out.open = press();
    ss.drawFrame();
    out.box = d().drew.box;
    out.step1 = d().state.step;
    out.chipNote = n.ch1Chip;
    out.read = press();
    ss.drawFrame();
    out.note = d().drew.note;
    out.chips = [out.chip0, out.chipNote];
    for (let i = 0; i < 400 && !(d().state.step === "packnote" && n.ctrl && !n.cur); i++) {
      n.cur && ((n.bt = 1), ss.opTap());
      ss.tick(0.1);
    }
    ss.drawFrame();
    out.chips.push(n.ch1Chip);
    out.packMark = !!d().drew.mark;
    return out;
  });
  g.check("c: pickup morning: no note on the pillow; OPEN · box, and the note is already inside (a pink corner still showing); then READ · note, the signed note", o.step0 === "box" && o.open === "OPEN · box" && o.box && o.box.noteInside && o.box.pinkShows && o.step1 === "note" && o.read === "READ · note" && o.note && o.note.signed, o);
  g.check("c: the goal moves forward each step (open the Guardian Box, read the note, put the note back), each outlined", JSON.stringify(o.chips) === JSON.stringify(["Squatch: open the Guardian Box", "Squatch: read the note", "Squatch: put the note back"]) && o.packMark, o.chips);
  g.check("c: no folded note is drawn on the pillow any more (the old way is gone from the code)", !/drawFoldedNote/.test(readFileSync(M("pickup.js"), "utf8") + readFileSync(M("pickup-art.js"), "utf8")) && !/noteAt|note: Object\.freeze/.test(readFileSync(M("pickup-place.js"), "utf8")));
  g.check("c: no page errors on pickup morning", errors.length === 0, errors);
  await page.close();
}

// d: the fight line
{
  const L = Object.fromEntries(EVENING_LINES.map((l) => [l.id, l]));
  const src = readFileSync(M("evening.js"), "utf8");
  const a = src.indexOf('eveningWords("mops-no-others")'), b = src.indexOf('eveningWords("mops-looked")'), c = src.indexOf('eveningWords("sq-guardians")');
  g.check("d: the line is Brian's exact words, approved, with his click as its source", L["mops-looked"] && L["mops-looked"].text === "I looked. For years. Everywhere." && L["mops-looked"].status === "approved" && /Brian 2026-12-05, Snack Quest Chat: picked "I looked\. For years\. Everywhere\." \(why Mops shut down Mars\)/.test(L["mops-looked"].source), L["mops-looked"]);
  g.check("d: in the fight it comes straight after \"Squatch. There are no other Sasquatches.\" and before the Guardians exchange", a > 0 && b > a && c > b && src.slice(a, b).split("e.say(").length === 2, { a, b, c });
  const { page, errors } = await g.open("?beat=evening:40", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  const o = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, said = [];
    const press = () => { ss.tick(0.05); const a = ss.offerNow(); a && a.f && a.f(); ss.tick(0.05); return a ? a.verb + " · " + a.cap : ""; };
    const out = { press: press() };
    let was = null;
    for (let i = 0; i < 3000 && !said.includes("The Guardians are here."); i++) {
      const c = n.cur;
      if (c && c.k === "bub" && c !== was) { was = c; ss.drawFrame(); said.push(c.b.text); }
      if (c && (c.k === "bub" || c.k === "card" || c.k === "cutaway")) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    out.said = said;
    return out;
  });
  const i = o.said.indexOf("Squatch. There are no other Sasquatches.");
  g.check("d: played, the fight reads: no other Sasquatches, then \"I looked. For years. Everywhere.\", then the Guardians", i >= 0 && o.said[i + 1] === "I looked. For years. Everywhere." && o.said[i + 2] === "What about the Guardians?", o);
  g.check("d: no page errors in the fight", errors.length === 0, errors);
  await page.close();
}
// e: the locked vent room picture, v2
{
  const D = join(root, "docs", "locked-rooms"), sha = (f) => createHash("sha256").update(readFileSync(join(D, f))).digest("hex");
  const man = JSON.parse(readFileSync(join(D, "manifest.json"), "utf8")).files, readme = readFileSync(join(D, "README.md"), "utf8");
  g.check("e: v2 is locked (hash in manifest.json, its row in README.md with Brian's words); v1 stays, with its first hash", existsSync(join(D, "vent-room-empty-v2.png")) && man["vent-room-empty-v2.png"] === sha("vent-room-empty-v2.png") && man["vent-room-empty-v1.png"] === sha("vent-room-empty-v1.png") && /vent-room-empty-v2\.png` \| Inside the big vent, v2 \(Brian, 2026-12-05, picked "B: remove NO letter"/.test(readme));
  const place = readFileSync(M("escape-place.js"), "utf8");
  g.check("e: the game paints v2, and no module still names v1 as the picture it loads", /picture: "docs\/locked-rooms\/vent-room-empty-v2\.png"/.test(place) && !readdirSync(join(root, "src", "modules")).some((f) => f.endsWith(".js") && readFileSync(M(f), "utf8").includes("vent-room-empty-v1")));
  const { page } = await g.open("?beat=escape:start", PHONE);
  const d = await page.evaluate(async (a, b) => {
    const ld = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
    const A = await ld(a), B = await ld(b);
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
    for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) { const i = (y * A.width + x) * 4; if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]) { n++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
    // the cork where the letter was: no red or white pixel left in the box
    let odd = 0;
    for (let y = 85; y < 195; y++) for (let x = 1245 - 1; x >= 1140; x--) { const i = (y * B.width + x) * 4, r = B.data[i], gg = B.data[i + 1], bl = B.data[i + 2]; const cork = Math.abs(r - 185) < 4 && Math.abs(gg - 138) < 4 && Math.abs(bl - 84) < 4; const planet = x < 1175 && y > 130; if (!cork && !planet && x < 1236) odd++; }
    return { size: [A.width, A.height, B.width, B.height], n, box: [x0, y0, x1, y1], odd };
  }, "/docs/locked-rooms/vent-room-empty-v1.png", "/docs/locked-rooms/vent-room-empty-v2.png");
  g.check("e: v2 is v1 with only the letter's box changed (1280 x 830; every changed pixel inside x 1130 to 1245, y 85 to 195), and plain cork is all that is left there", d.size.join() === "1280,830,1280,830" && d.n > 1000 && d.box[0] >= 1130 && d.box[2] <= 1245 && d.box[1] >= 85 && d.box[3] <= 195 && d.odd === 0, d);
  await page.close();
}
await g.finish("mars-letter-out");

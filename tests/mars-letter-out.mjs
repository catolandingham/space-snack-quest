/**
 * The Mars letter is out, the vent wall is flyers, and the note goes into the Guardian Box (Brian, 2026-12-05, Snack Quest
 * Chat; branch fix/mars-letter-out):
 *   a  "I asked Mars. Mars said no.", "Maybe Mars was wrong." and "But those cakes..." and the letter's picture are gone
 *   b  on escape night LOOK · wall shows a wall of "HAVE YOU SEEN?" flyers (no other words), then, by itself (no words, nothing
 *      to tap, 2 to 4 seconds, rule 3), only his hoof writing the note; the picture ends on the written sheet
 *   c  at the end of the night a wordless picture shows Mops laying the note in the Guardian Box; on pickup morning there is no
 *      note on the pillow: OPEN · box shows the note already inside (a pink corner still showing), then READ · note
 *   d  in the fight, "I looked. For years. Everywhere." follows "Squatch. There are no other Sasquatches."
 *   node tests/mars-letter-out.mjs
 */
import { join } from "node:path";
import { readFileSync, readdirSync } from "node:fs";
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

// b: the vent wall look, then the hoof writing
{
  const VA = readFileSync(M("escape-vent-art.js"), "utf8");
  var hoofSrc = VA.slice(VA.indexOf("function hoofWriting"), VA.indexOf("/** Beat 49"));
  const { page, errors } = await g.open("?beat=escape:wall", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  const o = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-escape"), S = () => n.ch1Escape;
    const seen = [], out = { first: null, last: null, tappedHoof: false };
    const press = () => { ss.tick(0.05); const a = ss.offerNow(); a && a.f && a.f(); ss.tick(0.05); return a ? a.verb + " · " + a.cap : ""; };
    out.press = press();
    let hoofT = 0;
    for (let i = 0; i < 400; i++) {
      const c = n.cur;
      if (c && c.k === "cutaway") {
        if (!seen.length || seen[seen.length - 1] !== c.id) seen.push(c.id);
        ss.drawFrame();
        const last = window.SSQ.cutaway.last();
        if (c.id === "eswall" && !out.wall) out.wall = { ...last };
        if (c.id === "eshoof") {
          out.auto = c.auto;
          hoofT += 0.05;
          !out.first && (out.first = { ...last });
          out.last = { ...last };
        }
        // a person taps NEXT on the wall; nobody taps the hoof
        if (c.id === "eswall") ((n.bt = 1), ss.opTap());
      } else if (c && c.k === "bub") out.bubble = c.b.text;
      ss.tick(0.05);
      if (S().step === "toys" && n.ctrl && !n.cur) break;
    }
    out.hoofSeconds = +hoofT.toFixed(2);
    out.seen = seen;
    out.after = { step: S().step, ctrl: n.ctrl, cur: !!n.cur };
    return out;
  });
  g.check("b: LOOK · wall, the wall of flyers (waits for NEXT), then by itself the hoof writing, then the toy bin is next", o.press === W["button-wall"] && JSON.stringify(o.seen) === JSON.stringify(["eswall", "eshoof"]) && o.after.step === "toys" && o.after.ctrl && !o.bubble, o);
  g.check("b: the wall shows only the words HAVE YOU SEEN? (many flyers, no answers, no Mars)", o.wall && JSON.stringify(o.wall.words) === JSON.stringify(["HAVE YOU SEEN?"]) && o.wall.flyers >= 10, o.wall);
  g.check("b: the hoof picture plays by itself for 2 to 4 seconds (rule 3) and nobody taps it", o.auto >= 2 && o.auto <= 4 && o.hoofSeconds >= 2 && o.hoofSeconds <= 4.1, { auto: o.auto, played: o.hoofSeconds });
  g.check("b: it opens on a blank sheet with only his hoof and ends on the four written lines with the hoof gone (a clear last frame)", o.first && o.first.linesDone === 0 && o.last && o.last.linesDone === 4 && o.last.hoofAway === true, { first: o.first, last: o.last });
  g.check("b: the hoof picture has no words and nothing to tap", CA.cutawaySteps("eshoof").length === 1 && CA.cutawaySteps("eshoof")[0].auto > 0 && !/esWords/.test(hoofSrc));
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
  g.check("c: the goal moves forward each step (open the Guardian Box, read the note, put the note back: NEEDS BRIAN'S YES for the last chip), each outlined", JSON.stringify(o.chips) === JSON.stringify(["Squatch: open the Guardian Box", "Squatch: read the note", "Squatch: put the note back"]) && o.packMark, o.chips);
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
await g.finish("mars-letter-out");

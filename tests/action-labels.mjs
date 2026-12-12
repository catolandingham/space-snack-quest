/**
 * The ACTION button names the thing in Chapter 2 (task T11), and in Chapters 1, 3 and 4 (task T18).
 * Using the T7 hooks, sweeps Chapter 2 states and checks every action offered has a caption.
 * Then, with touch controls on a desktop window and on a 375 by 812 phone, stands the character
 * at a few actions and checks the big button reads exactly "VERB · caption" in letters at least 16 px.
 * Then sweeps every state in tests/chapter-states.mjs (all four chapters): every action offered has a
 * caption, every "VERB · thing" offered in Chapters 1, 3 and 4 is a row in
 * docs/PHASE-2-LINES-FOR-BRIAN.md, and every such row is offered somewhere (or, for the few the sweep
 * cannot reach, its verb and thing are written together in that chapter's source).
 *   node tests/action-labels.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, readLines, actionOf, root } from "./game-page.mjs";
import { STATES as ALL_STATES, setState } from "./chapter-states.mjs";

const LINES = readLines();
// Named spots: lines-file row -> the state where that action must be offered with exactly those words.
const SPOTS = {
  "11.1": "g1", "11.2": "back", "11.3": "g6 hidden at the lure crate", "11.4": "g6 singing", "11.5": "g6 Mops with coins",
  "11.6": "g4", "11.7": "g4", "11.8": "g4", "11.9": "g2", "11.10": "g4", "11.11": "g4", "11.12": "g4 with coins",
  "11.13": "g4k", "11.14": "wash1 while Gloop looks", "11.15": "wash1", "11.16": "wash1", "11.17": "wash1 holding a dish",
  "11.18": "the greasy pot", "11.19": "g4k with soup", "7.1": "g4k out front",
};

const g = await startGame({ port: 8787, name: "action-labels" });

// States to sweep: [label, steps]. Steps: ["set", ch2 fields], ["reset", phase], ["op", op fields], ["swap", toMops].
const STATES = [
  ...["g1", "back", "g2", "wash1", "g3hide", "g4", "g4k", "wash5", "g6", "g6d"].map((ph) => [ph, [["set", { jar: 30, has: "", done: ph === "wash5" ? 3 : 0, held: -1, greasy: false, fuel: ph === "g6" || ph === "g6d" }], ["reset", ph]]]),
  ["wash1 holding a dish", [["set", { done: 0, held: 1 }], ["reset", "wash1"], ["set", { held: 1 }]]],
  ["wash1 while Gloop looks", [["reset", "wash1"], ["set", { warn: 1 }]]],
  ["g4 with coins", [["set", { jar: 0, has: "coins" }], ["reset", "g4"]]],
  ["g4 with soup", [["set", { jar: 0, has: "soup" }], ["reset", "g4"]]],
  ["g4k with soup", [["set", { has: "soup" }], ["reset", "g4k"]]],
  ["g4k out front", [["set", { has: "soup" }], ["reset", "g4k"], ["op", { room: "diner" }]]],
  ["the greasy pot", [["set", { done: 5, held: 6, greasy: true }], ["reset", "wash5"], ["set", { greasy: true }], ["swap", true]]],
  ["g6d with coins", [["set", { jar: 0, has: "coins" }], ["call", "sceneG6"], ["set", { has: "coins", jar: 0 }]]],
  ["g6 Mops with coins", [["set", { jar: 0, has: "coins" }], ["call", "g6Out"], ["swap", true], ["set", { has: "coins" }]]],
  ["g6 hidden at the lure crate", [["set", { fuel: true }], ["reset", "g6"], ["op", { sqPose: "hidden" }], ["ch", { spot: 61, sing: false }]]],
  ["g6 singing", [["set", { fuel: true }], ["reset", "g6"], ["op", { sqPose: "hidden" }], ["ch", { spot: 61, sing: true }]]],
];

const build = (steps) => {
  const ss = window.__ss;
  const n = ss.op;
  n.q = []; n.cur = null; n.live = []; n.ctrl = true;
  for (const st of steps) {
    if (st[0] === "reset") ss.resetTo(st[1]);
    else if (st[0] === "set") Object.assign(ss.ch2, st[1]);
    else if (st[0] === "op") Object.assign(n, st[1]);
    else if (st[0] === "ch") Object.assign(ss.ch, st[1]);
    else if (st[0] === "swap") ss.swapTo(st[1]);
    else if (st[0] === "call") ss[st[1]]();
  }
  n.q = []; n.cur = null; n.ctrl = true;
  ss.ch2.timer = 99; ss.ch2.peekT = 99;
};

// 1. Every action offered anywhere in these states has a caption.
{
  const { ctx, page, errors } = await g.open("?ch=2");
  const missing = [];
  const offeredIn = {};
  let total = 0;
  for (const [label, steps] of STATES) {
    await page.evaluate(build, steps);
    const found = await page.evaluate(
      () => {
        const ss = window.__ss;
        const n = ss.op;
        const who = ss.ch.mops ? n.mo : n.sq;
        const keep = { x: who.x, y: who.y };
        const out = {};
        const note = () => {
          const a = ss.pickAct();
          if (a) out[a.verb + "|" + (a.cap || "")] = [Math.round(who.x), Math.round(who.y)];
        };
        note();
        const b = ss.walkBounds();
        for (let y = b.y0; y <= b.y1; y += 20)
          for (let x = b.x0; x <= b.x1; x += 20) {
            who.x = x; who.y = y;
            note();
          }
        who.x = keep.x; who.y = keep.y;
        return out;
      },
    );
    offeredIn[label] = Object.keys(found).map((key) => key.replace("|", " \u00b7 "));
    for (const key of Object.keys(found)) {
      total++;
      const [verb, cap] = key.split("|");
      if (!cap) missing.push(`${label}: ${verb}`);
    }
    console.log(`  ${label}: ${Object.keys(found).map((k) => k.replace("|", " · ")).join(", ")}`);
  }
  g.check(`every Chapter 2 action offered has a caption (${total} found)`, missing.length === 0 && total > 20, missing);
  for (const [row, label] of Object.entries(SPOTS)) {
    const want = actionOf(LINES[row] || "");
    g.check(`line ${row} "${want}" is what the game offers in ${label}`, !!want && (offeredIn[label] || []).includes(want), { want, offered: offeredIn[label] });
  }
  g.check("no page errors (sweep)", errors.length === 0, errors);
  await ctx.close();
}

// 2. The big button reads "VERB · caption", at least 16 px, on a desktop window and on a phone.
const BUTTON_CASES = [
  ["g1", "HIDE", "crate"],
  ["g4 with coins", "BUY", "soup 30"],
  ["wash1 holding a dish", "SCRUB", "dish"],
  ["g4k with soup", "LEAVE SOUP", "crate"],
  ["g6 Mops with coins", "GIVE", "coins"],
  ["g4k out front", "BACK", "kitchen"],
];
for (const vp of [
  { name: "desktop", width: 1100, height: 800 },
  { name: "phone 375", width: 375, height: 812, isMobile: true, hasTouch: true },
]) {
  const { ctx, page, errors } = await g.open("?ch=2", vp);
  // Touch controls: phones show them; on a desktop the "Show touch controls" button turns them on.
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) => /touch controls/i.test(x.textContent || x.getAttribute("aria-label") || ""));
    b && b.click();
  });
  await sleep(300);
  for (const [label, verb, cap] of BUTTON_CASES) {
    const steps = STATES.find((s) => s[0] === label)[1];
    await page.evaluate(build, steps);
    const placed = await page.evaluate(
      (verb) => {
        const ss = window.__ss;
        const n = ss.op;
        const who = ss.ch.mops ? n.mo : n.sq;
        const b = ss.walkBounds();
        for (let y = b.y0; y <= b.y1; y += 10)
          for (let x = b.x0; x <= b.x1; x += 10) {
            who.x = x; who.y = y;
            const a = ss.pickAct();
            if (a && a.verb === verb) return true;
          }
        return false;
      },
      verb,
    );
    await sleep(250);
    const btn = await page.evaluate(() => {
      const el = document.querySelector('[role="button"]');
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { text: el.innerText.trim(), aria: el.getAttribute("aria-label"), font: parseFloat(cs.fontSize), w: Math.round(r.width), right: Math.round(r.right), vw: window.innerWidth };
    });
    const want = `${verb} · ${cap}`;
    g.check(`${vp.name}: ${label}: the button reads "${want}"`, placed && !!btn && btn.text === want && btn.aria === want, { placed, btn });
    g.check(`${vp.name}: ${label}: button letters are at least 16 px`, !!btn && btn.font >= 16, btn);
    g.check(`${vp.name}: ${label}: the button fits on the screen`, !!btn && btn.right <= btn.vw, btn);
  }
  g.check(`no page errors (${vp.name})`, errors.length === 0, errors);
  await ctx.close();
}

// 3. All four chapters (task T18).
{
  const ROWS = readLines({ where: true });
  const capRows = Object.entries(ROWS).filter(([k, r]) => k.startsWith("18.") && / \u00b7 /.test(r.words));
  const { ctx, page, errors } = await g.open("?ch=2");
  const offered = { 1: new Set(), 2: new Set(), 3: new Set(), 4: new Set() };
  const missing = [];
  for (const [chapter, label, setup] of ALL_STATES) {
    const found = await page.evaluate(
      (setStateSrc, setup) => {
        (0, eval)("(" + setStateSrc + ")")(setup);
        const ss = window.__ss, n = ss.op;
        const keep = [n.sq.x, n.sq.y, n.mo.x, n.mo.y];
        const out = {};
        const note = () => {
          const a = ss.offerNow();
          if (a) out[a.verb + "|" + (a.cap || "")] = 1;
        };
        note();
        const b = ss.walkBounds();
        for (let y = b.y0; y <= b.y1; y += 20)
          for (let x = b.x0; x <= b.x1; x += 20) {
            n.sq.x = n.mo.x = x;
            n.sq.y = n.mo.y = y;
            note();
          }
        [n.sq.x, n.sq.y, n.mo.x, n.mo.y] = keep;
        return Object.keys(out);
      },
      setState.toString(),
      setup,
    );
    for (const key of found) {
      const [verb, cap] = key.split("|");
      if (!cap) missing.push(`chapter ${chapter} ${label}: ${verb}`);
      else offered[chapter].add(`${verb} \u00b7 ${cap}`);
    }
  }
  g.check("every action offered in all four chapters has a caption", missing.length === 0, missing);
  for (const ch of [1, 3, 4]) {
    const rowsHere = new Set(capRows.filter(([, r]) => r.where.startsWith(`Chapter ${ch},`)).map(([, r]) => r.words));
    const unlisted = [...offered[ch]].filter((w) => !rowsHere.has(w));
    g.check(`chapter ${ch}: every caption offered is a row in the Phase 2 lines file (${offered[ch].size} offered)`, unlisted.length === 0, unlisted);
  }
  // Every caption row is offered in the sweep, or its verb and thing are in one spot definition (one
  // spot({ ... }) or offer({ ... }) object) in that chapter's source.
  const objects = (src) => {
    const out = [];
    for (const m of src.matchAll(/\b(?:spot|offer)\(\{/g)) {
      let i = m.index + m[0].length - 1, depth = 0, q = null;
      for (let j = i; j < src.length; j++) {
        const ch = src[j];
        if (q) {
          if (ch === "\\") j++;
          else if (ch === q) q = null;
        } else if (ch === '"' || ch === "'" || ch === "`") q = ch;
        else if (ch === "{") depth++;
        else if (ch === "}" && --depth === 0) {
          out.push(src.slice(i, j + 1));
          break;
        }
      }
    }
    return out;
  };
  // The verb and the caption as written in one object: verb: "X" (or a ternary naming X), cap: an expression naming the thing.
  const pairs = (obj) => {
    const head = obj.split(/\n\s*f: |, f: /)[0];
    const verb = (head.match(/verb: ([^,\n]+(?: \? "[^"]*" : "[^"]*")?)/) || [])[1] || "";
    const cap = (head.match(/cap: ([^\n]+?),(?:\n| [a-z]+:)/) || [])[1] || "";
    return { verb, cap };
  };
  const SRC = { 1: ["10-ch1.js", "11-ch1-hall.js"], 3: ["25-capture.js"], 4: ["../modules/ch4-game.js"] };
  const sourceOnly = [];
  for (const [row, r] of capRows) {
    const ch = Number(r.where.match(/^Chapter (\d)/)[1]);
    if (offered[ch].has(r.words)) continue;
    // (2026-12-11) Chapter 3's temple (P3) is a piece, pieces/temple.html. Its labels are drawn there, word for word. The sign
    // and the mural are its secrets, found by a double tap with no label (like Chapter 1's), so WIPE · sign and LOOK · mural are not drawn.
    // (2026-12-11) the ramp (P4) is a piece too, pieces/ramp.html; a row for "P3 and P4" is found in either piece.
    // (2026-12-12) "P1 and P4: the barrel": the pad's P1 hide is gone from the engine, the ramp piece still draws HIDE · barrel.
    if (ch === 3 && /^Chapter 3, (P3 and |P1 and )?P4/.test(r.where)) {
      const pieces = ["temple", "ramp"].map((f) => readFileSync(join(root, "pieces", f + ".html"), "utf8")).join("\n");
      g.check(`line ${row} "${r.words}" is drawn by the temple or ramp piece, word for word`, pieces.includes(JSON.stringify(r.words)), r);
      continue;
    }
    if (ch === 3 && /^Chapter 3, P3:/.test(r.where)) {
      const piece = readFileSync(join(root, "pieces", "temple.html"), "utf8");
      const secret = { "WIPE \u00b7 sign": '"sign"', "LOOK \u00b7 mural": '"mural"' }[r.words];
      g.check(secret ? `line ${row} "${r.words}": the temple piece keeps it as a double-tap secret (no label)` : `line ${row} "${r.words}" is drawn by the temple piece, word for word`, secret ? piece.includes(`S.found.push(${secret})`) : piece.includes(JSON.stringify(r.words)), r);
      continue;
    }
    // (2026-12-12) Chapter 4's dock (M1) is a piece, pieces/searchlight.html. Its labels are drawn there, word for word. The
    // LOST+FOUND sock is not in the piece (an open question for Brian in the draft PR), so LIFT · sock is not drawn.
    if (ch === 4 && /^Chapter 4, M1:/.test(r.where)) {
      const piece = readFileSync(join(root, "pieces", "searchlight.html"), "utf8");
      const [v, c] = r.words.split(" \u00b7 ");
      if (r.words === "LIFT \u00b7 sock") { g.check(`line ${row} "${r.words}": the dock piece has no sock (open question)`, !piece.includes('"sock"')); continue; }
      g.check(`line ${row} "${r.words}" is drawn by the dock piece, word for word`, piece.includes(JSON.stringify(r.words)) || piece.includes(`"${v} \u00b7 ${c}"`), r);
      continue;
    }
    // (2026-12-12) Chapter 4's stand (M2) is a piece, pieces/ch4-stand.html; its goal labels are drawn there. The menu is a
    // secret there with no label (an open question for Brian in the draft PR), so FLIP · menu is not drawn.
    if (ch === 4 && /^Chapter 4, M2:/.test(r.where)) {
      const piece = readFileSync(join(root, "pieces", "ch4-stand.html"), "utf8");
      if (r.words === "FLIP \u00b7 menu") { g.check(`line ${row} "${r.words}": the stand piece's menu is a secret with no label (open question)`, !piece.includes("FLIP")); continue; }
      g.check(`line ${row} "${r.words}" is drawn by the stand piece, word for word`, piece.includes(JSON.stringify(r.words)) || piece.includes(r.words.replace(" \u00b7 ", " · ")), r);
      continue;
    }
    // (2026-12-12) Chapter 4's van (M3) and house (M4) are pieces, pieces/ch4-slip.html and pieces/ch4-house.html; their
    // goal labels are drawn there. The air freshener and the photo are secrets there with no label (as the stand's menu).
    if (ch === 4 && /^Chapter 4, M[34]:/.test(r.where)) {
      const piece = ["ch4-slip.html", "ch4-house.html"].map((f) => readFileSync(join(root, "pieces", f), "utf8")).join("");
      if (r.words === "FLIP \u00b7 air freshener" || r.words === "LOOK \u00b7 photo") { g.check(`line ${row} "${r.words}": a secret in the van or house piece with no label (open question)`, !piece.includes(r.words.replace(" \u00b7 ", " · "))); continue; }
      g.check(`line ${row} "${r.words}" is drawn by the van or house piece, word for word`, piece.includes(r.words.replace(" \u00b7 ", " · ")), r);
      continue;
    }
    // (2026-12-12) Chapter 4's port (M5) is a piece, pieces/reunion.html. It has no action labels: the walk is a tap on Mops
    // (a yellow band) and the dance's glowing spot needs no word. The old SING, STOP and DANCE labels are not drawn (an
    // open question for Brian in the draft PR, with the port bot's exchange).
    if (ch === 4 && /M5/.test(r.where)) {
      const piece = readFileSync(join(root, "pieces", "reunion.html"), "utf8");
      g.check(`line ${row} "${r.words}": the port piece draws no action label (open question)`, !piece.includes(r.words.replace(" \u00b7 ", " · ")), r);
      continue;
    }
    const [verb, cap] = r.words.split(" \u00b7 ");
    let src = SRC[ch].map((f) => readFileSync(join(root, "src", "game", f), "utf8")).join("");
    // (2026-12-12) Chapter 3's code is the end of 25-capture.js; look only there, not in Chapter 2's half.
    if (ch === 3) src = src.slice(src.indexOf("// Chapter 3, Phobos (scenes P0 to P4)"));
    const near = objects(src).some((o) => {
      const p = pairs(o);
      return p.verb.includes(`"${verb}"`) && p.cap.includes(`"${cap}"`);
    });
    sourceOnly.push(`${row} ${r.words}`);
    g.check(`line ${row} "${r.words}" is in the game (not reached by the sweep; found in ${SRC[ch].join(" or ")})`, near, r);
  }
  console.log(`  caption rows checked only in the source: ${sourceOnly.length ? sourceOnly.join(", ") : "none"}`);
  g.check("no page errors (all chapters)", errors.length === 0, errors);
  await ctx.close();
}

await g.finish("action-labels");

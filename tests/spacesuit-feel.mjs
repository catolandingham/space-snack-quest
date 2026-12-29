/**
 * Temple Run feel test.
 *   SSQ_PORT_OFFSET=7200 node tests/spacesuit-feel.mjs
 *   FEEL_QUICK=1 skips the real-time screenshots.
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

const port = 8976 + PORT_OFFSET;
// pictures go to SSQ_SHOTS, or tests/out (the Cursor machine used /opt/cursor/artifacts)
const shots = process.env.SSQ_SHOTS || join(root, "tests", "out", "spacesuit");
mkdirSync(shots, { recursive: true });
const quick = process.env.FEEL_QUICK === "1";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

function startServer() {
  const server = http.createServer((req, res) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname); } catch { res.writeHead(400); res.end(); return; }
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    const ext = file.slice(file.lastIndexOf("."));
    res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

const CAREFUL = `function (s) {
  if (s.phase !== "play") return {};
  var duck = false, jump = false, left = false, right = false;
  var a = s.act;
  if (!window.__pulse) window.__pulse = 0;
  window.__pulse = (window.__pulse + 1) % 16;
  if (a) {
    if (a.kind === "turn") {
      if (window.__pulse === 1 && a.ahead < 130) { if (a.lane < 0) left = true; else right = true; }
    } else if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") duck = true;
    else if (a.kind === "drop" || a.kind === "block") {
      if (window.__pulse === 1) {
        if (s.lane < a.lane) right = true;
        else if (s.lane > a.lane) left = true;
      }
    } else jump = !(s.perch > 0) || window.__pulse % 4 < 2;
  }
  return { jump: jump, duck: duck, left: left, right: right };
}`;

function masherSource(seed) {
  return `function (s) {
    if (s.phase !== "play") return {};
    if (!window.__rng) {
      var seed = ${seed >>> 0};
      window.__rng = function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    return { jump: window.__rng() < 0.05, duck: window.__rng() < 0.05, left: window.__rng() < 0.01, right: window.__rng() < 0.01 };
  }`;
}

const src = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");
const { FEEL_COURSE, FEEL_FOREVER, starBlockedSpan } = await import("../src/modules/spacesuit-feel.js");
const { INTRO_BEATS, INTRO_LEN } = await import("../src/modules/spacesuit-intro.js");
const pageSrc = readFileSync(join(root, "side-games/spacesuit-parkour-feel.html"), "utf8");
const oldPage = readFileSync(join(root, "side-games/spacesuit-parkour.html"), "utf8");
check("the feel page is its own page", pageSrc.includes("startSpacesuitFeel") && pageSrc.includes("Spacesuit Parkour Feel"));
check("the older parkour page is unchanged in what it starts", oldPage.includes("startSpacesuitParkour") && !oldPage.includes("startSpacesuitFeel"));
check("the cards use the approved words", src.includes('"JUMP"') && src.includes('"DUCK"') && src.includes('"GIVE UP"') && src.includes('next: "BACK TO PARTY",') && src.includes('again: "RUN AGAIN",') && !src.includes('"PLAY AGAIN"') && !src.includes('"NEXT"') && src.includes('"Made it out!"') && src.includes('"The octopus got your hat!"'));
check("the exit door is the only yellow", src.split('"#ffd43b"').length - 1 === 1 && !src.includes('"#ffcf33"') && src.includes('"#e7f2fb"') && src.includes('"#8fdcff"'));
check("bests are saved on the device", src.includes('"ssq_parkour_best_time"') && src.includes('"ssq_parkour_best_stars"'));
{
  // The party outfit (party-outfit-save.js): the dress-up keeps it, this page only reads it.
  const { readPartyOutfit, PARTY_DEFAULT_OUTFIT } = await import("../src/modules/party-outfit-save.js");
  const partySrc = readFileSync(join(root, "src/modules/party.js"), "utf8");
  const store = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
  const mine = { head: "bow", face: "stache", body: "shirt", legs: "pants" };
  const def = JSON.stringify(PARTY_DEFAULT_OUTFIT);
  check("the party's default outfit is the top hat, the shades, the party shirt and the swim flippers, and (source guard) the party uses the same one", def === JSON.stringify({ head: "tophat", face: "shades", body: "shirt", legs: "flippers" }) && partySrc.includes("export const JUMP_OUTFIT = PARTY_DEFAULT_OUTFIT;"));
  check("source guard: GO · party keeps the chosen outfit with the game's own key (tests/party-scenes.mjs checks it lands)", partySrc.includes("keepPartyOutfit(e.ssqKey(PARTY_OUTFIT_SAVE), p.outfit)"));
  check("with nothing saved the page uses the party's default outfit", JSON.stringify(readPartyOutfit(store({}))) === def);
  check("a saved outfit is read on the live site's key and on a preview site's key", JSON.stringify(readPartyOutfit(store({ "ssq-party-outfit": JSON.stringify(mine) }))) === JSON.stringify(mine) && JSON.stringify(readPartyOutfit(store({ "ssq-day2-party-outfit": JSON.stringify(mine) }))) === JSON.stringify(mine));
  check("a broken outfit (bad JSON, a piece that is not in the closet, or nothing on) falls back to the default", [ "{", JSON.stringify({ ...mine, legs: "tutu" }), JSON.stringify({ head: [5] }), JSON.stringify({}), JSON.stringify({ head: [], face: [], body: [], legs: [] }) ].every((raw) => JSON.stringify(readPartyOutfit(store({ "ssq-party-outfit": raw }))) === def));
  const layered = { head: ["tophat", "beanie"], face: [], body: ["cape"], legs: ["boxers"], order: ["boxers", "cape", "tophat", "beanie"] };
  check("the closet's layered outfit (stacks, empty spots, its order) is read as it was kept", JSON.stringify(readPartyOutfit(store({ "ssq-party-outfit": JSON.stringify(layered) }))) === JSON.stringify(layered));
  check("source guard: this page never writes the outfit", !src.includes("keepPartyOutfit") && !readFileSync(join(root, "src/modules/spacesuit-intro.js"), "utf8").includes("keepPartyOutfit"));
  {
    // Brian, Dec 7 2026: a big star is always up high, so it takes a jump, and only where that jump is fair.
    const { BIG_H, JUMP_H, bigStarFits, SPEED_FAST, CORNERS, PIECES } = FEEL_COURSE;
    const reach = (h) => Math.abs(h - BIG_H) < 22; // (the pickup rule: within 22 of his height)
    check("a big star floats where only a jump reaches it: not running or ducking (height 0), not standing on a hop row, but at the top of a jump", !reach(0) && !reach(FEEL_FOREVER.STEP_TOP) && reach(JUMP_H) && src.includes("Math.abs(h - star.h) < 22"), { BIG_H, JUMP_H, STEP_TOP: FEEL_FOREVER.STEP_TOP });
    const courseBig = FEEL_COURSE.STARS.filter((st) => (st.n || 1) > 1);
    const fair = (st, pieces, corners, v) => st.h === BIG_H && bigStarFits(pieces, corners, st, v) && !corners.some((c) => st.s > c.s - 1.7 * v && st.s < c.s + 150) && !pieces.some((p) => ["high", "duct", "swing"].includes(p.kind) && Math.abs(p.s - st.s) < v * 0.4);
    check("on the regular course both big stars are up high, each where the jump is fair (no bar or duct over it or just ahead, no corner's swipe window)", courseBig.length === 2 && courseBig.every((st) => fair(st, PIECES, CORNERS, SPEED_FAST * 1.2)), courseBig);
    const fBig = [12345, 777, 42].map((seed) => {
      const fc = FEEL_FOREVER.foreverCourse(seed);
      FEEL_FOREVER.growForever(fc, 120000);
      const big = fc.stars.filter((st) => (st.n || 1) > 1);
      const bad = big.filter((st) => !fair(st, fc.pieces, fc.corners, FEEL_FOREVER.foreverSpeed(st.s)) || fc.pieces.some((p) => p.group && Math.abs(p.s - st.s) < FEEL_FOREVER.foreverSpeed(st.s)));
      return { seed, n: big.length, low: fc.stars.filter((st) => (st.n || 1) === 1 && st.h >= BIG_H).length, bad };
    });
    check("in FOREVER every big star is up high too, never in a pattern (the rapid run, the long slide, the hop chain), never under a bar or in a corner's swipe window", fBig.every((r) => r.n >= 2 && r.bad.length === 0 && r.low === 0), fBig);
  }
  {
    const fs = FEEL_FOREVER.foreverScore;
    const cases = [
      [[60, 0], 60], [[60, 3], 60], [[60, 4], 61], [[60, 7], 61], [[60, 8], 62],
      [[60, 5], 61], [[60, 5 + 3], 62], [[100.4, 41], 110], [[100.6, 40], 111], [[0, 0], 0],
    ].map(([[t, s], want]) => ({ t, s, want, got: fs(t, s) }));
    check("FOREVER's score is the time he lasted plus a second for every 4 stars: 4 stars add 1 s, 3 add nothing, a big star (5) adds 1 s, a big star and 3 small (8) add 2 s, whole seconds", cases.every((c) => c.got.total === c.want && c.got.total === c.got.run + c.got.bonus), cases);
    const ta = FEEL_FOREVER.tallyAt;
    const steps = [0, 0.3, 0.7, 1.2, 2, 3, 30].map((t) => ({ t, ...ta(t, 40) }));
    check("the FOREVER card's tally plays once and stays: the run time first, then the stars count up into it, then the total, and it never goes back", !steps[0].started && steps[2].started && steps[2].counted > 0 && steps[2].counted < 40 && steps.slice(1).every((x, i) => x.counted >= steps[i].counted) && !steps[3].showTotal && steps[5].showTotal && steps[6].counted === 40 && steps[6].showTotal, steps);
  }
  check("the FOREVER end card has its own title, Brian's \"What a run!\", and the lose card keeps its words", src.includes('foreverOver: "What a run!",') && src.includes('if (card === "forever") return WORDS.foreverOver;') && src.includes('lose: "The octopus got your hat!",'));
}

{
  const { PIECES, STARS, CORNERS, PIPE_TOP } = FEEL_COURSE;
  const inside = STARS.filter((st) => PIECES.some((p) => {
    if (st.h > PIPE_TOP + 20) return false;
    if (p.kind === "low" || p.kind === "crate" || p.kind === "gap") return Math.abs(st.s - p.s) < 45;
    if (p.kind === "drop") return st.lane !== p.lane && st.s > p.s - 25 && st.s < p.s + 45;
    if (p.kind === "block") return st.lane >= p.lane && st.lane < p.lane + (p.span || 1) && Math.abs(st.s - p.s) < 40;
    return false;
  }));
  check("no star sits inside an obstacle or over a hole", inside.length === 0, inside);
  const crowded = PIECES.filter((p) => CORNERS.some((c) => p.s + 50 > c.s - 300 && p.s - 30 < c.s + 350));
  check("nothing sits within 300 before or 350 after a corner, so nothing pops round it", crowded.length === 0, crowded.map((p) => p.id));
  const { TURN_WINDOW, SPEED_FAST } = FEEL_COURSE;
  check("the corner swipe window is 1.6 to 1.8 seconds at full speed", TURN_WINDOW / SPEED_FAST >= 1.6 && TURN_WINDOW / SPEED_FAST <= 1.8, { seconds: TURN_WINDOW / SPEED_FAST });
  const dodges = PIECES.filter((p) => p.kind === "drop" || p.kind === "block").filter((p) => CORNERS.some((c) => p.s + (p.kind === "drop" ? 140 : 60) > c.s - TURN_WINDOW && p.s < c.s));
  check("no lane dodge is needed inside a corner's swipe window, so a dodge is never taken as a turn", dodges.length === 0, dodges.map((p) => p.id));
  check("four corners, the first a gentle left after a long straight", CORNERS.length === 4 && CORNERS[0].s > 2500 && CORNERS[0].dir === -1, CORNERS);
  // Round 5: a star is never drawn on, in, or coming out of an obstacle, hole or bar, measured on screen at 360 px
  // through 1440 px with a 3 px gap, at every distance it is in view.
  const blocked = [];
  for (const st of STARS) {
    for (const p of PIECES) {
      if (Math.abs(st.s - p.s) > 920) continue;
      const span = starBlockedSpan(p, st.lane, st.h, (st.n || 1) > 1);
      if (span && st.s - p.s >= span[0] && st.s - p.s <= span[1]) blocked.push({ star: st.s, lane: st.lane, piece: p.id, d: st.s - p.s });
    }
  }
  check("no star ever overlaps an obstacle, a hole, a bar or a boost arrow on screen, at any distance, from a 360 px phone to a 1440 px screen", blocked.length === 0, blocked);
  // Round 5: the lane carries through a turn, so the stars just before a corner and just after it share a lane:
  // where the turn puts him is where the next stars are.
  const landings = CORNERS.map((c) => {
    const before = STARS.filter((st) => st.s < c.s && st.s > c.s - 700).slice(-3);
    const after = STARS.filter((st) => st.s > c.s && st.s < c.s + 900).slice(0, 3);
    const lanes = new Set(before.concat(after).map((st) => st.lane));
    return { id: c.id, before: before.length, after: after.length, lanes: [...lanes], firstAfter: after[0] && after[0].s - c.s };
  });
  check("before and after every corner there are 3 stars in one lane, so the lane he turns in is the lane the stars are in", landings.every((l) => l.before === 3 && l.after === 3 && l.lanes.length === 1 && l.firstAfter <= 320), landings);
  // Elliott, Dec 7 2026: the blue bend is drawn in a lane; that lane is where the stars right after the turn are.
  const cueMiss = CORNERS.map((c) => ({ id: c.id, line: FEEL_COURSE.cornerCueLane(PIECES, c), stars: STARS.filter((st) => st.s > c.s && st.s < c.s + 900).slice(0, 3).map((st) => st.lane) })).filter((x) => x.stars.length < 3 || x.stars.some((l) => l !== x.line));
  check("at every corner the blue bend is drawn in the lane of the 3 stars right after the turn", cueMiss.length === 0, cueMiss);
  // Brian, Dec 7 2026: the hatch never sits on an obstacle; the last one is well before it, with clear track between.
  const lastPiece = PIECES.filter((p) => p.kind !== "boost").slice(-1)[0];
  check("the last obstacle is a low pipe at least 600 steps (3 seconds) before the hatch", lastPiece.kind === "low" && FEEL_COURSE.HATCH_S - lastPiece.s >= 600, { last: lastPiece.id, room: FEEL_COURSE.HATCH_S - lastPiece.s });
  // Elliott, Dec 7 2026: about 15 to 20 seconds more course at the same speed.
  const extra = (FEEL_COURSE.LENGTH - 10826) / FEEL_COURSE.SPEED_FAST;
  check("the course is 15 to 20 seconds longer than round 6's, with 4 corners", extra >= 15 && extra <= 20 && CORNERS.length === 4, { extra: +extra.toFixed(1), corners: CORNERS.length });
  {
    // FOREVER grows its course as he runs: check a long stretch of it the same way.
    const fc = FEEL_FOREVER.foreverCourse(12345);
    FEEL_FOREVER.growForever(fc, 60000);
    const fBlocked = [];
    for (const st of fc.stars) {
      for (const p of fc.pieces) {
        if (Math.abs(st.s - p.s) > 920) continue;
        const span = starBlockedSpan(p, st.lane, st.h, (st.n || 1) > 1);
        if (span && st.s - p.s >= span[0] && st.s - p.s <= span[1]) fBlocked.push({ star: st.s, piece: p.id });
      }
    }
    const fLand = fc.corners.filter((c) => c.s < 55000).map((c) => {
      const before = fc.stars.filter((st) => st.s < c.s && st.s > c.s - 700).slice(-3);
      const after = fc.stars.filter((st) => st.s > c.s && st.s < c.s + 900).slice(0, 3);
      return new Set(before.concat(after).map((st) => st.lane)).size === 1 && before.length === 3 && after.length === 3;
    });
    const sp = [3000, 10000, 20000, 40000].map((s) => FEEL_FOREVER.foreverSpeed(s));
    // (two seeds: the patterns take turns from the single pieces, so one seed's first minute can miss a kind)
    const fc2 = FEEL_FOREVER.foreverCourse(777);
    FEEL_FOREVER.growForever(fc2, 120000);
    const kinds = new Set(fc.pieces.concat(fc2.pieces).filter((p) => p.kind !== "boost").map((p) => p.kind));
    // Seconds between obstacles near the start and after a long run.
    const every = (a, b) => { const ps = fc.pieces.filter((p) => p.kind !== "boost" && p.s >= a && p.s < b); return ps.slice(1).reduce((n, p, i) => n + (p.s - ps[i].s) / FEEL_FOREVER.foreverSpeed(p.s), 0) / Math.max(1, ps.length - 1); };
    const early = +every(0, 12000).toFixed(2);
    const late = +every(45000, 60000).toFixed(2);
    check("FOREVER keeps going with corners and every kind of obstacle, and no star overlaps one", fc.corners.length >= 12 && kinds.size >= 8 && fBlocked.length === 0, { corners: fc.corners.length, kinds: [...kinds], fBlocked: fBlocked.slice(0, 5) });
    check("FOREVER speeds up and packs obstacles closer as it goes", sp[0] < sp[1] && sp[1] < sp[2] && sp[2] < sp[3] && late < early, { sp, early, late });
    // Brian, Dec 6 2026: harder over time with no top, so a high score has a limit.
    const ramp = { at27: +FEEL_FOREVER.foreverSecondsAt(5000).toFixed(1), v27: FEEL_FOREVER.foreverSpeed(5000), v4min: Math.round(FEEL_FOREVER.foreverSpeed(100000)), t4min: Math.round(FEEL_FOREVER.foreverSecondsAt(100000)) };
    check("FOREVER runs at the course's own gentle speed for its first 27 seconds, then climbs with no top", ramp.at27 > 25 && ramp.at27 < 30 && ramp.v27 === 196 && ramp.v4min > 900 && ramp.t4min < 250, ramp);
    const lc = FEEL_FOREVER.foreverCourse(777);
    FEEL_FOREVER.growForever(lc, 120000);
    // The crates of one hop row and the ducts of one long slide are one thing to clear, not a pair.
    const onePiece = (a, b) => a.group && a.group === b.group && ((a.slide && b.slide) || (a.hop && b.hop && a.row === b.row));
    const obstacles = lc.pieces.filter((p) => p.kind !== "boost");
    const pairs = obstacles.slice(1).map((p, i) => ({ a: obstacles[i], b: p })).filter(({ a, b }) => !onePiece(a, b) && !lc.corners.some((c) => c.s > a.s && c.s < b.s)).map(({ a, b }) => {
      const t = FEEL_FOREVER.foreverSecondsAt(a.s);
      return { t: Math.round(t), pair: a.kind + ">" + b.kind, sec: (b.s - a.s) / FEEL_FOREVER.foreverSpeed(a.s), need: FEEL_FOREVER.foreverFairSeconds(a.kind, b.kind, 0), hopGap: !!(a.hop && b.hop && a.group === b.group) };
    });
    const unfair = pairs.filter((x) => x.t < 100 && x.sec < x.need - 0.02 && !x.hopGap);
    check("for its first 100 seconds FOREVER never puts two obstacles closer than a player needs to land, fall or slide", unfair.length === 0 && pairs.filter((x) => x.t < 100).length > 12, unfair.slice(0, 5));
    const unclearable = pairs.filter((x) => x.t > 220 && x.sec < x.need * 0.6);
    check("past about 3.7 minutes FOREVER brings pairs too close for anyone, so no run lasts for ever", unclearable.length > 3, { n: unclearable.length, first: unclearable[0] });
    // Brian, Dec 7 2026: three new FOREVER patterns, after the gentle start, each clearable where it first comes.
    const groups = {};
    for (const p of lc.pieces) if (p.group) (groups[p.group] = groups[p.group] || []).push(p);
    const pats = Object.values(groups).map((g) => ({ kind: g[0].hop ? "hop" : g[0].slide ? "slide" : "rapid", t: FEEL_FOREVER.foreverSecondsAt(g[0].s), g }));
    const firstOf = (k) => pats.find((x) => x.kind === k);
    const fr = firstOf("rapid"), fs = firstOf("slide"), fh = firstOf("hop");
    const v = (s) => FEEL_FOREVER.foreverSpeed(s);
    const rapidOk = fr && fr.g.map((p) => p.kind).join() === "low,high,low,high" && fr.g.slice(1).every((p, i) => (p.s - fr.g[i].s) / v(fr.g[i].s) >= FEEL_FOREVER.foreverFairSeconds(fr.g[i].kind, p.kind, 0));
    const slideSec = fs && (fs.g[fs.g.length - 1].s - fs.g[0].s) / v(fs.g[0].s);
    const rows = fh && [0, 1, 2].map((r) => fh.g.filter((p) => p.row === r || (r === 0 && p.row == null)));
    const rowSec = rows && rows.map((r) => (r[r.length - 1].s - r[0].s + 32) / v(r[0].s));
    const gapSec = rows && rows.slice(1).map((r, i) => (r[0].s - rows[i][rows[i].length - 1].s - 32) / v(r[0].s));
    check("FOREVER mixes in the three new patterns after its gentle first 27 seconds: rapid jump-duck, a long slide and a hop chain", fr && fs && fh && Math.min(fr.t, fs.t, fh.t) > 27 && fr.t < fs.t && fs.t < fh.t && pats.length >= 6, pats.map((x) => x.kind + "@" + Math.round(x.t)));
    check("the rapid pattern is a low pipe, a bar, a low pipe and a bar, each as far apart as a jump or duck needs", rapidOk, fr && fr.g.map((p) => p.kind + "@" + p.s));
    check("the long slide is one run of ducts over a second long", slideSec >= 1.1, { slideSec });
    check("the hop chain is three crate rows, each long enough to land on (0.45 s or more) with short gaps a jump from one row clears (0.1 to 0.4 s)", rowSec && rowSec.every((x) => x >= 0.45) && gapSec.every((x) => x >= 0.1 && x <= 0.4), { rowSec, gapSec });
    const warnAt3 = FEEL_FOREVER.SEE / FEEL_FOREVER.foreverSpeed(55000);
    check("FOREVER still shows an obstacle over a second before he reaches it 2.7 minutes in", warnAt3 > 1, { at: Math.round(FEEL_FOREVER.foreverSecondsAt(55000)), warn: +warnAt3.toFixed(2) });
    // A jump or duck may sit inside a corner's 1.7 second swipe window; a dodge (a swipe) never does, and nothing
    // sits in the last 0.6 seconds (at least 300 steps) before the turn.
    const tight = fc.corners.flatMap((c) => {
      const before = fc.pieces.filter((q) => q.kind !== "boost" && q.s < c.s);
      const last = before[before.length - 1];
      const near = last && c.s - last.s < Math.max(300, c.win * 0.35) ? [{ id: c.id, piece: last.id, room: c.s - last.s }] : [];
      return near.concat(before.filter((q) => (q.kind === "drop" || q.kind === "block") && c.s - q.s < c.win).map((q) => ({ id: c.id, dodge: q.id, room: c.s - q.s, win: c.win })));
    });
    check("in FOREVER no dodge sits inside a corner's swipe window, and nothing in the last stretch before the turn", tight.length === 0, tight.slice(0, 5));
    const regular = FEEL_COURSE.CORNERS.map((c) => { const p = FEEL_COURSE.PIECES.filter((q) => q.kind !== "boost" && q.s < c.s).pop(); return c.s - p.s; });
    check("on the regular course nothing sits in the 300 steps before a corner", regular.every((d) => d >= 300), regular);
    check("in FOREVER too, the stars before and after each corner share one lane", fLand.length > 8 && fLand.every(Boolean), { n: fLand.length, bad: fLand.filter((x) => !x).length });
    const fCue = fc.corners.filter((c) => c.s < 55000).filter((c) => fc.stars.filter((st) => st.s > c.s && st.s < c.s + 900).slice(0, 3).some((st) => st.lane !== FEEL_COURSE.cornerCueLane(fc.pieces, c)));
    check("in FOREVER too, every corner's blue bend is drawn in the lane of the stars after the turn", fCue.length === 0, fCue.map((c) => c.id));
  }
  check("small stars sit on the deck, and only big stars are up in the air, at jump height", STARS.every((st) => ((st.n || 1) > 1 ? st.h === FEEL_COURSE.BIG_H : st.h <= PIPE_TOP + 4)), [...new Set(STARS.map((st) => (st.n || 1) + "@" + st.h))]);
}

const server = await startServer();
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

async function open(width, height) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitFeel);
  return { ctx, page, errors };
}

function bootSource(extra) {
  return `window.__result = null; window.__rng = null;
    window.__boot = (window.__boot || 0) + 1;
    var bootId = window.__boot;
    window.__state = null; window.__cueLanes = {}; window.__endViews = 0; window.__endOverlap = null; window.__washerGap = Infinity; window.__guestPx = 0; window.__offSum = 0; window.__offN = 0; window.__gapMin = null; window.__intros = []; window.__trips = []; window.__hitLog = []; window.__lastChase = null; window.__perchSeen = false;
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
      speed: ${extra.speed || 1},
      ${extra.drive ? "drive: (" + extra.drive + ")," : ""}
      ${extra.intro ? "intro: true," : ""}
      ${extra.measure ? "measure: true," : ""}
      ${extra.from ? "from: " + extra.from + "," : ""}
      ${extra.forever ? "forever: true," : ""}
      ${extra.seed ? "seed: " + extra.seed + "," : ""}
      ${extra.octoMiss != null ? "octoMiss: " + extra.octoMiss + "," : ""}
      onTick: function (s) { s.boot = bootId; var hl = window.__hitLog; if (s.hits && s.hits.length > hl.length) hl.push({ t: s.seconds, before: window.__lastChase, after: s.chase }); hl.forEach(function (k) { if (k.at05 == null && s.seconds >= k.t + 0.5) k.at05 = s.chase; if (k.at1 == null && s.seconds >= k.t + 1) k.at1 = s.chase; }); var tr = window.__trips; if (s.knocks > tr.length) tr.push({ t: s.seconds, before: window.__lastChase, after: s.chase, x: Math.round(s.x) }); tr.forEach(function (k) { if (k.at15 == null && s.seconds >= k.t + 1.5) k.at15 = s.chase; if (k.at5 == null && s.seconds >= k.t + 5) k.at5 = s.chase; }); window.__lastChase = s.chase; if (s.turnCue === "open" && s.cueLane != null) window.__cueLanes[s.turned] = s.cueLane; if (s.endView) { window.__endViews += 1; var ov = s.endView.piece.some(function (b) { var d = s.endView.door; return b[0] < d[2] && d[0] < b[2] && b[1] < d[3] && d[1] < b[3]; }); if (ov && !window.__endOverlap) window.__endOverlap = { x: s.x, view: s.endView }; } if (s.phase === "play" && s.hat > 0.02 && s.hat < 1) window.__hatPopped = true; if (s.octoClear === false && (s.phase === "play" || s.phase === "grab")) window.__octoTouched = true; if (s.washerOnDome === false) window.__washerOff = true; if (s.perch > 0) window.__perchSeen = true; if (s.windowView === "hall") window.__hallSeen = Math.max(window.__hallSeen || 0, s.hallGuests); if (s.intro && window.__intros[window.__intros.length - 1] !== s.intro) window.__intros.push(s.intro); if (s.starGap && (!window.__gapMin || s.starGap.gap < window.__gapMin.gap)) window.__gapMin = { gap: +s.starGap.gap.toFixed(1), pair: s.starGap.pair, x: Math.round(s.x) }; if (s.washer) { window.__offSum += s.washer.offLeft; window.__offN += 1; window.__washerGap = Math.min(window.__washerGap, s.washer.gap); if (s.washer.guestsOn) window.__guestPx = Math.max(window.__guestPx, s.washer.guestPx); } window.__state = s; },
      onEnd: function (r) { window.__result = r; }
    });
    window.__bootId = bootId;`;
}

async function boot(page, extra) {
  await page.evaluate((code) => { if (window.__game) window.__game.stop(); (0, eval)(code); }, bootSource(extra || {}));
  await page.waitForFunction(() => window.__state && window.__state.boot === window.__bootId && window.__state.phase, { timeout: 8000 });
}

async function runDrive(page, drive, speed, more) {
  await boot(page, Object.assign({ drive, speed }, more || {}));
  const bootId = await page.evaluate(() => window.__bootId);
  await page.waitForFunction((id) => window.__state && window.__state.boot === id && (window.__state.phase === "win" || window.__state.phase === "lose"), { timeout: 25000 }, bootId);
  return page.evaluate(() => ({ phase: window.__state.phase, seconds: window.__state.seconds, hits: window.__state.hits, stars: window.__state.stars }));
}

async function click(page, keyX, keyY) {
  const pt = await page.evaluate((x, y) => ({ x: window.__state.targets[x], y: window.__state.targets[y] }), keyX, keyY);
  await page.mouse.click(pt.x, pt.y);
}

{
  const { ctx, page, errors } = await open(1100, 800);
  // Every obstacle runs the octopus into it here (octoMiss 1), so each one is a trip to measure.
  const clean = await runDrive(page, CAREFUL, 36, { octoMiss: 1 });
  check("a careful run wins in 65 to 80 seconds and is not caught", clean.phase === "win" && clean.seconds > 65 && clean.seconds < 80 && clean.hits.length === 0, clean);
  const cueLanes = await page.evaluate(() => window.__cueLanes);
  const cueRun = FEEL_COURSE.CORNERS.map((c, i) => ({ id: c.id, drawn: cueLanes[i], stars: FEEL_COURSE.STARS.find((st) => st.s > c.s).lane }));
  check("in play, each corner's blue bend is drawn in the lane of the stars after it", cueRun.every((x) => x.drawn === x.stars), cueRun);
  check("no page errors on a clean run", errors.length === 0, errors);
  const washerOffDesk = await page.evaluate(() => !!window.__washerOff);
  const hallSeen = await page.evaluate(() => window.__hallSeen || 0);
  check("the party shows through the window Bob washes: the locked hall picture with the approved guests dancing in it", hallSeen >= 4, { hallSeen });
  check("the window washer is Bob from the approved janitors, and the party inside uses the locked hall and the approved guests and lights", src.includes('drawAlienWorker(ctx, "bob"') && src.includes("src: INTRO_HALL_PICTURE") && src.includes("createGuestArt({ crossOrigin })") && src.includes("drawPartyLights(ctx") && !src.includes("drawMopsOnPlank"));
  const fitDesk = await page.evaluate(() => ({ gap: window.__washerGap, guestPx: window.__guestPx }));
  check("on the computer no part of the washer's rig sits behind the walkway", fitDesk.gap > 4 && fitDesk.gap < 1e9, fitDesk);
  check("on the computer the washer's window and davit sit on the dome the whole time he is on screen", !washerOffDesk, { washerOffDesk });
  // Brian, Dec 7: when the octopus runs into an obstacle it has to really drop back, and take a few seconds to catch up.
  // A trip soon after another adds less (the knock has a top), and one soon before another is knocked back again
  // before it can catch up, so each part is judged on the trips it applies to.
  const near = (k, all, a, b) => all.some((o) => o !== k && o.t > k.t + a && o.t <= k.t + b);
  const badTrips = (trips) => trips.filter((k) => k.before != null && k.at15 != null).filter((k) => {
    const fresh = !near(k, trips, -5.2, 0);
    if (!(k.after > k.before)) return true;
    if (fresh && !(k.after - k.before >= 50 && k.at15 - k.before >= 20)) return true;
    return k.at5 != null && !near(k, trips, 0, 5.2) && !(k.at5 < k.after - 25);
  });
  const tripCheck = (trips) => badTrips(trips).length === 0 && trips.some((k) => k.at5 != null && !near(k, trips, -5.2, 0) && !near(k, trips, 0, 5.2) && k.at5 < k.after - 25);
  const trips = await page.evaluate(() => window.__trips);
  check("on the regular course the octopus trips on the obstacles behind him: each trip puts it 50 or more further back, still 20 or more back 1.5 s later, and it catches up over the next seconds", trips.length >= 8 && tripCheck(trips), { n: trips.length, bad: badTrips(trips) });
  await boot(page, { forever: true, speed: 6, drive: CAREFUL, octoMiss: 1 });
  await page.waitForFunction(() => window.__state.seconds > 45 || window.__state.phase !== "play", { timeout: 30000 });
  const fTrips = await page.evaluate(() => window.__trips);
  const lunges = await page.evaluate(() => window.__state.lunges || []);
  check("in FOREVER the octopus trips and drops back the same way", fTrips.length >= 4 && tripCheck(fTrips), { n: fTrips.length, bad: badTrips(fTrips) });
  // The first big star: running past it in its lane misses it, ducking under it misses it, a jump at it catches it.
  const big0 = FEEL_COURSE.STARS.find((st) => (st.n || 1) > 1);
  const bigTry = async (how) => {
    const drive = `function (s) {
      if (s.phase !== "play") return {};
      window.__bp = ((window.__bp || 0) + 1) % 6;
      var o = {};
      if (s.lane < ${big0.lane} && window.__bp === 1) o.right = true;
      if (s.lane > ${big0.lane} && window.__bp === 1) o.left = true;
      if ("${how}" === "duck" && s.x > ${big0.s - 120} && s.x < ${big0.s + 40}) o.duck = true;
      if ("${how}" === "jump" && s.x >= ${big0.s - 62} && s.x < ${big0.s - 20}) o.jump = true;
      return o;
    }`;
    await boot(page, { from: big0.s - 420, speed: 2, drive });
    const start = await page.evaluate(() => window.__state.stars + window.__state.flying);
    await page.waitForFunction((e) => window.__state.x > e || window.__state.phase !== "play", { timeout: 15000 }, big0.s + 120);
    await sleep(500);
    return page.evaluate((st) => ({ got: window.__state.stars - st, lane: window.__state.lane }), start);
  };
  const bigRun = await bigTry("run");
  const bigDuck = await bigTry("duck");
  const bigJump = await bigTry("jump");
  check("in a real run the big star is missed running under it or ducking under it in its lane, and caught (5 stars) with a jump", bigRun.got < 5 && bigDuck.got < 5 && bigJump.got >= 5, { big0, bigRun, bigDuck, bigJump });
  // Each new FOREVER pattern, where it first comes, is cleared by the careful player with no hit.
  const pc = FEEL_FOREVER.foreverCourse(777);
  FEEL_FOREVER.growForever(pc, 30000);
  const patRuns = [];
  for (const kind of ["rapid", "slide", "hop"]) {
    const g = pc.pieces.filter((p) => p.group && p.group === (pc.pieces.find((q) => q.group && (kind === "hop" ? q.hop : kind === "slide" ? q.slide : !q.hop && !q.slide)) || {}).group);
    await boot(page, { forever: true, seed: 777, from: g[0].s - 700, speed: 1, drive: CAREFUL });
    const end = g[g.length - 1].s + 120;
    await page.waitForFunction((e) => window.__state.x > e || window.__state.phase !== "play", { timeout: 20000 }, end);
    const r = await page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits.slice(), x: Math.round(window.__state.x), perchSeen: window.__perchSeen || false }));
    patRuns.push({ kind, ...r, pieces: g.length });
  }
  check("the careful player clears the rapid pattern, the long slide and the hop chain where each first comes, with no hit", patRuns.every((r) => r.phase === "play" && r.hits.length === 0), patRuns);
  check("in the hop chain he lands on the crate rows and stands on them", patRuns.find((r) => r.kind === "hop").perchSeen, patRuns);
  // One quick swipe down at the long slide keeps him down to its end; holding DUCK does too.
  const slideG = pc.pieces.filter((p) => p.slide && p.group === pc.pieces.find((q) => q.slide).group);
  const slideTry = async (how) => {
    await boot(page, { forever: true, seed: 777, from: slideG[0].s - 500, speed: 1 });
    await page.waitForFunction((s0) => window.__state.x > s0 - 45, { timeout: 15000 }, slideG[0].s);
    const duck = await page.evaluate(() => window.__state.targets);
    if (how === "swipe") {
      await page.mouse.move(550, 300);
      await page.mouse.down();
      await page.mouse.move(550, 360, { steps: 2 });
      await page.mouse.move(550, 400, { steps: 2 });
      await page.mouse.up();
    } else {
      await page.mouse.move(duck.duckX, duck.duckY);
      await page.mouse.down();
    }
    await page.waitForFunction((e) => window.__state.x > e || window.__state.phase !== "play", { timeout: 15000 }, slideG[slideG.length - 1].s + 60);
    if (how !== "swipe") await page.mouse.up();
    return page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits.slice() }));
  };
  const bySwipe = await slideTry("swipe");
  const byHold = await slideTry("hold");
  check("under the long slide one swipe down keeps him sliding to its end, and so does holding DUCK", bySwipe.hits.length === 0 && byHold.hits.length === 0, { bySwipe, byHold });
  // A player who hits something: the octopus surges up behind him, and the thing he hit does not then knock it back.
  await boot(page, { speed: 2, drive: "function () { return {}; }" });
  await page.waitForFunction(() => (window.__hitLog.length && window.__hitLog[0].at1 != null) || window.__state.phase !== "play", { timeout: 20000 });
  const hitLog = await page.evaluate(() => window.__hitLog);
  const h0 = hitLog[0];
  check("when he hits something the octopus surges close and stays close for the next second (no trip on the thing he hit)", h0 && h0.after < h0.before - 40 && h0.at05 != null && h0.at05 < h0.before - 30 && h0.at1 < h0.before - 20, hitLog);
  check("a trip shows: the octopus rocks back with its arms up, lower on the screen while it is behind", src.includes("function octoRecoil()") && src.includes("fall * 38 * sq") && src.includes("tilt: recoil"));
  const gaps = lunges.slice(1).map((l, i) => l.at - lunges[i].at);
  const amps = lunges.map((l) => l.amp);
  check("the octopus lunges every 2.5 to 5 seconds, unevenly and with uneven strength",
    lunges.length >= 6 && gaps.every((g) => g >= 2.5 && g <= 5.05) && Math.max(...gaps) - Math.min(...gaps) > 0.8 && Math.max(...amps) - Math.min(...amps) > 0.15,
    { gaps: gaps.map((g) => +g.toFixed(2)), amps: amps.map((a) => +a.toFixed(2)) });
  await page.evaluate(() => { localStorage.removeItem("ssq_parkour_best_time"); localStorage.removeItem("ssq_parkour_best_stars"); });
  const won = await runDrive(page, CAREFUL, 36);
  const before = await page.evaluate(() => ({ stars: window.__state.stars, total: window.__state.starTotal }));
  check("the win collected some stars", won.phase === "win" && before.stars > 0, before);
  check("the star total counts big stars the same way, so the score cannot pass it", before.total >= before.stars && before.total === FEEL_COURSE.starBank(FEEL_COURSE.STARS), before);
  await sleep(200);
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await sleep(120);
  const skipped = await page.evaluate(() => window.__result);
  check("Space and Enter leave the win card up", skipped == null, skipped);
  await click(page, "nextX", "nextY");
  await sleep(150);
  const result = await page.evaluate(() => window.__result);
  const saved = await page.evaluate(() => ({
    time: localStorage.getItem("ssq_parkour_best_time"),
    stars: localStorage.getItem("ssq_parkour_best_stars"),
  }));
  check("BACK TO PARTY reports a win whose points are the stars", result && result.won === true && result.passed === true && result.points === before.stars, result);
  check("the device remembers the best time and the best star count", saved.time != null && Number(saved.stars) === before.stars, saved);

  let wins = 0;
  const carefulPhases = [];
  for (let i = 0; i < 15; i++) {
    const end = await runDrive(page, CAREFUL, 36);
    carefulPhases.push(end.phase);
    if (end.phase === "win") wins += 1;
  }
  console.log("careful " + JSON.stringify({ wins, carefulPhases }));
  check("a careful player wins most of 15 runs", wins >= 12, { wins });

  let masherWins = 0;
  const masherPhases = [];
  for (let i = 0; i < 15; i++) {
    const end = await runDrive(page, masherSource(3000 + i * 17), 36);
    masherPhases.push(end.phase);
    if (end.phase === "win") masherWins += 1;
  }
  console.log("masher " + JSON.stringify({ wins: masherWins, masherPhases }));
  check("a masher rarely wins", masherWins <= 3, { masherWins });

  const idle = await runDrive(page, "function () { return {}; }", 20);
  console.log("idle " + JSON.stringify(idle));
  check("doing nothing gets him caught within 12 seconds", idle.phase === "lose" && idle.seconds < 12, idle);

  const feel = await page.evaluate(() => new Promise((resolve) => {
    if (window.__game) window.__game.stop();
    const out = { jumpTicks: 0, laneTicks: 0, before: 0, after: 0, grabAt: 0, loseAt: 0 };
    let jumped = false;
    let moved = false;
    let prevHits = 0;
    let lastSpeed = 0;
    const g = startSpacesuitFeel(document.getElementById("game"), {
      speed: 2,
      drive: (s) => {
        const d = {};
        if (!jumped && s.x > 60) { jumped = true; d.jump = true; }
        if (!moved && s.x > 300) { moved = true; d.right = true; }
        return d;
      },
      onTick: (s) => {
        if (s.phase === "play") {
          // The player's one jump only: a hop he makes getting past something he hit is not counted.
          if (s.jumping && !out.jumpEnded) out.jumpTicks += 1;
          else if (out.jumpTicks > 0) out.jumpEnded = true;
          if (s.laneX > 0.001 && s.laneX < 0.999) out.laneTicks += 1;
          if (s.hits.length > prevHits && !out.before) { out.before = lastSpeed; out.after = s.speed; }
          prevHits = s.hits.length;
          lastSpeed = s.speed;
        }
        if (s.phase === "grab" && !out.grabAt) out.grabAt = performance.now();
        if (s.phase === "lose" && !out.loseAt) { out.loseAt = performance.now(); g.stop(); resolve(out); }
      },
    });
    window.__game = g;
  }));
  console.log("feel " + JSON.stringify(feel));
  check("a jump is a quick arc of about 0.7 seconds", feel.jumpTicks >= 40 && feel.jumpTicks <= 44, feel);
  check("a lane change takes about 0.15 seconds", feel.laneTicks >= 7 && feel.laneTicks <= 10, feel);
  const drag = feel.after / Math.max(1, feel.before);
  check("a hit slows him by about a fifth for a moment", drag > 0.78 && drag < 0.86, { drag });
  check("the octopus grabs the hat for about a second before the lose card", (feel.loseAt - feel.grabAt) * 2 > 1000, feel);

  const T0 = FEEL_COURSE.CORNERS[0].s;
  const BOOST = FEEL_COURSE.PIECES.find((p) => p.kind === "boost" && p.s > T0);
  await page.evaluate((lim) => { window.__boostLimit = lim; }, FEEL_COURSE.CORNERS[1].s - FEEL_COURSE.TURN_WINDOW);
  const turns = await page.evaluate((T0, WIN, boost, careful) => {
    if (window.__game) window.__game.stop();
    const run = (from, drive, until) => new Promise((resolve) => {
      const out = { swingTicks: 0 };
      const g = startSpacesuitFeel(document.getElementById("game"), {
        speed: 2,
        from,
        drive: (s) => drive(s) || {},
        onTick: (s) => {
          if (s.swinging) out.swingTicks += 1;
          if (s.boosting) out.boosted = true;
          if (s.boosting && s.turned < 2 && s.x > window.__boostLimit) out.boostNearCorner = true;
          if (until(s) || s.phase !== "play") { g.stop(); resolve(Object.assign(out, { hits: s.hits, turned: s.turned, lane: s.lane, queued: s.turnQueued, phase: s.phase, glow: out.glow || "" })); }
          if (s.glow === "turn") out.glow = "turn";
        },
      });
    });
    const out1 = {};
    return (async () => {
      const missed = await run(T0 - 400, () => ({}), (s) => s.x > T0 + 500);
      let sent = false;
      const made = await run(T0 - 400, (s) => {
        if (!sent && s.act && s.act.kind === "turn" && s.act.ahead < 110) { sent = true; return { left: true }; }
        return {};
      }, (s) => s.x > T0 + 500);
      let farSent = false;
      const far = await run(T0 - WIN - 700, () => {
        if (!farSent) { farSent = true; return { left: true }; }
        return {};
      }, (s) => s.x > T0 - WIN - 600);
      let earlySent = false;
      const early = await run(T0 - 500, (s) => {
        if (!earlySent && s.act && s.act.kind === "turn" && s.act.ahead < 325) { earlySent = true; out1.ahead = s.act.ahead; return { left: true }; }
        return {};
      }, (s) => s.x > T0 + 500);
      early.ahead = out1.ahead;
      const steer = (0, eval)("(" + careful + ")");
      const boostRun = await run(boost.s - 500, (s) => {
        const d = steer(s);
        if (s.x < boost.s && !d.left && !d.right && window.__pulse === 2) { if (s.lane < boost.lane) d.right = true; else if (s.lane > boost.lane) d.left = true; }
        return d;
      }, (s) => s.turned >= 2);
      return { missed, made, far, boost: boostRun, early };
    })();
  }, T0, FEEL_COURSE.TURN_WINDOW, BOOST, CAREFUL);
  console.log("turns " + JSON.stringify(turns));
  check("missing a corner counts as a hit, and he is turned anyway", turns.missed.hits.indexOf("turn1") >= 0 && turns.missed.turned === 1, turns.missed);
  check("a swipe toward a corner just ahead turns him with no hit and no lane change", turns.made.hits.length === 0 && turns.made.turned === 1 && turns.made.lane === 0, turns.made);
  check("the camera swings round a corner in about a third of a second, not a long curve", turns.made.swingTicks >= 15 && turns.made.swingTicks <= 25, turns.made);
  check("the corner glows pale blue while its swipe window is open", turns.made.glow === "turn", turns.made);
  check("a swipe about 1.6 seconds before a corner still turns him cleanly", turns.early.ahead > 300 && turns.early.turned === 1 && turns.early.hits.length === 0 && turns.early.lane === 0, turns.early);
  check("a rocket boost runs out before the next corner, so the swipe window stays fair", turns.boost.boosted && !turns.boost.boostNearCorner, turns.boost);
  check("a side swipe far from a corner changes lane", turns.far.lane === -1 && turns.far.queued === -1 && turns.far.turned === 0, turns.far);

  const early = await page.evaluate(() => new Promise((resolve) => {
    let state = null;
    const cv = document.getElementById("game");
    const g = startSpacesuitFeel(cv, { speed: 1, from: 1700, onTick: (s) => { state = s; } });
    const r = cv.getBoundingClientRect();
    const at = (type, dx) => cv.dispatchEvent(new PointerEvent(type, { clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height * 0.4, bubbles: true, cancelable: true, pointerId: 7 }));
    setTimeout(() => {
      at("pointerdown", 0);
      at("pointermove", -60);
      setTimeout(() => { const lane = state && state.lane; at("pointerup", -60); g.stop(); resolve({ lane }); }, 250);
    }, 200);
  }));
  check("a side swipe acts while the finger is still moving, not only when it lifts", early.lane === -1, early);

  const { FEEL_HERO: H } = await import("../src/modules/spacesuit-feel.js");
  const bars = { helmetTop: H.HERO_K * (-H.HEAD_Y + H.HELMET_R), slideHatTop: H.HERO_K * (-H.SLIDE_HEAD_Y + H.HAT_UP), underside: H.BEAM_BOTTOM };
  const brimAbove = H.HAT_UP - 0.98 * H.HAT_W * 0.95;
  check("his hat keeps the locked party size (26 across a head 13.8 round) and its brim sits on the helmet", Math.abs(H.HAT_W / H.HEAD_R - 26 / 13.8) < 0.08 && brimAbove <= H.HELMET_R && brimAbove > H.HELMET_R - 5, { ...H, brimAbove });
  check("a bar's underside cuts through a standing helmet and clears a sliding hat", bars.helmetTop > bars.underside + 2 && bars.slideHatTop < bars.underside, bars);

  await boot(page, { speed: 1 });
  await sleep(80);
  const giveAt = await page.evaluate(() => window.__state.targets);
  await page.mouse.click(giveAt.giveX, giveAt.giveY);
  await sleep(150);
  const gave = await page.evaluate(() => window.__result);
  check("GIVE UP during the run passes with no points", gave && gave.won === false && gave.passed === true && gave.points === 0, gave);

  await ctx.close();
}

const BIG_SHOT = FEEL_COURSE.STARS.find((st) => (st.n || 1) > 1).s - 40;
const BOOST_SHOT = FEEL_COURSE.PIECES.find((p) => p.kind === "boost").s - 40;

{
  const r5 = await open(1100, 800);
  const P = r5.page;
  const T0 = FEEL_COURSE.CORNERS[0].s;
  const WIN = FEEL_COURSE.TURN_WINDOW;
  const cues = await P.evaluate((T0, WIN) => {
    if (window.__game) window.__game.stop();
    const run = (from, drive, until) => new Promise((resolve) => {
      const out = { cues: [], leanMax: 0, ring: false };
      const g = startSpacesuitFeel(document.getElementById("game"), { speed: 3, from, drive: (s) => drive(s) || {}, onTick: (s) => {
        if (s.turnCue && out.cues[out.cues.length - 1] !== s.turnCue) out.cues.push(s.turnCue);
        out.leanMax = Math.max(out.leanMax, Math.abs(s.lean));
        if (s.ring) out.ring = true;
        if (until(s) || s.phase !== "play") { g.stop(); resolve(Object.assign(out, { hits: s.hits, lane: s.lane, turned: s.turned })); }
      } });
      window.__game = g;
    });
    return (async () => {
      let sent = false;
      const good = await run(T0 - 500, (s) => {
        if (!sent && s.act && s.act.kind === "turn" && s.act.ahead < 200) { sent = true; return { left: true }; }
      }, (s) => s.x > T0 + 200);
      const late = await run(T0 - 500, () => ({}), (s) => s.x > T0 + 200);
      let earlySent = false;
      const early = await run(T0 - WIN - 200, (s) => {
        if (!earlySent && s.x >= T0 - WIN - 110) { earlySent = true; return { left: true }; }
      }, (s) => s.x > T0 - WIN + 30);
      let farSent = false;
      const far = await run(T0 - WIN - 700, (s) => {
        if (!farSent) { farSent = true; return { left: true }; }
      }, (s) => s.x > T0 - WIN - 500);
      return { good, late, early, far };
    })();
  }, T0, WIN);
  console.log("cues " + JSON.stringify(cues));
  check("while a corner's swipe window is open the bend glows and pulses: now is the time", cues.good.cues[0] === "open" && cues.late.cues[0] === "open", cues);
  check("a good swipe gets an instant cue (the glow goes solid with a flash), the camera leans into the bend, and a ring pulses at his feet as he snaps round", cues.good.cues.join(",").startsWith("open,good") && cues.good.ring && cues.good.leanMax > 0.2 && cues.good.hits.length === 0, cues.good);
  check("a missed corner flashes the bend red as he stumbles round it", cues.late.cues.includes("late") && !cues.late.cues.includes("good") && cues.late.hits.includes(FEEL_COURSE.CORNERS[0].id) && !cues.late.ring, cues.late);
  check("a swipe toward the bend just before its window flashes it red, and still changes lane", cues.early.cues.includes("early") && cues.early.lane === -1, cues.early);
  check("a lane change far from a corner shows no corner cue", !cues.far.cues.length && cues.far.lane === -1, cues.far);

  const landing = await P.evaluate((corners, stars) => {
    if (window.__game) window.__game.stop();
    const one = (c) => new Promise((resolve) => {
      const before = stars.filter((st) => st.s < c.s).slice(-1)[0];
      const want = before ? before.lane : 0;
      let atCorner = null;
      let turnedSent = false;
      let pulse = 0;
      const g = startSpacesuitFeel(document.getElementById("game"), { speed: 3, from: c.s - 1100, drive: (s) => {
        pulse = (pulse + 1) % 12;
        const d = {};
        const a = s.act;
        if (a && (a.kind === "high" || a.kind === "duct" || a.kind === "swing")) d.duck = true;
        else if (a && (a.kind === "low" || a.kind === "crate" || a.kind === "gap")) d.jump = true;
        if (a && a.kind === "turn" && a.ahead < 130 && !turnedSent) { turnedSent = true; if (a.lane < 0) d.left = true; else d.right = true; }
        else if (s.x < c.s - 360 && pulse === 1 && s.lane !== want) { if (s.lane < want) d.right = true; else d.left = true; }
        return d;
      }, onTick: (s) => {
        // Stars still flying to the counter are already his.
        if (atCorner == null && s.x >= c.s) atCorner = { stars: s.stars + s.flying, lane: s.lane };
        if (s.x >= c.s + 700 || s.phase !== "play") {
          g.stop();
          const want2 = stars.filter((st) => st.s > c.s && st.s < c.s + 700).reduce((n, st) => n + (st.n || 1), 0);
          resolve({ id: c.id, got: atCorner ? s.stars + s.flying - atCorner.stars : -1, want: want2, laneAtCorner: atCorner && atCorner.lane, laneAfter: s.lane, hits: s.hits, phase: s.phase });
        }
      } });
      window.__game = g;
    });
    return (async () => { const out = []; for (const c of corners) out.push(await one(c)); return out; })();
  }, FEEL_COURSE.CORNERS, FEEL_COURSE.STARS);
  console.log("landing " + JSON.stringify(landing));
  check("a bot that turns at every corner and then just stays in the lane it lands in collects every star after the corner", landing.every((l) => l.want >= 3 && l.got === l.want && l.hits.length === 0 && l.laneAfter === l.laneAtCorner), landing);

  // FOREVER, with the music watched.
  await P.evaluate(() => {
    for (const k of ["ssq_parkour_cleared", "ssq_parkour_forever_best_time", "ssq_parkour_forever_best_stars"]) localStorage.removeItem(k);
    const Real = window.Audio;
    window.__audios = [];
    window.Audio = function (url) {
      const a = new Real(url);
      a.addEventListener("playing", () => { a.__played = true; });
      window.__audios.push(a);
      return a;
    };
  });
  const lost = await runDrive(P, "function () { return {}; }", 4);
  const lostCard = await P.evaluate(() => ({ phase: window.__state.phase, forever: window.__state.targets.foreverX, cleared: window.__state.cleared, title: window.__state.cardTitle }));
  check("the regular lose card keeps \"The octopus got your hat!\"", lostCard.title === "The octopus got your hat!", lostCard);
  check("before he has ever won on this device, no card offers FOREVER", lost.phase === "lose" && lostCard.forever < 0 && lostCard.cleared === false, lostCard);
  await sleep(200);
  const lostButtons = await P.evaluate(() => window.__state.buttons);
  check("the lose card's buttons are RUN AGAIN and GIVE UP", JSON.stringify(lostButtons) === JSON.stringify(["RUN AGAIN", "GIVE UP"]), lostButtons);
  const quitDrive = "function (s) { if (window.__quit) return {}; return (" + CAREFUL + ")(s); }";
  await P.evaluate(() => { window.__quit = false; });
  await boot(P, { drive: quitDrive, speed: 4, from: FEEL_COURSE.LENGTH - 400 });
  await P.waitForFunction(() => window.__state && window.__state.phase === "win", { timeout: 20000 });
  await sleep(300);
  const winCard = await P.evaluate(() => ({ t: window.__state.targets, cleared: window.__state.cleared, stored: localStorage.getItem("ssq_parkour_cleared"), buttons: window.__state.buttons }));
  check("after a win the device remembers it, and the win card's buttons are RUN AGAIN, FOREVER, BACK TO PARTY, in that order", winCard.cleared && winCard.stored != null && winCard.t.foreverX > winCard.t.againX && winCard.t.foreverX < winCard.t.nextX && JSON.stringify(winCard.buttons) === JSON.stringify(["RUN AGAIN", "FOREVER", "BACK TO PARTY"]), winCard);
  const cardInk = await P.evaluate(() => {
    const t = window.__state.targets, c = document.querySelector("canvas"), r = c.getBoundingClientRect(), x = c.getContext("2d", { willReadFrequently: true });
    const at = (px, py) => [...x.getImageData(Math.round((px - r.left) * c.width / r.width), Math.round((py - r.top) * c.height / r.height), 1, 1).data].slice(0, 3).join();
    return { again: at(t.againX, t.againY - 20), forever: at(t.foreverX, t.foreverY - 20), next: at(t.nextX, t.nextY - 20) };
  });
  check("on the win card RUN AGAIN, which only plays the run again, is white; FOREVER and BACK TO PARTY are green", cardInk.again === "255,255,255" && cardInk.forever === "43,196,138" && cardInk.next === "43,196,138", cardInk);
  await P.keyboard.press("Space");
  await P.keyboard.press("Enter");
  await sleep(150);
  check("Space and Enter do not pick FOREVER or leave the win card", (await P.evaluate(() => window.__state.phase)) === "win" && (await P.evaluate(() => window.__result)) == null);
  await click(P, "foreverX", "foreverY");
  await sleep(1200);
  const fRun = await P.evaluate(() => { const s = window.__state; const a = window.__audios[window.__audios.length - 1]; return { phase: s.phase, forever: s.forever, bar: s.bar, speed: s.speed, music: a ? { playing: !a.paused, volume: a.volume, src: a.src.split("/").pop() } : null }; });
  check("FOREVER starts an endless run with no progress bar, and Run Amok plays in it", fRun.phase === "play" && fRun.forever && fRun.bar === false && fRun.music && fRun.music.playing && fRun.music.volume > 0 && fRun.music.src === "run-amok.mp3", fRun);
  const fLog = await P.evaluate(() => new Promise((resolve) => {
    const out = { speeds: [], turned: 0, washer: 0 };
    const tick = setInterval(() => {
      const s = window.__state;
      out.speeds.push(Math.round(s.speed));
      out.turned = s.turned;
      if (s.washer) out.washer++;
      if (s.seconds > 75 || s.phase !== "play") { clearInterval(tick); out.seconds = s.seconds; out.phase = s.phase; resolve(out); }
    }, 250);
  }));
  check("FOREVER keeps adding corners and gets faster", fLog.turned >= 3 && Math.max(...fLog.speeds) > 220, { turned: fLog.turned, max: Math.max(...fLog.speeds), seconds: fLog.seconds, phase: fLog.phase });
  check("Bob's rig, placed for the regular course's straight, never shows in FOREVER", fLog.washer === 0, { washer: fLog.washer });
  await P.evaluate(() => { window.__quit = true; });
  await P.waitForFunction(() => window.__state && window.__state.phase === "forever", { timeout: 30000 });
  const tallyStart = await P.evaluate(() => window.__state.tally);
  await sleep(400);
  const fCard = await P.evaluate(() => ({ s: window.__state, best: { t: localStorage.getItem("ssq_parkour_forever_best_time"), st: localStorage.getItem("ssq_parkour_forever_best_stars") } }));
  const tl = fCard.s.tally;
  check("when the octopus catches him in FOREVER the card's total is the time he lasted plus a second per 4 stars, and the total is the record, with RUN AGAIN and GIVE UP", fCard.s.targets.againX > 0 && fCard.s.targets.giveX > 0 && fCard.s.targets.foreverX < 0 && tl && tl.run === Math.round(fCard.s.seconds) && tl.bonus === Math.floor(fCard.s.stars / 4) && tl.total === tl.run + tl.bonus && JSON.stringify(fCard.s.buttons) === JSON.stringify(["RUN AGAIN", "GIVE UP"]) && Number(fCard.best.t) === tl.total && Number(fCard.best.st) === fCard.s.stars && fCard.s.best.time === tl.total, { targets: fCard.s.targets, seconds: fCard.s.seconds, stars: fCard.s.stars, best: fCard.best, tally: tl });
  check("the tally starts with only the run time showing", tallyStart && !tallyStart.showTotal, tallyStart);
  await P.keyboard.press("Space");
  await P.keyboard.press("Enter");
  await sleep(150);
  check("the FOREVER card's title is \"What a run!\"", fCard.s.cardTitle === "What a run!", fCard.s.cardTitle);
  const clockOf = (sec) => { const s = Math.round(sec); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); };
  check("on a first FOREVER run the best line reads \"High score\" with this run's total and stars", fCard.s.bestLine === "High score   " + clockOf(tl.total) + "   ★ " + fCard.s.stars, { line: fCard.s.bestLine, total: tl.total, stars: fCard.s.stars });
  check("Space and Enter leave the FOREVER card up", (await P.evaluate(() => window.__state.phase)) === "forever" && (await P.evaluate(() => window.__result)) == null);
  await sleep(1200);
  const tallyEnd = await P.evaluate(() => window.__state.tally);
  check("the tally ends on the total and waits there", tallyEnd.showTotal && tallyEnd.counted === fCard.s.stars && (await P.evaluate(() => window.__state.phase)) === "forever", tallyEnd);
  const fMusic = await P.evaluate(() => { const a = window.__audios[window.__audios.length - 1]; return { paused: a.paused, volume: a.volume }; });
  check("the music fades out under the FOREVER card", fMusic.paused && fMusic.volume === 0, fMusic);
  await click(P, "giveX", "giveY");
  await sleep(150);
  const fGive = await P.evaluate(() => window.__result);
  check("GIVE UP on the FOREVER card passes with no points", fGive && fGive.won === false && fGive.passed === true && fGive.points === 0, fGive);
  // A phone held sideways, 375 and 320 tall (Safari's bars take some): the FOREVER card's lowest row, the bests at
  // 212 below the panel top (closed up on a short card), clears its buttons, and all of it is on the screen.
  const sides = [];
  for (const [w, h] of [[812, 375], [667, 320]]) {
    await P.setViewport({ width: w, height: h });
    await sleep(300);
    sides.push({ w, h, s: await P.evaluate(() => window.__state) });
  }
  await P.setViewport({ width: 1100, height: 800 });
  await sleep(300);
  check("on a phone held sideways the FOREVER card's rows sit above its buttons, inside the screen", sides.every(({ h, s }) => s.panel.y >= 0 && s.panel.y + 212 * s.panel.k + 11 < s.targets.againY - 28 && s.targets.againY + 28 <= h), sides.map(({ w, h, s }) => ({ w, h, panel: s.panel, againY: s.targets.againY })));
  // A run that does not beat the device's best: the line keeps the old high score, not this run.
  await P.evaluate(() => { localStorage.setItem("ssq_parkour_forever_best_time", "192.4"); localStorage.setItem("ssq_parkour_forever_best_stars", "140"); });
  await boot(P, { forever: true, speed: 4, drive: "function () { return {}; }" });
  await P.waitForFunction(() => window.__state && window.__state.phase === "forever", { timeout: 30000 });
  const notBest = await P.evaluate(() => {
    const c = document.createElement("canvas").getContext("2d");
    c.font = 'bold 18px "Trebuchet MS", Arial, sans-serif';
    const s = window.__state;
    return { line: s.bestLine, seconds: s.seconds, stars: s.stars, width: c.measureText(s.bestLine).width };
  });
  check("when the run is not a best, the line still shows the old high score", notBest.line === "High score   3:12   ★ 140" && notBest.seconds < 192, notBest);
  check("the high score line fits inside the card on a 360 px phone", notBest.width < 360 - 28 - 40, notBest.width);

  // The opening dresses him in the outfit kept by the party's dress-up, or the party's default with none.
  await P.evaluate(() => localStorage.removeItem("ssq-party-outfit"));
  await boot(P, { intro: true, speed: 1, drive: "function () { return {}; }" });
  const noSave = await P.evaluate(() => window.__state.outfit);
  await P.evaluate(() => localStorage.setItem("ssq-party-outfit", JSON.stringify({ head: "boots", face: "bow", body: "shirt", legs: "boxers" })));
  await boot(P, { intro: true, speed: 1, drive: "function () { return {}; }" });
  const saved = await P.evaluate(() => ({ outfit: window.__state.outfit, kept: localStorage.getItem("ssq-party-outfit") }));
  // What is drawn: the hug (0.2 s), the backing away to the bar (5 s) and the suit (19 s) frames, in the page's outfit, with and without the save.
  const introPixels = () => P.evaluate(() => [0.2, 5.0, 19.0].map((at) => {
    const c = document.createElement("canvas");
    c.width = 375; c.height = 812;
    window.__game.paintIntro(c.getContext("2d"), 375, 812, at);
    const d = c.getContext("2d").getImageData(0, 0, 375, 812).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum = (sum * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) % 1000000007;
    return sum;
  }));
  const drawnSaved = await introPixels();
  await P.evaluate(() => localStorage.removeItem("ssq-party-outfit"));
  await boot(P, { intro: true, speed: 1, drive: "function () { return {}; }" });
  const drawnNone = await introPixels();
  check("the opening draws him differently in the kept outfit than in the default, at the hug, by the bar and in the suit", drawnSaved.every((v, i) => v !== drawnNone[i]), { drawnSaved, drawnNone });
  check("with no party outfit saved the opening wears the party's default", JSON.stringify(noSave) === JSON.stringify({ head: "tophat", face: "shades", body: "shirt", legs: "flippers" }), noSave);
  check("the opening wears the outfit the party's dress-up kept, and leaves it as it was", JSON.stringify(saved.outfit) === JSON.stringify({ head: "boots", face: "bow", body: "shirt", legs: "boxers" }) && saved.kept === JSON.stringify({ head: "boots", face: "bow", body: "shirt", legs: "boxers" }), saved);
  await P.evaluate(() => localStorage.removeItem("ssq-party-outfit"));
  // The opening plays by itself, then the run starts; a key or a tap on the picture does not skip it, the skip button does from 3 seconds in; RUN AGAIN goes straight to the run.
  await boot(P, { intro: true, speed: 3, drive: "function () { return {}; }" });
  await sleep(300);
  await P.keyboard.press("Space");
  await P.keyboard.press("Enter");
  const midIntro = await P.evaluate(() => ({ phase: window.__state.phase, intro: window.__state.intro }));
  await P.waitForFunction(() => window.__state && window.__state.phase === "play", { timeout: 20000 });
  const introDone = await P.evaluate(() => ({ intros: window.__intros, seconds: window.__state.seconds }));
  check("the opening plays by itself, every beat in order (the hug, the line, the surprise door, the chute, the hallway, the airlock, the octopus squeezing in, the lunge), and a key does not skip it", midIntro.phase === "intro" && introDone.intros.join(",") === INTRO_BEATS.map((b) => b[0]).join(",") && introDone.seconds < 0.4, { midIntro, introDone });
  check("the opening is slow enough to follow: 20 to 30 seconds (Brian, Dec 7), no beat under 1.2 seconds, the line held 2 seconds", INTRO_LEN >= 20 && INTRO_LEN <= 30 && INTRO_BEATS.every((b) => b[1] >= 1.2) && INTRO_BEATS.find((b) => b[0] === "line")[1] >= 2, { INTRO_LEN, INTRO_BEATS });
  const introSrc = readFileSync(join(root, "src/modules/spacesuit-intro.js"), "utf8");
  check("the opening reads as one story: the camera follows Squatch along the deck, and the one room change fades through dark", introSrc.includes("function camera(w, h, b)") && introSrc.includes("SCENE.focus - vw / 2") && introSrc.includes("function fadeAt(t)"));
  await boot(P, { intro: true, speed: 1, drive: "function () { return {}; }" });
  await sleep(700);
  await P.mouse.click(550, 400);
  await sleep(150);
  const skipInfo = () => {
    const b = document.getElementById("ss-skip");
    const r = b && b.getBoundingClientRect();
    const cs = b && getComputedStyle(b);
    return { phase: window.__state.phase, intro: window.__state.intro, shown: !!b && cs.display !== "none", text: b ? b.textContent : "", h: r ? r.height : 0, top: r ? r.top : 0, right: r ? innerWidth - r.right : 0, bg: cs ? cs.backgroundColor : "", font: cs ? parseFloat(cs.fontSize) : 0 };
  };
  const early = await P.evaluate(skipInfo);
  check("a tap on the picture does not skip the opening, and the skip button is not up in its first 3 seconds", early.phase === "intro" && !early.shown, early);
  const skipSrc = readFileSync(join(root, "src/modules/skip.js"), "utf8");
  check("the opening's skip button is the game's own (skip.js: its look and its 3 second rule)", src.includes("SKIP_BUTTON_CSS") && src.includes("introT - introFrom >= SKIP.after") && skipSrc.includes("b.style.cssText = SKIP_BUTTON_CSS"));
  await P.waitForFunction(() => { const b = document.getElementById("ss-skip"); return b && getComputedStyle(b).display !== "none"; }, { timeout: 8000 });
  const up = await P.evaluate(skipInfo);
  check("3 seconds in the skip button comes up in the top-right corner: white, 44 px, the game's words SKIP ▸▸", up.phase === "intro" && up.shown && up.text === "SKIP \u25B8\u25B8" && up.h === 44 && up.top <= 12 && up.right <= 12 && up.bg === "rgb(255, 255, 255)" && up.font >= 14, up);
  await P.keyboard.press("Space");
  await P.keyboard.press("Enter");
  await sleep(150);
  const keyed = await P.evaluate(skipInfo);
  check("with the skip button up, Space and Enter still do not skip the opening", keyed.phase === "intro", keyed);
  await P.click("#ss-skip");
  await sleep(150);
  const tapped = await P.evaluate(skipInfo);
  check("a tap on the skip button goes straight to the run, and the button goes away", tapped.phase === "play" && tapped.intro === "" && !tapped.shown, tapped);
  check("the page plays the opening when it starts", pageSrc.includes("intro: true"));
  await P.waitForFunction(() => window.__state && window.__state.phase === "lose", { timeout: 30000 });
  await sleep(400);
  await click(P, "againX", "againY");
  await sleep(200);
  const again = await P.evaluate(() => ({ phase: window.__state.phase, intro: window.__state.intro }));
  check("RUN AGAIN goes straight back to the run, without the opening", again.phase === "play" && again.intro === "", again);
  check("no page errors in the round 5 checks", r5.errors.length === 0, r5.errors);
  await r5.ctx.close();

  const gaps = [];
  for (const [w, h] of [[360, 780], [375, 812], [768, 1024], [1100, 800], [1440, 900]]) {
    const v = await open(w, h);
    await boot(v.page, { drive: CAREFUL, speed: 12, measure: true });
    await v.page.waitForFunction(() => window.__state && (window.__state.phase === "win" || window.__state.phase === "lose"), { timeout: 60000 });
    const m = await v.page.evaluate(() => ({ phase: window.__state.phase, min: window.__gapMin, off: window.__offN ? +(window.__offSum / window.__offN).toFixed(3) : null }));
    gaps.push(Object.assign({ size: w + "x" + h }, m));
    await v.ctx.close();
  }
  console.log("star gaps " + JSON.stringify(gaps));
  check("on screen, a star never comes closer than 3 px to an obstacle, a hole or a bar, at 360, 375, 768, 1100 and 1440 px, all the way through a run", gaps.every((g) => g.phase === "win" && g.min && g.min.gap >= 3), gaps);
  check("on a phone the window rig is smaller, so on average less than 42% of it runs off the left edge as he passes (it was 49%)", gaps.slice(0, 2).every((g) => g.off != null && g.off < 0.42), gaps.map((g) => ({ size: g.size, off: g.off })));
}

if (!quick) {
  const phone = await open(375, 812);
  await phone.page.evaluate(() => {
    const Real = window.Audio;
    window.__audios = [];
    window.Audio = function (url) {
      const a = new Real(url);
      a.addEventListener("playing", () => { a.__played = true; });
      window.__audios.push(a);
      return a;
    };
  });
  await boot(phone.page, { speed: 1 });
  const musicBefore = await phone.page.evaluate(() => window.__audios.length);
  await sleep(420);
  const el = await phone.page.$("#game");
  await el.screenshot({ path: join(shots, "straight-start.png") });
  const seen = { chase: false, star: false, jump: false, duck: false, stand: false, hatch: false, under: false, dance: false };
  const shot = {};
  const end = Date.now() + 90000;
  let ducked = false;
  while (Date.now() < end) {
    const s = await phone.page.evaluate(() => window.__state);
    if (!s || s.phase === "win" || s.phase === "lose") break;
    if (!seen.chase && s.seconds > 1.05) {
      await el.screenshot({ path: join(shots, "feel-phone-chase.png") });
      seen.chase = true;
      await phone.page.keyboard.down("ArrowDown");
      await sleep(140);
      await el.screenshot({ path: join(shots, "feel-phone-duck.png") });
      const held = await phone.page.evaluate(() => window.__state.ducking);
      seen.duck = !!held;
      await phone.page.keyboard.up("ArrowDown");
      await sleep(60);
      await el.screenshot({ path: join(shots, "feel-phone-stand.png") });
      const up = await phone.page.evaluate(() => window.__state.ducking);
      seen.stand = up === false;
      ducked = true;
    }
    const live = await phone.page.evaluate(() => window.__state);
    if (!live || live.phase === "win" || live.phase === "lose") break;
    if (live.octoClear === false) seen.octoOnButton = true;
    const wantDuck = live.act && (live.act.kind === "high" || live.act.kind === "duct" || live.act.kind === "swing");
    if (wantDuck) await phone.page.keyboard.down("ArrowDown");
    else await phone.page.keyboard.up("ArrowDown");
    if (live.act && (live.act.kind === "drop" || live.act.kind === "block") && live.lane !== live.act.lane) {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__block === id) return false;
        window.__block = id;
        return true;
      }, live.act.id + ":" + live.lane);
      if (fresh) await phone.page.keyboard.press(live.lane < live.act.lane ? "ArrowRight" : "ArrowLeft");
    }
    if (live.act && live.act.kind === "turn" && live.act.ahead < 130) {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__turn === id) return false;
        window.__turn = id;
        return true;
      }, live.act.id);
      if (fresh) await phone.page.keyboard.press(live.act.lane < 0 ? "ArrowLeft" : "ArrowRight");
      if (fresh) seen.turn = true;
    }
    if (live.act && live.act.kind !== "turn" && live.act.kind !== "high" && live.act.kind !== "duct" && live.act.kind !== "swing" && live.act.kind !== "drop" && live.act.kind !== "block") {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__kid === id) return false;
        window.__kid = id;
        return true;
      }, live.act.id);
      if (fresh) await phone.page.keyboard.press("Space");
    }
    if (!seen.star && live.stars >= 1) {
      await el.screenshot({ path: join(shots, "feel-phone-star.png") });
      seen.star = true;
    }
    if (live.ducking && live.act && (live.act.kind === "high" || live.act.kind === "duct" || live.act.kind === "swing") && live.act.ahead < 50 && !seen.under) {
      await el.screenshot({ path: join(shots, "straight-under-beam.png") });
      seen.under = true;
    }
    if (!seen.jump && live.jumping && live.act && live.act.kind === "low") {
      await el.screenshot({ path: join(shots, "straight-near-pipe.png") });
      await el.screenshot({ path: join(shots, "fix-near-pipe.png") });
      seen.jump = true;
    }
    if (live.phase === "ending" && !seen.dance && live.ending > 0.25 && live.ending < 1.15) {
      await el.screenshot({ path: join(shots, "straight-dance.png") });
      seen.dance = true;
    }
    if (live.phase === "ending" && !seen.hatch && live.ending > 2.15 && live.ending < 3.05) {
      await el.screenshot({ path: join(shots, "straight-hatch.png") });
      seen.hatch = true;
    }
    const names = { crate: "straight-crate.png", gap: "straight-gap.png", duct: "straight-duct.png", swing: "straight-swing.png", drop: "straight-drop.png", block: "straight-block.png" };
    const fixes = { gap: "fix-gap.png", drop: "fix-drop.png" };
    if (live.act && names[live.act.kind] && !shot[live.act.kind] && live.act.ahead > 40 && live.act.ahead < 160) {
      shot[live.act.kind] = true;
      await el.screenshot({ path: join(shots, names[live.act.kind]) });
      if (fixes[live.act.kind]) await el.screenshot({ path: join(shots, fixes[live.act.kind]) });
    }
    if (!shot.big && live.x > BIG_SHOT - 420 && live.x < BIG_SHOT) {
      shot.big = true;
      await el.screenshot({ path: join(shots, "straight-big.png") });
    }
    if (!shot.boost && live.x > BOOST_SHOT - 160 && live.x < BOOST_SHOT) {
      shot.boost = true;
      await el.screenshot({ path: join(shots, "straight-boost.png") });
    }
    if (!shot.washer && live.x > 3840 && live.x < 4000) {
      shot.washer = true;
      await el.screenshot({ path: join(shots, "straight-washer.png") });
      await el.screenshot({ path: join(shots, "fix-washer.png") });
    }
    await sleep(30);
  }
  await phone.page.keyboard.up("ArrowDown");
  const after = await phone.page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits, stars: window.__state.stars }));
  check("a real phone run reaches the door", after.phase === "win", after);
  await el.screenshot({ path: join(shots, "feel-phone-win.png") });
  check("the phone shots caught the chase, the duck, the jump, and the dance", seen.chase && seen.star && seen.duck && seen.stand && seen.jump && seen.hatch && seen.dance && ducked, seen);
  check("the new obstacles were on screen", shot.crate && shot.gap && shot.duct && shot.swing && shot.drop && shot.block && shot.big && shot.boost && shot.washer, shot);
  seen.octoTouched = await phone.page.evaluate(() => !!window.__octoTouched);
  seen.washerOff = await phone.page.evaluate(() => !!window.__washerOff);
  await sleep(1300);
  const music = await phone.page.evaluate(() => window.__audios.map((a) => ({ src: a.src.split("/").pop(), played: !!a.__played, paused: a.paused, volume: a.volume })));
  check("Run Amok waits for the first key, plays during the run, and has faded out and stopped once the end card is up", musicBefore === 0 && music.length === 1 && music[0].src === "run-amok.mp3" && music[0].played && music[0].paused && music[0].volume === 0, { musicBefore, music });
  check("the run's music is picked in music-picks.js, Run Amok like the octopus chase, at the game's music level", /parkour: "runAmokLoop"/.test(readFileSync(join(root, "src/modules/music-picks.js"), "utf8")) && src.includes('spanFor("parkour")') && src.includes('MIX.music * matchFor("parkour")'));
  const fitPhone = await phone.page.evaluate(() => ({ gap: window.__washerGap, guestPx: window.__guestPx }));
  check("on a 375 px phone no part of the washer's rig sits behind the walkway, and the guests in the hall read 30 px tall or more", fitPhone.gap > 4 && fitPhone.guestPx >= 30, fitPhone);
  check("on the phone the washer's window and davit sit on the dome the whole time he is on screen", !seen.washerOff && shot.washer === true, { seen, washer: shot.washer });
  check("the octopus, tentacles included, never touches a button", !seen.octoOnButton && !seen.octoTouched && seen.turn, seen);
  await click(phone.page, "againX", "againY");
  await sleep(900);
  const replay = await phone.page.evaluate(() => { const a = window.__audios[0]; return { count: window.__audios.length, playing: !a.paused, volume: a.volume }; });
  check("RUN AGAIN brings the same music back without another tap", replay.count === 1 && replay.playing && replay.volume > 0, replay);
  await click(phone.page, "giveX", "giveY");
  await sleep(1300);
  const gaveUp = await phone.page.evaluate(() => { const a = window.__audios[0]; return { paused: a.paused, volume: a.volume, result: window.__result }; });
  check("GIVE UP fades the music out and stops it", gaveUp.paused && gaveUp.volume === 0, gaveUp);
  check("no page errors on the phone", phone.errors.length === 0, phone.errors);
  await phone.ctx.close();

  const lost = await open(375, 812);
  await boot(lost.page, { drive: "function () { return {}; }", speed: 1 });
  let lunged = false;
  let hatted = false;
  const loseEnd = Date.now() + 20000;
  while (Date.now() < loseEnd) {
    const s = await lost.page.evaluate(() => window.__state);
    if (!s) break;
    const elLose = await lost.page.$("#game");
    if (!hatted && s.hat > 0.02 && s.hat < 1 && s.phase === "play") {
      await elLose.screenshot({ path: join(shots, "straight-hat.png") });
      hatted = true;
    }
    if (!lunged && s.hits && s.hits.length >= 1 && s.phase === "play") {
      await elLose.screenshot({ path: join(shots, "straight-lunge.png") });
      await elLose.screenshot({ path: join(shots, "fix-lunge.png") });
      lunged = true;
    }
    if (s.phase === "lose") break;
    await sleep(40);
  }
  const loseEl = await lost.page.$("#game");
  await loseEl.screenshot({ path: join(shots, "straight-caught.png") });
  const lostState = await lost.page.evaluate(() => window.__state.phase);
  hatted = hatted || (await lost.page.evaluate(() => !!window.__hatPopped));
  check("missing the obstacles gets him caught", lostState === "lose" && lunged && hatted, { lostState, lunged, hatted });
  const touched375 = await lost.page.evaluate(() => !!window.__octoTouched);
  const narrow = await open(360, 780);
  await runDrive(narrow.page, CAREFUL, 36);
  const fitNarrow = await narrow.page.evaluate(() => ({ gap: window.__washerGap, guestPx: window.__guestPx }));
  check("on a 360 px phone no part of the washer's rig sits behind the walkway, and the guests in the hall read 30 px tall or more", fitNarrow.gap > 4 && fitNarrow.guestPx >= 30, fitNarrow);
  const narrowEnd = await runDrive(narrow.page, "function () { return {}; }", 1);
  const touched360 = await narrow.page.evaluate(() => !!window.__octoTouched);
  check("on 375 and 360 px phones the octopus stays clear of the buttons through lunges, surges and the grab", !touched375 && !touched360 && narrowEnd.phase === "lose", { touched375, touched360, narrowEnd });
  await sleep(400);
  await click(lost.page, "giveX", "giveY");
  await sleep(150);
  const loseGive = await lost.page.evaluate(() => window.__result);
  check("GIVE UP on the lose card passes with no points", loseGive && loseGive.won === false && loseGive.passed === true && loseGive.points === 0, loseGive);
  await lost.ctx.close();
  await narrow.ctx.close();

  // Brian, Dec 7 2026: the hatch is never drawn over the last obstacle, on a phone, a computer or a phone held sideways.
  const endRuns = [];
  for (const [w, h] of [[375, 812], [1100, 800], [812, 375]]) {
    const e = await open(w, h);
    await boot(e.page, { drive: CAREFUL, speed: 3, from: FEEL_COURSE.LENGTH - 1700, measure: true });
    await e.page.waitForFunction(() => window.__state.phase === "win" || window.__state.phase === "lose" || window.__state.phase === "ending", { timeout: 30000 });
    endRuns.push({ w, h, ...(await e.page.evaluate(() => ({ views: window.__endViews, overlap: window.__endOverlap }))) });
    await e.ctx.close();
  }
  check("coming up to the hatch, the door and the last obstacle are both in view and never overlap on screen", endRuns.every((r) => r.views > 10 && !r.overlap), endRuns);

  // A phone held sideways: drawn at its own height (not squashed), JUMP and DUCK round in the bottom corners,
  // GIVE UP on screen, and turning the phone mid-run keeps the run going with no error.
  const turn = await open(375, 812);
  await boot(turn.page, { drive: CAREFUL, speed: 1 });
  await sleep(1500);
  const shapes = [];
  for (const [w, h] of [[812, 375], [667, 320], [375, 812], [812, 375]]) {
    await turn.page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await sleep(700);
    const s = await turn.page.evaluate(() => {
      const c = document.getElementById("game");
      const st = window.__state;
      return { bufW: c.width, bufH: c.height, phase: st.phase, x: st.x, t: st.targets, dpr: window.devicePixelRatio };
    });
    shapes.push({ w, h, ...s });
  }
  const fits = (s) => s.bufH === Math.round(s.h * Math.min(2, s.dpr)) && s.bufW === Math.round(s.w * Math.min(2, s.dpr))
    && s.t.duckX < s.w * 0.25 && s.t.jumpX > s.w * 0.75 && s.t.duckY > s.h * 0.6 && s.t.jumpY > s.h * 0.6 && s.t.jumpY < s.h && s.t.giveY > 0 && s.t.giveY < s.h * 0.3;
  check("held sideways the page draws at the screen's own size, JUMP and DUCK stay in the bottom corners and GIVE UP at the top", shapes.every(fits), shapes.map((s) => ({ w: s.w, h: s.h, buf: [s.bufW, s.bufH], duck: [s.t.duckX, s.t.duckY], jump: [s.t.jumpX, s.t.jumpY], give: s.t.giveY })));
  check("turning the phone mid-run keeps the run going, with no page error", shapes.every((s) => s.phase === "play") && shapes[3].x > shapes[0].x && turn.errors.length === 0, { phases: shapes.map((s) => s.phase), xs: shapes.map((s) => Math.round(s.x)), errors: turn.errors });
  check("held sideways the octopus stays clear of JUMP and DUCK", !(await turn.page.evaluate(() => !!window.__octoTouched)));
  const sideRun = await runDrive(turn.page, CAREFUL, 36);
  const sideRig = await turn.page.evaluate(() => ({ gap: window.__washerGap, off: !!window.__washerOff, touched: !!window.__octoTouched }));
  check("held sideways a careful run wins, Bob's rig stays on the dome and off the walkway, and the octopus stays clear of the buttons", sideRun.phase === "win" && sideRig.gap > 4 && sideRig.gap < 1e9 && !sideRig.off && !sideRig.touched, { sideRun, sideRig });
  await turn.ctx.close();

  const desk = await open(1100, 800);
  await boot(desk.page, { speed: 1 });
  await sleep(1200);
  const deskEl = await desk.page.$("#game");
  await deskEl.screenshot({ path: join(shots, "feel-desktop-run.png") });
  check("no page errors on the desktop", desk.errors.length === 0, desk.errors);
  await desk.ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit feel ok");

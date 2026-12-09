/**
 * Mops's knowing line at the fur (Brian 2026-12-04, "A": if the guard came to the room that night, Mops's line at the fur
 * is a knowing one; 2026-12-08, Snack Quest Chat, the words: "Busy night, huh?"). src/modules/party-cleanup.js knowsTonight,
 * party.js `guardCameHome`, party-lines.js "mops-fur-knowing".
 *   1. A night with no guard at his room: at the first tuft Mops still says "Fur?".
 *   2. A guard came to his room (the party alarm's guard followed him home): party.js marks it, ↺ in the cleanup keeps it,
 *      and at the first tuft Mops says "Busy night, huh?" instead, and then the fur goes on as before ("No, no, no.").
 *   3. The cleanup after the alarm's own ending ("Keep going") is always a knowing one.
 *   4. The words are the approved ones, in the lines file and on Brian's sheet.
 *   node tests/fur-knowing-line.mjs
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { startGame, sleep, root } from "./game-page.mjs";

const g = await startGame({ port: 9663, name: "fur-knowing-line" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const C = await import(join(root, "src", "modules", "party-cleanup.js"));
const L = await import(join(root, "src", "modules", "party-lines.js"));
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

async function open(beat) {
  const o = await g.open("?beat=" + beat, PHONE);
  await sleep(1400);
  await o.page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const ss = window.__ss,
      n = ss.op;
    window.__st = () => {
      const p = n.ch1PartyNow;
      return { scene: p ? p.scene : "", alarm: p && p.alarm ? p.alarm.phase : "", room: n.room, ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : "", who: n.cur && n.cur.b ? n.cur.b.who : "", text: n.cur && n.cur.b ? n.cur.b.text : "", jail: !!(n.cur && n.cur.id === "jail"), act: n.act ? n.act.verb + " · " + n.act.cap : "", card: !!(p && p.card), guard: !!(p && p.alarm && p.alarm.homeGuard), cameHome: !!(p && p.guardCameHome), ti: p && p.clean ? p.clean.ti : null };
    };
    let up = 0;
    window.__run = (f, max = 30, tapLines = true) => {
      const lines = [];
      for (let i = 0; i <= max * 60; i++) {
        const s = window.__st();
        s.cur === "bub" && lines[lines.length - 1] !== s.who + ": " + s.text && lines.push(s.who + ": " + s.text);
        if (f(s, i / 60)) return { ...s, t: i / 60, lines };
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") ? (up += 1 / 60) : (up = 0);
        tapLines && up > 0.6 && (ss.opTap(), (up = 0));
        ss.tick(1 / 60);
      }
      return { ...window.__st(), t: -1, lines };
    };
  });
  return o;
}
const run = (page, f, max = 30, tap = true) => page.evaluate(`window.__run(${f}, ${max}, ${tap})`);
// In the cleanup with control: his first wring done a while ago, so the first tuft shows now (party-cleanup.js tick).
const toFur = (page) =>
  page.evaluate(() => {
    const c = window.__ss.op.ch1PartyNow.clean;
    c.wrung = 1;
    c.sinceWring = 10;
    c.beard = 0;
  });

// ---------- 4. the words ----------
{
  const k = L.PARTY_LINES.find((l) => l.id === "mops-fur-knowing");
  g.check('the knowing line is "Busy night, huh?", Mops\'s, approved with Brian\'s own words named', !!k && k.text === "Busy night, huh?" && k.who === "mops" && k.status === "approved" && /2026-12-08/.test(k.source) && /Busy night, huh\?/.test(k.source), k);
  const sheet = readFileSync(join(root, "docs", "PARTY-LINES-FOR-BRIAN.md"), "utf8");
  g.check("Brian's sheet has it as approved", /\| Busy night, huh\? \| mops \| two \| approved \|/.test(sheet));
  g.check('"Fur?" is unchanged for a night with no guard', L.partyLine("mops-fur") === "Fur?");
  g.check("the rule: no guard tonight is Fur?, a guard at his room or the alarm's ending is the knowing line", C.furLineId({}) === "mops-fur" && C.furLineId({ guardCameHome: true }) === "mops-fur-knowing" && C.furLineId({ cleanFrom: "alarm" }) === "mops-fur-knowing" && C.furLineId({ cleanFrom: "close" }) === "mops-fur");
}

// ---------- 1. no guard tonight: "Fur?" ----------
{
  const { page, errors } = await open("party:P9");
  await run(page, (s) => s.ctrl && s.room === "hall", 8);
  await toFur(page);
  const s = await run(page, (q) => q.cur === "bub", 4, false);
  g.check('1. no guard came to his room tonight: at the first tuft Mops says "Fur?"', s.who === "mops" && s.text === "Fur?" && !s.cameHome, s);
  g.check("no errors (1)", errors.length === 0, errors);
  await page.close();
}

// ---------- 2. the guard followed him home: the knowing line ----------
{
  const { page, errors } = await open("party:P7");
  await run(page, (s) => s.alarm === "search", 5);
  await page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [hall.SPOTS.doorway.x, hall.SPOTS.doorway.y + 4]);
  await run(page, (s) => s.room === "closet", 6);
  const guard = await run(page, (s) => s.guard || s.jail, 6);
  g.check("2. the guard comes into his room, and the party marks it (guardCameHome)", guard.guard && guard.cameHome && !guard.jail, guard);
  // ↺ in the cleanup (P9) keeps what happened tonight (the night's state carried into the cleanup's restart point; not the
  // alarm's own ending, so only the mark says a guard came)
  await page.evaluate(() => ((window.__ss.op.ch1PartyNow.scene = "P9"), window.SSQ.beat("ch1-party").restart()));
  const inHall = await run(page, (s) => s.ctrl && s.room === "hall" && s.scene === "P9", 10);
  g.check("2. ↺ in the cleanup still knows a guard came to his room", inHall.cameHome, inHall);
  await toFur(page);
  const s = await run(page, (q) => q.cur === "bub", 4, false);
  g.check('2. at the first tuft Mops says "Busy night, huh?" (and not "Fur?")', s.who === "mops" && s.text === "Busy night, huh?", s);
  if (process.env.SSQ_SHOTS) await page.screenshot({ path: join(process.env.SSQ_SHOTS, "fur-knowing-line.png"), type: "png" });
  const after = await run(page, (q) => q.ti >= 1, 12);
  g.check('2. then the fur goes on as before: the vent takes the tuft, "No, no, no.", the trail starts', after.ti >= 1 && after.lines[0] === "mops: Busy night, huh?" && after.lines.includes("mops: No, no, no.") && !after.lines.includes("mops: Fur?"), after.lines);
  g.check("no errors (2)", errors.length === 0, errors);
  await page.close();
}

// ---------- 3. the cleanup after the alarm's ending ----------
{
  const { page, errors } = await open("party:P8a");
  const s0 = await run(page, (s) => s.ctrl && s.room === "hall" && s.scene === "P9", 20);
  g.check("3. \"Keep going\" after the alarm leads to the cleanup", s0.t >= 0, s0);
  await toFur(page);
  const s = await run(page, (q) => q.cur === "bub", 4, false);
  g.check('3. the cleanup after the alarm\'s ending: "Busy night, huh?"', s.who === "mops" && s.text === "Busy night, huh?", s);
  g.check("no errors (3)", errors.length === 0, errors);
  await page.close();
}

await g.finish("fur-knowing-line");

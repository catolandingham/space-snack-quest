/**
 * Music for the six quiet stretches of Chapter 1 (Brian 2026-12-08, "your picks"; music-picks.js STRETCHES, played by
 * stretch-music.js). At each stretch the right track is the music playing now, looped, through the music level; it
 * stops (or crossfades into the next stretch's track) when the stretch ends; it never plays while sound is off; and it
 * gives way to the toy tape.
 *   SSQ_PORT_OFFSET=1100 node tests/silent-stretch-music.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9614, name: "silent-stretch-music" });
const VIEW = { width: 1280, height: 800 };
const bed = (page) => page.evaluate(() => ({ ...window.SSQ.stretchMusic.debug(), room: window.__ss.op.room, sound: window.SSQ.engine().soundState() }));
async function until(page, ok, ms = 5000) {
  let d = await bed(page);
  for (let t = 0; t < ms && !ok(d); t += 100) (await sleep(100), (d = await bed(page)));
  return d;
}
const jump = (page, beat, step) => page.evaluate(({ beat, step }) => window.SSQ.beat(beat).jump(step), { beat, step });
// Each stretch: where it opens, its track, and how it ends (a jump to the next step, as the story moves on).
const STRETCHES = [
  { name: "the office (escape night)", url: "?beat=escape:computer", cue: "office", file: "music/investigations.mp3", end: ["ch1-escape", "tobar"], after: "" },
  { name: "Mops's vent room (escape night)", url: "?beat=escape:wall", cue: "vent", file: "music/heartwarming.mp3", end: ["ch1-escape", "grab"], after: "" },
  { name: "Mops's vent room (pickup day)", url: "?beat=pickup:horns", cue: "vent", file: "music/heartwarming.mp3", end: ["ch1-pickup", "pickbox"], after: "" },
  { name: "the keypad hallway (escape night)", url: "?beat=escape:pad", cue: "keypad", file: "music/thinking-music.mp3", end: ["ch1-escape", "computer"], after: "office" },
  { name: "the loading bay hide (Day 2)", url: "?beat=bay:sneak", cue: "bayhide", file: "music/mystery-bazaar.mp3", end: ["ch1-bay", "home"], after: "" },
  { name: "the photo wall (Day 2 evening)", url: "?beat=evening:37", cue: "photos", file: "music/fluffing-a-duck.mp3", end: ["ch1-evening", "dodge"], after: "" },
];

for (const s of STRETCHES) {
  const { page, errors } = await g.open(s.url, VIEW);
  await sleep(600);
  const silent = await bed(page);
  g.check(`${s.name}: nothing plays while sound is off`, silent.sound !== "on" && !silent.playing && silent.starts === 0, silent);
  await page.click("#ss-sound");
  const on = await until(page, (d) => d.playing && d.gain > 0.95);
  g.check(`${s.name}: sound on, ${s.file} is the music playing, looped, at full level through the music level`, on.stretch === s.cue && on.playing && on.cue === s.cue && on.file === s.file && on.loop && on.loop.on && on.loop.to > 30 && on.gain > 0.95 && on.via === "music", on);
  if (s.cue === "bayhide") {
    const mn = await page.evaluate(() => window.SSQ.musicNow().cue);
    g.check(`${s.name}: Sneaky Snitch gives way to it (the music element's cue is quiet in the hide)`, mn === "", mn);
  }
  if (s.cue === "vent" && /pickup/.test(s.url)) {
    // the toy tape (the baby singing it plays): the vent room's track goes quiet under it and comes back after
    // (a double tap on the drawn recorder on Mops's desk, as tests/tape-desk.mjs does it)
    const taped = await page.evaluate(() => {
      const ss = window.__ss,
        B = window.SSQ.beat("ch1-pickup");
      ss.drawFrame();
      const box = B.debug().drew.recorder.tapBox,
        cx = (box.x0 + box.x1) / 2,
        cy = (box.y0 + box.y1) / 2;
      ss.tapAt(cx, cy, true);
      ss.tick(0.05);
      ss.tapAt(cx, cy, true);
      ss.tick(0.05);
      return { on: !!B.debug().state.tapeOn, now: window.SSQ.babyNow() };
    });
    g.check(`${s.name}: a double tap on the toy tape recorder plays it`, taped.on && taped.now === "singing", taped);
    const tape = await until(page, (d) => !d.playing, 3000);
    g.check(`${s.name}: the toy tape plays alone (the track goes quiet)`, !tape.playing && tape.why === "tape", tape);
    await page.evaluate(() => window.SSQ.stopBaby());
    const back = await until(page, (d) => d.playing && d.gain > 0.95, 3000);
    g.check(`${s.name}: after the tape the track comes back`, back.playing && back.cue === "vent", back);
  }
  await jump(page, ...s.end);
  const ended = await until(page, (d) => (s.after ? d.cue === s.after && d.fading === 0 : !d.playing && d.fading === 0), 4000);
  g.check(
    s.after ? `${s.name}: when the stretch ends it crossfades into the next stretch's track (${s.after})` : `${s.name}: when the stretch ends the track fades out and stops`,
    s.after ? ended.cue === s.after && ended.playing : !ended.playing && ended.fading === 0 && ended.stretch === "",
    ended,
  );
  await jump(page, ...(s.url.includes("pickup") ? ["ch1-pickup", "horns"] : s.url.includes("bay:") ? ["ch1-bay", "sneak"] : s.url.includes("evening") ? ["ch1-evening", "wall"] : ["ch1-escape", s.url.split(":")[1]]));
  const again = await until(page, (d) => d.playing && d.cue === s.cue, 4000);
  g.check(`${s.name}: back in the stretch, its track plays again`, again.playing && again.cue === s.cue, again);
  await page.click("#ss-sound");
  const off = await until(page, (d) => !d.playing, 2000);
  g.check(`${s.name}: the sound button off stops it at once`, !off.playing && off.sound !== "on", off);
  g.check(`${s.name}: no page errors`, errors.length === 0, errors);
  await page.close();
}

// The Mop-Off: from its START board to GO ON. (Its full screen covers the sound button, so sound goes on first.)
{
  const { page, errors } = await g.open("?beat=escape:mop", VIEW);
  await sleep(600);
  await page.click("#ss-sound");
  await sleep(300);
  const before = await bed(page);
  g.check("the Mop-Off: nothing of its track while Mops mops before it", !before.playing && before.stretch === "", before);
  await jump(page, "ch1-escape", "mopoff");
  const on = await until(page, (d) => d.playing && d.gain > 0.95);
  const intro = await page.evaluate(() => window.__ss.op.ch1Escape.game.phase);
  g.check("the Mop-Off: on its START board, Monkeys Spinning Monkeys plays, looped, at full level", intro === "intro" && on.cue === "mopoff" && on.file === "music/monkeys-spinning-monkeys.mp3" && on.loop && on.loop.on && on.gain > 0.95, { intro, on });
  await page.click("#mopoff2-start");
  // (straight to the round's last moment: it runs from his first swipe, so the clock is set as if he had swiped)
  await page.evaluate(() => Object.assign(window.__ss.op.ch1Escape.game, { phase: "play", t: 29.8 }));
  let over = null;
  for (let i = 0; i < 60 && !over; i++) {
    await sleep(100);
    over = await page.evaluate(() => (window.__ss.op.ch1Escape.game.phase === "over" && document.querySelector("#mopoff2-board").style.display === "block" ? true : null));
  }
  const atBoard = await bed(page);
  g.check("the Mop-Off: it plays through the round and on the end board", !!over && atBoard.playing && atBoard.cue === "mopoff", { over, atBoard });
  await page.click("#mopoff2-goon");
  const ended = await until(page, (d) => !d.playing && d.fading === 0, 4000);
  const step = await page.evaluate(() => window.__ss.op.ch1Escape.step);
  g.check("the Mop-Off: GO ON, and the track fades out and stops", step !== "mopoff" && !ended.playing && ended.fading === 0, { step, ended });
  g.check("the Mop-Off: no page errors", errors.length === 0, errors);
  await page.close();
}

// Places that are not one of the six stay as they were: the home morning and the bay after the hide.
{
  const { page, errors } = await g.open("?beat=bay:home", VIEW);
  await sleep(600);
  await page.click("#ss-sound");
  await sleep(2500);
  const d = await bed(page);
  const mn = await page.evaluate(() => window.SSQ.musicNow().cue);
  g.check("out of the plant (bay:home): no stretch track; Sneaky Snitch is the music, as before", !d.playing && d.stretch === "" && mn === "sneak", { d, mn });
  g.check("bay:home: no page errors", errors.length === 0, errors);
  await page.close();
}

await g.finish("silent-stretch-music");

/**
 * The music pass (Brian 2026-11-29, the sound review): Joe's theme on the opening cards, Sneaky Snitch through
 * the lunch hand-over, Morning only from the Day 2 speaker, and the two levels (bedtime snore, baby babble).
 * Loudness is the file's measured LUFS plus the gain, the same way the review measured it.
 *   SSQ_PORT_OFFSET=3500 node tests/music-pass.mjs
 */
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const P = await import(join(root, "src", "modules", "music-picks.js"));
const { BEDTIME_SOUND } = await import(join(root, "src", "modules", "bedtime-story-sound.js"));
const { BABY_SOUNDS } = await import(join(root, "src", "modules", "baby-voice.js"));
const { MIX } = await import(join(root, "src", "modules", "sound-mix.js"));
const g = await startGame({ port: 9310, name: "music-pass" });

const db = (gain) => 20 * Math.log10(gain);
// ffmpeg loudnorm, whole file, 2026-11-30.
const THEME_LUFS = -17.12;
const BABBLE_LUFS = -28.18;
const BABBLE_TP = -5.31; // ffmpeg true peak of sounds/baby-babble.mp3
const MASTER = 1; // the master level since 2026-11-30 (it was 0.5; the limiter in sound-out.js sits after it)
const themePlayed = THEME_LUFS + db(1 * MIX.music * MASTER);
const babbleChain = BABY_SOUNDS.babble.level * MIX.effects * MASTER;
const babblePlayed = BABBLE_LUFS + db(babbleChain);
const babblePeak = BABBLE_TP + db(babbleChain);

g.check("the home rotation is Carefree then Rainbows, and the gift uses the same list", JSON.stringify(P.listFor("home")) === JSON.stringify(["carefreeOnce", "rainbowsOnce"]) && JSON.stringify(P.listFor("gift")) === JSON.stringify(P.listFor("home")) && !P.listFor("home").includes("morningOnce"));
g.check('Morning plays from the Day 2 speaker only (the "day2am" row)', P.fileFor("day2am") === "music/morning.mp3" && P.listFor("day2am").length === 1);
g.check("the bedtime snore gain is 0.8 (it was 2.5)", BEDTIME_SOUND.snore === 0.8);
g.check("baby babble gain is 2.2: played a little under the theme (its peak after the limiter, under -1 dBFS, is measured on the real file in tests/sound-out.mjs); singing stays 0.9", BABY_SOUNDS.babble.level === 2.2 && babblePeak < 3 && babblePlayed < themePlayed && BABY_SOUNDS.singing.level === 0.9, { themePlayed, babblePlayed, babblePeak, level: BABY_SOUNDS.babble.level });

// The opening cards keep the title's visit, so Joe's theme carries on and home's turn is not taken.
{
  P.newVisits();
  const el = { src: "music/main-theme-from-brian.mp3", currentTime: 4, ended: false };
  P.seeCue("title", 0);
  P.seeCue("title", 2);
  P.keepInSpan(el, "title"); // the visit starts: the tune seeks to its start once
  el.currentTime = 4;
  const onTitle = P.keepInSpan(el, "title");
  P.openingCards(true);
  P.seeCue("home", 3);
  P.seeCue("home", 5);
  const cards = P.visitNow();
  const still = P.keepInSpan(el, "home");
  P.openingCards(false);
  P.seeCue("home", 6);
  P.seeCue("home", 8);
  const firstHome = P.visitNow();
  P.seeCue("", 9);
  P.seeCue("", 11);
  P.seeCue("home", 12);
  P.seeCue("home", 14);
  const secondHome = P.visitNow();
  g.check("on the opening cards the cue home keeps Joe's theme and does not move the playhead", cards.file === "music/main-theme-from-brian.mp3" && cards.cue === "title" && onTitle > 0 && still > 0 && el.currentTime === 4, { cards, onTitle, still, t: el.currentTime });
  g.check("after the cards, the first real visit home is Carefree and the second is Rainbows", firstHome.file === "music/carefree.mp3" && secondHome.file === "music/rainbows.mp3", { firstHome, secondHome });
  P.newVisits();
}

const { page, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await page.click("#ss-sound");
await sleep(400);

const snore = await page.evaluate(async (level) => {
  const m = window.SSQ.morningSound;
  // The snore is made from random noise (synth.js: the noise buffer and the start offset use Math.random), and each
  // measure() builds a fresh offline context. Two measures with different noise differ by about +-20% in peak, so
  // the ratio check failed about 1 run in 6. Both measures now get the same seeded noise, so the only thing that
  // differs between them is the level, which is what the check is about.
  const real = Math.random;
  const seeded = () => {
    let a = 0x9e3779b9;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  try {
    seeded();
    const loud = await m.measure("snore", { level: 2.5 });
    seeded();
    const now = await m.measure("snore", { level });
    return { loud, now };
  } finally {
    Math.random = real;
  }
}, BEDTIME_SOUND.snore);
g.check("the bedtime snore at 0.8 peaks well under the old 2.5 level, and it is still a real sound", snore.now && snore.loud && snore.now.peak < snore.loud.peak * 0.4 && snore.now.peak > 0.15, snore);

async function jump(beat) {
  await page.evaluate((b) => {
    window.__ss.ch1JumpBeat(b);
    for (let i = 0; i < 8; i++) window.__ss.tick(0.05);
  }, beat);
}
const carry = () => page.evaluate(() => window.SSQ.beat("ch1-lunch").debug().carry);

await jump(25);
let hall = await carry();
g.check("in the hall sneak the hand-over player is quiet (the music element has Sneaky Snitch)", hall && hall.playing === false, hall);

await jump(26);
let give = null;
for (let i = 0; i < 40 && !(give && give.playing); i++) {
  await sleep(100);
  await page.evaluate(() => window.__ss.tick(0.05));
  give = await carry();
}
g.check("at GIVE · lunch, Sneaky Snitch is playing (it does not cut off)", !!give && give.playing && /sneaky-snitch/.test(give.file) && give.gain > 0.5, give);

await page.evaluate(() => {
  window.SSQ.beat("ch1-lunch").jump("back");
  window.__ss.tick(0.05);
});
const fading = await carry();
g.check("leaving the hand-over fades Sneaky Snitch (it is still playing, not cut)", !!fading && fading.playing && fading.fading === true, fading);
await page.evaluate(() => {
  for (let i = 0; i < 30; i++) window.__ss.tick(0.05);
});
const gone = await carry();
g.check("the fade ends and the file stops", !!gone && gone.playing === false, gone);

g.check("no page errors", errors.length === 0, errors);
await g.finish("music-pass");

/**
 * Which music plays where, and which stretch of its file: one table, so a swap, or a new music file, is one line
 * (Brian 2026-11-26: showing 6, "I don't think we should default to the vocal part of this song"; his own two songs;
 * "C: everywhere at home"; then his final picks of that day, from his music page and in chat).
 *
 * The music files (music/; credits in music/CREDITS.txt and the README). Loudness: ffmpeg ebur128, whole file; `match`
 * brings each to Joe's theme's loudness (-17.1 LUFS).
 *   theme     main-theme-from-brian.mp3, Joe's song, 3:54. No words 0:00 to 0:19 (the opening tune; the music starts
 *             at 0:01 and dips quiet at 0:18.5) and about 2:33 to 2:59; sung otherwise (judged with a speech-to-text
 *             program, whisper.cpp on this Mac, and spectrum pictures of the stereo's middle against its sides: a
 *             curving middle-only voice line starts at 0:19.5; edges are estimates).
 *   floating  goating-in-space.mp3, "Floating in Space, Brian's song made with Suno, 2026-11-28", his final recording
 *             of Floating in Space (Brian 2026-11-28, Snack Quest Chat; the file name stays, so its link does not
 *             change), 1:52, sung almost all through, -15.7 LUFS (matched to the one before it, metadata stripped).
 *             Its words: verse 1 (Stormtop, Star Pies, the crate), the floating chorus, verse 2 (the goat with a mop,
 *             the Ganitor), the goating chorus, the floating chorus, and a last chorus to Mars with the Guardians. (The
 *             earlier recordings left the repo and never come back.)
 *   band      stormtop-sylvania.mp3, "Stormtop-Sylvania, Brian's song made with Suno, 2026-11-26", for the Croc Boys,
 *             2:00, sung all through, -15.1 LUFS.
 *   Kevin MacLeod (incompetech.com), CC BY 4.0, Brian's picks of 2026-11-26, 112 kbps:
 *   funky     funky-chunk.mp3, "Funky Chunk", cut to its first 1:10 with a 3 s fade (the band's songs last a minute
 *             each; the whole is 3:59), -13.8 LUFS.
 *   lobby     lobby-time.mp3, "Lobby Time", 3:13, -17.3 LUFS.
 *   odyssey   odyssey.mp3, "Odyssey", cut to its first 1:15 with a 3 s fade (the TV story is under a minute; the
 *             whole is 5:06), -16.8 LUFS.
 *   sneaky    sneaky-snitch.mp3, "Sneaky Snitch", 2:17, -17.9 LUFS.
 *   carefree  carefree.mp3, "Carefree", 3:25, -20.6 LUFS.
 *   sting     der-kleber-sting.mp3, "Der Kleber Sting", 0:08, -12.2 LUFS.
 *   morning   morning.mp3, "Morning", 2:33, -18.5 LUFS.
 *   rainbows  rainbows.mp3, "Rainbows", 3:39, -15.7 LUFS.
 *   reawakening  reawakening.mp3, "Reawakening", 3:34, -35.6 LUFS (very quiet).
 *   runamok   run-amok.mp3, "Run Amok", 1:47, re-encoded at 112 kbps (Brian 2026-11-26: the octopus chase), -16.6 LUFS.
 *   mopshum   mops-hum.mp3, Mops's hum at closing time (Brian 2026-11-26): recorded for the game, pitched down to
 *             sound like Mops, his goat bleat, then more of the hum; 0:32, mono, -18.8 LUFS. Played quiet and muffled.
 * A span plays from `from` to `to` seconds and goes back to `from` (a short fade at the end and the start), or,
 * `once`, plays to `to` a single time, fades out, and stays quiet until the next visit (Brian: "I don't think it should
 * play all the way thru a lot of times").
 */

// Each file, and how much it is turned up or down to sound as loud as Joe's theme.
export const MUSIC_FILES = Object.freeze({
  theme: Object.freeze({ url: "music/main-theme-from-brian.mp3", match: 1 }),
  floating: Object.freeze({ url: "music/goating-in-space.mp3", match: 0.85 }),
  band: Object.freeze({ url: "music/stormtop-sylvania.mp3", match: 0.79 }),
  funky: Object.freeze({ url: "music/funky-chunk.mp3", match: 0.68 }),
  lobby: Object.freeze({ url: "music/lobby-time.mp3", match: 0.98 }),
  odyssey: Object.freeze({ url: "music/odyssey.mp3", match: 0.95 }),
  sneaky: Object.freeze({ url: "music/sneaky-snitch.mp3", match: 1.1 }),
  carefree: Object.freeze({ url: "music/carefree.mp3", match: 1.5 }),
  sting: Object.freeze({ url: "music/der-kleber-sting.mp3", match: 0.57 }),
  morning: Object.freeze({ url: "music/morning.mp3", match: 1.17 }),
  rainbows: Object.freeze({ url: "music/rainbows.mp3", match: 0.85 }),
  // (a very quiet track, -35.6 LUFS: turned up 12 dB, not the full 18.5, so its hiss stays down)
  runamok: Object.freeze({ url: "music/run-amok.mp3", match: 0.94 }),
  mopshum: Object.freeze({ url: "music/mops-hum.mp3", match: 1 }),
  // the six quiet stretches of Chapter 1 (Brian 2026-12-08, "your picks"): each file is already set to -17.1 LUFS
  investigations: Object.freeze({ url: "music/investigations.mp3", match: 1 }),
  heartwarming: Object.freeze({ url: "music/heartwarming.mp3", match: 1 }),
  thinking: Object.freeze({ url: "music/thinking-music.mp3", match: 1 }),
  bazaar: Object.freeze({ url: "music/mystery-bazaar.mp3", match: 1 }),
  duck: Object.freeze({ url: "music/fluffing-a-duck.mp3", match: 1 }),
  monkeys: Object.freeze({ url: "music/monkeys-spinning-monkeys.mp3", match: 1 }),
  reawakening: Object.freeze({ url: "music/reawakening.mp3", match: 4 }),
});
// Stretches of the files that can be picked.
export const SPANS = Object.freeze({
  themeTune: Object.freeze({ file: "theme", from: 1.0, to: 18.5, words: false }),
  themeBreak: Object.freeze({ file: "theme", from: 154, to: 178, words: false }), // an option, not used
  // bedtime (Brian 2026-11-26, #37: "The song I liked playing during the flashback was the original theme song"): Joe's
  // song from its opening tune, sung part and all, once (the file is 3:54.6); it starts as Squatch asks "Tell me about
  // when we first met?", so the singing (from 0:19.5) comes in about 19.5 s later (HOLD, then 18.5 s of opening tune),
  // over the crate story's pictures
  themeSong: Object.freeze({ file: "theme", from: 1.0, to: 233.5, words: true, once: true }),
  // `to`: where the last sung word ends (110.9 s: the held last "space", centred, ends as the band's last hit comes in;
  // whisper.cpp word times and the middle-against-sides loudness, 2026-11-28). `bleats`: seconds where Mops's goat
  // bleat plays over it, in the two breaths between sung lines that word times show (0.7 s each): 39.2 after the first
  // chorus's "I'm floating in space", and 105.5 after the last chorus's "It's our favorite place". Near 59 to 60 s,
  // before the goat chorus, the band thins out but the voice sings straight through ("Every night it's true"), so no
  // bleat there. Estimates to about 0.2 s; not checked by ear.
  //
  // `sung`: the morning sing-along's lyric times (Brian 2026-11-29, morning.js): seconds into the file where the voice
  // starts each sung "I'm floating in space" of the first two choruses. `chorusEnd`: where the last of them ("...space")
  // has died away. Squatch's sung bubble comes up on one of these. Checked 2026-11-29 from our own word times
  // (faster-whisper small.en and medium.en, on the full mix and on the voice alone, split out with Demucs) and the voice's
  // own loudness (Demucs voice, 20 ms steps); the song's beat is 116 a minute (0.517 s), and every line starts one bar
  // (4 beats) after the one before it in a pair:
  //   line                     "I'm" starts (4 word-time runs)   voice rises   "floating" starts   final   (brief said)
  //   1  chorus 1, first       21.80-21.84 (silence included)    22.38         22.58-22.64         22.4    22.8
  //   2  chorus 1, second      24.52-24.60                       (no gap)      24.74-24.78         24.55   24.9
  //   3  chorus 2, first       37.02-37.04                       (no gap)      37.16-37.20         37.05   37.5
  //   4  chorus 2, second      39.00-39.04                       (no gap)      39.20               39.0    40.3
  //   chorus end: "space" ends 40.72-40.74; the voice falls silent by 40.86                        40.8
  // About 0.1 s either way (whisper's word edges; the voice of lines 2 to 4 runs straight on from the line before, so
  // their starts are whisper's alone). Line 4 is at 39.0, not 40.3: all four runs agree, and 40.3 is not on the song's
  // bar (lines 1 to 2 and 3 to 4 are each one bar, 2.07 s, apart). Found on the way: the bleat at 39.2 was
  // not in a breath; it lands on line 4's "floating" (the voice sings straight through from 36.4 to 40.86).
  // The third chorus sings the line again at about 76.2 and 78.3 (word times on the mix only); the morning does not
  // wait that long (morning.js SING_WAIT_MOST). `bpm` and `beatAt` (the first beat, seconds): the beat Squatch and Mops
  // bop to (the loudness rises' repeat time over 5 to 45 s, folded to find where the beats fall; 2026-11-29).
  // Brian 2026-11-29 ("1": move it just after the chorus): the first bleat moves from 39.2 (on line 4's "floating", and on
  // Squatch's second sung line) to 40.9, just after the voice falls silent at 40.86.
  floatingOnce: Object.freeze({ file: "floating", from: 0, to: 110.9, words: true, once: true, bleats: Object.freeze([40.9, 105.5]), sung: Object.freeze([22.4, 24.55, 37.05, 39.0]), chorusEnd: 40.8, bpm: 116, beatAt: 0.477 }),
  carefreeOnce: Object.freeze({ file: "carefree", from: 0, to: 205, words: false, once: true }),
  morningOnce: Object.freeze({ file: "morning", from: 0, to: 153, words: false, once: true }),
  rainbowsOnce: Object.freeze({ file: "rainbows", from: 0, to: 219, words: false, once: true }),
  reawakeningOnce: Object.freeze({ file: "reawakening", from: 0, to: 214, words: false, once: true }), // an option, not used since 2026-11-26
  // `bpm`: the beat the Croc Boys bob to while it plays (party-art.js drawBand). Estimated 2026-11-26 from 40 s of each
  // file (the loudness rises' repeat time): Stormtop-Sylvania about 160 a minute, Funky Chunk about 115.
  bandSong: Object.freeze({ file: "band", from: 0, to: 119.6, words: true, bpm: 160 }), // ends on its count, "...six."
  funkySong: Object.freeze({ file: "funky", from: 0, to: 70, words: false, bpm: 115 }),
  lobbyLoop: Object.freeze({ file: "lobby", from: 0, to: 193, words: false }),
  odysseyOnce: Object.freeze({ file: "odyssey", from: 0, to: 75, words: false, once: true }),
  sneakyLoop: Object.freeze({ file: "sneaky", from: 0, to: 136.5, words: false }),
  stingOnce: Object.freeze({ file: "sting", from: 0, to: 8, words: false, once: true }),
  runAmokLoop: Object.freeze({ file: "runamok", from: 0, to: 107, words: false }),
  // the whole file, round and round (party-sound.js hum: quiet and muffled)
  mopsHumLoop: Object.freeze({ file: "mopshum", from: 0, to: 32.1, words: false }),
  // the six quiet stretches (STRETCHES below): each whole file, round and round (the silence at each end was trimmed
  // when the file was made, so the loop has no gap)
  officeLoop: Object.freeze({ file: "investigations", from: 0, to: 92.68, words: false }),
  ventLoop: Object.freeze({ file: "heartwarming", from: 0, to: 69.37, words: false }),
  keypadLoop: Object.freeze({ file: "thinking", from: 0, to: 192.87, words: false }),
  bayHideLoop: Object.freeze({ file: "bazaar", from: 0, to: 155.56, words: false }),
  photoWallLoop: Object.freeze({ file: "duck", from: 0, to: 64.99, words: false }),
  mopOffLoop: Object.freeze({ file: "monkeys", from: 0, to: 125.07, words: false }),
});
/**
 * Every moment music plays. A list is stepped through in order, one track a visit, round and round. null is
 * silence.
 *   title    the title screen (the older program's "title" cue, src/game/00-core.js warmWhy)
 *   morning  Day 1's morning at home, from the Dog Zylan line to "That evening..." (home-music.js): the first time
 *            Squatch is home on day one, so Floating in Space (Brian 2026-11-26: only there)
 *   home     every other daytime visit home (the "home" cue, and the talk at home after the party: party.js musicCue):
 *            the next track of the home rotation each visit, Carefree, then Rainbows, then Carefree again (Brian:
 *            "so it isn't repetitive"). Morning is not in this rotation: it plays only from the Day 2 wall speaker
 *            (day2am). Brian approved that on 2026-11-29 (the sound review).
 *   bedtime  the bedtime story (beat 21: bedtime-story.js says when it is showing, bridge.js makes the cue "bedtime"):
 *            Joe's theme with its singing, from Squatch's ask (Brian 2026-11-26, #37; it was Reawakening)
 *   day2am   Day 2's home morning, after the station PA (home-morning.js musicCue; Brian 2026-11-26, #41: "then the
 *            music from the speaker"): Kevin MacLeod's "Morning", once, as if the speaker plays it. Its own place, so
 *            the home rotation is not stepped on by it; quiet as the room comes up and while the PA talks.
 *   gift     the gift, out at home: the same visit as home (MUSIC_PLACE), so the home track carries on
 *   heart    the heart moments: the same visit as home (MUSIC_PLACE, Brian 2026-11-26 #32), so the home track carries
 *            on through them
 *   tv       the TV story (beat 20; tv-story.js says when it is showing)
 *   hall     the party hall with no party going on (the Day 2 hall)
 *   sneak    sneaking: the night sneak and the lunch sneak (the older program's sneak cue), and P2's sneak to the
 *            plant at the party (party.js musicCue). In P4, the flyer sneak, the band plays: the band's song wins.
 *   caught   the FUR! moment at the party: the sting, once (party-sound.js)
 *   band     the Croc Boys on the stage (Brian 2026-11-26, band order): Funky Chunk until he dances, Stormtop-Sylvania
 *            while he dances, then Funky Chunk again; a song that comes back carries on where it stopped, never
 *            from the top (party-band-order.js chooses, party-sound.js plays)
 *   chase    the octopus chase (Brian 2026-11-26, sample A): the band fades out and Run Amok plays until the chase
 *            ends (party-sound.js chase)
 *   parkour  Spacesuit Parkour, the side game (Brian 2026-12-06): Run Amok, the chase's track, round and round during
 *            the run, from his first tap or key; it fades out when the end card comes up (spacesuit-feel.js)
 *   closing-hum  Mops humming at the party's closing time: his hum recording, the whole file round and round, quiet
 *            and muffled (Brian 2026-11-26)
 *   The six quiet stretches of Chapter 1 (Brian 2026-12-08, "your picks", Kevin MacLeod): each plays round and round
 *   while its stretch lasts (STRETCHES below; stretch-music.js plays it) and fades out when it ends:
 *   office   the office on the escape night, from the computer to the label: Investigations
 *   vent     Mops's vent room, on the escape night and on pickup day: Heartwarming
 *   keypad   the escape night from the bay to the office door, and the keypad: Thinking Music
 *   bayhide  the loading bay, from HIDE · plant until he comes out of it (36): Mystery Bazaar
 *   photos   the hallway's Employee of the Month wall (37): Fluffing a Duck
 *   mopoff   the Mop-Off on its own screen, START to GO ON: Monkeys Spinning Monkeys
 */
export const MUSIC_PICKS = Object.freeze({
  title: "themeTune",
  morning: "floatingOnce",
  home: Object.freeze(["carefreeOnce", "rainbowsOnce"]),
  gift: Object.freeze(["carefreeOnce", "rainbowsOnce"]),
  bedtime: "themeSong",
  day2am: "morningOnce",
  heart: "themeTune",
  tv: "odysseyOnce",
  hall: "lobbyLoop",
  sneak: "sneakyLoop",
  caught: "stingOnce",
  band: Object.freeze(["bandSong", "funkySong"]),
  chase: "runAmokLoop",
  parkour: "runAmokLoop",
  "closing-hum": "mopsHumLoop",
  office: "officeLoop",
  vent: "ventLoop",
  keypad: "keypadLoop",
  bayhide: "bayHideLoop",
  photos: "photoWallLoop",
  mopoff: "mopOffLoop",
});
/**
 * Where the six quiet stretches are (Brian 2026-12-08). `field` is the beat's game-state field and `steps` its steps (the
 * steps the player controls and the ones between them); `rooms`, when given, the rooms it must be in. The first that
 * matches wins. Never music over another song: stretch-music.js stays quiet while the older program's music, the
 * morning's song, the party, a heart moment, the toy tape or an alarm has the room.
 */
export const STRETCHES = Object.freeze([
  Object.freeze({ cue: "mopoff", field: "ch1Escape", steps: Object.freeze(["mopoff"]) }),
  Object.freeze({ cue: "vent", field: "ch1Escape", steps: Object.freeze(["inside", "tunnel", "lamp", "lit", "wall", "walled", "toys", "toyed", "stubs", "stubbed", "slip", "slipped"]), rooms: Object.freeze(["duct"]) }),
  Object.freeze({ cue: "vent", field: "ch1Pickup", place: "vent", rooms: Object.freeze(["duct"]) }),
  Object.freeze({ cue: "office", field: "ch1Escape", steps: Object.freeze(["open", "computer", "spin", "mugged", "drawered", "screened", "postered", "framed", "duckcall", "duck", "hidden", "named", "hung", "ghjk", "site", "nope", "notthat", "booked", "label", "labeled"]), rooms: Object.freeze(["office"]) }),
  Object.freeze({ cue: "keypad", field: "ch1Escape", steps: Object.freeze(["tohall", "pad", "open"]), rooms: Object.freeze(["hangar", "passage"]) }),
  Object.freeze({ cue: "bayhide", field: "ch1Bay", steps: Object.freeze(["sneak", "robots", "talk", "promise", "peek", "form", "back", "take", "eat", "orders", "talkto", "spit", "box", "give"]), rooms: Object.freeze(["hangar"]) }),
  Object.freeze({ cue: "photos", field: "ch1Evening", steps: Object.freeze(["walkin", "wall", "gallery"]), rooms: Object.freeze(["passage"]) }),
]);
/** The quiet stretch the game is in now (its cue in MUSIC_PICKS), or "". `get` reads a game-state field. */
export function stretchFor(get) {
  if (typeof get !== "function") return "";
  const room = get("room");
  for (const s of STRETCHES) {
    const l = get(s.field);
    if (!l || typeof l !== "object") continue;
    if (s.steps && !s.steps.includes(l.step)) continue;
    if (s.place && l.place !== s.place) continue;
    if (s.rooms && !s.rooms.includes(room)) continue;
    return s.cue;
  }
  return "";
}
// Sounds that are not music. Mops's bleat (Brian 2026-11-26, "Bleat 2": sounds/goat-bleat.mp3, 1.2 s, cut from
// Wikimedia Commons "Herd of goats bleating.ogg" by stephan, public domain): on his bleat lines only (the morning song's
// "♪ Weeee-eenn-nnttt! ♪", morning-sound.js, and the bedtime story's "...Weeee-eenn-nnttt?", bedtime-story-sound.js
// through window.SSQ.playSoundPick), and over Floating in Space where it leaves a gap for one (`bleats`).
// The crowd in the hall (Brian 2026-11-26: "I don't like any of the crowd sounds. They don't sound like crowds at all.";
// then his pick, "crowd 1 with the band on top", and "fine with the crowd noise without the music when that makes
// sense"): sounds/party-crowd.mp3 (BigSoundBank "Crowd of 50-60 People #1", CC0; 60 s, looped), -20.7 LUFS. `level`
// puts it about 3 dB under the band (his demo: the crowd at 0.55 against the music at 0.8), through the sound
// effects level. A swap is this one line (`url`); with none, the made-up murmur plays (party-sound.js). `dance`: its level
// while he dances (Brian 2026-11-30: "we need to bring down the noise of the crowd and bring up the volume of the song
// there"), about 4.4 dB down, with the band up (party-sound.js PARTY_SOUND.band.dance): the song about 9.5 to 10 dB over it.
export const SOUND_PICKS = Object.freeze({ "mops-bleat": Object.freeze({ url: "sounds/goat-bleat.mp3", level: 0.7 }), crowd: Object.freeze({ url: "sounds/party-crowd.mp3", level: 0.5, dance: 0.3 }), "squatch-roar": Object.freeze({ url: "sounds/wookiee-roar.mp3", level: 0.55 }), clang: Object.freeze({ url: "sounds/impactMetal_light_000.mp3", level: 0.8 }) }); // (pickup day, 2026-11-26: his first bleat comes out a roar; the bucket lid's clang)
// Cues that are the same place (one visit): moving between them does not start a `once` track again.
// (Brian 2026-11-26, #32: the heart moments at home count as the same home visit, so the home track carries on)
export const MUSIC_PLACE = Object.freeze({ gift: "home", heart: "home" });
// The moments where a sung track may play (Brian 2026-11-26): the morning's Floating in Space, the band, and bedtime
// (Joe's theme sung over the crate story, #37).
export const SINGING_OK = Object.freeze(["morning", "band", "bedtime"]);
// Seconds of fade at the end of a span (before it goes back to its start, or stops), and in again after.
// `quiet`: seconds a track fades out when its moment goes quiet (Brian 2026-11-26: the TV story's music stops when the
// film ends; it does not play on a second and stop).
export const SPAN_FADE = Object.freeze({ out: 0.8, in: 0.3, quiet: 0.8 });

// Where each rotation is (the next track for that moment's next visit).
const turn = {};
/** The span names a moment plays, as a list (one name, or the rotation). */
export function listFor(cue) {
  const pick = cue in MUSIC_PICKS ? MUSIC_PICKS[cue] : MUSIC_PICKS.home;
  return pick == null ? [] : Array.isArray(pick) ? pick : [pick];
}
/** The span a moment plays now (`n`: its nth track, for a list), or null for silence. */
export function spanFor(cue, n = 0) {
  const list = listFor(cue);
  return list.length ? SPANS[list[n % list.length]] : null;
}
/** The file a moment plays (a path in music/), or null for silence. */
export function fileFor(cue, n = 0) {
  const s = spanFor(cue, n);
  return s ? MUSIC_FILES[s.file].url : null;
}
/** How much a moment's file is turned up or down to sound as loud as Joe's theme. */
export function matchFor(cue, n = 0) {
  const s = spanFor(cue, n);
  return s ? MUSIC_FILES[s.file].match : 1;
}
/** The next visit's track number for a moment with a rotation (and steps the rotation on). */
export function nextTurn(place) {
  const n = turn[place] || 0;
  turn[place] = n + 1;
  return n;
}

// Where the music is: the place (a moment, or "" for none) the older program's cue has stayed at for HOLD seconds,
// its cue and track number, whether a `once` track has played out there, and whether the track still has to be
// started (fresh). A cue that changes for less than HOLD (a frame between two story steps, a moment's walk) is not a
// new visit.
export const HOLD = 1;
const visit = { place: null, cue: "", n: 0, done: false, fresh: false, pend: null, hush: null };
// The two opening cards (morning.js release, before hold): Joe's theme carries on from the title. The home
// rotation is not started there (Brian 2026-11-29, the sound review: the cards were burning Carefree's slot).
let opening = false;
export function openingCards(on) {
  opening = !!on;
}
/** Tests: true while the opening cards should keep Joe's theme. */
export function openingNow() {
  return opening;
}
// Where Sneaky Snitch last was in its file, so the lunch hand-over can carry on from there instead of cutting.
let sneakHeard = 0;
/** Seconds into Sneaky Snitch last heard on the music element (0 before it has played). */
export function sneakPlayhead() {
  return sneakHeard;
}
/** Tests: forget the visits and the rotations (as if the page were new). */
export function newVisits() {
  Object.assign(visit, { place: null, cue: "", n: 0, done: false, fresh: false, pend: null, hush: null });
  for (const k of Object.keys(turn)) delete turn[k];
  opening = false;
  sneakHeard = 0;
}
const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
/**
 * Every frame while sound is on (the older program calls this with its music cue once its music has started): moves
 * to a new visit once the cue's place has held for HOLD seconds. Returns the cue. `now` (seconds) is for tests.
 */
export function seeCue(cue, now = clock()) {
  // The opening cards are still the title's visit: Joe's theme carries on, and home's turn is not taken.
  if (opening && cue === "home") cue = "title";
  const place = cue && cue in MUSIC_PICKS ? MUSIC_PLACE[cue] || cue : "";
  if (place === visit.place) return ((visit.pend = null), cue);
  if (!visit.pend || visit.pend.place !== place) return ((visit.pend = { place, cue, since: now }), cue);
  if (now - visit.pend.since >= HOLD || visit.place === null) {
    // (after an alarm the music stays quiet until a visit to another place, music or none: hushNow; while the alarm is
    // still going, hushNow keeps it, so the alarm's own quiet is not a new place)
    visit.hush && place !== visit.hush.place && now - visit.hush.at > HOLD && (visit.hush = null);
    Object.assign(visit, { place, cue: visit.pend.cue, n: place ? nextTurn(place) : 0, done: false, fresh: !!place, pend: null });
  }
  return cue;
}
/**
 * The alarm goes off (Brian 2026-11-26: "when alarm goes off, I presume music should stop"): the music stops now, and
 * stays quiet through the alarm and after it, in this place, even when the alarm is over; it comes back only with a
 * visit to another place (then that place's pick plays, as the table says), or when the part with the alarm starts
 * again (a restart after the LOCKUP card, or ↺: bridge.js compares `key`, the state of the beat `owner` that had the
 * alarm, and calls unhush when it is not the same any more). Called every frame while an alarm is on (`now`: seconds,
 * for tests). The alarm's own sound and the FUR!
 * moment's sting are sound effects, not music: they still play.
 */
export function hushNow(now = clock(), key = null, owner = "") {
  const place = visit.hush ? visit.hush.place : visit.place || (visit.pend && visit.pend.place) || "";
  visit.hush = { place, at: now, key: key || (visit.hush && visit.hush.key) || null, owner: owner || (visit.hush && visit.hush.owner) || "" };
}
/** Who hushed the music and with what state ({ owner, key }), or null (bridge.js). */
export function hushKey() {
  return visit.hush ? { owner: visit.hush.owner, key: visit.hush.key } : null;
}
/** The quiet after an alarm ends at once (the part with the alarm started again: a restart is a new visit). */
export function unhush() {
  visit.hush = null;
}
/** Tests: whether the music is hushed by an alarm now (and for which place). */
export function hushed() {
  return visit.hush ? { place: visit.hush.place, at: visit.hush.at, owner: visit.hush.owner } : null;
}
/** Tests: where the music is. */
export function visitNow() {
  return { place: visit.place, cue: visit.cue, n: visit.n, done: visit.done, hush: !!visit.hush, file: visit.place ? fileFor(visit.cue, visit.n) : null };
}

/**
 * Every frame while the older program's music element plays or fades (it was Joe's theme's element; it plays every
 * file here now): plays the visit's track and keeps it inside its span, and returns how loud it should be just now
 * (the fades times the file's loudness match; 0 for silence, and for a `once` track that has played out in this
 * visit, and while there is no music place: the old track's own fade has taken it out by then).
 */
export function keepInSpan(el, cue) {
  if (!el) return 1;
  visit.place === null && cue && seeCue(cue, clock() - 1e9) && seeCue(cue, clock());
  // no music here (a place with none, held a second: the old track has faded out by then), or waiting for a new
  // place to hold: quiet, so nothing old is heard again; and after an alarm, until another place (hushNow)
  if (!visit.place || visit.hush) return 0;
  const s = spanFor(visit.cue, visit.n);
  if (!s) return 0;
  // going quiet (the cue has left for a moment with no music, not held for HOLD yet): fade out now
  const quiet = visit.pend && visit.pend.place === "" ? Math.max(0, 1 - (clock() - visit.pend.since) / SPAN_FADE.quiet) : 1;
  const file = MUSIC_FILES[s.file];
  if (visit.fresh) {
    visit.fresh = false;
    el.src && !el.src.endsWith(file.url) && (el.src = file.url);
    try {
      el.currentTime = s.from;
    } catch {}
    return 0;
  }
  if (el.src && !el.src.endsWith(file.url)) el.src = file.url;
  const t = el.currentTime || 0;
  if (s.once) {
    if (visit.done) return 0;
    if (t >= s.to || el.ended) {
      visit.done = true;
      return 0;
    }
  }
  if (t >= s.to || t < s.from - 0.25) {
    try {
      el.currentTime = s.from;
    } catch {}
    return 0;
  }
  if (s.file === "sneaky") sneakHeard = t;
  return quiet * file.match * Math.max(0, Math.min(1, (s.to - t) / SPAN_FADE.out, (t - s.from + 0.05) / SPAN_FADE.in));
}

// One decoded copy of each sound per audio context (the bleat is shared by the morning's line and the song).
const decoded = new WeakMap();
/** The decoded sound `name` of SOUND_PICKS for audio context `c` (a promise), or null when it has no file. */
export function loadSound(c, name) {
  const pick = SOUND_PICKS[name];
  if (!pick || !c || typeof fetch !== "function") return null;
  let m = decoded.get(c);
  m || decoded.set(c, (m = {}));
  return (m[name] =
    m[name] ||
    fetch(pick.url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name + " " + r.status))))
      .then((b) => c.decodeAudioData(b))
      .catch((e) => {
        delete m[name]; // (a failed load is tried again next time)
        throw e;
      }));
}
// Every sound pick asked for (tests): its name, the audio clock time it was asked for, and whether it started.
const played = [];
/** Tests: every sound pick asked for so far ({ name, at, started }), oldest first (the last 50). */
export function soundsPlayed() {
  return played.map((p) => ({ ...p }));
}
/** Plays the sound `name` at time `t` into node `out` (at its level times `v`), once it has loaded. */
export function playSound(c, out, name, t, v = 1) {
  const p = loadSound(c, name);
  const rec = { name, at: c ? +c.currentTime.toFixed(2) : 0, started: false };
  p && (played.push(rec), played.length > 50 && played.shift());
  p &&
    p
      .then((buf) => {
        const src = c.createBufferSource(),
          g = c.createGain();
        src.buffer = buf;
        g.gain.value = SOUND_PICKS[name].level * v;
        src.connect(g);
        g.connect(out);
        src.start(Math.max(t, c.currentTime));
        rec.started = true;
      })
      .catch(() => {});
  return !!p;
}

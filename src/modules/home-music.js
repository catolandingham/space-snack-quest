/**
 * The morning's music (the morning's pick in music-picks.js): Brian's Floating in Space (2026-11-26, his new
 * recording, whose words sing "goating in space"; the old recording is gone for good). It plays once from the top, fades out at
 * its end (Brian: "I don't think it should play all the way thru a lot of times"), and then the room's speaker goes on
 * to the next song, the home rotation (Brian 2026-11-30: "if one song is done, another goes").
 * Brian, 2026-11-23 (Q8): it plays from the Dog Zylan line until "That evening…", then fades; Joe's theme
 * stays for the title and later home scenes.
 *
 * It plays as a decoded buffer through the game's music level, under the master volume (sound-mix.js), not
 * as a second <audio> element: a buffer needs no extra start inside a tap (the sound button's tap already
 * started the sound engine), it loops without a gap, and the dip under the singing works on iPhones, which
 * ignore an <audio> element's volume. It never starts while sound is off. If the file cannot be fetched or
 * decoded (a page opened straight from disk), it stays silent and nothing else changes.
 *
 * A play starts at `skip`, the start of the picked stretch, just before its first note (Floating in Space's first 3
 * seconds were near silence), and every loop (of a stretch that loops) goes back there (Brian, 2026-11-23: "I should be hearing the song
 * before this", at Mops's song line). Mops's line waits for audible() (morning.js).
 *
 * Loudness (sound plan section 8, Brian 2026-11-24): every level here is multiplied by the file's `match`
 * (music-picks.js MUSIC_FILES: Floating in Space is 10 dB quieter than Joe's theme), so `first` 1 sounds as loud as
 * Joe's theme, and the background level is half of that.
 */
import { buses } from "./sound-mix.js";
import { spanFor, fileFor, matchFor, SPAN_FADE, playSound, openingCards, fadeRoom } from "./music-picks.js";
import { tickSneakCarry, haltSneakCarry } from "./sneak-carry.js";

export const HOME_MUSIC = Object.freeze({
  url: fileFor("morning"), // the morning's pick (music-picks.js; since 2026-11-26 a stand-in with no singing)
  first: 1, // the first play, right after the Dog Zylan line
  background: 0.5, // every later loop, and a start after sound was turned on late: half the featured level
  dip: 0.35, // share of the level kept while a sung line is up
  fade: 1.5, // seconds to fade out on "That evening…"
  skip: spanFor("morning").from, // where the morning's stretch of its file starts (music-picks.js SPANS)
  loopEnd: spanFor("morning").to, // and where it ends (and loops back, unless it plays once)
  once: !!spanFor("morning").once, // plays once from the top, fades out at its end, and the room is quiet after (Brian 2026-11-26)
  match: matchFor("morning"), // how much its file is turned up to sound as loud as Joe's theme
  heardAfter: 1.5, // seconds the song plays (its first notes, past the quiet start) before Mops sings along
  waitAtMost: 5, // seconds Mops's song line waits for the song at most (slow loading must not stall the game)
});

export function createHomeMusic(getEngine) {
  let buffer = null,
    loading = false,
    failed = false,
    owning = false,
    fading = false,
    fadeLeft = 0,
    dipped = false,
    src = null,
    gain = null,
    ctxUsed = null,
    startedAt = 0,
    firstPlay = false,
    by = "",
    target = 0,
    via = "",
    starts = 0,
    playedOut = false,
    handed = false, // the song played out and the room's music took over (the next song): "That evening…" fades it
    pendingFrom = null, // a SKIP while no recording was heard: the recording, once it starts, begins here (never at the top)
    fromAt = 0, // where in its file the current play started (the stretch's start, or where a SKIP moved it)
    bleatsLeft = [], // the bleat times (file seconds) the current play has scheduled
    // The song clock (Brian 2026-11-29, the morning sing-along): seconds since the song started, from 0 at the top of
    // its file. While the recording plays (and its sound engine runs), the recording's own time; otherwise (sound off,
    // blocked, not loaded yet, or the file failed) game time from the Dog Zylan tap. It follows the recording when there
    // is one (sound turned on late starts the song from the top, so the clock goes back to 0 with it).
    clock = 0,
    clockOn = false;

  const engine = () => getEngine();
  function audio() {
    const e = engine();
    return e ? e.audioCtx() : null;
  }
  function soundOn() {
    const e = engine();
    return !!e && e.soundState() === "on";
  }
  /** Fetch and decode the file once (needs the sound engine, which exists only once sound was turned on). */
  function load() {
    const ctx = audio();
    if (!ctx || buffer || loading || failed) return;
    loading = true;
    try {
      fetch(HOME_MUSIC.url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("music " + r.status))))
        .then((data) => new Promise((ok, bad) => ctx.decodeAudioData(data, ok, bad)))
        .then((b) => ((buffer = b), (loading = false)))
        .catch(() => ((failed = true), (loading = false)));
    } catch {
      failed = true;
      loading = false;
    }
  }
  function level() {
    if (fading) return 0;
    // a song that plays once fades out over its last moments
    if (HOME_MUSIC.once && src && ctxUsed && ctxUsed.currentTime - startedAt >= length() - SPAN_FADE.out) return 0;
    return (firstPlay ? HOME_MUSIC.first : HOME_MUSIC.background) * (dipped ? HOME_MUSIC.dip : 1);
  }
  function play(asFirst, from) {
    const ctx = audio(),
      b = buses(engine());
    if (!ctx || !b || !buffer || src) return;
    try {
      gain = ctx.createGain();
      firstPlay = asFirst;
      target = level();
      gain.gain.value = target * HOME_MUSIC.match;
      gain.connect(b.music);
      via = b.music === engine().masterGain() ? "master" : "music";
      src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = !HOME_MUSIC.once;
      const end = Math.min(buffer.duration, HOME_MUSIC.loopEnd),
        skip = Math.min(from == null ? HOME_MUSIC.skip : from, end - 1);
      fromAt = skip;
      src.loopStart = Math.min(HOME_MUSIC.skip, end - 1);
      src.loopEnd = end;
      src.connect(gain);
      src.start(0, skip);
      ctxUsed = ctx;
      startedAt = ctx.currentTime;
      starts++;
      // Mops's goat bleat in the song's gaps for it (Floating in Space: music-picks.js `bleats`), through the song's
      // own level, so it dips and fades with the song
      bleatsLeft = (spanFor("morning").bleats || []).filter((at) => at > skip);
      for (const at of bleatsLeft) playSound(ctx, gain, "mops-bleat", startedAt + (at - skip), 1 / HOME_MUSIC.match);
    } catch {
      src = null;
    }
  }
  function silence() {
    try {
      src && src.stop();
    } catch {}
    try {
      gain && gain.disconnect();
    } catch {}
    src = null;
    gain = null;
  }
  let wantFirst = false,
    wanted = false,
    askedAt = -1;
  // The recording's own time now, or null while it is not really playing (no recording, or its engine is not running).
  const heardAt = () => (src && ctxUsed && ctxUsed.state === "running" ? ctxUsed.currentTime - startedAt + fromAt : null);
  const length = () => (buffer ? Math.min(buffer.duration, HOME_MUSIC.loopEnd) - fromAt : 0);
  return {
    load,
    /** The morning starts: it has the room's music from now on (quiet until the song; no Joe's theme). */
    hold() {
      openingCards(false); // the second card on: the theme fades, and later home visits use the rotation
      silence();
      by = "morning";
      playedOut = handed = false;
      owning = true;
      fading = dipped = wantFirst = wanted = false;
      pendingFrom = null;
      clock = 0;
      clockOn = false;
      load();
    },
    /** A new morning with its opening cards: no recording, and the room's music is free (Joe's theme carries on from the title; the home rotation waits). */
    release() {
      openingCards(true);
      silence();
      by = "";
      playedOut = handed = false;
      owning = fading = dipped = wantFirst = wanted = false;
      pendingFrom = null;
      clock = 0;
      clockOn = false;
    },
    /**
     * The Dog Zylan tap: the recording plays from now on, at once if sound is on. `who` names the beat playing it
     * ("morning" when left out), so one beat's stop never ends another's. (Day 2's home morning plays no song of its own:
     * the music table's home rotation, bridge.js.)
     */
    start(who) {
      by = who || "morning";
      owning = true;
      playedOut = handed = false;
      wanted = true;
      fading = false;
      // Sound already on: this is the first play, at full level. Off now and on later: background level.
      wantFirst = soundOn();
      pendingFrom = null;
      askedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
      clock = 0;
      clockOn = true;
      load();
    },
    /**
     * The song clock: seconds since the song started (its file from 0), or -1 before the Dog Zylan tap. The recording's
     * own time while it plays; game time otherwise (sound off or blocked), counted on from the same start.
     */
    songTime() {
      if (!clockOn) return -1;
      const at = heardAt();
      return at == null ? clock : at;
    },
    /**
     * SKIP (skip.js): the song moves on to `t` seconds (never back, never from the top): the recording goes on from there
     * with only the bleats after `t` still to come (the old ones are cut with the old play), or, with no recording heard,
     * the game-time clock jumps. Sound off, a recording still loading and a song that has not started leave nothing to move.
     */
    seek(t) {
      if (!clockOn || !(t > 0)) return;
      const at = heardAt();
      if (at == null) {
        clock = Math.max(clock, t);
        pendingFrom = clock; // (sound off now and on later, or still loading: it starts from the clock's time, not the top)
        return;
      }
      if (at >= t) return;
      const was = firstPlay,
        gone = src;
      silence();
      play(was, t);
      gone && !src && ((clock = Math.max(clock, t)), (playedOut = true)); // (never again from the top)
    },
    /** For tests: moves the game-time song clock on by `sec` (only while no recording is heard; never in play). */
    skipClock(sec) {
      clockOn && heardAt() == null && (clock += Math.max(0, +sec || 0));
    },
    /** True once the song can be heard, or when it never will be: sound off, the file failed, or it took too long. */
    audible() {
      if (!wanted || failed || fading || playedOut || !soundOn()) return true;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (askedAt >= 0 && now - askedAt > HOME_MUSIC.waitAtMost * 1000) return true;
      return !!(src && ctxUsed && ctxUsed.currentTime - startedAt >= HOME_MUSIC.heardAfter);
    },
    /** Lower the recording while a sung line is up (true), and bring it back (false). */
    dip(on) {
      dipped = !!on;
    },
    /**
     * "That evening…": fade out, then give the room back to Joe's theme. `who`: only the beat that started it stops it
     * (left out: whoever started it, as when the game leaves the story).
     */
    stop(who) {
      // No `who`: the play screen is gone (00-core.js, state is not "op"). The lunch hand-over's track
      // must not keep looping out there. A named stop is one beat ending its own song.
      if (!who) haltSneakCarry();
      openingCards(false);
      // the song played out and the room's speaker went on to the next song: "That evening…" fades that one instead
      // (Brian 2026-11-23, Q8: the music fades on that card), once
      if (!owning && handed && !(who && by && who !== by)) return void ((handed = false), fadeRoom(HOME_MUSIC.fade));
      if (!owning || fading || (who && by && who !== by)) return;
      fading = true;
      fadeLeft = HOME_MUSIC.fade;
    },
    /** True while the morning's song is really playing out loud (its recording started and its sound engine running). */
    sounding() {
      return heardAt() != null;
    },
    /** True while the morning has the home room's music (Joe's theme stays quiet). */
    owns() {
      return owning;
    },
    tick(dt) {
      // Before the morning's own early return: Day 2's lunch hand-over is not the morning's song, and this
      // tick is the one that still runs when that beat's tick does not (home-music.js, sneak-carry.js).
      tickSneakCarry(dt);
      // the song clock: game time counts on, and keeps up with the recording while it is heard. It runs on after the
      // song has played out and the morning has let go of the room's music: the sing-along and the bops follow it.
      if (clockOn) {
        const at = heardAt();
        clock = at == null ? clock + (dt || 0) : at;
      }
      if (!owning) return;
      if (fading) {
        fadeLeft -= dt || 0;
        if (fadeLeft <= 0) {
          silence();
          owning = wanted = false;
          fading = false;
          return;
        }
      }
      if (wanted && !src && soundOn() && !fading && !playedOut) {
        load();
        // Started with sound on: the first play. Sound turned on later: from the top, at background level.
        buffer && (play(wantFirst, pendingFrom == null ? null : Math.max(pendingFrom, clock)), (wantFirst = false), (pendingFrom = null));
      }
      if (src && firstPlay && ctxUsed && ctxUsed.currentTime - startedAt >= length()) firstPlay = false;
      // played once to its end (it fades out over SPAN_FADE.out first): the room's speaker goes on to the next song,
      // the home rotation's next track on the room's music (music-picks.js PLAYS_ON; Brian 2026-11-30: "if one song is
      // done, another goes"), so the morning lets go of the room's music
      if (HOME_MUSIC.once && src && ctxUsed && ctxUsed.currentTime - startedAt >= length()) ((playedOut = true), silence(), (owning = wanted = false), (handed = true));
      if (gain && ctxUsed) {
        target = level();
        try {
          gain.gain.setTargetAtTime(target * HOME_MUSIC.match, ctxUsed.currentTime, fading ? HOME_MUSIC.fade / 4 : 0.12);
        } catch {}
      }
    },
    /** For tests: what is playing and how loud it is meant to be. */
    debug() {
      const playedFor = src && ctxUsed ? ctxUsed.currentTime - startedAt : 0;
      return { pendingFrom, fromAt, bleats: [...bleatsLeft], songTime: clockOn ? (heardAt() == null ? clock : heardAt()) : -1, owns: owning, playing: !!src, target: src ? target : 0, gain: src ? target * HOME_MUSIC.match : 0, background: HOME_MUSIC.background, via, starts, failed, loaded: !!buffer, playedFor, once: HOME_MUSIC.once, playedOut };
    },
  };
}

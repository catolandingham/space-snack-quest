// Entry point for new code written as real modules. tools/build.mjs bundles this file with esbuild
// (strict mode) and runs it before the older program in src/game/, so window.SSQ exists when that
// program starts. Rebuilt Chapter 1 beats are imported here and registered on the bridge.
import { createBridge } from "./bridge.js";
import { createMorning } from "./morning.js";
import { createParty } from "./party.js";
import { createTvStory } from "./tv-story.js";
import { createBedtimeStory } from "./bedtime-story.js";
import { createCostumeAway } from "./costume-away.js";
import { createMopsGift, MOPS_GIFT_ID } from "./mops-gift.js";
import { createHomeMorning } from "./home-morning.js";
import { createLunchSneak } from "./lunch-sneak.js";
import { createLoadingBay } from "./loading-bay.js";
import { createEvening } from "./evening.js";
import { createEscape, ESCAPE_ID } from "./escape.js";
import { createPickup, PICKUP_ID } from "./pickup.js";
import { createEggCrate } from "./egg-crate.js";
import { createEggPotato } from "./egg-potato.js";
import { createEggBucket } from "./egg-bucket.js";
import { createEggKick } from "./egg-kick.js";
import { createHandshakeGoodbye } from "./handshake-goodbye.js";
import { createEggDrawing } from "./egg-drawing.js";
import { createEggPip } from "./egg-pip.js";
import { createHomeLooks } from "./home-looks.js";
import { createHallJokes } from "./hall-jokes.js";
import { installPartyBalloon } from "./party-balloon.js";
import { createCh2Lot } from "./ch2-lot.js";
import { createCh2Diner } from "./ch2-diner.js";
import { createCh2Note, createCh2Bell } from "./ch2-search.js";
import { createCh2Ride } from "./ch2-ride.js";
import { createCh2Bubbles } from "./ch2-bubbles.js";
import { createCh3Found } from "./ch3-found.js";
import { createCh3PadArt } from "./ch3-pad-art.js";
import { createCh3Riddles } from "./ch3-riddles.js";
import { createCh3Rope } from "./ch3-rope.js";
import { createCh3Temple } from "./ch3-temple.js";
import { createCh3Ramp } from "./ch3-ramp.js";
import { createCh4Dock } from "./ch4-dock.js";
import { createCh4Stand } from "./ch4-stand.js";
import { createCh4Slip } from "./ch4-slip.js";
import { createCh4House } from "./ch4-house.js";
import { createCh4Reunion } from "./ch4-reunion.js";
import { createCh4End } from "./ch4-end.js";

const bridge = createBridge();
installPartyBalloon(document, window, () => bridge.engine());
// The rebuilt beats. The older program asks for each by id where it used to run its own code.
bridge.registerBeat("ch1-morning", createMorning(bridge));
bridge.registerBeat("ch1-party", createParty(bridge));
bridge.registerBeat("ch1-tv-story", createTvStory(bridge));
bridge.registerBeat("ch1-bedtime-story", createBedtimeStory(bridge));
bridge.registerBeat("ch1-costume-away", createCostumeAway(bridge));
bridge.registerBeat(MOPS_GIFT_ID, createMopsGift(bridge)); // the end of Day 1, played as Mops (N1)
bridge.registerBeat("ch1-home-morning", createHomeMorning(bridge));
bridge.registerBeat("ch1-lunch", createLunchSneak(bridge));
bridge.registerBeat("ch1-bay", createLoadingBay(bridge));
const ch1Evening = createEvening(bridge);
bridge.registerBeat("ch1-evening", ch1Evening);
bridge.registerBeat(ESCAPE_ID, createEscape(bridge));
bridge.registerBeat(PICKUP_ID, createPickup(bridge));
// The home looks (home-looks.js): optional taps on his things at home. Its watch (a tap on the crate's POOP scratch, which
// waits out the double-tap time) is asked before the eggs and never uses a tap; its own tap after every egg, so the eggs
// come first.
const homeLooks = createHomeLooks(bridge);
bridge.addEgg(homeLooks.watch);
// The three Easter eggs (optional taps; not beats, so they are not in beatIds).
createEggCrate(bridge);
createEggPotato(bridge);
createEggBucket(bridge);
createEggKick(bridge);
createHandshakeGoodbye(bridge);
createEggDrawing(bridge);
createEggPip(bridge);
// Card night's poke on the bartender's peeking cards (evening.js pictureTap). A tap on an open picture reaches the eggs first, so
// the poke rides that hook (the morning close-up's own tap hook left src/game with the beard squeeze, PR #123).
bridge.addEgg({ id: "cards-poke", tapAt: (e, x, y) => ch1Evening.pictureTap(x, y), running: () => false, drawn: () => null });
bridge.addEgg(homeLooks.tap);
// Hall jokes (Brian 2026-11-30 "Let's try them all", reworked 2026-12-04): Hypo-Alien-Genic after the TV story, and the memorial plaque with LOOK · plaque on the Day 2 hallway's wall (hall-jokes.js). No GANITOR on Day 1, no wanted poster.
createHallJokes(bridge);
bridge.registerBeat("ch2-lot", createCh2Lot(bridge));
bridge.registerBeat("ch2-diner", createCh2Diner(bridge));
bridge.registerBeat("ch2-note", createCh2Note(bridge));
bridge.registerBeat("ch2-bell", createCh2Bell(bridge));
bridge.registerBeat("ch2-ride", createCh2Ride(bridge));
bridge.registerBeat("ch2-bubbles", createCh2Bubbles(bridge));
bridge.registerBeat("ch3-found", createCh3Found(bridge));
bridge.registerBeat("ch3-pad-art", createCh3PadArt(bridge));
bridge.registerBeat("ch3-riddles", createCh3Riddles(bridge));
bridge.registerBeat("ch3-temple", createCh3Temple(bridge));
bridge.registerBeat("ch3-ramp", createCh3Ramp(bridge));
bridge.registerBeat("ch3-rope", createCh3Rope(bridge));
bridge.registerBeat("ch4-dock", createCh4Dock(bridge));
bridge.registerBeat("ch4-stand", createCh4Stand(bridge));
bridge.registerBeat("ch4-slip", createCh4Slip(bridge));
bridge.registerBeat("ch4-house", createCh4House(bridge));
bridge.registerBeat("ch4-reunion", createCh4Reunion(bridge));
bridge.registerBeat("ch4-end", createCh4End(bridge));
// Not writable or replaceable: the older program and every module see the same bridge.
Object.defineProperty(window, "SSQ", { value: bridge, writable: false, configurable: false, enumerable: true });

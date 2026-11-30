// Entry point for new code written as real modules. tools/build.mjs bundles this file with esbuild
// (strict mode) and runs it before the older program in src/game/, so window.SSQ exists when that
// program starts. Rebuilt Chapter 1 beats are imported here and registered on the bridge.
import { createBridge } from "./bridge.js";
import { createMorning } from "./morning.js";
import { createParty } from "./party.js";
import { createTvStory } from "./tv-story.js";
import { createBedtimeStory } from "./bedtime-story.js";
import { createCostumeAway } from "./costume-away.js";
import { createHomeMorning } from "./home-morning.js";
import { createLunchSneak } from "./lunch-sneak.js";
import { createLoadingBay } from "./loading-bay.js";
import { createEvening } from "./evening.js";
import { createEscape, ESCAPE_ID } from "./escape.js";
import { createPickup, PICKUP_ID } from "./pickup.js";
import { createEggCrate } from "./egg-crate.js";
import { createEggPotato } from "./egg-potato.js";
import { createEggBucket } from "./egg-bucket.js";
import { createEggRobotDuck } from "./egg-robot-duck.js";

const bridge = createBridge();
// The rebuilt beats. The older program asks for each by id where it used to run its own code.
bridge.registerBeat("ch1-morning", createMorning(bridge));
bridge.registerBeat("ch1-party", createParty(bridge));
bridge.registerBeat("ch1-tv-story", createTvStory(bridge));
bridge.registerBeat("ch1-bedtime-story", createBedtimeStory(bridge));
bridge.registerBeat("ch1-costume-away", createCostumeAway(bridge));
bridge.registerBeat("ch1-home-morning", createHomeMorning(bridge));
bridge.registerBeat("ch1-lunch", createLunchSneak(bridge));
bridge.registerBeat("ch1-bay", createLoadingBay(bridge));
bridge.registerBeat("ch1-evening", createEvening(bridge));
bridge.registerBeat(ESCAPE_ID, createEscape(bridge));
bridge.registerBeat(PICKUP_ID, createPickup(bridge));
// The Easter eggs (optional taps; not beats, so they are not in beatIds).
createEggCrate(bridge);
createEggPotato(bridge);
createEggBucket(bridge);
createEggRobotDuck(bridge);
// Not writable or replaceable: the older program and every module see the same bridge.
Object.defineProperty(window, "SSQ", { value: bridge, writable: false, configurable: false, enumerable: true });

/**
 * Every word pickup day shows (Chapter 1, beats 53 to 61), in the order a player meets them, built from the story pass
 * for beats 53 to 61 (2026-11-26, Snack Quest Chat). Lines the pass marks KEEP keep their words (and stay pending where
 * they still wait for Brian in the 28 to 52 pass); CHANGED and NEW lines are built word for word and stay "pending"
 * until Brian says yes as he watches. Buttons, goal lines and switch-card reasons the pass does not word are marked
 * "new" (no words existed; listed for Brian).
 *   id      the line's name in the code and in the tests
 *   who     "card", "chip" (the goal chip), "button" (the big action button), "switch" (the reason on a "You are MOPS
 *           now." card), "paper" (words drawn on a thing), or a speaker: "sq" (style "whisper" is a thought), "mops",
 *           "robot", "scanner", "pa", "tourist" (a guest), "official" (Isfred), "ups" (the UPS ship's speaker and crew)
 *   text    the words, exactly as shown
 *   status  "pending" (waiting for Brian's yes), "in-game" (shown before), "approved" (his yes), "new" (needs his yes)
 *           or "removed" (Brian took it out: it stays listed for the sheet; the game never shows it)
 *   source  where the words came from
 *   q       the question the line hangs on (pick A built as a placeholder until Brian answers), if any.
 * Round 7 (2026-11-27): Brian's 83 video notes, the story review (fable-story-review.md) and his question batch #116 to #133;
 * the batch is not answered yet, so pick A of each is built as a placeholder and its lines carry `q` (116 to 133).
 * A `q` under 100 is the 53-61 pass's own question.
 * The snack's name comes from snack-name.js, the crate tag from loading-bay-lines.js and the weekly tag from escape-lines.js (one place each).
 */
import { FAMILY } from "./snack-name.js";
import { escapeWords } from "./escape-lines.js";
import { bayWords } from "./loading-bay-lines.js";

const PK_WALK = "docs/CH1-STORY-WALKTHROUGH.md beat ";
const PK_SP = (beat, mark) => `story pass 53-61 (2026-11-26), beat ${beat} (${mark})`;
const pkLine = (id, who, text, status, source, q) => ({ id, who, text, status, source, ...(q ? { q } : {}) });
const pkPend = (id, who, text, beat, mark, q) => pkLine(id, who, text, "pending", PK_SP(beat, mark), q);
const pkNew = (id, who, text, beat, why) => pkLine(id, who, text, "new", PK_SP(beat, "no words given") + (why ? `; ${why}` : ""));
// Round 7's lines: pending, from the story review (topic letter) or Brian's own note, hung on question `q` (116 to 133).
const PK_R7_SOURCE = (topic) => `round 7 story review (2026-11-27) topic ${topic}`;
const pkR7 = (id, who, text, topic, q, why) => pkLine(id, who, text, "pending", PK_R7_SOURCE(topic) + (why ? `; ${why}` : ""), q);

export const PICKUP_LINES = Object.freeze(
  [
    // ---- 53: packing the crate ----
    pkNew("chip-note", "chip", "Squatch: read the note", 53),
    pkPend("button-note", "button", "READ · note", 53, "the button the pass names"),
    pkPend("sq-know", "sq", "They know!", 53, "NEW"),
    pkPend("sq-not-mad", "sq", "They're not mad.", 53, "NEW"),
    pkNew("chip-box", "chip", "Squatch: open the Guardian Box", 53),
    pkLine("chip-pack-note", "chip", "Squatch: put the note back", "approved", "Brian 2026-12-05, Snack Quest Chat: \"New goal chip makes sense\" (the note is now read in the box, so the goal for PACK · note needs its own line; the chip was \"open the Guardian Box\" twice, a step back)"),
    pkPend("button-open-box", "button", "OPEN · box", 53, "the button the pass names"),
    pkPend("button-pack-note", "button", "PACK · note", 53, "the button the pass names"),
    pkPend("sq-safe", "sq", "Safe.", 53, "NEW, a thought as the note covers the pink", 8),
    pkLine("mops-scanner", "mops", "The scanner stops fur.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\""),
    pkLine("mops-hair-ok", "mops", "It lets hair through.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\""),
    pkLine("switch-mop", "switch", "Mops wipes the fur out of the crate.", "removed", "Brian 2026-11-28, combine fix 6: \"B remove\" (to \"Do the brown things on the crate read as shed fur?\") and \"A\" (to \"Remove the fur and cut the wipe step too\"): no shed fur on the crate, the wipe step cut"),
    pkLine("switch-poster", "switch", "Mops eats the STAY IN HERE poster.", "approved", "Brian 2026-11-29, \"Re 4, yes to all except make it say pink slip everywhere\" (combine fix 6: the reason on the switch card to Mops, now that the wipe step is cut)"),
    pkLine("chip-mop", "chip", "Mops: wipe the fur out of the crate", "removed", "Brian 2026-11-28, combine fix 6: \"B remove\" (to \"Do the brown things on the crate read as shed fur?\") and \"A\" (to \"Remove the fur and cut the wipe step too\"): no shed fur on the crate, the wipe step cut"),
    pkLine("button-mop", "button", "MOP · crate", "removed", "Brian 2026-11-28, combine fix 6: \"A\" (to \"Remove the fur and cut the wipe step too\"): the wipe step is cut"),
    // (r6 2:21, Brian: playing as Mops, go to the STAY IN HERE poster and eat it)
    pkR7("chip-poster", "chip", "Mops: eat the STAY IN HERE poster", "P", 133, "goal words, new"),
    pkR7("button-poster", "button", "EAT · poster", "P", 133, "new"),
    pkR7("mops-dont-need", "mops", "We don't need this anymore.", "P", 133),
    pkR7("sq-you-ate", "sq", "You ATE it.", "P", 133),
    pkLine("mops-delicious", "mops", "Tastes like a rule.", "approved", "Brian 2026-11-28, Snack Quest Chat: 'All as suggested' (line review) (was \"Delicious.\"; eating the STAY IN HERE poster)", 133),
    pkLine("switch-pack", "switch", "The poster is gone. Squatch packs.", "approved", "Brian 2026-11-29, \"Re 4, yes to all except make it say pink slip everywhere\" (combine fix 6: was \"The crate is clean. Squatch packs.\")"),
    pkNew("chip-pack", "chip", "Squatch: pack the crate", 53),
    pkLine("button-pack-box", "button", "PACK · box", "pending", PK_WALK + "53; story pass 53-61 (KEEP, pending)"),
    pkLine("button-pack-bucket", "button", "PACK · bucket", "pending", PK_WALK + "53; story pass 53-61 (KEEP, pending)"),
    // (a Chapter 2 plant: the snack bag from the snack bar is seen going into the crate)
    pkLine("button-pack-snacks", "button", "PACK · snacks", "pending", "Snack Quest Chat's Chapter 2 plant (2026-11-27), pending Brian's yes"),
    pkLine("chip-walls", "chip", "Squatch: take the things off the walls", "removed", "Brian 2026-11-28, round 9 fix 69: the posters stay up on pickup day (\"I'm fine either way\"; the coordinator: remove the taking-down)"),
    pkLine("button-take-chart", "button", "TAKE · chart", "removed", "Brian 2026-11-28, round 9 fix 69: the posters stay up on pickup day (\"I'm fine either way\"; the coordinator: remove the taking-down)"),
    pkLine("button-take-brochure", "button", "TAKE · brochure", "removed", "Brian 2026-11-28, round 9 fix 69: the posters stay up on pickup day (\"I'm fine either way\"; the coordinator: remove the taking-down)"),
    pkLine("button-take-drawing", "button", "TAKE · drawing", "removed", "Brian 2026-11-28, round 9 fix 69: the posters stay up on pickup day (\"I'm fine either way\"; the coordinator: remove the taking-down)"),
    pkLine("sq-empty", "sq", "It looks so empty.", "removed", "Brian 2026-11-28, round 9 fix 69: the posters stay up on pickup day (\"I'm fine either way\"; the coordinator: remove the taking-down)"),
    pkLine("mops-empty", "mops", "It was empty before you.", "removed", "Brian 2026-11-28, round 9 fix 69: the posters stay up on pickup day (\"I'm fine either way\"; the coordinator: remove the taking-down)"),
    pkLine("pa-ship", "pa", "Universal Postal Service ship arriving!", "pending", PK_SP(53, "KEEP: the Day 2 words, used again; ear icon")),
    pkNew("chip-label", "chip", "Squatch: put the label on the crate", 53),
    pkPend("button-label", "button", "PUT ON · label", 53, "the button the pass names"),
    // (the tag loses "EMPTY.": topic K; the same words as loading-bay-lines.js crate-empty, read from there)
    pkR7("label", "paper", bayWords("crate-empty"), "K", 124, "the same tag as last week's crate (beat 30) and the office printer's (51)"),
    pkNew("chip-get-in", "chip", "Squatch: get in the crate", 53),
    pkPend("button-get-in", "button", "GET IN · crate", 53, "the button the pass names"),
    pkPend("mops-in", "mops", "In you go.", 53, "NEW"),
    pkLine("mops-pile", "mops", "So today you're a pile of hair.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\""),
    pkPend("mops-sound", "mops", "Not a sound.", 53, "NEW"),
    pkNew("switch-push", "switch", "Squatch is in the crate. Mops pushes it to the mail room.", 53, "the reason on the switch card"),
    pkNew("chip-push", "chip", "Mops: push the crate to the mail room", 53),
    pkLine("button-push", "button", "PUSH · crate", "approved", "Brian 2026-11-28, Snack Quest Chat: 'All as suggested' (line review) (was \"PUSH · pallet\")"),
    pkPend("crate-oof", "sq", "Oof!", 53, "NEW, the crate on a bump"),
    pkLine("mops-weent", "mops", "Weeee-eenn-nnttt!", "pending", PK_SP(53, "KEEP: his bleat, covering")),
    pkLine("guest-hi", "tourist", "Hi, Mops!", "pending", PK_SP(53, "KEEP: the line from 44d, used again")),
    // (the whole printed label, booked through to Mars in the office: escape-lines.js label, Chapter 2 question 135 A)
    pkR7("robot-label", "robot", escapeWords("label"), "K", 124, "a robot in the hallway reads the label at the crate (ear icon); CHANGED at the join: it reads TO: MARS. too"),
    // ---- 54: one upgraded robot opens a crate (Squatch inside: the room, his eyes in the crate) ----
    pkLine("scan-no-fur", "scanner", "NO FUR. PROCEED.", "pending", PK_SP(54, "KEEP: the words from beat 30 (ear icon), still pending there")),
    pkR7("bot-upgrade", "robot", "UPGRADE INSTALLED.", "A", 117),
    pkR7("bot-corners", "robot", "WE CHECK EVERY CORNER NOW.", "A", 117),
    pkR7("bot-every-crate", "robot", "AND EVERY CRATE.", "A", 117),
    pkR7("mops-told", "mops", "...I told them to check the corners.", "A", 117, "small"),
    pkR7("sq-look-inside", "sq", "They LOOK inside now.", "A", 117, "a thought, from the crate"),
    // ---- 55: Mops gets him out: KNOCK, then SPILL · bucket out in the bay; he hides inside the mailbox (Brian's #118 B) ----
    pkR7("chip-knock", "chip", "Mops: knock on Squatch's crate", "A", 118, "goal words, new"),
    pkPend("button-knock", "button", "KNOCK · crate", 55, "the button the pass names"),
    pkPend("mops-get-out", "mops", "Squatch! Get out.", 55, "CHANGED (in the game: \"Get out. They're checking a crate.\", split)"),
    pkPend("mops-opening", "mops", "They're opening the crates.", 55, "CHANGED"),
    pkR7("chip-spill", "chip", "Mops: get the robot out of the mail room", "A", 118, "goal words, new"),
    pkR7("button-spill", "button", "SPILL · bucket", "A", 118),
    pkR7("bot-spill", "robot", "SPILL. CLEANING EVERY CORNER.", "A", 118),
    pkR7("switch-out", "switch", "The robot is cleaning far away. Squatch's turn.", "A", 118, "the reason on the switch card, new"),
    pkNew("chip-climb", "chip", "Squatch: climb out of the crate", 55),
    pkPend("button-climb", "button", "CLIMB OUT · crate", 55, "the button the pass names"),
    pkR7("chip-mailbox", "chip", "Squatch: hide in the mailbox", "A", 118, "goal words, new; Brian chose B, his mailbox idea"),
    pkLine("button-ball", "button", "ROLL · ball", "in-game", "lunch-sneak-lines.js and escape-lines.js (the ball, R43)"),
    pkR7("button-mailbox", "button", "HIDE · mailbox", "A", 118, "Brian chose B, his mailbox idea"),
    pkLine("lockup-cause", "card", "A robot saw Squatch in the delivery room. Security caught him.", "in-game", "src/game/25-capture.js CAPTURES.delivery (the LOCKUP card in the loading bay)"),
    // (the robot reads the crate as it is written: the stamp's first letter is scraped off. Topic D)
    pkR7("bot-ars-loading", "robot", `${FAMILY.FADED}. LOADING.`, "D", 133, "replaces the reading with its first letter put back"),
    // (round 9, fix 72: another robot answers the stamp; Brian 2026-11-28: "one of the other robot janitors should say, ours cakes sounds gross.")
    pkLine("robot-ars-gross", "robot", `${FAMILY.FADED} SOUNDS GROSS.`, "approved", "Brian 2026-11-28, round 9 fix 72, his words: \"when they say ours cakes loading, one of the other robot janitors should say, ours cakes sounds gross.\""),
    pkPend("bot-one-box", "robot", "ONE BOX. ONE BUCKET.", 55, "NEW", 8),
    pkLine("scan-hair-ok", "scanner", "HAIR. PROCEED.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\" (the crate now gets \"NO FUR. PROCEED.\", scan-no-fur)"),
    pkPend("sq-on-ship", "sq", "It's on the ship. I'm not.", 55, "NEW, a thought"),
pkLine("chip-sneak-home", "chip", "Squatch: walk home with Mops", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (after the mailbox he sneaks into the big wall vent; there is no walk home)"),
    // (the idea, said at home instead of three thought pictures: r6 5:33)
    pkLine("sq-hair-through", "sq", "The hair got through.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\""),
    pkLine("sq-they-looked", "sq", "But they LOOKED.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\""),
    pkLine("mops-need-goat", "mops", "Then you need hair... and you need to look like a goat.", "removed", "Brian 2026-11-28, round 9 fix 73: \"I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?\""),
    // (Brian 2026-12-08, Snack Quest Chat: before Squatch comes into the vent room Mops head-butts the IDEAS FOR GUARDIANS board off
    // the wall, pickup-guardian-board.js; then Mops gives a small nod, no words, so it has no line here)
    pkLine("mops-wait-here", "mops", "Wait here a moment.", "approved", "Brian 2026-12-08, Snack Quest Chat: he picked \"Wait here a moment.\" for Mops at the vent grate, before he hides the Guardian board"),
    pkLine("sq-really-looked", "sq", "You really did look for other Sasquatches.", "approved", "Brian 2026-12-08, Snack Quest Chat: approved for Squatch when he comes in and sees the search wall (it echoes Mops's \"I looked. For years. Everywhere.\")"),
    pkLine("mops-about-ship", "mops", "Now. About that ship.", "approved", "Brian 2026-12-08, on PR #208: \"and then transition to they open every crate now is awkward, how can we bridge it?\" He picked \"Now. About that ship.\" for Mops, after his nod (a little gruff)"),
    pkLine("sq-open-every", "sq", "They open every crate now.", "approved", "Brian 2026-11-28, round 9 fix 73: \"Yeah, I think we're good with the 3 new lines as suggested.\""),
    pkLine("mops-goats-through", "mops", "But goats walk right through.", "approved", "Brian 2026-11-28, round 9 fix 73: \"Yeah, I think we're good with the 3 new lines as suggested.\""),
    pkLine("sq-make-goat", "sq", "So make me a goat.", "approved", "Brian 2026-11-28, round 9 fix 73: \"Yeah, I think we're good with the 3 new lines as suggested.\" (was: " + PK_SP(55, "NEW") + ")"),
    // ---- round 9, fixes 74, 76 and 80: the sneak into the big vent; the vent room ----
    pkLine("chip-to-vent", "chip", "Squatch: sneak into the big vent", "approved", "round 9 fix 76 (Brian 2026-11-28: \"After the mailbox Squatch slips into the big wall vent\"), goal words. Approved: Brian 2026-11-29, \"yes to the 6 goal lines and pickup jacket.\""),
    pkLine("chip-horns", "chip", "Squatch: get the boomerangs from the toy box", "approved", "Brian 2026-11-29, about the vent room dress-up: \"I kind of feel like the horn should be something else other than horns, but used as horns.\" Then: \"I like the boomerangs.\" Approved: Brian 2026-11-29, \"yes to the 6 goal lines and pickup jacket.\" (round 9 fix 76: Brian 2026-11-28 \"you can get like the horns from the toy box\")"),
    pkLine("button-pick-horns", "button", "PICK UP · boomerangs", "approved", "Brian 2026-11-29, \"Re 4, yes to all except make it say pink slip everywhere\". Brian 2026-11-29, about the vent room dress-up: \"I kind of feel like the horn should be something else other than horns, but used as horns.\" Then: \"I like the boomerangs.\" Approved. (round 9 fix 76: Brian 2026-11-28 \"you can get like the horns from the toy box\")"),
    pkLine("chip-get-jacket", "chip", "Squatch: get the spare jacket from Mops's things", "approved", "round 9 fix 76 (the spare plain blue jacket from Mops's cleaning things), goal words. Approved: Brian 2026-11-29, \"yes to the 6 goal lines and pickup jacket.\""),
    pkLine("button-pick-jacket", "button", "PICK UP · jacket", "approved", "round 9 fix 76 (the spare jacket on Mops's cleaning caddy). Approved: Brian 2026-11-29, \"yes to the 6 goal lines and pickup jacket.\""),
    pkLine("chip-vent-out", "chip", "Squatch: go out through the vent", "approved", "round 9 fix 76 (they leave through the big wall vent into the bay as two goats), goal words. Approved: Brian 2026-11-29, \"yes to the 6 goal lines and pickup jacket.\""),
    pkLine("button-pick-nerf", "button", "PICK UP · Infinite Nerf", "approved", "Brian 2026-11-29: \"if we're referring to the infinite Nerf gun, then I would think it should say that\" and \"agreed, it should say pick up infinite nerf\"; round 9 fix 80 (Brian 2026-11-28: \"you should be able to click on that and have it be picked up\"); the coordinator's brief: PICK UP · blaster, pending"),
    pkLine("sq-infinite-nerf", "sq", "Infinite Nerf. Maybe the greatest invention in the galaxy.", "approved", "Brian 2026-11-28, round 9 fix 80, his words: \"Just say 'infinite nerf- maybe the greatest invention in the galaxy.'\""),
    // ---- 56: the goat costume ----
    pkLine("switch-snip", "switch", "Mops gives Squatch a piece of his beard.", "removed", "Brian 2026-11-28, round 9 fix 79: \"I don't love the beard clipping cutaway\" (the snip plays in the room, no close-up, no button)"),
    pkLine("chip-snip", "chip", "Mops: snip a piece of your beard", "removed", "Brian 2026-11-28, round 9 fix 79: \"I don't love the beard clipping cutaway\" (the snip plays in the room, no close-up, no button)"),
    pkLine("button-snip", "button", "SNIP · beard", "removed", "Brian 2026-11-28, round 9 fix 79: \"I don't love the beard clipping cutaway\" (the snip plays in the room, no close-up, no button)"),
    pkLine("switch-dress", "switch", "The beard is cut. Squatch dresses up.", "removed", "Brian 2026-11-28, round 9 fix 79: \"I don't love the beard clipping cutaway\" (the snip plays in the room, no close-up, no button)"),
    pkLine("mops-take-beard", "mops", "Take it. You need it more.", "approved", "Brian 2026-11-28, round 9 fix 79: \"I like the you take it line\""),
    pkLine("mops-wardrobe", "mops", "The spare jacket. The beard. And the boomerangs.", "approved", "Brian 2026-11-29: \"I'm good with the line fix to say spare jacket, beards, and the boomerangs.\" (was \"The spare jacket. The beard. And the horns.\", src/game/14-ch1-day2.js ch1CostumeReady)"),
    pkPend("sq-your-beard", "sq", "Your beard? That's your mop!", 56, "NEW"),
    pkPend("mops-grows", "mops", "It grows back.", 56, "NEW"),
    pkLine("chip-jacket", "chip", "Squatch: put on the spare jacket", "removed", "Brian 2026-12-08: \"no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3\" (the dress-up is the party closet's drag and drop, with no goal line and no PUT ON button)"),
    pkLine("chip-wear-beard", "chip", "Squatch: put on the beard", "removed", "Brian 2026-12-08: \"no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3\" (the dress-up is the party closet's drag and drop, with no goal line and no PUT ON button)"),
    pkLine("chip-wear-horns", "chip", "Squatch: put on the boomerangs", "removed", "Brian 2026-12-08: \"no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3\" (the dress-up is the party closet's drag and drop, with no goal line and no PUT ON button)"),
    pkLine("button-wear-beard", "button", "PUT ON · beard", "removed", "Brian 2026-12-08: \"no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3\" (the dress-up is the party closet's drag and drop, with no goal line and no PUT ON button)"),
    pkLine("button-wear-horns", "button", "PUT ON · boomerangs", "removed", "Brian 2026-12-08: \"no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3\" (the dress-up is the party closet's drag and drop, with no goal line and no PUT ON button)"),
    pkLine("button-wear-jacket", "button", "PUT ON · jacket", "removed", "Brian 2026-12-08: \"no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3\" (the dress-up is the party closet's drag and drop, with no goal line and no PUT ON button)"),
    pkLine("meter", "paper", "Disguised enough", "in-game", "dress-up.js (the party's meter; decided for the costume: story pass 53-61, decided list)"),
    pkNew("chip-bleat", "chip", "Squatch: practice your bleat", 56),
    pkLine("button-bleat-mops", "button", "PRACTICE · bleat", "approved", "Brian 2026-12-08, Snack Quest Chat: \"why does it say bleat mops? mops is the goat\"; he picked \"PRACTICE · bleat\" (was \"BLEAT · Mops\", filled in to fit VERB · thing, never his words)"),
    pkPend("sq-bleat-1", "sq", "Weee-RAWWR!", 56, "NEW, the first press"),
    pkLine("mops-less-roar", "mops", "More bleat. Less roar.", "in-game", PK_WALK + "56 (decided, in the game today)"),
    pkR7("sq-cant-bleat", "sq", "I can't bleat. I'm a Sasquatch.", "P", 133, "r6 6:23; replaces \"Sasquatches don't weent.\""),
    pkR7("mops-goat-today", "mops", "Today you're a goat.", "P", 133, "replaces \"Goats do. You're a goat now.\""),
    pkLine("sq-bleat-2", "sq", "Weee-RAWW-eennt!", "approved", "Brian 2026-12-08, Snack Quest Chat, on the wordless second press: \"I also don't understand the noise when he is asked to bleat and the soundwaves come from him - 2nd time\"; he picked \"Give it words\" (the halfway bleat already written for the ramp, sq-bleat-ramp; Mops shakes his head)"),
    pkPend("sq-bleat-3", "sq", "Weeee-eenn-nnttt?", 56, "NEW, the third press"),
    pkPend("mops-close-enough", "mops", "Close enough.", 56, "NEW"),
    pkPend("mops-two-goats", "mops", "Two goats.", 56, "NEW, at the mirror"),
    pkPend("mops-not-one", "mops", "I'm not one of a kind today.", 56, "NEW (hearts)"),
    pkPend("sq-itches", "sq", "It itches.", 56, "NEW"),
    // ---- 57: the last walk ----
    pkLine("chip-last-walk", "chip", "Squatch: walk to the ship", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (beat 57, the last walk, goes; they leave by the big vent: chip-vent-out)"),
pkLine("button-bleat-guest", "button", "BLEAT · guest", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
    pkNew("button-press-beard", "button", "PRESS · beard", 58, "the pass names PRESS · beard"),
pkLine("guest-hi-57", "tourist", "Hi, Mops!", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("guest-other-mops", "tourist", "Hi... other Mops?", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("sq-bleat-guest", "sq", "Weeee-eenn-nnttt?", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("guest-two", "tourist", "Aww. Two of them!", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("lockup-hall", "card", "A guest saw Squatch in the party hall. Security caught him.", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("button-plate", "button", "LOOK · plate", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("sq-came", "sq", "They came!", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("sq-ate", "sq", "They ate it all.", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("sign-photo", "paper", "PHOTO DAY", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
pkLine("mops-good-wall", "mops", "Good wall.", "removed", "Brian 2026-11-28, round 9 fix 76: \"let's move it to the vent\" (the dress-up in the vent room; beat 57, the last walk out the front way, goes)"),
    pkLine("button-lift-photo", "button", "LIFT · photo", "removed", "Brian 2026-11-30: \"The hidden photo is too easy to find - has the big button to click on\" (the drawing behind the crooked photo is now found only by a double tap on the photo; no button)"),
    pkLine("button-take-keepsake", "button", "TAKE · drawing", "pending", PK_WALK + "57; story pass 53-61 (KEEP, pending)"),
    pkPend("sq-comes-with", "sq", "This one comes with us.", 57, "NEW"),
    pkPend("mops-tied", "mops", "Tied together.", 57, "NEW"),
    // ---- 58: through the scanner ----
    pkNew("button-pick-box", "button", "PICK UP · box", 58, "the pass names PICK UP · box"),
    pkNew("chip-box58", "chip", "Squatch: pick up the box", 58),
    pkLine("tag", "paper", escapeWords("blank-tag"), "pending", "escape-lines.js blank-tag (the weekly box's tag; the snack thread)"),
    pkPend("sq-my-box", "sq", "My box!", 58, "NEW"),
    pkPend("mops-mail", "mops", "I've got the mail.", 58, "NEW"),
    pkNew("chip-scanner", "chip", "Squatch: walk to the scanner", 58),
    pkPend("bot-two-goats", "robot", "TWO GOATS?", 58, "NEW", 3),
    pkPend("button-bleat-robot", "button", "BLEAT · robot", 58, "the button the pass names (in 55 too before round 7)"),
    pkLine("sq-bleat-ramp", "sq", "Weee-RAWW-eennt!", "removed", "Brian 2026-12-08, Snack Quest Chat: the ramp uses his practiced bleat (sq-bleat-3, \"Weeee-eenn-nnttt?\"); this halfway bleat is now the second practice try (sq-bleat-2)"),
    pkPend("bot-odd-goat", "robot", "ODD GOAT.", 58, "NEW", 3),
    pkPend("mops-cousin", "mops", "My cousin. He has a cold.", 58, "NEW", 3),
    pkLine("bot-compute", "robot", "Does not compute.", "pending", PK_SP(58, "KEEP: Brian's hairball line from 36, used again"), 3),
    pkNew("switch-board-mops", "switch", "Mops goes first. The scanner knows him.", 58, "the reason on the switch card"),
    pkNew("chip-go-ship", "chip", "Mops: walk through the scanner", 58),
    pkLine("button-go-ship", "button", "GO · ship", "removed", "Brian 2026-11-28, round 9 fix 81: \"It doesn't make sense that you need to press go ship here. You should just be able to walk through the scanner and not have anything else happen.\" (he walks into the arch; was: " + PK_WALK + "58)"),
    pkLine("bot-tool", "robot", "HAND OVER YOUR TOOL.", "removed", "Brian 2026-11-28, round 9 fix 82: \"it doesn't make sense to say, hand me your tool, and then say a beard is not a mop.\" (was: " + PK_SP(58, "NEW") + ")"),
    pkLine("mops-attached", "mops", "It's attached.", "removed", "Brian 2026-11-28, round 9 fix 82: \"it doesn't make sense to say, hand me your tool, and then say a beard is not a mop.\" (was: " + PK_SP(58, "NEW") + ")"),
    pkLine("bot-beard-mop", "robot", "A BEARD IS NOT A MOP.", "removed", "Brian 2026-11-28, round 9 fix 82: \"it doesn't make sense to say, hand me your tool, and then say a beard is not a mop.\" (here only; 44b keeps it in escape-lines.js)"),
    pkPend("scan-goat", "scanner", "GOAT. PROCEED.", 58, "NEW (ear icon)"),
    pkLine("bot-company-equipment", "robot", "WE WILL NOTE THAT YOU ARE STEALING COMPANY EQUIPMENT.", "approved", "Brian 2026-11-28, round 9 fix 82, his words: \"we will note that you are stealing company equipment\""),
    pkLine("mops-beard-not-equipment", "mops", "My beard is not company equipment.", "approved", "Brian 2026-11-28, round 9 fix 82, his words: \"or my beard is not company equipment.\""),
    pkNew("switch-board-sq", "switch", "Mops is through. Squatch's turn.", 58, "the reason on the switch card"),
    pkLine("chip-board", "chip", "Squatch: walk through the scanner", "in-game", "src/game/12-ch1-redesign.js chips Q9 (KEEP: the goal line if stuck)"),
    pkLine("button-board", "button", "BOARD · scanner", "removed", "Brian 2026-11-28, round 9 fixes 81 and 83: he walks into the arch (was: src/game/14-ch1-day2.js BOARD · scanner)"),
    pkLine("scan-hair-58", "scanner", "HAIR...", "in-game", PK_WALK + "58: \"HAIR... PROBABLY. PROCEED.\" (decided), shown as three bubbles"),
    pkLine("scan-probably", "scanner", "...PROBABLY.", "in-game", PK_WALK + "58 (decided), the second of three bubbles"),
    pkLine("scan-proceed", "scanner", "PROCEED.", "in-game", PK_WALK + "58 (decided), the third of three bubbles"),
    pkNew("button-ramp", "button", "CLIMB · ramp", 58, "the walk up the ramp"),
    pkLine("chip-ramp", "chip", "Squatch: climb the ramp", "approved", "an outside play check, 2026-11-28: after \"PROCEED.\" the button said CLIMB · ramp but the goal line still said walk through the scanner; goal words. Approved: Brian 2026-11-29, \"yes to the 6 goal lines and pickup jacket.\""),
    pkPend("sq-weent", "sq", "Weent.", 58, "NEW, a whisper on the ramp"),
    // ---- 59: where's Mops? ----
    pkLine("isfred-photo", "official", "Send in Mops for his Employee of the Month photo.", "pending", PK_WALK + "59; story pass 53-61 (KEEP)", 5),
    pkLine("bot-not-here", "robot", "Mops isn't here.", "pending", PK_WALK + "59; story pass 53-61 (KEEP)", 5),
    pkLine("isfred-not-here", "official", "Not here? He can't live off the station!", "pending", PK_WALK + "59; story pass 53-61 (KEEP)", 5),
    pkLine("bot-replaced-shipment", "robot", "He was replaced by the new robot shipment.", "pending", PK_WALK + "59; story pass 53-61 (KEEP)", 5),
    pkLine("isfred-tapes", "official", "I never ordered a replacement! Get me the security tapes.", "pending", PK_WALK + "59; story pass 53-61 (KEEP)", 5),
    // ---- 60: the security tape (one clip from the camera's corner: a goat and a very tall goat, the beard falls) ----
    pkLine("card-later", "card", "Later that evening...", "pending", PK_WALK + "60; story pass 53-61 (KEEP, #416)"),
    pkLine("rec", "paper", "REC", "pending", PK_WALK + "60; story pass 53-61 (KEEP)"),
    pkR7("tape-bay", "paper", "LOADING BAY", "E", 123, "the one tape's label, new"),
    pkPend("button-play", "button", "PLAY · tape", 60, "the button the pass names"),
    pkPend("button-zoom", "button", "ZOOM · in", 60, "the button the pass names"),
    pkNew("chip-tapes", "chip", "Isfred: watch the tapes", 60),
    // (round 9, fix 53: the tape shows the Mop-Off first; Brian: "1 but add that's the difference of someone who cares")
    pkLine("isfred-tape-once", "official", "They went over it once. Mops got every spot.", "approved", "Brian 2026-11-28, Snack Quest Chat"),
    pkLine("isfred-tape-cares", "official", "That's the difference of someone who cares.", "approved", "Brian 2026-11-28, Snack Quest Chat"),
    pkPend("isfred-best", "official", "My best worker.", 60, "NEW", 4),
    pkPend("isfred-not-goat", "official", "That is not a goat.", 60, "NEW, Brian's #372", 4),
    pkPend("isfred-wookiee", "official", "A Wookiee!", 60, "NEW, Brian's Nov 8 words [49:24]", 4),
    pkPend("isfred-ship", "official", "Get me that ship.", 60, "NEW", 4),
    // ---- 61: the call to the ship ----
    pkNew("chip-hold", "chip", "Squatch: open this week's box", 61),
    pkLine("chip-bleat-robot", "chip", "Squatch: bleat at the robot", "approved", "fixer 2 (g), 2026-11-28 (outside play check 2: the chip lagged the button): the chip names the step the big button does; Brian 2026-11-30: \"Yes\""),
    pkLine("chip-press-beard", "chip", "Squatch: press the beard back on", "approved", "fixer 2 (g), 2026-11-28 (outside play check 2: the chip lagged the button): the chip names the step the big button does; Brian 2026-11-30: \"Yes\""),
    pkLine("chip-bite", "chip", "Squatch: bite the cake", "approved", "fixer 2 (g), 2026-11-28 (outside play check 2: the chip lagged the button): the chip names the step the big button does; Brian 2026-11-30: \"Yes\""),
    pkPend("button-open-cake", "button", "OPEN · box", 61, "the button the pass names"),
    pkPend("button-bite", "button", "BITE · cake", 61, "the button the pass names"),
    pkLine("sq-no-fizz", "sq", "No fizz.", "pending", PK_SP(61, "KEEP: his line from 39b and 51")),
    pkPend("sq-fizzy-mars", "sq", "The fizzy ones are on Mars.", 61, "NEW"),
    pkPend("mops-going-there", "mops", "Then that's where we're going.", 61, "NEW (hearts)"),
    pkPend("ship-call", "ups", "Call from Stormtop.", 61, "NEW [49:24] (ear icon)", 6),
    pkPend("ship-tapes", "ups", "They checked their security tapes.", 61, "CHANGED (Brian's \"Security cameras we reviewed\")", 6),
    pkPend("ship-wookiee", "ups", "A Wookiee snuck on board.", 61, "CHANGED (Brian's \"they think that a Wookiee snuck on board\")", 6),
    pkPend("ship-search", "ups", "We are stopping to search.", 61, "NEW (Brian's \"a forced stop\")", 6),
    pkPend("sq-where", "sq", "A Wookiee? Where?!", 61, "NEW", 6),
    pkPend("mops-mean-you", "mops", "...They mean you.", 61, "NEW", 6),
    pkPend("sq-sasquatch", "sq", "I'm a SASQUATCH.", 61, "NEW (Brian's Nov 8 \"No, I'm a Sasquatch.\")", 6),
    pkNew("chip-hide-crate", "chip", "Squatch: hide in the crate", 61),
    pkPend("button-hide-crate", "button", "HIDE · crate", 61, "the button the pass names"),
    // (r6 9:15: the crew member walks down the stairs; Mops tries to stop him; it fails. Topic F)
    pkR7("switch-crew", "switch", "The crew is coming for the crate. Mops tries to stop him.", "F", 133, "the reason on the switch card, new"),
    pkR7("chip-crew", "chip", "Mops: stop the crew", "F", 133, "goal words, new"),
    pkR7("crew-out-of-way", "ups", "Out of the way, goat.", "F", 133),
    pkR7("button-bleat-crew", "button", "BLEAT · crew", "F", 133),
    pkR7("mops-bleat-crew", "mops", "Weeee-eenn-nnttt!", "F", 133, "his bleat, the same as 53's"),
    pkR7("crew-nice-try", "ups", "Nice try.", "F", 133),
    // (Brian 2026-12-11, Snack Quest Chat, "go ahead": the rip plays here once, in Chapter 1's hold, where the plain
    // "Found him." was; Leg 1 of the ship trip no longer replays the search. The three lines were approved for Leg 1's
    // hold on 2026-12-11, docs/SHIP-TRIP-LINES.md.)
    pkLine("crew-found", "ups", "Found him.", "removed", "Brian 2026-12-11, Snack Quest Chat: \"go ahead\" (replaced by the rip's \"That is no goat. Found him.\"; was: " + PK_SP(61, "NEW") + ")", 7),
    pkLine("crew-hold-still", "ups", "Hold still, goat.", "approved", "Brian 2026-12-11 (the rip, approved for Leg 1's hold; moved into Chapter 1's hold the same day, Snack Quest Chat: \"go ahead\")"),
    pkLine("sq-my-disguise", "sq", "My disguise!", "approved", "Brian 2026-12-11 (the rip, approved for Leg 1's hold; moved into Chapter 1's hold the same day, Snack Quest Chat: \"go ahead\")"),
    pkLine("crew-no-goat", "ups", "That is no goat. Found him.", "approved", "Brian 2026-12-11 (the rip: replaces \"Found him.\"; approved for Leg 1's hold, moved into Chapter 1's hold the same day, Snack Quest Chat: \"go ahead\")"),
    pkPend("crew-stay", "ups", "You can stay, goat.", 61, "NEW", 7),
    pkPend("mops-with-me", "mops", "He's with me.", 61, "NEW", 7),
    pkPend("crew-both-off", "ups", "Then you're both off.", 61, "NEW (Brian's \"they kick them both off\")", 7),
  ].map((l) => Object.freeze(l)),
);

/** The words of one line, by id. Throws on an unknown id, so a typo cannot show empty words. */
export function pickupWords(id) {
  const l = PICKUP_LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no pickup line ${id}`);
  return l.text;
}

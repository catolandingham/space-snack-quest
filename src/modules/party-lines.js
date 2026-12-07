/**
 * Every word the party night shows (Chapter 1, the eight party scenes P1 to P8 of the party plan), in the order
 * a player meets them. docs/PARTY-LINES-FOR-BRIAN.md is the same list for Brian, numbered; tests/party-lines.mjs
 * fails if the two ever differ, and fails if the party code types a word of its own.
 *   id      the line's name in the code and in the tests
 *   half    1 = scenes P1 to P5 (peek to dress-up, built first), 2 = P6 to P8 (free play, alarm, endings)
 *   who     "badge" (a gold badge in the dance), "banner", "isfred", "sq" (Squatch thinks or says it), "card", "chip" (the goal chip), "button" (the big
 *           action button), "tag" (the name over a bubble), "meter", "guest" (a party guest), "bartender", "octopus", "band", "speaker", "mops", "guard" (the guard who follows him home),
 *           "lockup" (the LOCKUP card) or "note" (the small note after hiding)
 *   text    the words, exactly as shown. The lockup line has two blanks, {who} and {where}, filled from the
 *           "who-*" and "where-*" lines.
 *   status  "approved" (Brian's yes, `source` says where) or "needs-yes" (not final until he says yes). Brian said
 *           "Yes to all" to the 31 lines that needed it on 2026-11-24 (Snack Quest Chat).
 *   removed true for a line the game no longer shows (its row stays, so the sheet's numbers never shift)
 *   quiet   true for a gentle line of Mops's that must not get his goat "meh" (the bubble's soft tick stays)
 *   source  where the words or the yes came from. "Waiting" = written before, never given his yes. "New" = written
 *           for the party plan.
 * The "That evening…" card is the morning's (morning-lines.js); Isfred's name over his bubble is the engine's.
 */
export const PARTY_LINES = Object.freeze([
  // P1, the peek
  { id: "chip-peek", half: 1, who: "chip", text: "Squatch: peek out the door", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "button-peek", half: 1, who: "button", text: "PEEK · door", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "banner-1", half: 1, who: "banner", text: "ROBOTICS DELEGATION!", status: "approved", source: "Brian's own words (walkthrough beat 3; kept 2026-11-07), restored 2026-11-30" },
  { id: "banner-2", half: 1, who: "banner", text: "COMING SOON!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "isfred-muffled", half: 1, who: "isfred", text: "Mmf mmf... mm-mmf... mmf!", status: "approved", source: "walkthrough beat 3, Nov 14" },
  { id: "sq-robots", half: 1, who: "sq", text: "Robots?", status: "approved", source: "walkthrough beat 3, Nov 14" },
  { id: "teach-cones", half: 1, who: "card", text: "Stay out of their sight!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  // P2, the sneak to the plant
  { id: "chip-plant", half: 1, who: "chip", text: "Squatch: sneak to the plant", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "button-hide-plant", half: 1, who: "button", text: "HIDE · plant", status: "approved", source: "In the game; HIDE · thing is the rule everywhere" },
  { id: "guest-fur", half: 1, who: "guest", text: "FUR!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "note-lost", half: 1, who: "note", text: "They lost you.", status: "approved", source: "The one capture rule (CLAUDE.md)" },
  { id: "lockup-cause", half: 1, who: "lockup", text: "{who} saw him.", status: "approved", source: "Brian 2026-11-29, \"good, but let's reduce down number of words in jail scene\", his pick A; the where and \"Security caught him.\" are dropped (was \"{who} saw Squatch {where}. Security caught him.\", Brian 2026-11-24: Yes to all)" },
  { id: "who-tourist", half: 1, who: "lockup", text: "A tourist", status: "approved", source: "In the game (the hall's lockup card)" },
  { id: "who-bartender", half: 1, who: "lockup", text: "The bartender", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "who-guard", half: 1, who: "lockup", text: "A guard", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "where-hall", half: 1, who: "lockup", text: "in the hall", status: "approved", source: "In the game (the hall's lockup card)" },
  { id: "where-bar", half: 2, who: "lockup", text: "at the snack bar", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "where-vent", half: 1, who: "lockup", text: "by the vent", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "where-dance", half: 2, who: "lockup", text: "on the dance floor", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "where-home", half: 1, who: "lockup", text: "at home", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "button-hide-bed", half: 1, who: "button", text: "HIDE · bed", status: "approved", source: "In the game (the home search)" },
  // P3, the welcome and the band, seen from the plant
  { id: "isfred-hello", half: 1, who: "isfred", text: "Let's give a big hello", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'All as suggested' (line review): two bubbles, same words (was one: \"Let's give a big hello to our friends from Bleep-Bloop Robotics!\")" },
  { id: "isfred-helpers", half: 1, who: "isfred", text: "Soon their helper robots will be here.", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'All as suggested' (line review): two bubbles (was \"Soon their helper robots will be here, to help with the heavy work.\")" },
  { id: "isfred-band", half: 1, who: "isfred", text: "And now... put your hands together for the Croc Boys!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "tag-band", half: 1, who: "tag", text: "Croc Boys", status: "needs-yes", source: "New: the name over the band's song bubble (Isfred has just called them the Croc Boys); coordinator, 2026-11-24" },
  { id: "band-song", half: 1, who: "band", text: "Stormtop-vania 1-2-3-4-5!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "sq-dance-wish", half: 1, who: "sq", text: "I've never gotten to dance at a party.", status: "approved", source: "Brian's yes of 2026-11-24; removed 2026-11-25 (line 80 said it); put back 2026-11-26 in P3, watching the band, before the flyer sneak (Brian: put it back where it was before the dance); removed again 2026-12-06 (Brian: it does not make sense as he goes to get the flyer; he can talk about it back in the room)", removed: true },
  { id: "chip-home", half: 1, who: "chip", text: "Squatch: sneak home for a disguise", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  // P5, dress-up
  { id: "button-closet", half: 1, who: "button", text: "OPEN · closet", status: "approved", source: "Brian 2026-11-23: 6A (home alone)" },
  { id: "meter-disguised", half: 1, who: "meter", text: "Disguised enough", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "button-go", half: 1, who: "button", text: "GO · party", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  // P6, the party in disguise
  { id: "button-dance", half: 2, who: "button", text: "DANCE", status: "approved", source: "Brian 2026-11-24: Yes to all; 2026-12-05: just DANCE, no \"circle\". Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  { id: "guest-cheese", half: 2, who: "guest", text: "Say cheese!", status: "approved", source: "Brian 2026-11-24: Yes to all. Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  { id: "bartender-gloves", half: 2, who: "bartender", text: "...Nice gloves.", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "bartender-fur", half: 2, who: "bartender", text: "Wait a second... fur!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "octopus-hic", half: 2, who: "octopus", text: "*hic* Fellow tourist!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "sq-juke", half: 2, who: "sq", text: "I gotta juke this fool.", status: "approved", source: "Brian's own words (2026-11-24: Yes to all), restored 2026-11-30" },
  // Removed 2026-11-24 (the row is kept so the sheet's numbers do not shift): "sq-hallway" below replaced it.
  { id: "sq-mops", half: 2, who: "sq", text: "Mops!", status: "approved", source: "Removed 2026-11-24: replaced by line 43 (it had Brian's yes of 2026-11-24)", removed: true },
  // P7, the FUR alarm and the run home
  { id: "chip-run", half: 1, who: "chip", text: "Squatch: run home and hide!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  // P8, the endings
  { id: "speaker-closing", half: 2, who: "speaker", text: "The party's over. Good night, Stormtop!", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "sq-someone", half: 2, who: "sq", text: "Everyone out there has someone.", status: "approved", source: "Brian 2026-11-24: Yes to all" },
  { id: "mops-have-me", half: 2, who: "mops", text: "You have me.", status: "approved", source: "R52, decided", quiet: true },
  // Added after the first 42 (new lines go at the end, so no number ever shifts)
  { id: "sq-hallway", half: 2, who: "sq", text: "I can't go there. Mops will see me.", status: "approved", source: "Brian 2026-11-24, click in Snack Quest Chat" },
  // Party round four (Brian's answers of 2026-11-24, asks/video-notes-2026-11-24/ANSWERS.md)
  { id: "sq-arms", half: 2, who: "sq", text: "Those arms will pull off my disguise!", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "button-grab-snacks", half: 2, who: "button", text: "GRAB · snacks", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat; removed 2026-12-06: TALK · bartender starts the snack game (feat/party-talk-start)", removed: true },
  { id: "button-join", half: 2, who: "button", text: "JOIN · photo", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat. Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  { id: "card-more", half: 2, who: "card", text: "There's more to find at the party!", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "card-all", half: 2, who: "card", text: "You found everything at the party!", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "button-back", half: 2, who: "button", text: "Back to the party", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat; the dance's second button only since 2026-12-06 (the caught card says \"Party on\", line 136)" },
  { id: "button-keep", half: 2, who: "button", text: "Done partying", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat; 'Done partying' Brian 2026-12-06 (was \"Keep going\")" },
  { id: "guard-alarm", half: 2, who: "guard", text: "Someone pulled the fur alarm.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "guard-ran", half: 2, who: "guard", text: "They saw someone run in here.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "mops-wookiee", half: 2, who: "mops", text: "Sure. I'm hiding a Wookiee in here.", status: "approved", source: "Brian's own words (2026-11-24), restored 2026-11-30" },
  { id: "guard-ridiculous", half: 2, who: "guard", text: "Ha! You're right. That's ridiculous.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "guard-poker", half: 2, who: "guard", text: "You coming to poker night?", status: "approved", source: "Brian's own words (2026-11-24), restored 2026-11-30" },
  { id: "mops-thumbs", half: 2, who: "mops", text: "You know I don't have opposable thumbs.", status: "approved", source: "Brian's own words (2026-11-24), restored 2026-11-30" },
  { id: "mops-went", half: 2, who: "mops", text: "You went to the party.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat", quiet: true },
  { id: "sq-except", half: 2, who: "sq", text: "Everyone except me.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  // After the hat, before the TV (Brian 2026-11-24, night: his own words, then his click "Shorter second Mops line").
  // Mops answers only the first question, on purpose (docs/STORY-DECISIONS.md section 5: the Guardians).
  { id: "sq-why-hide", half: 2, who: "sq", text: "But why do I have to hide from everyone but you?", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat", quiet: true },
  { id: "sq-why-guardians", half: 2, who: "sq", text: "And why can't the Guardians and I be together?", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat", quiet: true },
  { id: "mops-waiting", half: 2, who: "mops", text: "I've been waiting to show you this.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat", quiet: true },
  { id: "mops-heres-why", half: 2, who: "mops", text: "Here's why you have to hide.", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat", quiet: true },
  // The flyer sneak (Brian 2026-11-24, night: "what if he just leaves one on the side of the stage ... and we have
  // to sneak to get it and get back to the room"; his click "He wants to show Mops"; then, for getting home, "it
  // should mention the party and wanting to dance").
  // Removed 2026-11-25 (the row is kept so the sheet's numbers do not shift): "sq-show-mops" below replaced it.
  { id: "sq-flyer", half: 1, who: "sq", text: "A robot flyer! I'll show Mops.", status: "approved", source: "Removed 2026-11-25: replaced by line 73 (it had Brian's yes of 2026-11-24)", removed: true },
  { id: "chip-flyer", half: 1, who: "chip", text: "Squatch: grab the flyer", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "button-grab-flyer", half: 1, who: "button", text: "GRAB · flyer", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat" },
  { id: "sq-normal", half: 1, who: "sq", text: "I deserve one night of normal.", status: "approved", source: "Removed 2026-11-25: Brian dropped it (it had his yes of 2026-11-24)", removed: true },
  { id: "sq-costume", half: 1, who: "sq", text: "Costume on. Then I dance!", status: "approved", source: "Removed 2026-11-25: Brian dropped it; line 81 replaced it (it had his yes of 2026-11-24)", removed: true },
  { id: "sq-got-one", half: 2, who: "sq", text: "Got one!", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat: \"I like his own thought\"" },
  { id: "button-leave-bar", half: 2, who: "button", text: "LEAVE · bar", status: "approved", source: "Brian 2026-11-24, Snack Quest Chat: a LEAVE · bar button always on screen" },
  { id: "honor-snack-bandit", half: 2, who: "card", text: "Snack Bandit: took every snack at the party.", status: "approved", source: "Brian 2026-11-24, click in Snack Quest Chat: \"Snack Bandit (Recommended)\"" },
  // The showing-4 notes (Brian 2026-11-25 morning, his clicks in Snack Quest Chat; asks/video-notes-2026-11-24/ANSWERS.md,
  // "Round of notes on the showing-4 videos" and "The talk, reordered").
  { id: "button-dance-again", half: 2, who: "button", text: "Dance again", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat; replaced 2026-11-26 by the speed words (lines 84 to 87)", removed: true },
  { id: "sq-robots-job", half: 1, who: "sq", text: "Robots for janitor work? That's Mops's job!", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat; 'janitor work' Brian 2026-12-06 (was \"Robots for the heavy work?\")" },
  { id: "sq-show-mops", half: 1, who: "sq", text: "I have to show Mops.", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat; removed 2026-12-06 (Brian: the new last thought in P3 says it)", removed: true },
  { id: "band-group-photo", half: 2, who: "band", text: "Group photo!", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat. Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  { id: "sq-robots-coming", half: 2, who: "sq", text: "But look. Robots are coming to do your job.", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat", quiet: true },
  { id: "mops-need-me", half: 2, who: "mops", text: "Nobody is replacing me. They need me here.", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat", quiet: true },
  // The showing-5 notes (Brian 2026-11-25, his notes on the video notes page, each decided in Snack Quest Chat).
  { id: "sq-phew", half: 1, who: "sq", text: "Phew, made it!", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat" },
  { id: "chip-save-flyer", half: 1, who: "chip", text: "Squatch: put the flyer on your bed for Mops", status: "needs-yes", source: "Brian 2026-11-25, Snack Quest Chat; \"under\" changed to \"on\" 2026-11-26 because Brian answered #42: he lays it on top of the bed" },
  { id: "button-save-flyer", half: 1, who: "button", text: "SAVE · flyer", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat" },
  { id: "sq-party-fun", half: 1, who: "sq", text: "That party looked so fun.", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat; cut to its first sentence by Brian 2026-11-26 (#29)" },
  { id: "sq-sneak-back", half: 1, who: "sq", text: "I'll sneak back in a costume and dance!", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat" },
  { id: "chip-octopus", half: 2, who: "chip", text: "Squatch: get away from the octopus!", status: "approved", source: "Removed 2026-11-28: replaced by line 123 (it had Brian's yes of 2026-11-25)", removed: true },
  { id: "chip-join-photo", half: 2, who: "chip", text: "Squatch: join the group photo", status: "approved", source: "Brian 2026-11-25, Snack Quest Chat. Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  { id: "speed-0", half: 2, who: "button", text: "Dance!", status: "approved", source: "Brian 2026-11-26 (#45): the speed words Dance! / Faster! / Super fast! / Top speed! and a gold Super dancer! badge" },
  { id: "speed-1", half: 2, who: "button", text: "Faster!", status: "approved", source: "Brian 2026-11-26 (#45): the speed words Dance! / Faster! / Super fast! / Top speed! and a gold Super dancer! badge" },
  { id: "speed-2", half: 2, who: "button", text: "Super fast!", status: "approved", source: "Brian 2026-11-26 (#45): the speed words Dance! / Faster! / Super fast! / Top speed! and a gold Super dancer! badge" },
  { id: "speed-3", half: 2, who: "button", text: "Top speed!", status: "approved", source: "Brian 2026-11-26 (#45): the speed words Dance! / Faster! / Super fast! / Top speed! and a gold Super dancer! badge" },
  { id: "badge-super-dancer", half: 2, who: "badge", text: "Super dancer!", status: "approved", source: "Brian 2026-11-26 (#45): the speed words Dance! / Faster! / Super fast! / Top speed! and a gold Super dancer! badge" },
  // After the party: Mops cleans the empty hall, finds the proof, and at home Squatch tells the truth or fibs
  // (Brian, story pass 28-52, section E2, decided 2026-11-26; party-cleanup.js, party-truth.js, party-talk.js).
  { id: "pa-mops-hall", half: 2, who: "speaker", text: "Ganitor Mops to the party hall.", status: "approved", source: "Brian, chat 2026-11-26 (Ganitor B: approved words, ganitor.js pa-ganitor); placed after the party by the story pass 28-52, E2 (KEEP)" },
  { id: "mops-stay-in", half: 2, who: "mops", text: "Stay in here.", status: "approved", source: "Approved words (morning-lines.js mops-stay: walkthrough beat 1, Nov 14; Q5 answer 2026-11-23); reused after the alarm by the story pass 28-52, E2 (KEEP)" },
  { id: "switch-clean", half: 2, who: "card", text: "Mops cleans up the party hall.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "chip-mop", half: 2, who: "chip", text: "Mops: mop the party hall", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "chip-wring", half: 2, who: "chip", text: "Mops: wring your beard at the bucket", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "button-wring", half: 2, who: "button", text: "WRING \u00b7 beard", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-fur", half: 2, who: "mops", text: "Fur?", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-no-no", half: 2, who: "mops", text: "No, no, no.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "chip-fur", half: 2, who: "chip", text: "Mops: mop up the fur", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-oh-no", half: 2, who: "mops", text: "Oh no.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-nobody-saw", half: 2, who: "mops", text: "Nobody saw that.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "button-pick-photo", half: 2, who: "button", text: "PICK UP \u00b7 photo", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "button-pick-hat", half: 2, who: "button", text: "PICK UP \u00b7 hat", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "button-pick-fur", half: 2, who: "button", text: "PICK UP \u00b7 fur", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-my-shirt", half: 2, who: "mops", text: "That's MY shirt.", status: "approved", source: "Brian, story pass 28-52, E2/E4; approved 2026-12-06 with the per-piece table" },
  { id: "mops-weee", half: 2, who: "mops", text: "Weee...?!", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-squatch", half: 2, who: "mops", text: "Squatch.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4", quiet: true },
  { id: "mops-my-hat", half: 2, who: "mops", text: "That's MY hat.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "badge-spotless", half: 2, who: "badge", text: "Spotless!", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "chip-mops-home", half: 2, who: "chip", text: "Mops: go home", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "switch-home", half: 2, who: "card", text: "Mops comes home.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-did-you-go", half: 2, who: "mops", text: "Did you go to the party?", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "button-tell", half: 2, who: "button", text: "TELL \u00b7 the truth", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "button-fib", half: 2, who: "button", text: "FIB \u00b7 \"I stayed in\"", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "sq-yes-went", half: 2, who: "sq", text: "Yes. I went.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "sq-just-dance", half: 2, who: "sq", text: "I just wanted to dance.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-i-know", half: 2, who: "mops", text: "I know.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4", quiet: true },
  { id: "mops-nice-shirt", half: 2, who: "mops", text: "Nice shirt.", status: "approved", source: "Brian, story pass 28-52, E2/E4; approved 2026-12-06 with the per-piece table", quiet: true },
  { id: "sq-stayed-in", half: 2, who: "sq", text: "No. I stayed in here.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "sq-sorry-fib", half: 2, who: "sq", text: "...I'm sorry I fibbed.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4" },
  { id: "mops-never-hide", half: 2, who: "mops", text: "You never have to hide from me.", status: "needs-yes", source: "Brian, story pass 28-52, E2/E4", quiet: true },
  { id: "button-pick-piece", half: 2, who: "button", text: "PICK UP \u00b7 piece", status: "needs-yes", source: "Brian 2026-11-28 (the hat he could not pick up; a label for any fallen piece)" },
  { id: "dance-top-line", half: 2, who: "button", text: "That's as fast as it goes! Keep dancing for fun.", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat, his pick B1" },
  { id: "dance-keep", half: 2, who: "button", text: "Keep dancing", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat, his pick B1" },
  { id: "button-join-conga", half: 2, who: "button", text: "JOIN \u00b7 conga", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'Conga, yes'. Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  { id: "chip-octopus-escape", half: 2, who: "chip", text: "Squatch: get away until he gives up!", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'Conga, yes. Octopus, yes. Goal line, yes.'" },
  { id: "octopus-escaped", half: 2, who: "badge", text: "Escaped!", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'Conga, yes. Octopus, yes. Goal line, yes.'" },
  { id: "teach-stare", half: 2, who: "card", text: "They're suspicious! Get out of their sight!", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'they're getting suspicious, get out of their sight ... you can shorten that'" },
  // (round 9, fix 16: the bar's goal after the dance and the photo; the outline: "I'm okay with yellow outlines during party.")
  { id: "chip-bar-snack", half: 2, who: "chip", text: "Squatch: grab a snack at the bar", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: \"Good with the goal line for party\". Removed 2026-12-06: the game starts when Squatch talks to someone (feat/party-talk-start)", removed: true },
  // (round 9: the dress-up step's goal; the chip was empty while the closet glows)
  { id: "chip-dress", half: 1, who: "chip", text: "Squatch: get dressed for the party", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: \"1 and 2, what you recommend\"" },
  // (round 9, fix 26: the spotless hall's one-time bonus, flying to the star count; {n} is CLEAN.bonus, a placeholder)
  { id: "badge-spotless-bonus", half: 2, who: "badge", text: "+{n} \u2605", status: "approved", source: "round 9, fix 26, Brian 2026-11-28: \"If you clean all of it, you get points.\"; Brian 2026-11-29, \"Re 4, yes to all except make it say pink slip everywhere\"" },
  // (round 9, fix 43: after the talk and the TV story Mops puts the costume on top of the closet: costume-away.js)
  { id: "mops-no-costumes", half: 2, who: "mops", text: "No more costumes. Ever.", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat, his pick 1" },
  // (the line review, Brian 2026-11-28 "All as suggested": the second bubble of two lines split in two)
  { id: "isfred-hello-2", half: 1, who: "isfred", text: "to our friends from Bleep-Bloop Robotics!", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'All as suggested' (line review): the second bubble of \"Let's give a big hello\"" },
  { id: "isfred-helpers-2", half: 1, who: "isfred", text: "They'll do the janitor work.", status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: 'All as suggested' (line review): the second bubble of \"Soon their helper robots will be here.\"; 'janitor work' Brian 2026-12-06 (was \"They'll do the heavy work.\")" },
  { id: "lockup-restart", half: 2, who: "lockup", text: "Holding pen. This part starts over.", status: "approved", source: "Brian 2026-11-29, \"good, but let's reduce down number of words in jail scene\", his pick A; removed from the LOCKUP card", removed: true },
  { id: "lockup-subtitle", half: 2, who: "lockup", text: "Holding pen", status: "approved", source: "Brian 2026-11-29, \"good, but let's reduce down number of words in jail scene\", his pick A; removed from the LOCKUP card", removed: true },
  // The party's games start when Squatch talks to someone (Brian 2026-12-06; src/modules/party-game-starts.js).
  { id: "button-talk-dancer", half: 2, who: "button", text: "TALK · dancer", status: "approved", source: "Brian 2026-12-06, his click: the five TALK words, exactly" },
  { id: "button-talk-octopus", half: 2, who: "button", text: "TALK · octopus", status: "approved", source: "Brian 2026-12-06, his click: the five TALK words, exactly" },
  { id: "button-talk-bartender", half: 2, who: "button", text: "TALK · bartender", status: "approved", source: "Brian 2026-12-06, his click: the five TALK words, exactly" },
  { id: "button-talk-isfred", half: 2, who: "button", text: "TALK · Isfred", status: "approved", source: "Brian 2026-12-06, his click: the five TALK words, exactly" },
  { id: "button-talk-robot", half: 2, who: "button", text: "TALK · robot", status: "approved", source: "Brian 2026-12-06, his click: the five TALK words, exactly" },
  { id: "robot-invite", half: 2, who: "guest", text: "Hey, you look like you'd be good at fight balloon! Get on that stage", status: "approved", source: "Brian, approved before 2026-12-06 (the robot's invite line, given word for word in the 2026-12-06 build task)" },
  // (Brian 2026-12-06: P3 ends on getting the flyer, not on dancing)
  { id: "sq-grab-flyer", half: 1, who: "sq", text: "I better grab that flyer and save it for Mops.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: P3's last thought, watching the band, in place of the dance wish; the flyer glows while it is on screen" },
  { id: "button-party-on", half: 2, who: "button", text: "Party on", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: 'Party on or Done partying' (was \"Back to the party\", line 49, which the dance keeps)" },
  // (Brian 2026-12-06: Mops comments on a piece Squatch wore in the photo: the shirt, else the first of hat, shades, bow tie, mustache, boots)
  { id: "mops-my-tophat", half: 2, who: "mops", text: "That's MY hat.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')" },
  { id: "mops-my-shades", half: 2, who: "mops", text: "Those are MY shades.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')" },
  { id: "mops-my-bow", half: 2, who: "mops", text: "That's MY bow tie.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')" },
  { id: "mops-my-stache", half: 2, who: "mops", text: "Is that MY mustache?", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')" },
  { id: "mops-my-boots", half: 2, who: "mops", text: "Those are MY boots.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')" },
  { id: "mops-nice-tophat", half: 2, who: "mops", text: "Nice hat.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')", quiet: true },
  { id: "mops-nice-shades", half: 2, who: "mops", text: "Nice shades.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')", quiet: true },
  { id: "mops-nice-bow", half: 2, who: "mops", text: "Nice bow tie.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')", quiet: true },
  { id: "mops-nice-stache", half: 2, who: "mops", text: "Nice mustache.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')", quiet: true },
  { id: "mops-nice-boots", half: 2, who: "mops", text: "Nice boots.", status: "approved", source: "Brian 2026-12-06, Snack Quest Chat: Mops comments on a piece Squatch wore in the photo (table, 'Yes.')", quiet: true },
]);

/** Whether this bubble is one of Mops's gentle lines, which never get his "meh" (morning-sound.js, through the bridge). */
export function quietLine(b) {
  return !!b && PARTY_LINES.some((l) => l.quiet && !l.removed && l.who === b.who && l.text === b.text);
}

/** The words of one line, by id. Throws on an unknown id, so a typo cannot show empty words. */
export function partyLine(id) {
  const l = PARTY_LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no party line ${id}`);
  return l.text;
}

/** The LOCKUP card's cause: who saw him and where, from the one pattern (party plan line 28). */
export function lockupCause(whoId, whereId) {
  return partyLine("lockup-cause").replace("{who}", partyLine(whoId)).replace("{where}", partyLine(whereId));
}

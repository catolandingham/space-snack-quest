# SEARCHLIGHT SNEAK: every word on screen

Brian approves every word. **Everything below is PROPOSED** unless it says it came from the repo.
All words live in one place: the `WORDS` object at the top of `src/main.js`.

## Speech bubbles (one at a time; Squatch never speaks; nobody speaks to a stranger but the bot's own catch lines)

| When | Who | Words | Status |
|---|---|---|---|
| Start, bubble 1 | Mops | Gate's past the lights. Stay hidden, kiddo. | PROPOSED (7 words) |
| Start, bubble 2 | Mops | When a light comes, hop in a can! | PROPOSED (8 words) |
| Squatch reaches the gate on stretch 3 | Mops | That's my kiddo! | PROPOSED (3 words) |
| Caught in a searchlight (takes turns, carrying over into PLAY AGAIN) | Port bot | WOOKIE?! IN THE LIGHT! | **from the repo** (25-capture.js, `light4`) |
| Caught in a searchlight | Port bot | Fur in the beam! Fur in the beam! | PROPOSED |
| Caught in a searchlight | Port bot | Lights see everything, fuzzball! | PROPOSED |
| Caught by the gate bot (stretch 3) | Port bot | Say CHEESE! Proof of a Wookiee! | **from the repo** (25-capture.js, `gate4`) |
| Caught by the gate bot | Port bot | Gate's closed to fur! | PROPOSED |
| Caught by the gate bot | Port bot | Halt! Hairy visitor! | PROPOSED |
| Bumped into the gate bot | Port bot | Oof! Who's there? | PROPOSED |
| Stretch clock ran out | Port bot | Dock patrol! Curfew! Fur on the dock! | PROPOSED |
| Third catch (run over) | Port bot | SECURITY! A Squatch on the dock! | PROPOSED (same line as Dodge Rusty / Pump Bell, with "dock") |

Also in the file, from the repo, but not currently on screen: "...Must be a big dog. Resuming sweep." (repo `light4` after-line, kept in `WORDS.lightAfter` for the core game's "They lost you." moment).

Name tags on bubbles: **Mops** (green, as in the other pieces), **Port bot** (grey; PROPOSED. The repo's capture speaker id is `pbot`).

## Marks over the lights and the bot (no words)
- **?** with a filling ring: "I think I see something" (starts the moment a light or the bot's cone touches him)
- **!**: caught
- A slit eye on the bot = it is listening to a song and can't see
- A green ring round a can = Squatch is hidden in it (the can wobbles when a light passes over)

## Buttons
NEXT · GO · TRY AGAIN · OK · HIDE · COME OUT · SING · SKIP · PLAY AGAIN · BACK TO THE STORY (all PROPOSED; SKIP, PLAY AGAIN and BACK TO THE STORY follow the brief).
SING (a small ♪ button, stretch 3 only) is new: it appears beside HIDE.

## End cards
- Win title: **MADE IT!** · Lose title: **CAUGHT!**
- Rows: Time · Caught · Points · Best · Stretch (lose card shows "Stretch 2 / 3")
- Floating score when a stretch is cleared: **+300**
- Up to 3 stars (no words)
- HUD: the stretch clock as **0:28** (a countdown for the stretch)

## Painted signs in the world
- **GATE** (with a white arrow) over the gate on stretch 3; **PORT** on the stretch 1 and 2 top wall; **DOCK A** / **DOCK B** on the first two stretches (all PROPOSED)

## Only when the file is opened on its own (not in the game)
- "BACK TO THE STORY" heading and a **PLAY SEARCHLIGHT SNEAK** button: a stand-in for the story screen.

---

# PROPOSED ART
- **Searchlight towers**: grey post with a lens/eye head that follows its lit patch and turns orange when suspicious and red on a catch. New.
- **Lit patches**: the dock is dimmed to dusk and the patches show at full colour, cool white, orange with suspicion, red on a catch. The repo draws its patches yellow; changed so yellow only means "go here".
- **Light beam**: faint beam from the lamp head down to the patch. New.
- **Trash cans**: the repo's L6 can, drawn smaller (0.72). Green ring when occupied, lid lifts during the hop. A hidden Squatch is not drawn at all (no peeking eyes).
- **Gate bot**: the repo's PORT bot (H6) at 1.22 scale, with an eye that tracks where it looks. A slit eye means blind. Its sight cone is white, orange, then red.
- **Crates** (repo Ys art) and an **oil drum**: crates reused, drum new (the same drum as Dodge Rusty).
- **The dock** seen from above at a slant: red-brown ground, craters, dashed lane, the ship's ramp on stretch 1, the top wall with the gate door.
- **Exit marker**: the approved dashed gold "go here" box (also the only yellow, plus the soft pulse ring on a green button after 3 s of waiting).
- **HUD**: three stretch pills, a clock, three eyes for the chances (same eyes as Dish Rush, Dodge Rusty and Pump Bell).

# PROPOSED STORY
- Squatch has to cross the Mars dock to the gate (repo: the gate with the Port bot; the lights are the repo's `light4` security lights) without being seen.
- Mops explains it in two bubbles, then walks off ahead; he's waiting at the gate on stretch 3.
- The dock is in three stretches: two crossing lights, then two lanes plus a looping light, then one light and the gate bot.
- A trash can hides him completely. Singing from inside a can sends the gate bot to listen to it (it can't see while listening); the repo has a lure like this at the middle can only.
- Getting caught sends Squatch back to the start of that stretch. A third catch means the Port bot calls security and the run is over (losing is new; the repo uses a lockup card).
- The stretch clock (about 30 seconds a stretch) is new: running out of time is a catch.
- Points, a time bonus, a never-caught bonus, stars and a saved best score give a reason to play again.

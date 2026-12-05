# Party games start when Squatch talks to someone

This is a design note for Brian. It is not in the game. No game code was added. Do not build it until Brian says build. Do not merge until Brian says yes in the pull request.

Brian decided the talk-to-start on December 5, 2026. At 1:20 AM the same night he added the loop: every game is a trip out, and Squatch comes back to the party floor. At 1:33 AM he picked the clock, the five games, what a loss does, and who starts each dance.

On this page:

1. The new flow, in plain words
2. Who starts which game
3. What happens after each game
4. How the night ends
5. What the game does today
6. New words
7. Still open
8. What a builder would wire, later
9. Handover

## The new flow

Squatch walks into the party in his costume, the way he already does. Nothing starts by itself.

He can walk anywhere in the crowd. While he walks, he sways, a slow dance, back and forth. That sway is just how he moves. It is not a game. No new words.

He picks someone and walks up to them. The button is talk. That talk is the only way a game starts.

He can pick the people in any order. None of them has to be first. None of them has to be last.

Each game is a trip away from the free walk. When the trip is over, he is back on the party floor, swaying in the crowd, and he picks the next person. This includes the octopus hug, the parkour run, and the snack-bar line after a win. Those come back to the floor too. The night keeps going.

Five games count. The night ends in only two ways:

- All five are done.
- Three minutes of party-floor time pass, and some are still left.

Then the party night ends the way the game already ends it. The games do not each end the night.

Getting caught is still the same as now. Someone sees fur, the alarm runs, the lockup card shows, and that part starts over. That is the one capture rule. This note does not add a new way to get caught. Two catches at the snack bar are still that alarm. They are not the "a loss counts" rule below.

His own door still lets him go home early, the way it does now. The card he already has offers "Back to the party" or "Keep going". That is his choice to leave. It is not one of these games.

## Who starts which game

Brian picked these on December 5, 2026, at 1:33 AM. All five count.

| Who he talks to | Game | Where it plays | This game counts as done when | He comes back to |
| --- | --- | --- | --- | --- |
| The teal guest. He is the grown-up already dancing on the floor. | Friend dance-off | The dance screen the game already has. A challenge with that guest. | He finishes one routine. A miss still finishes it. This dance cannot be lost. | The party floor |
| The octopus | The hug, then "I gotta juke this fool.", then the snack-bar cabinet, then Spacesuit Parkour. One trip. | The hall, then the run outside. Pictures: `docs/spacesuit-parkour/SPACESUIT-PARKOUR.md` on branch `side/spacesuit-parkour-design`, pull request 171. | The run ends. A win and a loss both count. | The party floor, climbing out of the same cabinet |
| The bartender | Stealing snacks. The close-up the game already has. | The snack bar close-up | He leaves after taking at least one snack, or the pile falls. Two catches are still the alarm. | The party floor |
| Isfred, the host. He is already in the hall. | Official dance-off | The same dance screen, played as a show for the room. | He finishes one routine. A miss still finishes it. | The party floor |
| The robot | Hit Balloon. A show for the crowd. It counts. | On the Great Hall stage | The show ends. A win and a loss both count. | The party floor |

The two dances are the same dance the game already has: glowing spots on his body, full screen, one routine, then faster or back. The friend one is a challenge with the teal guest. The official one is Isfred calling a show, with the room watching. Same buttons. Both count.

The hug does not drop him back in the crowd and wait. Talking to the octopus starts the whole trip: hug, his line, the cabinet, the tunnels, the run. He is back on the floor when that trip is over.

After a parkour win, the octopus says "That was such a fun game. I'm thirsty!" Brian has approved those words. Then Squatch is back on the floor and the party goes on. The octopus goes back to the snacks. A loss skips that line, comes back to the floor, and still counts as done.

The bartender's trip is the snack close-up. Leaving that close-up already has the button "LEAVE · bar".

These are not part of the five:

- The conga line. Brian said on December 4, 2026, to drop it for now.
- The group photo. Today it starts by itself when the first song ends. Under this note it does not start by itself, and it does not count.
- Karaoke. It is not one of these games.

## What happens after each game

He is on the party floor again. He can walk. He sways.

A loss counts as done. That person's glow, if the glow is in, goes away. He can talk to them again and play for fun. The night does not wait on a second try. The dance already has "Dance again" and "Back to the party". Those words stay. Stars stay under the caps the game already has (the dance pays at most 250 stars for the whole night).

Once the snack pile has fallen, or every snack is gone, that trip stays done. There is nothing left to steal.

The band can keep playing while he walks. The songs are music. They are not the clock that ends the night.

## How the night ends

The clock is the 3 minutes the game already uses (`COOL_HAT_SECONDS`, 180). Brian kept that number on December 5, 2026, at 1:33 AM. No new number.

The clock runs only while Squatch is on the party floor. It pauses for the whole of each mini game: the friend dance, the octopus trip (hug through parkour), the snack close-up, the official dance, and Hit Balloon. Three minutes here means three minutes of floor time. Walking, swaying, and talking use the clock. A dance or a run does not.

Pending Brian's confirmation: this reading, that the pause makes the 3 minutes into floor time only. The number 3 is his pick. The pause is written here so a game is not cut in half. He has not yet said in his own words that the 3 minutes skip the games.

Nothing new is drawn for the clock. No countdown. No new sentence. When the floor time is up, the ending the game already has plays. The speaker says "The party's over. Good night, Stormtop!"

When he steps back onto the floor, if the 3 minutes are already up, or all five games are done, that ending starts.

The song fades. The crowd cheers. Guests leave. Mops comes in. They go home, or Squatch walks home and Mops follows. At home they talk, and the TV story plays, and then bedtime. Those scenes are already in the game. This note does not rewrite them. The next morning, the lunch, the ship, the escape, and leaving the station stay in Chapter 1.

Talking to the octopus first does the hug and the parkour, then puts him back on the floor. The other games are still there. That trip does not end the night.

## What the game does today

This is so a builder can see the change. The player does not need this section.

The party in costume is scene P6, in `src/modules/party-free.js`. He walks in from the dress-up. Guests mill and dance. Three songs share 180 seconds (`COOL_HAT_SECONDS`, a locked number). After the third song, closing time. If he has danced and done two other toys, closing comes early, after the group photo. Today that 180 seconds keeps running during a dance and during the snack close-up. Under this note it pauses for each trip. The number stays 180.

Today the games start like this:

- Dance: he walks into the spotlight and the button reads "DANCE · circle". The full-screen dance opens. One routine, then a faster one or "Back to the party". A miss does not fail it.
- Snacks: he stands at the bar and the button reads "GRAB · snacks". He does not talk to the bartender first. She can still catch him. The first catch is "...Nice gloves." The second is "Wait a second... fur!" and the alarm.
- Octopus: after Squatch's first minute, if Squatch stands near him, the octopus starts on his own. He says "*hic* Fellow tourist!", hugs once, then Squatch thinks "Those arms will pull off my disguise!" and "I gotta juke this fool." A chase on the floor lasts 20 seconds. A second hug knocks a piece of the costume off. This is not a talk.
- The group photo starts by itself when the first song ends.
- The conga forms on a timer. Brian has already said to drop it for now.

Spacesuit Parkour is pictures only, on pull request 171. It is not in the game. In that note, a win climbs back out of the cabinet, the octopus says the thirsty line, and the story moves on. A loss goes back to that game's start card and skips the line. This note changes the return: a win and a loss both come back to the party floor, and both count as done. The line plays only after a win. Brian approved the words on December 5, 2026: "That was such a fun game. I'm thirsty!"

The line in the game today is "I gotta juke this fool." The parkour pictures wrote "I gotta juke this foo". This note does not change that word. He can pick the spelling on the parkour note.

Hit Balloon is not built yet. On December 4, 2026, Brian asked for a charge-and-aim game, first to 5 points. On December 5, at 1:33 AM, he said it counts: Squatch talks to the robot, and the show is on the Great Hall stage. The old balloon, a kid letting one go, is a different idea and is not this show.

Mops is Squatch's friend, and Mops is not in the hall. Squatch stays out of the hallway because Mops would see him ("I can't go there. Mops will see me."). Brian picked the teal guest for the friend dance.

## New words

The TALK buttons are PROPOSED. Brian says yes to each one before it is built. The person is standing where the button sits.

- PROPOSED: `TALK · dancer` for the teal guest
- PROPOSED: `TALK · octopus`
- PROPOSED: `TALK · bartender`
- PROPOSED: `TALK · Isfred`
- PROPOSED: `TALK · robot` for Hit Balloon

No goal-bar sentence is proposed.

The yellow glow is still open. See below. If it is in, yellow means only "go here and act". It sits on a person whose game is not done yet. A win or a loss counts as done, and that glow goes away. Playing again for fun does not turn it back on.

Words already his, used again, not rewritten:

- "Back to the party"
- "LEAVE · bar"
- "The party's over. Good night, Stormtop!"
- "I gotta juke this fool."
- "*hic* Fellow tourist!"
- "...Nice gloves."
- "Wait a second... fur!"
- "That was such a fun game. I'm thirsty!" Approved by Brian, December 5, 2026. It plays after a parkour win, then he is back on the floor.

## Still open

Two things. Brian has not said yes to either.

### 1. The TALK button words

The five buttons above are PROPOSED. The game's own rule is that an action reads "VERB · thing", and the thing is visible where the button sits. These words are the proposal. He can keep them, change them, or give his own. Nothing is built until he says yes to each one.

### 2. The yellow glow

- A. A soft yellow glow on each person whose game is not done yet. When that game counts as done, win or loss, the glow goes away. No other yellow. Recommended.
- B. No glow. The button appears only when he stands close.
- C. He will say another way to show who is left. A goal-bar sentence would be new words, and those would be PROPOSED.

Pending his confirmation, written in "How the night ends": the 3-minute clock pauses during each mini game, so the 3 minutes are party-floor time.

## What a builder would wire

Not built. Sizes are a rough feel for the next pull request. Small is a short change. Medium is one file's behavior. Large is the free-play loop rewritten.

New code would live in `src/modules/`. Nothing new goes in `src/game/`. The locked hall picture is not touched. No TALK button goes in until Brian has said yes to that button's words. `tests/party-lines.mjs` fails if a party line is shown without a matching row in `src/modules/party-lines.js` and `docs/PARTY-LINES-FOR-BRIAN.md`.

Which games are done lives on the party's own saved state (`ch1PartyNow`), so a step restart and the chapter reset clear it the way they already clear the party. A loss is stored as done, the same as a win.

| File | What would change | Size |
| --- | --- | --- |
| `src/modules/party-free.js` | The floor loop. The dance circle, the snack button, the octopus-after-one-minute, the photo-at-the-end-of-song, and the "danced plus two toys" early close stop being how games start. Add the sway, the talk buttons, the done list (a loss counts), the 3-minute floor clock that pauses during a trip, and the return to the floor. | Large |
| `src/modules/party-octopus.js` | He no longer starts on his own after a minute. The hug starts only after the talk. The floor chase is replaced by the parkour trip. The hug drawing stays. | Medium |
| New `src/modules/party-game-starts.js` | The list of who starts which game, any order, and what counts as done. Five games. A loss counts. A new file so `party-talk.js` (the talk at home) keeps its job. | Medium |
| `src/modules/party-dance.js`, `party-dance-play.js`, `party-dance-end.js` | The dance screen stays. It opens from a talk, twice (teal guest, and Isfred). "Back to the party" already returns. | Small |
| `src/modules/party-snacks.js`, `party-snacks-play.js` | The close-up stays. It opens from the bartender talk instead of from standing at the bar. "LEAVE · bar" already comes back. | Small |
| `src/modules/party-endings.js` | Closing starts when all five are done, or when 3 minutes of floor time are up, instead of when the third song ends. The speaker line stays. | Small |
| `src/modules/party-hall.js` | The talk places, taken from where those people already stand. The button uses that same place. The glow, if he says yes, uses it too. | Small |
| `src/modules/party-view.js` | The slow sway while he walks the floor. The yellow glow only if he says yes to it, and only while that game is not done. The glow is the go-here line, not the white "this word is about them" glow. | Small |
| `src/modules/party-band-order.js` | The band keeps playing. The songs no longer end the night. | Small |
| `src/modules/party-photo.js` | The group photo does not start by itself. | Small |
| `src/modules/party.js` | Passes "all five done, or floor time up" to the ending. The capture rule stays. | Small |
| `src/modules/party-lines.js` and `docs/PARTY-LINES-FOR-BRIAN.md` | The TALK buttons, and only after he says yes to each word. The thirsty line is already approved and belongs with the parkour return. | Small, and the buttons are blocked until that yes |
| `tests/party-free.mjs`, `tests/party-showing5.mjs` | They check the old starts (the circle, the first minute, the early close). They would be rewritten with the build. | Medium |
| New `tests/party-talk-triggers.mjs` | Nothing starts until a talk. Any order. Coming back does not end the night. A loss counts. The clock pauses during a trip. The night ends when all five are done, or when 3 minutes of floor time are up. | Small new test |
| `docs/TUNING-PINS.json` | The number stays 180. The build would say, in that pull request, that those 180 seconds are floor time and pause during a trip. Pending his confirmation of that reading. | None in this note |
| Spacesuit Parkour, when that other branch is built | A win and a loss both return to this floor and both count. The approved thirsty line plays only after a win, then the floor. | Medium, in that other work |
| Hit Balloon | No file yet. It counts. When it is built, a new module: talk to the robot, play on the Great Hall stage, then back to the floor. A loss counts. | Medium new module, not in this note |
| `src/game/` | No new code. | None |
| The locked hall picture | Not touched. | None |

## Handover note

### PASSED

- The party flow, the guest list, the dance, the snacks, the octopus, the endings, and the parkour design on pull request 171 were read before this note was written.
- Brian's picks of December 5, 2026, 1:33 AM, are written in above: the 3-minute clock, five games, a loss counts, the teal guest, Isfred, and the thirsty line as approved words.
- No game file was edited. The locked hall picture was not edited.

### FAILED

- none

### NOT ASSESSED

- Not played. No game was built.
- The full test suite was not run.
- A person has not read this note against `CLAUDE.md`.

### GUESSED

- The 3 minutes are floor time because the clock pauses during each game. That reading is pending his confirmation.
- The party night still leads into the home scenes the game already plays. He has not asked to cut the later days.
- The two dances stay the same dance the game already has.
- The TALK button words above are the ones to show him. They are PROPOSED.
- The yellow glow is still the way he would see who is left. He has not said yes to it.

Not yet played by a person.

# Party games start when Squatch talks to someone

This is a design note for Brian. It is not in the game. No game code was added. Do not build it until Brian says build. Do not merge until Brian says yes in the pull request.

Brian decided this on December 5, 2026. A later note the same night (1:20 AM) added the loop: every game is a trip out, and Squatch comes back to the party floor. The night ends when every game is done, or when time runs out.

On this page:

1. The new flow, in plain words
2. Who starts which game
3. What happens after each game
4. How the night ends
5. What the game does today
6. New words (every one is PROPOSED)
7. Open questions
8. What a builder would wire, later
9. Handover

## The new flow

Squatch walks into the party in his costume, the way he already does. Nothing starts by itself.

He can walk anywhere in the crowd. While he walks, he sways, a slow dance, back and forth. That sway is just how he moves. It is not a game. No new words.

He picks someone and walks up to them. The button is talk. That talk is the only way a game starts.

He can pick the people in any order. None of them has to be first. None of them has to be last.

Each game is a trip away from the free walk. When the trip is over, he is back on the party floor, swaying in the crowd, and he picks the next person. This includes the octopus hug, the parkour run, and the snack-bar line after a win. Those come back to the floor too. The night keeps going.

The night ends in only two ways:

- He has finished every game that counts.
- A set amount of time passes and he has not finished them.

Then the party night ends the way the game already ends it. The games do not each end the night.

Getting caught is still the same as now. Someone sees fur, the alarm runs, the lockup card shows, and that part starts over. That is the one capture rule. This note does not add a new way to get caught.

His own door still lets him go home early, the way it does now. The card he already has offers "Back to the party" or "Keep going". That is his choice to leave. It is not one of these games.

## Who starts which game

The people below are already in the party hall. Two of the names are a proposal. Brian picks those. See the open questions.

| Who he talks to | Game | Where it plays | This game counts as done when | He comes back to |
| --- | --- | --- | --- | --- |
| The teal guest. Proposed as the friend. He is the grown-up already dancing on the floor. | Friend dance-off | The dance screen the game already has | He finishes one routine. A miss still finishes it. This dance cannot be lost. | The party floor |
| The octopus | The hug, then "I gotta juke this fool.", then the snack-bar cabinet, then Spacesuit Parkour. One trip. | The hall, then the run outside. Pictures: `docs/spacesuit-parkour/SPACESUIT-PARKOUR.md` on branch `side/spacesuit-parkour-design`, pull request 171. | He wins the run (he reaches the door). A loss is an open question. | The party floor, climbing out of the same cabinet |
| The bartender | Stealing snacks. The close-up the game already has. | The snack bar close-up | He leaves after taking at least one snack, or the pile falls. Two catches are still the alarm, not a quiet loss. | The party floor |
| Isfred, the host. Proposed for the official dance-off. Not decided. | Official dance-off | The same dance screen, played as a show for the room | He finishes one routine. A miss still finishes it. | The party floor |
| The robot. PROPOSED. Brian has not said yes. | Hit Balloon. A show for the crowd. | On the Great Hall stage | Only if Brian says this game is in. Then a win counts. | The party floor |

The hug does not drop him back in the crowd and wait. Talking to the octopus starts the whole trip: hug, his line, the cabinet, the tunnels, the run. He is back on the floor when that trip is over.

The snack-bar line "That was such a fun game. I'm thirsty!" is the octopus, after a parkour win, at the cabinet. It is not a new line from the bartender. The bartender's trip is the snack close-up. Leaving that close-up already has the button "LEAVE · bar".

These are not part of the count:

- The conga line. Brian said on December 4, 2026, to drop it for now.
- The group photo. Today it starts by itself when the first song ends. Under this note it does not start by itself, and it does not count.
- Karaoke. It is not one of these games.

## What happens after each game

He is on the party floor again. He can walk. He sways. The people he has not finished still wait.

A game he has finished can be played again for fun. It already counts, so the night does not wait on a second win. The dance already has "Dance again" and "Back to the party". Those words stay. Stars stay under the caps the game already has (the dance pays at most 250 stars for the whole night).

Once the snack pile has fallen, or every snack is gone, that trip stays done. There is nothing left to steal.

The band can keep playing while he walks. The songs are music. They are not the clock that ends the night.

## How the night ends

When every counted game is done, or the time is up, the ending the game already has plays.

The song fades. The crowd cheers. The speaker says "The party's over. Good night, Stormtop!" Guests leave. Mops comes in. They go home, or Squatch walks home and Mops follows. At home they talk, and the TV story plays, and then bedtime. Those scenes are already in the game. This note does not rewrite them.

The reading here is: the party night ends, and the home scenes that already follow that night still play. The next morning, the lunch, the ship, the escape, and leaving the station stay in Chapter 1. They are later days. This note does not cut them. If "the chapter ends" was meant to stop all of Chapter 1, that is question 5 below.

The clock pauses while a trip is on screen, so a dance or the parkour run is not cut in half. When he steps back onto the floor, if the time is already up, or every game is done, the ending starts.

Talking to the octopus first does the hug and the parkour, then puts him back on the floor. The other games are still there. That trip does not end the night.

## What the game does today

This is so a builder can see the change. The player does not need this section.

The party in costume is scene P6, in `src/modules/party-free.js`. He walks in from the dress-up. Guests mill and dance. Three songs share 180 seconds (`COOL_HAT_SECONDS`, a locked number). After the third song, closing time. If he has danced and done two other toys, closing comes early, after the group photo.

Today the games start like this:

- Dance: he walks into the spotlight and the button reads "DANCE · circle". The full-screen dance opens. One routine, then a faster one or "Back to the party". A miss does not fail it.
- Snacks: he stands at the bar and the button reads "GRAB · snacks". He does not talk to the bartender first. She can still catch him. The first catch is "...Nice gloves." The second is "Wait a second... fur!" and the alarm.
- Octopus: after Squatch's first minute, if Squatch stands near him, the octopus starts on his own. He says "*hic* Fellow tourist!", hugs once, then Squatch thinks "Those arms will pull off my disguise!" and "I gotta juke this fool." A chase on the floor lasts 20 seconds. A second hug knocks a piece of the costume off. This is not a talk.
- The group photo starts by itself when the first song ends.
- The conga forms on a timer. Brian has already said to drop it for now.

Spacesuit Parkour is pictures only, on pull request 171. It is not in the game. In that note, a win climbs back out of the cabinet and can play the thirsty line, then goes back to the story. A loss goes back to that game's start card and skips the thirsty line. This note changes the "back to the story" part: both a win and a loss come back to the party floor. The thirsty line is still only a proposal.

The line in the game today is "I gotta juke this fool." The parkour pictures wrote "I gotta juke this foo". This note does not change that word. He can pick the spelling on the parkour note.

Hit Balloon is not in the rebuilt party. On December 4, 2026, Brian asked for a charge-and-aim game, first to 5 points, and said it matters less than the octopus game. No branch has been built for it. The old balloon, a kid letting one go, is a different idea and is not this show.

The only person the story calls Squatch's friend is Mops. Mops is not in the hall during the party. Squatch stays out of the hallway because Mops would see him ("I can't go there. Mops will see me."). So the friend for the dance-off has to be someone who is already in the room. That pick is a proposal.

## New words

Every new word on screen is PROPOSED. Brian says yes to each one before it is built. This note adds no spoken sentence.

The buttons, if he says yes. The person is standing where the button sits.

- PROPOSED: `TALK · dancer` for the teal guest
- PROPOSED: `TALK · octopus`
- PROPOSED: `TALK · bartender`
- PROPOSED: `TALK · Isfred`
- PROPOSED: `TALK · robot` only if Hit Balloon is in

No goal-bar sentence is proposed. The yellow glows are the "go here", if he says yes to the glows.

The yellow glow on those people is PROPOSED. Yellow means only "go here and act". It would sit on a person whose game is not done yet. When that game counts as done, the glow goes away. No glow on anyone else. No new decoration.

Words already his, used again, not rewritten:

- "Back to the party"
- "LEAVE · bar"
- "The party's over. Good night, Stormtop!"
- "I gotta juke this fool."
- "*hic* Fellow tourist!"
- "...Nice gloves."
- "Wait a second... fur!"

The snack-bar line after a parkour win is still PROPOSED, from the parkour note, not approved: "That was such a fun game. I'm thirsty!"

## Open questions

Each one has a recommendation. None of these is decided.

### 1. How long is the clock, and what does he see when it runs out?

The party today lasts 3 minutes. That number is locked. Four real trips do not fit in 3 minutes. A dance routine is most of a minute, a clean parkour run is about 50 seconds, and the snack close-up is as long as he stays. Walking and talking sit between them.

- A. 8 minutes. Nothing new on screen while he plays. No clock drawn. When the time is up, the speaker says the line the game already has: "The party's over. Good night, Stormtop!" The clock pauses during a trip. Recommended.
- B. Keep 3 minutes, the number already approved. The same ending line. He will often run out of time with games left.
- C. No clock. The night ends only when every game is done. A kid who never talks to someone never gets an ending.

Any new sentence, such as "Time's up!", would be PROPOSED and is not recommended. A clock drawn on the picture would be a new look and needs his yes. Recommendation A adds neither.

8 minutes would be a new locked number. It is not changed here. If he picks it, the build has to say so in that pull request.

### 2. Do four games count, or five with Hit Balloon?

The four he named: the friend dance-off, the octopus hug and parkour (one trip), the snack heist, the official dance-off. Hit Balloon is talking to the robot and playing on the stage, as a show. He has not confirmed it.

- A. Four count. The robot does not glow, and Hit Balloon does not count, until he says yes. If he says yes later, it becomes the fifth under the same rules. Recommended.
- B. Five count now, including Hit Balloon, before he has confirmed it.
- C. He can play Hit Balloon, but it does not count toward ending the night.

### 3. What happens to the parkour win line?

"That was such a fun game. I'm thirsty!" is still PROPOSED. In the parkour note it plays only after a win, at the snack bar, and then the story moves on. Now the party continues after that line.

- A. After a win he climbs out, the octopus says that line once Brian approves the words, and both are back on the floor. The party goes on. The octopus goes back to the snacks. A loss skips the line, as the parkour note already says. Recommended.
- B. Drop the line. He climbs out with no new words. The party goes on.
- C. The line plays and the night ends, even if other games are left.

### 4. If he loses a game, does it count? Can he play again?

The dances cannot be lost. A miss still finishes the routine, and one finished routine counts.

The parkour run can be lost when the octopus gets the hat. Hit Balloon, if it is in, is first to 5, so it can be lost. The snack close-up is different: two catches are the alarm and the lockup, and that part starts over. That stays the capture rule.

- A. A loss does not count. He is back on the floor and can talk to them again. Inside the parkour trip, the lose card can still offer another try, the way that note already does. "Back to the party" (words already approved on the dance) would also leave the trip without a win. A win counts. Playing a won game again is for fun and already counts. Recommended.
- B. A loss counts as done. He cannot retry. The night can end on games he lost.
- C. A loss keeps him inside that game until he wins. He cannot return to the floor in between.

### 5. When the night ends, what plays next?

- A. The party night ends, then the home scenes the game already plays: Mops, the talk, the TV, bedtime. The next morning and the rest of Chapter 1 still play. Recommended.
- B. All of Chapter 1 stops at the party. The next day does not play.
- C. He will say what should follow.

### 6. Who is the friend, who calls the official dance, and how are the two dances different?

Mops is Squatch's friend, and Mops is not in the hall. The friend has to be a guest who is already there.

The official dance-off needs someone else. This note proposes a person and does not decide it.

The game has one dance today: glowing spots on his body, full screen, one routine, then faster or back.

- A. The friend is the teal guest, the grown-up already dancing on the floor. The official is Isfred, the host, who is already in the hall. Both trips use that same dance. The friend one is a challenge with that guest. The official one is Isfred calling a show, with the room watching. Same buttons. Both count. Recommended.
- B. The friend is the stilt guest, the teal guest's dance partner. The official is a Croc Boy, because the band is the show on stage. Same dance both times.
- C. He will name both people. Or he wants the official dance to be a different game from the friend dance. A second dance is a bigger build, and this note does not design one.

The backpack guest is a poor fit for the friend. He is the one who watches the hallway when Squatch sneaks in. The robot is the proposed balloon partner. The octopus and the bartender already have trips.

### 7. How does he know who to talk to?

- A. A soft yellow glow on each person whose game is not done yet. When he walks up, the button is TALK and that person. Those button words are PROPOSED, in the list above. No extra sentence in the goal bar. When the game counts as done, that glow goes away. Recommended.
- B. No glow. The button appears only when he stands close. Easy to miss.
- C. The goal bar names one person to talk to next. That picks an order. Any new goal-bar sentence would be PROPOSED.

## What a builder would wire

Not built. Sizes are a rough feel for the next pull request. Small is a short change. Medium is one file's behavior. Large is the free-play loop rewritten.

New code would live in `src/modules/`. Nothing new goes in `src/game/`. The locked hall picture is not touched. No new words go in until Brian has said yes to each one in the list above. `tests/party-lines.mjs` fails if a party line is shown without a matching row in `src/modules/party-lines.js` and `docs/PARTY-LINES-FOR-BRIAN.md`.

Which games are done lives on the party's own saved state (`ch1PartyNow`), so a step restart and the chapter reset clear it the way they already clear the party.

| File | What would change | Size |
| --- | --- | --- |
| `src/modules/party-free.js` | The floor loop. The dance circle, the snack button, the octopus-after-one-minute, the photo-at-the-end-of-song, and the "danced plus two toys" early close stop being how games start. Add the sway, the talk buttons, the done list, the clock, and the return to the floor. | Large |
| `src/modules/party-octopus.js` | He no longer starts on his own after a minute. The hug starts only after the talk. The floor chase is replaced by the parkour trip. The hug drawing stays. | Medium |
| New `src/modules/party-game-starts.js` | The list of who starts which game, any order, and what counts as done. A new file so `party-talk.js` (the talk at home) keeps its job. | Medium |
| `src/modules/party-dance.js`, `party-dance-play.js`, `party-dance-end.js` | The dance screen stays. It opens from a talk, twice (friend and official). "Back to the party" already returns. | Small |
| `src/modules/party-snacks.js`, `party-snacks-play.js` | The close-up stays. It opens from the bartender talk instead of from standing at the bar. "LEAVE · bar" already comes back. | Small |
| `src/modules/party-endings.js` | Closing starts when every counted game is done, or when the time is up, instead of when the third song ends. The speaker line stays. | Small |
| `src/modules/party-hall.js` | The talk places, taken from where those people already stand. The glow and the button use the same place. | Small |
| `src/modules/party-view.js` | The slow sway while he walks the floor, and the yellow glow on a person whose game is not done. The glow is the go-here line, not the white "this word is about them" glow. | Small |
| `src/modules/party-band-order.js` | The band keeps playing. The songs no longer end the night. | Small |
| `src/modules/party-photo.js` | The group photo does not start by itself. | Small |
| `src/modules/party.js` | Passes "all done, or time" to the ending. The capture rule stays. | Small |
| `src/modules/party-lines.js` and `docs/PARTY-LINES-FOR-BRIAN.md` | The TALK buttons, and only after he says yes to each word. | Small, and blocked until that yes |
| `tests/party-free.mjs`, `tests/party-showing5.mjs` | They check the old starts (the circle, the first minute, the early close). They would be rewritten with the build. | Medium |
| New `tests/party-talk-triggers.mjs` | Nothing starts until a talk. Any order. Coming back does not end the night. The night ends when all are done, or when the time is up. | Small new test |
| `docs/TUNING-PINS.json` | Not in this note. A new time needs his yes, called out in the build. | None until he picks a time |
| Spacesuit Parkour, when that other branch is built | A win and a loss both return to this floor. The thirsty line does not end the night. A loss does not count, if he picks recommendation A on question 4. | Medium, in that other work |
| Hit Balloon | No file. Do not build until he says yes. If he does, a new module, on the stage. | None now |
| `src/game/` | No new code. | None |
| The locked hall picture | Not touched. | None |

## Handover note

### PASSED

- The party flow, the guest list, the dance, the snacks, the octopus, the endings, and the parkour design on pull request 171 were read before this note was written.
- No game file was edited. The locked hall picture was not edited.

### FAILED

- none

### NOT ASSESSED

- Not played. No game was built.
- The full test suite was not run.
- A person has not read this note against `CLAUDE.md`.

### GUESSED

- "The chapter ends" means the party night ends, and the home scenes that already follow it still play. Question 5 asks him.
- The friend is the teal guest, and the official dance is Isfred. Question 6 asks him. Those are proposals.
- Hit Balloon stays out of the count until he says yes. Question 2 asks him.
- 8 minutes, with no new words and no clock drawn. Question 1 asks him.
- The thirsty line still plays after a parkour win, then the floor. Question 3 asks him. The words stay PROPOSED.
- A loss does not count, and he can try again from the floor. Question 4 asks him.
- The two dances are the same dance the game already has. Question 6 asks him.
- The yellow glows, and the TALK buttons, are the way he finds people. Question 7 asks him. Every new word is PROPOSED.

Not yet played by a person.

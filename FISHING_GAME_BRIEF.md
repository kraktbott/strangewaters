# Strange Waters: Game Design Brief

*This document says what to build. `CLAUDE.md` says how to work.*

**Version 2: single player.** The owner removed multiplayer on 30 December 2026. The original shared-lake brief is in the repo history. Where `CLAUDE.md` still mentions servers, crews or several players, this brief wins.

**How to read this:** items under "Decided" are the owner's calls. Build them as written, and raise any disagreement at a milestone hand-off. Everything else is a proposed default. Improve on a default if there is a good reason, and log it when you do.

## 1. The game in one paragraph

A phone-first fishing game that runs in the browser. People open it to unwind, alone, on a lake that is theirs. Near shore it is cozy. Further out it gets quietly eerie. Rare fish and hidden spots are found by working out clues, and the clues slowly add up to what happened here. No two players' lakes keep the same secrets.

**The feeling to aim for:** a calm lake that you come to know better than anyone else.

**What sets it apart:** eerie single-player fishing already exists, most famously *Dredge*, so the difference has to be clear. Strange Waters is:
- instantly playable from a link, in two-minute visits
- safe: nothing hunts you, nothing is lost, there is no night to survive
- a game of deduction, where what you know matters more than what you own
- different for each player, so no guide can solve it for you

When time is short, protect those four. Avoid cosmic horror, a cursed fisherman story or inventory puzzles, which would invite the comparison.

## 2. Decided

- **Name:** Strange Waters.
- **Single player.** No crews, rivals, shared lakes, public records or chat.
- Web-based, designed for phones first.
- Core activities: fishing, collecting fish, exploring and finding new spots.
- Direction: strange waters. Cozy on top, eerie below.
- Balance: about 70% knowledge, 30% skill.
- **Main reason to open it: unwinding.** When calm and anything else conflict, calm wins.
- **Main thing that pulls you onward: solving the mystery.**
- **Every player's lake has its own secrets.** Same places, fish and story; different hidden spots and rare-fish conditions.
- **The story is told in fragments** the player pieces together.
- **It has an ending, and the lake stays open afterwards.**
- **Time passes while you're away, but you can also sit and let it pass.**
- **Progress is saved on the phone, with a code to move it.** No accounts, no server.
- **The only link to other people is a catch picture** the player can choose to share.
- **Size:** 30 fish and 6 spots, 2 of them hidden.
- **Tone:** quietly eerie. Cozy, with a feeling that something is off.
- **Fights depend on the fish:** small ones are near instant, big ones are battles.
- **While away:** traps fill up and the lake changes.
- **Art:** painterly 2D.
- **Sound:** made by Claude, not the owner.
- **Success in six months:** the game spreads publicly.
- A completely new game. It shares no code, setting or repo with any earlier project.

## 3. Design rules

Use these to settle any question this brief doesn't answer.

1. **Secrets beat stats.** A clever player with a basic rod should out-catch a careless player with the best one.
2. **Luck needs a reason.** Every rare fish has conditions a player could work out.
3. **The lake is yours.** The player's names, finds and records leave visible marks on it.
4. **Calm first.** Never use guilt, countdown pressure or nagging to bring people back.
5. **Two minutes is a full session.** Players may open the game several times a day, and each visit should feel complete.
6. **Eerie, never gory.** Unease comes from what is hinted at. No jump scares.
7. **Never stuck.** There is always something to catch, and always at least one lead the player can follow now.

## 4. The catch (30% skill)

One thumb, portrait. Fight length depends on the fish:

| Fish | Fight |
|---|---|
| Small | 1 to 3 seconds, a quick satisfying pull |
| Medium | 5 to 15 seconds |
| Large or rare | 20 to 45 seconds, a real battle |

A run of small fish should feel soothing, so that a sudden heavy pull is a jolt.

1. **Cast:** flick up. Longer flicks reach further.
2. **Wait:** 3 to 10 seconds. This is part of the pleasure: water, light and sound should make it pleasant to do nothing.
3. **Hook:** tap when the bobber goes under.
4. **Fight:** hold to reel, release to give line. Keep tension in the safe band. Too tight snaps the line; too loose frees the fish.
5. **Reveal:** silhouette first, then species, weight and any mutation.

**Fights are clues.** Each species has a recognizable pattern, such as long runs, sudden dives, or an unnerving stillness. Experienced players should be able to guess the fish before the reveal.

**Losing teaches something.** A lost fish leaves a hint: a silhouette, a bitten lure, a strange scale. Losing never costs money or gear beyond the bait.

**What skill decides:** whether you land the fish. It never changes the species or weight, which are set at the moment of the bite.

## 5. Knowledge (70%)

What bites depends on six things:

| Factor | Examples |
|---|---|
| Spot | Reed bed, drowned chapel, open water |
| Depth | Surface, middle, deep |
| Time of day | Dawn, day, dusk, night |
| Weather | Clear, rain, fog, storm |
| Bait | Worm, minnow, glowing grub, something odd |
| Moon | New, half, full |

- **Common fish** need no special conditions.
- **Uncommon fish** need one, **rare fish** two, **epic fish** three.
- **Mythic fish** need three plus a discovery made elsewhere in the lake.

**Lake clock:** one day lasts 5 real hours and carries on while the player is away. That length does not divide evenly into 24, so someone who only plays at 8pm still sees every time of day over a week.

**Sitting on the dock:** the player can put the rod down and let time pass, watching the light and weather move until they choose to stop. It is a pleasant thing to do, not a skip button, and it makes sure no clue ever means waiting hours in real life.

**Where clues come from:**
- Bottles holding part of a map or a torn journal page
- Signs in the world: circling birds, a light under the water, a bell in fog
- Fish that don't belong where you caught them
- Collection book entries that fill in as you catch more of a species
- Two or three shore characters whose stories are not all true

**Every lake keeps its own secrets.** When a player starts, the game draws hidden spot locations and the conditions for rare, epic and mythic fish for that lake alone, and writes clues to match. Common and uncommon fish behave the same everywhere, so friends can still compare notes.

- Clues are assembled from hand-written parts, and must read as if written for that lake.
- Every possible lake must be checked by machine to be solvable: each secret has enough clues, reachable in time, and none that contradict one another except where a character is meant to be lying.
- **Test for every clue:** once solved, it should feel fair. Hard is fine; arbitrary is not.

## 6. The mystery

- **Told in fragments:** torn pages, odd fish, sounds, places, and shore characters who aren't all truthful. No cutscenes, no quest list, no narrator.
- **The same story for everyone.** Only the hiding places differ. Reaching a truth depends on the player's own lake.
- **Readable out of order.** Any fragment must make sense, and add something, whenever it is found.
- **A journal** keeps what the player has found, in their own order. It never says "solved" or shows how much is left, though it can show which pages seem to belong together.
- **The ending** arrives after perhaps two to four weeks of short visits, through something the player works out and does on the water. It confirms enough to feel complete, and leaves one or two things unexplained.
- **Afterwards** the lake stays open, slightly and permanently changed, with the remaining fish, weights and mutations to find.
- Do not explain the strangeness with monsters from beyond, a curse, or madness. Keep it small, human and local.

## 7. Fish

30 species in the first version:

| Rarity | Count |
|---|---|
| Common | 12 |
| Uncommon | 8 |
| Rare | 5 |
| Epic | 3 |
| Mythic | 2 |

- **Weight** varies on every catch, so a common fish can still be a personal record.
- **Mutations** are rare and purely for looks: albino, golden, glowing, two-headed, ancient.
- **Each fish remembers** when and where it was caught, in what weather, and its weight.

**Style of fish:** the first dozen are ordinary and charming. Then small things are wrong. Three examples to set the tone:

- **Lantern Perch** (uncommon): an ordinary perch with a steady light behind its gills. Bites only at night.
- **Bellmouth** (rare): hums a single low note when landed. Bites in fog, near something that rings.
- **The Tenant** (epic): a large, calm fish living inside something it did not build. It barely fights at all.

## 8. The lake

6 spots: 4 marked and 2 hidden.

| Spot | Mood | Access |
|---|---|---|
| Old Dock | Warm, safe, where everyone starts | Open |
| Reed Beds | Quiet, frogs, dragonflies | Open |
| Stillwater | Open water that is slightly too calm | Rowboat |
| Drowned Chapel | A steeple just above the surface | Rowboat and a longer line |
| Hidden spot A | Moderate puzzle | Clues |
| Hidden spot B | Hard puzzle, best payoff | Clues |

Unexplored water is covered in fog. Players row through it and look for signs.

**Hidden spots:** the player names what they find, and that name appears on their map and in their journal from then on.

**Resting water:** fishing one spot heavily makes its rare fish shy for about a day. Common fish are unaffected, so a visit is never empty. Show it through the scene (quieter water, fewer ripples). It is a gentle nudge to explore. Cut it if testing shows it only annoys.

## 9. Progress

- Selling fish earns coins. Displaying or keeping them builds the collection.
- Coins buy bait, lines, rods and a boat.
- **Gear opens access** (depth, distance, bait types). It does not raise the odds of rare fish.
- **Traps** fill slowly while the player is away, up to about 8 hours. They hold common fish and bait, and sometimes something odd that is a clue. They never hold rare fish, and nothing spoils if a player stays away.
- **The lake changes** between visits: weather, light, drifting objects, new signs. Each return should show at least one small new thing.
- **Dock notes:** what changed while away waits as a few notes pinned to the dock. Friendly in tone, never more than three at once.
- No energy meters, no login streak penalties, no payments in the first version.

**Catch pictures:** the player can save or share a painted picture of a catch, with its name and weight and a link to the game. It never shows the spot or the conditions. It holds no personal details. This is the main way the game spreads, so it should make someone ask "what is that thing?" Opening the link puts a new player on their own dock, casting, within about 10 seconds.

## 10. Look and sound

- **Style:** painterly 2D. Keep one written style guide and palette, and check every new piece of art against it.
- **Above water:** warm, soft light, small animated details.
- **As you go deeper:** colors drain, sound thins out, shapes get large and slow.
- **Sound matters a lot.** Water, wood, wind, a distant bell. Clues can be audible, but each one also needs a visual version so the game works on mute.
- **Claude makes all the sound.** Generate it in code (for example with the Web Audio API) so it is original, small to download and free of licensing questions. Layer it: water and wind always, then insects, wood and distant bells according to spot, time and weather. As the water deepens, remove layers instead of adding scary ones.
- **Music is sparse:** a few soft notes now and then, never a loop people notice. Each rarity gets its own short reveal sound.
- **The owner judges sound by ear** at Milestone 1, on phone speakers and headphones. If generated sound feels cheap, switch to properly licensed recordings.
- Browsers block sound until the first touch, so start it on the first cast. Include a mute button.
- **Vibration** on bites where the device supports it, never as the only signal.
- Create an original style. Do not imitate an existing fishing game.

## 11. Technical requirements

- Loads quickly on a mid-range phone over mobile data, with smooth fights.
- Works in mobile Safari and Chrome, in portrait, and can be added to the home screen.
- Works without a connection once loaded, where the host allows it.
- **No server, database or accounts.** Simple file hosting is enough. Collect no player data beyond, at most, anonymous counts agreed with the owner.

**Saving:**
- Save on the phone after every catch, find and purchase. A save must survive updates to the game: version it, and test old saves against new builds.
- Some phones clear a site's data after a week or so without a visit. Ask the browser to keep it, suggest adding the game to the home screen, and offer the code early enough to matter.
- **The code** moves everything to another phone. Keep it short enough to paste into a message, and reject damaged codes with a clear explanation without touching the current save.

**Secrets:** each lake's answers come from a private random number made on that phone. A determined player could dig out their own, and would spoil only their own game, so don't build defences. Do make sure that answers never appear by accident: not in the page, the catch picture, the address, error messages or the console.

## 12. Build order

Stop at the end of each milestone for the owner to play it on a phone.

**Milestone 1: The catch.** One dock, 5 fish from tiny to huge, water and sound close to final, everything else rough.
*Pass if* it is relaxing to fish for ten minutes with nothing to earn, and the big fish still raises your pulse.

**Milestone 2: The lake.** All 30 fish, 6 spots, clock, weather, moon, sitting on the dock, bait, the collection book, each player's own secrets with clues to match, and saving.
*Pass if* a tester solves a clue unaided and is proud of it, and a second tester's lake needs a different answer.

**Milestone 3: The mystery.** Story fragments, shore characters, journal, ending and what follows it. Coins, gear, traps, dock notes, the transfer code and catch pictures.
*Pass if* a tester reaches the ending without help, can say in their own words what happened, and wants to go back out afterwards.

**Milestone 4: Friend test.** 10 to 20 people, each on their own lake, for two weeks. Suggested targets:
- At least half still playing on day 7
- At least a quarter share a catch picture without being asked
- At least half find a hidden spot
- Nobody is stuck with no lead to follow
- Nobody loses their progress

**Milestone 5: Open the doors.** A public address, the first minute and the catch picture polished before any content is added, and simple anonymous counts of whether shared pictures bring new players.

## 13. Not in the first version

Any multiplayer, seasonal events, a second lake, moving spots, payments, and real-world locations. A second lake with a new mystery is the likeliest next addition.

## 14. Working with the owner

- Work autonomously between milestones, following `CLAUDE.md`. Questions wait for the hand-off.
- **Do not spoil the game.** Don't reveal the story, the ending, how secrets are drawn or mythic conditions in updates unless asked.
- Never spend money without the owner's approval.

## 15. Open questions

None that block the work. Assume the owner wants to stay unspoiled unless told otherwise.

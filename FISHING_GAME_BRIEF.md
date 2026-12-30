# Strange Waters: Game Design Brief

*This document says what to build. `CLAUDE.md` says how to work.*

**How to read this:** items under "Decided" are the owner's calls. Build them as written, and raise any disagreement at a milestone hand-off. Everything else is a proposed default. Improve on a default if there is a good reason, and log it when you do.

## 1. The game in one paragraph

A phone-first fishing game that runs in the browser. People open it to unwind. They share a lake with their crew and with rival crews, in the same weather, at the same moment. Near shore it is cozy. Further out it gets quietly eerie. Rare fish and hidden spots are found by working out clues, and what a crew knows is the most valuable thing it owns.

**The feeling to aim for:** a calm lake that your crew knows better than anyone else.

**What sets it apart:** eerie fishing already exists, most famously in the single-player game *Dredge*. Strange Waters stands out by being shared: living lakes, rival crews and secrets that belong to real people, instantly playable from a link. When time is short, protect that part. Avoid cosmic horror, a cursed fisherman story or inventory puzzles, which would invite the comparison.

## 2. Decided

- **Name:** Strange Waters.
- Web-based, designed for phones first.
- Core activities: fishing, collecting fish, exploring and finding new spots.
- Social and naturally competitive through rare finds and hidden places, not direct combat.
- Direction: strange waters. Cozy on top, eerie below.
- Balance: about 70% knowledge, 30% skill.
- **Main reason to return: unwinding.** When calm and competition conflict, calm wins.
- **Tone:** quietly eerie. Cozy, with a feeling that something is off.
- **Secrets stay inside the crew.**
- **Crews:** up to about 12 people.
- **Rivalry is indirect:** overfishing a spot affects everyone who uses it. No sabotage or stealing.
- **Fights depend on the fish:** small ones are near instant, big ones are battles.
- **Beaten records** are shown the next time the player opens the game. No push alert.
- **While away:** traps fill up and the lake changes.
- **Art:** painterly 2D.
- **New lakes open regularly.** Old lakes are never wiped.
- **Sound:** made by Claude, not the owner.
- **Success in six months:** the game spreads publicly.
- A completely new game. It shares no code, setting or repo with any earlier project.

## 3. Design rules

Use these to settle any question this brief doesn't answer.

1. **Secrets beat stats.** A clever player with a basic rod should out-catch a careless player with the best one.
2. **Luck needs a reason.** Every rare fish has conditions a player could work out.
3. **The world is shared.** Discoveries, records and names are real and visible to others.
4. **Calm first.** Never use guilt, countdown pressure or nagging to bring people back.
5. **Two minutes is a full session.** Players may open the game several times a day, and each visit should feel complete.
6. **Eerie, never gory.** Unease comes from what is hinted at. No jump scares.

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

**Game clock:** one day lasts 5 real hours. That length does not divide evenly into 24, so someone who only plays at 8pm still sees every time of day over a week. The clock, weather and moon are the same for everyone on a lake.

**Where clues come from:**
- Bottles holding part of a map or a torn journal page
- Signs in the world: circling birds, a light under the water, a bell in fog
- Fish that don't belong where you caught them
- Collection book entries that fill in as you catch more of a species
- Two or three shore characters whose stories are not all true

**Secrets differ between lakes.** Each lake shares the same species and style, but hidden spot locations and the conditions for rare, epic and mythic fish vary. Otherwise one wiki page would solve the game for everybody. Clues must be generated to match each lake's own answers. Common and uncommon fish can behave the same everywhere.

**Test for every clue:** once solved, it should feel fair. Hard is fine; arbitrary is not.

## 6. Fish

30 species in the first version:

| Rarity | Count |
|---|---|
| Common | 12 |
| Uncommon | 8 |
| Rare | 5 |
| Epic | 3 |
| Mythic | 2 |

- **Weight** varies on every catch, so a common fish can still be a record.
- **Mutations** are rare and purely for looks and bragging: albino, golden, glowing, two-headed, ancient.
- **Provenance** is stored on each fish: who caught it, when, and its weight. The exact spot is visible only to people who know that spot.
- **First caught on this lake** is permanent, and one player holds it for each species.

**Style of fish:** the first dozen are ordinary and charming. Then small things are wrong. Three examples to set the tone:

- **Lantern Perch** (uncommon): an ordinary perch with a steady light behind its gills. Bites only at night.
- **Bellmouth** (rare): hums a single low note when landed. Bites in fog, near something that rings.
- **The Tenant** (epic): a large, calm fish living inside something it did not build. It barely fights at all.

## 7. The lake

**Many lakes, each a small community.** One lake for thousands of players would exhaust every spot and leave only a handful of people with a discovery to their name. Each lake holds about 100 to 150 players in roughly 10 to 15 crews. It has its own secrets, records and spot names. Someone who joins through a friend's link always lands on that friend's lake, so hold some places back for invites.

**New lakes keep opening.** New players and crews are placed on a young lake, where there are still things to discover. Existing lakes stay open for good, and nobody's collection is reset. Proposed defaults: open a new lake when the newest is about 70% full, and let a crew move to a new lake together, keeping its collection and cosmetics but leaving its charts, coins and gear behind so everyone starts level.

Each lake has 6 spots: 4 marked and 2 hidden.

| Spot | Mood | Access |
|---|---|---|
| Old Dock | Warm, safe, where everyone starts | Open |
| Reed Beds | Quiet, frogs, dragonflies | Open |
| Stillwater | Open water that is slightly too calm | Rowboat |
| Drowned Chapel | A steeple just above the surface | Rowboat and a longer line |
| Hidden spot A | Moderate puzzle | Clues |
| Hidden spot B | Hard puzzle, best payoff | Clues |

Unexplored water is covered in fog. Players row through it and look for signs.

**Hidden spots:**
- The first finder names it, and everyone who finds it later sees that name. Filter for profanity and allow names to be reset by an admin.
- It appears on your map only if you found it or your crew has it charted.

**Charts:** a player who finds a spot can chart it for their crew, and every member can then fish there. Until they do, only they know. Charts can't be sent outside the crew. People can still tell each other in real life, and that is fine.

**Leaving a crew:** you keep spots you found yourself and lose access to the crew's charts. Wait 3 days before joining another crew, so people can't hop between crews to collect secrets.

**Fishing pressure:** heavy fishing lowers the odds of rare fish at a spot for everyone. It recovers over about a day. Common fish are unaffected, so a visit is never empty. Show it through the scene (quieter water, fewer ripples), which also lets a sharp crew notice that someone else has been there.

## 8. Social and competition

First version:
- **Crews** of up to 12, joined by link, with a feed, shared charts and a shared aquarium
- **Crew standing** on the lake: spots found, species discovered, records held
- **Spot records:** heaviest fish of each species at each spot, visible only to those who know the spot
- **Lake records:** heaviest of each species overall
- **Suspicious catches:** rival crews see "Sam landed something enormous in the fog", with the fish shown and the spot withheld. Crewmates see where.
- **Catch cards:** an image with the fish, weight, angler and a link that opens the game. The spot is always hidden.
- **Dock notes:** beaten records and lake news wait as a few notes pinned to the dock. Friendly in tone, never more than three at once.

**Playing alone must work.** Strangers will arrive without friends. They can fish, solve clues and collect alone, and join an open crew when they like.

**How it spreads:** the catch card is the main growth channel. Opening its link should put a new player on the dock, casting, within about 10 seconds, with no sign-up. The card should make someone ask "what is that thing?"

No open chat in the first version. It brings moderation work, and friends already have group chats.

## 9. Progress

- Selling fish earns coins. Displaying or keeping them builds the collection.
- Coins buy bait, lines, rods and a boat.
- **Gear opens access** (depth, distance, bait types). It does not raise the odds of rare fish.
- **Traps** fill slowly while the player is away, up to about 8 hours. They hold common fish and bait, and sometimes something odd that is a clue. They never hold rare fish, and nothing spoils if a player stays away.
- **The lake changes** between visits: weather, light, drifting objects, new signs. Each return should show at least one small new thing.
- No energy meters, no login streak penalties, no payments in the first version.
- If the game ever makes money, sell cosmetics only: boats, bobbers, tank decor.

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
- Play starts immediately as a guest. Ask for an account only when there is something worth saving, and carry guest progress over.
- Needs a real backend with a database and accounts. Static hosting alone cannot support a shared world.
- Choose the stack and log the reasons. Include the expected monthly cost at 100, 1,000 and 10,000 players in the Milestone 2 hand-off.
- Build for many lakes from Milestone 3, even while only one is live.

**Protect the secrets.** This is the most important technical rule in the game:
- Fish conditions, hidden spot locations and unsolved clues live only on the server. Never ship them in browser code or return them in a response the player hasn't earned.
- Keep that data out of any public repo.
- The server decides species, weight and mutation at the bite. The browser only plays the fight.
- Each lake's secrets are stored separately.
- The server rejects impossible results: too fast, wrong time, spot not known, gear not owned.
- Rate-limit casting.

**Simulated anglers** are useful for testing balance and fishing pressure. Never present them as real people on live records.

## 12. Build order

Stop at the end of each milestone for the owner to play it on a phone.

**Milestone 1: The catch.** One dock, 5 fish from tiny to huge, water and sound close to final, everything else rough. No accounts.
*Pass if* it is relaxing to fish for ten minutes with nothing to earn, and the big fish still raises your pulse.

**Milestone 2: The lake.** All 30 fish, 6 spots, clock, weather, bait, clues and the collection book, for one player.
*Pass if* a tester solves a clue unaided and is proud of it.

**Milestone 3: The shared world.** Accounts, server-side catches, records, naming, crew charts, pressure, traps, crews and catch cards.
*Pass if* two phones see the same lake, and the secrets can't be found by inspecting the browser.

**Milestone 4: Friend test.** One lake, 24 to 36 people in 3 crews, for one week. One crew is not enough, because rivalry needs someone to keep secrets from. Suggested targets:
- At least half still playing on day 7
- Regular players open it 3 or more times a day
- At least a quarter share a catch card without being asked
- At least one crew finds a hidden spot that the others know exists but can't locate

**Milestone 5: Open the doors.** Several lakes, new players placed automatically, open crews, basic moderation and reporting. Track how many new players each existing player brings in. Fix the catch card and first minute before adding content.

## 13. Not in the first version

Trading, derbies, one-of-one legendary fish, a second type of lake, moving spots, payments, open chat, and real-world locations. Trading and weekly derbies are the likeliest next additions.

## 14. Working with the owner

- Work autonomously between milestones, following `CLAUDE.md`. Questions wait for the hand-off.
- **Do not spoil the game.** Don't reveal hidden spots, clue answers or mythic conditions in updates unless asked. The owner should be able to play fairly against friends.
- Never spend money without the owner's approval.

## 15. Open questions

None that block the work. Assume the owner wants to stay unspoiled unless told otherwise.

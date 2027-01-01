# Decisions

Newest last. Reasons in a line or two.

## Setup
1. **TypeScript, Vite, Vitest; no game engine.** One full-screen scene does not need one, and the whole game is about 30 KB of code compressed.
2. **Raw WebGL2.** The look depends on one custom water effect. A library would add weight without helping. Safari 15+ and all current Chrome have it.
3. **Rules know nothing about screens.** `src/rules` and `src/game/session.ts` run without a browser, so scripted players use the real game.
4. **Art is painted by code** (`tools/art`), thousands of strokes per sprite. Original, consistent, and every picture can be regenerated.
5. **Preview is a private claude.ai page.** It costs nothing and needs nothing switched on. GitHub Pages needs a paid plan for a private repo.

## The catch: alternatives tried
6. **Fight feel: tension chases a target** (fish pull plus reeling). The rejected version let tension accumulate like a balancing act: simulated players, experts included, lost every medium and large fish.
7. **Tension display: arc near the thumb.** The rejected ring around the line hid the fish it was describing. The line itself also reddens and hums, so the arc is a helper and not the only sign.
8. **Cast: flick.** Pull-back-and-release was equally accurate in simulation, but moves against the line and needs room below the thumb where phones keep their own gestures.
9. **Reveal: painted in, stroke by stroke.** The rejected fade-up by lamplight looked like any other game.
10. **Water: every brush stroke takes one colour from the moving lake.** The rejected smooth version broke the painting. Its mirror look is now used for one special moment.

## The catch: feel
11. **Frayed line barely recovers** within a fight. Long fights gain stakes without a timer.
12. **Every hard move is announced for 0.7 seconds** by rod, gauge and creak, and then judged: still reeling frays the line, having let go tires the fish. Without the judgement, warnings could be ignored. Losing should feel like a mistake.
13. **The reel keeps its spin through short releases.** The first version reset it, which punished good technique and let a messy pike fight run to 98 seconds.
    Grabbing the reel *during* a hard move jerks the line. Without this, mindless tapping landed the giant 95% of the time, more than a careful first-timer; now about 12%.
14. **Only the first early tap of a cast scares a fish.** Otherwise an impatient player would never catch anything.
15. **Holding while waiting brings the line back in,** so a bad cast is never a trap.
16. **Losing says something about the fish and costs nothing.** No fail screen.
17. **The fight ends 6.6 m out,** so the thumb and the arc never cover the fish at the climax.

    Test change logged: simulated players now have a realistic chance of noticing warnings (`heeds`). Before, "first-timer" ignored them all, which hid the flaw. No threshold was loosened.

## Pivot to single player (owner, 30 December 2026)
- **No multiplayer of any kind.** The brief was rewritten as version 2; the original is in the repo history.
- **Owner's choices:** the mystery is the main pull; every player's lake has its own secrets; it ends and stays open; story in fragments; time passes while away but can be waited out; saved on the phone with a transfer code; shareable catch picture; 30 fish and 6 spots.
- **Follows from that, decided by Claude:** no server, accounts or running costs. The story is the same for everyone and only hiding places differ, so it can be written properly. Every possible lake must be machine-checked as solvable. Answers can be dug out of one's own phone, which harms nobody.
- **`CLAUDE.md` updated** at Milestone 1 approval: mentions of servers, cheating and shared lakes replaced. Its working rules are untouched.

## Milestone 1 only
18. **One evening passes in 26 minutes,** so a ten-minute visit sees the light change. The real five-hour day arrives with Milestone 2.
19. **Every fish is let go.** Nothing to earn, as the milestone asks. Only personal bests are remembered, on the phone.
20. **Bite conditions are in browser code.** Acceptable for good, now that the game is single player.

## Milestone 2: the lake
21. **Each lake is drawn, then solved by machine before anyone sees it.** The solver knows only what the papers say. About 4,600 lakes checked after the last wording change, all solvable.
22. **Uncommon fish are the same in every lake** and teach what matters: hour, weather, moon, bait, place, length of cast. Rare ones differ and are only described in papers.
23. **The boat and the longer line arrive after enough kinds are caught.** Coins and buying gear are Milestone 3, and the lake needed opening up before then.
24. **"Resting water" was cut.** Making a place go stale muddied the one honest signal, that quiet means something is near.
25. **Quiet now means a fish you have not met.** Testers saw it on nearly every cast and stopped noticing. The first few times, the game says what it means.
26. **A first catch is never an odd-coloured one.** Meet the fish as itself first.
27. **Every loss to the same fish makes the next fight a little easier,** silently. A clumsy player lands the rarest in about four tries instead of eight.
28. **Papers were rewritten after blind testing:** six openings per writer instead of three, several ways of ruling things out, and every line two testers misread was replaced.
29. **Every lake opens on a clear dusk under half a moon.** Some were opening in rain, a slip.
30. **Buttons appear one at a time,** when there is something to use them for. A newcomer sees only "Flick up to cast".
31. **A flick that starts on a button still casts.** The buttons sit where the thumb is.
32. **Pictures of fish are loaded when hooked** and let go of later, so an older phone is not holding thirty large pictures.
33. **Your Milestone 1 bests carry over** for the ordinary fish you caught. The big odd one now belongs to the papers and starts unmet.
34. **Portrait only on phones.** Held sideways, the game pauses and asks to be turned.
35. **Everyday mid-sized fish now punish holding on,** so common fish teach what the big ones need. The smallest still ask for nothing.

    Tests changed because the rule changed, not to pass: a new lake's opening sky, odd colours only after a first catch, and rare fish keeping away for ten casts.
36. **No paper mentions a bait before the player owns it.** A lead you cannot follow is only frustrating.

## Milestone 3: the mystery
37. **Every named place on the shore can be visited.** The owner found that the map ignored taps on them. Two can be walked to; the rest need the boat. Tapping land with no name now says it is dry land.
38. **The shore is for people and things, not rare fish.** Only ordinary and not quite ordinary fish bite from the bank, so the papers stay about the water.
39. **The story has its own private numbers,** drawn separately, so lakes that already exist keep every answer they had. The fairness check keeps its old assumptions for the same reason.
40. **One distant sound was made constant.** It varied at random, which would have been a false clue.
41. **Boat and line are bought now.** Coins come from ordinary fish only; nobody buys the odd ones. Whoever already has a boat or line keeps it. Prices are set so the boat comes at about cast 18 and the line at about 45.
42. **Letting go is still one tap anywhere.** Keeping a fish is the button, so the old habit never costs anything.
43. **Traps go straight back down** when lifted, fill in eight hours, never spoil, never hold anything rare.
44. **Being right early is always answered.** Two testers worked out the ending before the game would let them have it and met silence. Now the lake says what is missing.
45. **People hold back what they know** until the player has some pages. Early testers had nearly the whole story by their first boat trip.
46. **Late coins buy comforts:** a weather glass, lamps for the dock, a wireless. None makes a rare fish likelier.
47. **The transfer code is text to copy,** two to four thousand letters. Too long to type, which nobody should do. A damaged code is always refused, and the lake it replaces is kept to one side.
48. **The catch picture carries fish, weight and one line.** No place, hour, weather or bait. The address goes in once there is a public one.

    Tests changed because the rule changed, not to pass: the solver walk-through now gets its boat and line at set casts, since they are bought.
49. **After the ending, there are small requests.** One at a time, never urgent, fifteen written and then endless plain ones. Testers wanted a reason to come back; this gave the most for the least.
50. **What does not fit in the basket stays in the trap.** It used to be let go, which felt like a loss.
51. **The last scene plays again in full if it was interrupted.**
52. **People say three new things a visit,** then have to get on. Their talk is the best writing in the game and was being used up in a minute.
53. **The slowest test has a longer time limit** (20 s instead of 5). It checks exactly what it did; it only ran out of time when the machine was busy.
54. **Hosting is Cloudflare Workers, files only.** `wrangler.jsonc` points it at `dist`, so nothing else in the repository (spoilers included) is served.
55. **The counter keeps what the owner agreed to and no more:** visits, first fish, days played. Hidden places and sent pictures are asked in the feedback message instead, which people read before they send.
56. **Feedback is a message, not a form that posts.** Nothing is collected, and it goes only where the player sends it.
57. **The older of two tabs gives way.** It used to write over the newer lake. If the phone has cleared its storage, the copy still open is kept.
58. **Offline play and the counter run only at the game's own address,** so previews and tests are never counted.
59. **"Off screen" checks wait for the page to stop sliding.** They sometimes measured halfway. A button that ends off screen still fails.
60. **Not listed by search engines yet** (`_headers`). The owner decides when it goes public.
61. **GitHub Pages only.** The owner does not want other hosts, so everything for Cloudflare is gone.
62. **No visit counter.** Pages serves files and cannot count, and a second service only for that is not wanted. Days opened are noted in the lake and shown in the feedback message instead. This replaces 55, and 58 for the counter. The counter's own tests went with it; commit `7362be7` still has all of it.
63. **History rewritten on 1 January 2027,** at the owner's request, to take a personal address off the first commit. Files, dates and messages are unchanged; every commit id is new.

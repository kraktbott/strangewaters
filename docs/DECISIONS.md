# Decisions

Newest last. Reasons in a line or two.

## Setup
1. **TypeScript, Vite, Vitest; no game engine.** One full-screen scene does not need one, and the whole game is about 30 KB of code compressed.
2. **Raw WebGL2.** The look depends on one custom water effect. A library would add weight without helping. Safari 15+ and all current Chrome have it.
3. **Rules know nothing about screens.** `src/rules` and `src/game/session.ts` run without a browser, so scripted players use the real game and the server can reuse them in Milestone 3.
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

## Milestone 1 only
18. **One evening passes in 26 minutes,** so a ten-minute visit sees the light change. The real five-hour day arrives with Milestone 2.
19. **Every fish is let go.** Nothing to earn, as the milestone asks. Only personal bests are remembered, on the phone.
20. **Bite conditions are in browser code.** Acceptable for this throwaway test build, never after Milestone 3.

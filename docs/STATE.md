# State

**The game is single player as of 30 December 2026.** See version 2 of the brief.

**Milestone 1: approved** by the owner. Restore point: `9a782dd` on main, before their two fixes (fish motion, living sky), which are done.

**Milestone 2: The lake. Handed off, waiting for the owner.** The version to restore is the commit on main titled "Milestone 2: The lake" (tags cannot be pushed from here).

## Works
All 30 fish, 4 known places and 2 hidden ones, clock, weather, moon, sitting, three baits, the book, papers in bottles, the map with a pencil, each lake drawing its own secrets, and saving on the phone.

## Broken
Nothing known. Unproven: speed on a real phone, the phone's keyboard over the naming box, and play at the real link (it needs the owner's sign-in, so only the hosted files were compared, and they match).

## Next step
Wait for the owner's word. If approved, do any fixes first, then Milestone 3 (brief, section 12). The story is already planned in `spoilers/story.md`.

## Private page
https://claude.ai/artifact/GP5MeTLhxqC8wcPX8pTQME (slug `7c8e2096-7f9c-4ece-9c5d-774394b3cdb1`). Republish every file in `dist`, replacing the old ones.

## How to run things
- `npm run dev`, `npm run check`, `npm run simulate`
- Stills: `node tools/play/shots.mjs out phone fight-pike` (needs `npx vite build` first)
- Motion: `node tools/play/sequence.mjs out.png sexton dusk`
- Sound: `node tools/audio/render.mjs out && python3 tools/audio/measure.py out` (needs numpy, scipy)
- Add `?debug` to the address for `window.sw`
- Whole evenings in the browser: `node tools/play/e2e.mjs` (or `rod`, `lake`)
- Look at any screen: `node tools/play/look.mjs out.png phone 3 "step" "step"`
- Speed: `node tools/play/perf.mjs`
- Simulations: `npx vitest run --config vitest.sim.config.ts balance|life|lakes|evening`
- Blind text version for clue testers: `npx vite build --ssr tools/lake/play.ts --outDir <dir>`

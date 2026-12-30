# State

**The game is single player as of 30 December 2026.** See version 2 of the brief.

**Milestone 1: The catch.** Handed to the owner. Waiting for their verdict. Restore point: commit `9a782dd` on main (this environment may not push tags, so `m1` is not on GitHub).

## Works
Cast, wait, nibble, bite, fight, landing, reveal, let go, swipe to reel in. Five fish. Moving light that carries on between visits. Generated sound. Hints that stop once learned. Personal bests on the phone. Mute.

## Broken
Nothing known. Unproven: speed, sound and touch on a real phone.

## Next step
Wait for the owner. "Approved": start Milestone 2 as the brief describes, beginning with the lake generator and the machine check that every lake can be solved. Feedback: fix it and hand off again.

## Private page
https://claude.ai/artifact/GP5MeTLhxqC8wcPX8pTQME (slug `7c8e2096-7f9c-4ece-9c5d-774394b3cdb1`). Republish every file in `dist`, replacing the old ones.

## How to run things
- `npm run dev`, `npm run check`, `npm run simulate`
- Stills: `node tools/play/shots.mjs out phone fight-pike` (needs `npx vite build` first)
- Motion: `node tools/play/sequence.mjs out.png sexton dusk`
- Sound: `node tools/audio/render.mjs out && python3 tools/audio/measure.py out` (needs numpy, scipy)
- Add `?debug` to the address for `window.sw`

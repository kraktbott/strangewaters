# State

**Milestone 1: The catch.** Playable from start to finish. In the final test rounds before hand-off.

## Works
Cast, wait, nibble, bite, fight, landing, reveal, let go. Five fish. Moving light. Generated sound. Hints that stop once learned. Personal bests on the phone. Mute.

## Broken
Nothing known.

## Next step
Fresh-eyes review, fix what it finds, publish the private page, tag `m1`, hand off.

## How to run things
- `npm run dev`, `npm run check`, `npm run simulate`
- Stills: `node tools/play/shots.mjs out phone fight-pike` (needs `npx vite build` first)
- Motion: `node tools/play/sequence.mjs out.png sexton dusk`
- Sound: `node tools/audio/render.mjs out && python3 tools/audio/measure.py out` (needs numpy, scipy)
- Add `?debug` to the address for `window.sw`

# State

**The game is single player as of 30 December 2026.** See version 2 of the brief.

**Milestone 1: approved** by the owner. Restore point: `9a782dd` on main, before their two fixes (fish motion, living sky), which are done.

**Milestone 2: approved** by the owner. Restore point: `6f750da` on main. They found that the shore places could not be visited; that is fixed.

**Milestone 3: approved** (the owner said "continue", with no changes asked for). Restore point: `9341fc9` on main (tags cannot be pushed from here).

**Milestone 4: Friend test. In progress.** Built: totals counter, offline play, link in shared pictures, feedback page, two-tab fix, `docs/FRIEND_TEST.md`.

## Works
Everything from Milestones 1 and 2, and: seven shore places to visit, three people to talk to and show pages to, the journal, the story from first page to ending and what follows it, coins, the shop, traps, notes, requests, the transfer code and catch pictures.

## Broken
Nothing known. Unproven: speed on a real phone, the phone's keyboard over the naming and code boxes, saving a picture by holding it on a real phone, and play at the real link (it needs the owner's sign-in, so only the hosted files were compared).

## Next step
1. The owner's `workers.dev` address is not known here, and this session's network refuses it. Ask for it, then play the build at its real link and fill in `SITE` in `vite.config.ts` so shared links show the preview picture. A custom address also needs adding to `atHome` in `src/config/site.ts`.
2. The fresh-eyes review is done and its findings are fixed. After the real-link check, hand off. Ask then whether to also count pictures sent, hidden places found and endings, as totals.

## Careful
- Do not change how a lake is drawn (`attempt` in `src/lake/secrets.ts`) or what `whyUnfair` accepts, or lakes people already have will change their answers.
- `src/config/story.ts` and everything in `spoilers/` give the story away.

## Public address
Cloudflare builds and deploys main by itself (`wrangler.jsonc`). `server/index.ts` is the counter; `/counts` shows the totals. To test it here: `npx wrangler dev --port 8788 --local-protocol https`, then `node tools/play/home.mjs`.

## Private page (Milestone 3, no longer updated)
https://claude.ai/artifact/GP5MeTLhxqC8wcPX8pTQME (slug `7c8e2096-7f9c-4ece-9c5d-774394b3cdb1`). Republish every file in `dist`, replacing the old ones.

## How to run things
- `npm run dev`, `npm run check`, `npm run simulate`
- Stills: `node tools/play/shots.mjs out phone fight-pike` (needs `npx vite build` first)
- Motion: `node tools/play/sequence.mjs out.png sexton dusk`
- Sound: `node tools/audio/render.mjs out && python3 tools/audio/measure.py out` (needs numpy, scipy)
- Add `?debug` to the address for `window.sw`
- Whole evenings in the browser: `node tools/play/e2e.mjs` (or `rod`, `lake`, `shore`)
- Look at any screen: `node tools/play/look.mjs out.png phone 3 "step" "step"`
- Speed: `node tools/play/perf.mjs`
- An update reaching a phone that kept the old build: `node tools/play/update.mjs`
- Simulations: `npx vitest run --config vitest.sim.config.ts balance|life|lakes|evening`
- Blind text version for clue testers: `npx vite build --ssr tools/lake/play.ts --outDir <dir>`

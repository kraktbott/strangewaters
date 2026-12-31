# State

**The game is single player as of 30 December 2026.** See version 2 of the brief.

**Milestone 1: approved** by the owner. Restore point: `9a782dd` on main, before their two fixes (fish motion, living sky), which are done.

**Milestone 2: approved** by the owner. Restore point: `6f750da` on main. They found that the shore places could not be visited; that is fixed.

**Milestone 3: approved** (the owner said "continue", with no changes asked for). Restore point: `9341fc9` on main (tags cannot be pushed from here).

**Milestone 4: Friend test. Build handed off, waiting for the owner to invite people.** Restore point: the commit on main titled "Milestone 4: Friend test" (tags cannot be pushed from here). Built: totals counter, offline play, link in shared pictures, feedback page, two-tab fix, `docs/FRIEND_TEST.md`.

## Works
Everything from Milestones 1 and 2, and: seven shore places to visit, three people to talk to and show pages to, the journal, the story from first page to ending and what follows it, coins, the shop, traps, notes, requests, the transfer code and catch pictures.

## Broken
Nothing known. One failure of the lake-moving check is unexplained (`docs/PLAYTESTS.md`, Milestone 4, round 4). Unproven: speed on a real phone, the phone's keyboard over the naming and code boxes, saving and sending a picture on a real phone, and what an icon on an iPhone's home screen keeps.

## Next step
1. Wait for the owner. They invite 10 to 20 people with `docs/FRIEND_TEST.md`; nobody else may.
2. If they agree, also count pictures sent, hidden places found and endings, as totals (`COUNTED` in `server/index.ts`, `visit` in `src/game/tally.ts`), and change the wording at the foot of the book to match.
3. After two weeks read the replies and the totals, and act on them. Until then only fix what is broken: every merge to main reaches players.

## Careful
- Do not change how a lake is drawn (`attempt` in `src/lake/secrets.ts`) or what `whyUnfair` accepts, or lakes people already have will change their answers.
- `src/config/story.ts` and everything in `spoilers/` give the story away.

## Public addresses
- **Main one:** https://kraktbott.github.io/strangewaters/ (GitHub Pages, `.github/workflows/pages.yml`: every push to main is tested, built and put up).
- **Also:** https://strangewaters.example.workers.dev (Cloudflare builds main by itself, `wrangler.jsonc`). It holds the counter for both: `server/index.ts`, totals at `/counts`. If it is ever switched off, the game on Pages still works but nothing is counted.
- Both are listed in `src/config/site.ts`. A lake belongs to the address it was started at; the code moves it.
- To test here: `node tools/play/home.mjs "" pages`, and for Cloudflare `npx wrangler dev --port 8788 --local-protocol https` then `node tools/play/home.mjs`.
- The session environment named "strangewaters" can reach the addresses it lists. Test visits should ask not to be tracked, or they are counted.
- The repository is public since 31 December 2026, spoilers included.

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

# Strange Waters

A calm, quietly eerie fishing game for phones. It runs in the browser.

**Play:** https://kraktbott.github.io/strangewaters/

**Spoilers:** `spoilers/`, `src/config/story.ts` and the tests give the story away. Play first.

- `FISHING_GAME_BRIEF.md`: what to build
- `CLAUDE.md`: how the work is done
- `docs/STATE.md`: where things stand and what comes next

```bash
npm install
npm run dev        # play locally
npm run check      # rules, build, and a real play-through
npm run simulate   # thousands of fights and evenings
npm run art        # repaint every sprite from code
```

`npm run e2e`, `npm run art` and the scripts in `tools/` need Playwright with Chromium.

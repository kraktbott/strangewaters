# SPOILERS: how the lake keeps its secrets

- Every lake is drawn in `src/lake/secrets.ts` from one private number. `src/lake/solver.ts` reads only what the papers say and refuses any lake that has another answer or cannot be finished in order.
- Rare fish need two things, epic three, mythic four. The first two can be done from land. The Orchard (crossing lines) opens the thimble; the Lane (a line and a measured distance, under one kind of sky) opens the candle; the Bell needs the candle, the Valley the thimble.
- Everything goes quiet only when a fish the player has not met is willing right now. A nearly right cast sometimes says which of the six things is wrong.
- After 45 casts with every paper in hand, the ferryman writes something plain.
- Losing the same fish makes its line stronger next time, up to five losses. The player is never told.
- To see a throwaway lake: `tools/lake/print.ts`. To play one as text without spoilers: `tools/lake/play.ts`.
- Generator edition is `gen: 1`. It may still change until people outside have lakes. After that, freeze it with a golden test.

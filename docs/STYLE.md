# Style guide

Check every new picture and sound against this page.

## The idea
A gouache painting of a lake at the end of the day, that happens to be moving. Warm where you stand. Less sure of itself the further out you look.

## Shape
- Everything is built from visible bristle strokes, big to small. No outlines, no flat vector fills, no pixel-clean gradients.
- Water and sky strokes lie flat. Strokes on objects follow the form: along the grain, along the body, along the fin.
- Small near things are precise and friendly. Large far things are simple and slow.
- Fish: honest natural-history shapes, slightly large eyes, facing left. The first dozen are ordinary. After that **one** thing is wrong per fish, painted as calmly as the rest.

## Colour
Set per hour in `src/render/light.ts`. Sprites are painted in neutral daylight and lit by the game.

| Hour | Sky | Water | Feeling |
|---|---|---|---|
| Golden | teal into straw | sage into deep teal | arriving |
| Dusk | slate, mauve, apricot | plum into ink blue | staying a bit longer |
| Night | bottle green, never black | ink with pale strokes | being the only one here |
| Dawn | rose grey, heavy mist | pewter | having been here all night |
| Day | pale aqua | clear green | ordinary |

- Accents: float red `#d8432e`, lamp `#ffc266`, cream text `#fbf1d8`, weight and records `#ffdf9e`.
- Words over a pale sky (golden, dawn, day) are dark `#1d2b29` with a soft light halo; over a dark sky they are cream. Decided by measured sky brightness.
- Red means the line is about to go. Do not use it for anything else on the water.
- The lamp is the only warm light at night. Any other warm light is a clue or a warning.

## Eerie, not gory
- Take things away: insects, ripples, wind, the heron. Do not add stings, screams or faces.
- One wrong detail, never pointed out. The far house is always dark. Its reflection is not.
- Nothing jumps at the player.

## Type
Averia Serif Libre (SIL Open Font License), regular and bold only. It looks like letters remembered instead of read. Sentence case. Short. No exclamation marks, except "Tap!" and "Let go!" while learning.

## Voice
Dry, plain, kind. Say what was seen and stop. "Mostly eyes." Never explain the joke or the dread.

## Motion
- Water repaints about 24 times a second; everything you touch moves at full speed.
- Rod and line are springs. Nothing moves in a straight line at a constant speed.
- Reveals: silhouette, then colour arriving a stroke at a time. Too big for the screen means a slow pan from the tail, ending at the eye.
- Nothing alive changes direction in one frame. Bodies glide, turn on arcs, and swim in one unbroken stroke that speeds up or slows down.
- The sky is never still and never busy: slow clouds, breathing stars, a bird or two a minute at most.
- Honour the phone's reduced-motion setting: no shake, no push-in.

## Sound
- All synthesised in `src/audio`. No recordings. Loudness lives in `src/audio/mix.ts`.
- The lake is mostly near-silence with small events in it. If the noise bed is louder than the laps, it is wrong.
- Targets, from `tools/audio`: ambience about -26 LUFS, fights about -21, peaks under 0.9, no clipping, less than 9% of energy between 2 and 5 kHz.
- Music is a few soft notes every 15 to 30 seconds, never resolving, never looping.
- Every sound that means something also has something to see.
- Deeper water and bigger fish remove layers.

## Milestone 2 additions
- **Paper.** Anything to read is on a torn cream sheet with dark ink `#2c2318`, never on glass panels. One dark green button per sheet. Dull red `#6e2114` for links and map marks.
- **Buttons over the lake** are painted objects on a faint dark plate, at least 58 pt wide, bottom left, clear of the rod.
- **Unmet things** are silhouettes. Things nobody has written about are a question mark.
- **Weather** changes light first and adds marks second: rain is thin slanted strokes and rings, fog is broad pale strokes that hide the far shore, a storm is dark and quick with far-off light. Never a flash across the whole screen.
- **Things standing in water** have the lake painted over their feet.
- **Sound of places:** reeds hiss, the chapel's bell is nearer, rain has drops on wood close by. Thunder rolls and never cracks.

## The shore (Milestone 3)
- A shore place is one painted picture, as wide as the screen, standing on the far water with its reflection. One building or tree, one person at most.
- People: soft shapes, no detailed faces, one strong colour each.
- Buttons that belong to a place (a door, a note, a trap) are paper coloured, above the dark ones. Nothing else uses that colour on the lake.
- Journal threads: five muted inks, always a short sloping dash beside a word, never colour alone.
- Each writer sounds different: the ledger is a list, the surveyor reports, the child tells, the sexton confides. Not every page may end on a dry remark.

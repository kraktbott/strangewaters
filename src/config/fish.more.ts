import type { FightSpec, Move, MoveKind, Species } from './fish';

// Moves, written short: kind, seconds from, to, pull, sideways.
const m = (kind: MoveKind, a: number, b: number, pull: number, side = 0.05): Move => ({ kind, t: [a, b], pull, side });
const rest = (a: number, b: number, pull = 0.28) => m('rest', a, b, pull, 0.03);

/** A quick pull with nothing to fear. */
const small = (reelTime: number, loop: Move[]): FightSpec => ({ reelTime, stamina: 8, slackTime: 4.5, runRate: 0.03, band: [0.2, 0.85], tugs: 0, snatch: 0, opening: [], loop });
/** Five to fifteen seconds, with something to answer. */
const medium = (reelTime: number, loop: Move[], more: Partial<FightSpec> = {}): FightSpec => ({ reelTime, stamina: 8, slackTime: 2.8, runRate: 0.1, band: [0.2, 0.81], tugs: 0.18, snatch: 0.17, opening: [rest(0.8, 1.2, 0.32)], loop, ...more });
/** Twenty seconds and up. */
const large = (reelTime: number, stamina: number, opening: Move[], loop: Move[], last: Move[], more: Partial<FightSpec> = {}): FightSpec => ({ reelTime, stamina, slackTime: 2.6, runRate: 0.1, band: [0.26, 0.76], tugs: 0.4, snatch: 0.42, opening, loop, last, ...more });

/** The rest of the common fish. Charming, and nothing wrong with them at all. */
export const ORDINARY: readonly Species[] = [
  {
    id: 'penny', name: 'Penny Roach', rarity: 'common', size: 'small', weight: { typical: 0.18, spread: 0.5, max: 0.8 }, nibble: 'jitter', hookWindow: 1.7, revealTime: 0.9, length: 0.32,
    home: { spots: ['dock', 'chapel'], depth: 'shallow' }, habit: 'Turns up wherever people used to throw things in.',
    fight: small(1.4, [m('flutter', 0.5, 0.9, 0.2, 0.16)]),
    notes: ['One dark spot on its side, exactly the size of a penny.', 'Heads, today.', 'Somebody’s wish, by the look of it.', 'Bright as change.', 'It would like to be spent wisely.'],
    lost: { snap: 'A flash of silver, going down.', slip: 'Easy come.', missed: 'The bait is gone. Nobody left anything for it.' },
  },
  {
    id: 'rudd', name: 'Reed Rudd', rarity: 'common', size: 'small', weight: { typical: 0.35, spread: 0.5, max: 1.4 }, nibble: 'slide', hookWindow: 1.6, revealTime: 0.9, length: 0.4,
    home: { spots: ['reeds'], depth: 'shallow' }, habit: 'Lives among stems and dislikes leaving them.',
    fight: small(1.8, [m('circle', 0.6, 1, 0.32, 0.24)]),
    notes: ['Red fins, red eyes, perfectly calm.', 'It smells of cut grass.', 'A dragonfly had been sitting on it.', 'Striped with shadows even in the open.', 'It leans, as if the reeds were still there.'],
    lost: { snap: 'The reeds part, and close.', slip: 'A red fin, waving. Not at you.', missed: 'One reed is still nodding.' },
  },
  {
    id: 'stickle', name: 'Three-Pin Stickleback', rarity: 'common', size: 'small', weight: { typical: 0.012, spread: 0.4, max: 0.03 }, nibble: 'jitter', hookWindow: 1.7, revealTime: 0.9, length: 0.17,
    home: { spots: ['reeds', 'dock'], depth: 'shallow' }, habit: 'Builds a nest and will fight anything, including boats.',
    fight: small(0.8, [m('flutter', 0.3, 0.6, 0.16, 0.2)]),
    notes: ['Three pins, all of them pointed at you.', 'The angriest thing on the lake, by weight.', 'It has a house to get back to.', 'It is not impressed.', 'Holds itself like a sergeant.'],
    lost: { snap: 'How it managed that is anyone’s guess.', slip: 'It has made its point.', missed: 'The worm has three small holes in it.' },
  },
  {
    id: 'gudgeon', name: 'Pocket Gudgeon', rarity: 'common', size: 'small', weight: { typical: 0.06, spread: 0.45, max: 0.2 }, nibble: 'taps', hookWindow: 1.6, revealTime: 0.9, length: 0.26,
    home: { spots: ['dock', 'still'], depth: 'middle' }, habit: 'Sits on the bottom with its friends, saying nothing.',
    fight: small(1.1, [m('flutter', 0.5, 0.9, 0.17, 0.08)]),
    notes: ['Fits a pocket. Would rather not.', 'Looks like it has just remembered something.', 'Two whiskers and a worried brow.', 'It was sitting on the bottom, thinking.', 'Speckled like an egg.'],
    lost: { snap: 'Gone back to its thoughts.', slip: 'A puff of silt, very low down.', missed: 'Something small was sorry to trouble you.' },
  },
  {
    id: 'ruffe', name: 'Grumble Ruffe', rarity: 'common', size: 'small', weight: { typical: 0.14, spread: 0.45, max: 0.5 }, nibble: 'taps', hookWindow: 1.6, revealTime: 0.9, length: 0.3,
    home: { spots: ['chapel', 'dock'], depth: 'middle' }, habit: 'Complains in all weathers.',
    fight: small(1.5, [m('flutter', 0.3, 0.6, 0.36, 0.05), rest(0.3, 0.6, 0.16)]),
    notes: ['It grumbled the whole way up.', 'All elbows.', 'It has seen better lakes.', 'Its fins stay up long after there is any need.', 'It looks like someone’s uncle.'],
    lost: { snap: 'A short, rude shudder.', slip: 'You can almost hear it.', missed: 'The bait has been picked over and found wanting.' },
  },
  {
    id: 'bootlace', name: 'Bootlace Eel', rarity: 'common', size: 'small', weight: { typical: 0.3, spread: 0.5, max: 1.2 }, nibble: 'slide', hookWindow: 1.7, revealTime: 1, length: 0.5,
    home: { spots: ['reeds', 'chapel'], depth: 'middle' }, habit: 'Will be found in anything left on the bottom.',
    fight: small(2, [m('circle', 0.4, 0.8, 0.34, 0.1), m('charge', 0.3, 0.5, 0.05, 0.1)]),
    notes: ['It has tied itself in a bow.', 'Warm brown, like a good boot.', 'There is no particular place where it starts.', 'It pours, more than swims.', 'You counted it twice and got different lengths.'],
    lost: { snap: 'The line is in a neat bow.', slip: 'It undid itself.', missed: 'The worm has been replaced with a different worm.' },
  },
  {
    id: 'loaf', name: 'Loaf Chub', rarity: 'common', size: 'medium', weight: { typical: 1.6, spread: 0.4, max: 4.2 }, nibble: 'slide', hookWindow: 1.6, revealTime: 1.2, length: 0.56,
    home: { spots: ['dock', 'still'], depth: 'middle' }, habit: 'Greedy, friendly, and usually hungry again by the time you have let it go.',
    fight: medium(3.2, [m('dive', 0.7, 1.2, 0.9, 0.12), rest(1, 1.6)], { snatch: 0.24 }),
    notes: ['Round and golden, and quite possibly risen.', 'It went for the bait like a dog for toast.', 'Heavier than it looks, and it looks heavy.', 'Pleased to have been thought of.', 'A good, plain, honest fish.'],
    lost: { snap: 'It took the worm. It always takes the worm.', slip: 'A broad back, rolling over in no hurry.', missed: 'Everything edible has been eaten.' },
  },
  {
    id: 'parson', name: 'Parson Tench', rarity: 'common', size: 'medium', weight: { typical: 1.9, spread: 0.35, max: 4.6 }, nibble: 'lean', hookWindow: 2, revealTime: 1.2, length: 0.56,
    home: { spots: ['reeds', 'chapel'], depth: 'middle' }, habit: 'Other fish follow it about. It has never said why.',
    fight: medium(3.6, [m('dive', 0.9, 1.4, 0.88, 0.04), rest(1.4, 2.2, 0.34)], { tugs: 0.05, snatch: 0.26 }),
    notes: ['Dark green, like old velvet.', 'A small, forgiving, orange eye.', 'It let itself be lifted as if being helped from a chair.', 'Two smaller fish were waiting beside it.', 'Soft as a cushion. Cool as a church.'],
    lost: { snap: 'It bears no grudge.', slip: 'A slow, green, dignified exit.', missed: 'It thought about it. You felt it thinking.' },
  },
  {
    id: 'trout', name: 'Sunday Trout', rarity: 'common', size: 'medium', weight: { typical: 1.1, spread: 0.4, max: 3.4 }, nibble: 'none', hookWindow: 1.4, revealTime: 1.2, length: 0.54,
    home: { spots: ['still', 'dock'], depth: 'shallow' }, habit: 'Feeds near the top, in its best spots.',
    fight: medium(2.8, [m('run', 0.7, 1.1, 0.86, 0.26), rest(0.7, 1.2)], { runRate: 0.14, snatch: 0.26 }),
    notes: ['Dressed for somewhere nicer.', 'Every spot with its own pale ring.', 'It is a pity to have interrupted it.', 'Clean as a whistle, and nearly as quick.', 'It had been watching a fly.'],
    lost: { snap: 'It had somewhere to be.', slip: 'One bright turn, and the water closes.', missed: 'A splash, a little way off. Laughing, possibly.' },
  },
  {
    id: 'carp', name: 'Allotment Carp', rarity: 'common', size: 'medium', weight: { typical: 4.2, spread: 0.4, max: 11 }, nibble: 'slide', hookWindow: 1.7, revealTime: 1.4, length: 0.72,
    home: { spots: ['still', 'reeds'], depth: 'deep' }, habit: 'Digs. Nobody is sure what it is growing.',
    fight: medium(4.6, [m('dive', 1, 1.6, 0.9, 0.08), rest(1.2, 1.9), m('run', 0.8, 1.2, 0.85, 0.16), rest(1, 1.6)], { stamina: 11 }),
    notes: ['There is good soil in the corners of its mouth.', 'Scales like roof tiles, one or two missing.', 'It has a potato-ish sort of dignity.', 'It smells of string and sheds.', 'It would tell you about its marrows, if it could.'],
    lost: { snap: 'It has work to do.', slip: 'A cloud of mud, and a sense of industry.', missed: 'The bait has been carefully dug around.' },
  },
];

/** Uncommon fish. One small thing is off. */
export const ODD: readonly Species[] = [
  {
    id: 'gutter', name: 'Gutter Char', rarity: 'uncommon', size: 'medium', weight: { typical: 1.5, spread: 0.35, max: 3.8 }, nibble: 'taps', hookWindow: 1.5, revealTime: 1.6, length: 0.58,
    needs: { weather: 'rain' }, rumour: 'When it rains, something comes up to meet it.', habit: 'Only in the rain. It is dry to the touch when it stops.',
    fight: medium(3.6, [m('run', 0.8, 1.3, 0.9, 0.2), rest(0.7, 1.2), m('dive', 0.6, 1, 0.9, 0.04), rest(0.9, 1.4)]),
    notes: ['Water keeps running off it, long after it should have stopped.', 'It opens its mouth to the rain.', 'Grey as a slate, with a gutter down its back.', 'It was swimming upwards.', 'There is a leaf in its gills. No trees grow there.'],
    lost: { snap: 'For a moment the rain fell upwards, just there.', slip: 'A trickle, and it is gone.', missed: 'A drip, though nothing is above you.' },
  },
  {
    id: 'breath', name: 'Breath Smelt', rarity: 'uncommon', size: 'small', weight: { typical: 0.09, spread: 0.4, max: 0.26 }, nibble: 'jitter', hookWindow: 1.8, revealTime: 1.5, length: 0.36,
    needs: { weather: 'fog' }, rumour: 'In fog, the bobber sometimes goes under without a sound.', habit: 'Only in fog. You can read through it.',
    fight: small(2.4, [m('still', 0.6, 1, 0.12, 0), m('flutter', 0.6, 1, 0.24, 0.1)]),
    notes: ['It is mostly the shape of a fish.', 'It mists, faintly, when you breathe on it.', 'Your fingers show through.', 'It weighs less than the water it left behind.', 'Look away and you have to find it again.'],
    lost: { snap: 'You are no longer sure there was one.', slip: 'A shape breathes out, and is fog.', missed: 'The bait is cold.' },
  },
  {
    id: 'moonplate', name: 'Moonplate', rarity: 'uncommon', size: 'medium', weight: { typical: 2.1, spread: 0.3, max: 4.8 }, nibble: 'lean', hookWindow: 1.9, revealTime: 1.7, length: 0.52,
    needs: { moon: 'full' }, rumour: 'Under a full moon there are sometimes two of them, and one is lower.', habit: 'Only when the moon is full, day or night.',
    fight: medium(4, [m('circle', 1.2, 1.8, 0.45, 0.2), m('dive', 0.9, 1.4, 0.95, 0.03), rest(1, 1.6)], { snatch: 0.28 }),
    notes: ['Round, white, and always turned to face you.', 'It has a dark sea on one side.', 'You can see your own shadow by it.', 'It pulls at the water in the mug.', 'It is thinner than it was yesterday.'],
    lost: { snap: 'The reflection of the moon is late getting back.', slip: 'A white plate slides under the dark.', missed: 'The water rose a finger’s width, and fell.' },
  },
  {
    id: 'latch', name: 'Latch Eel', rarity: 'uncommon', size: 'medium', weight: { typical: 2.6, spread: 0.35, max: 6 }, nibble: 'none', hookWindow: 1.4, revealTime: 1.7, length: 0.84,
    needs: { weather: 'storm' }, rumour: 'In a storm you can hear doors, out on the water.', habit: 'Only in a storm. It clicks when it closes.',
    fight: medium(4.2, [m('shake', 0.6, 1, 0.85, 0.06), rest(0.8, 1.2), m('run', 0.8, 1.3, 0.95, 0.24), rest(0.8, 1.3)], { stamina: 10, snatch: 0.2 }),
    notes: ['Hinged, every hand’s width or so.', 'It shuts with a click.', 'There are scratches around its mouth, like the ones around a keyhole.', 'It smells of iron and cold hallways.', 'It bends only where a door would.'],
    lost: { snap: 'Somewhere below, something bangs shut.', slip: 'It has let itself out.', missed: 'A click, under the thunder.' },
  },
  {
    id: 'wicker', name: 'Wicker Barb', rarity: 'uncommon', size: 'medium', weight: { typical: 1.8, spread: 0.3, max: 4 }, nibble: 'slide', hookWindow: 1.6, revealTime: 1.6, length: 0.58,
    needs: { spot: 'reeds' }, rumour: 'The reeds have been making something.', habit: 'Only in the Reed Beds. Never the same weave twice.',
    fight: medium(3.6, [m('circle', 0.9, 1.4, 0.4, 0.22), m('shake', 0.6, 0.9, 0.9, 0.06), rest(0.9, 1.5)], { snatch: 0.42 }),
    notes: ['Woven, not grown.', 'It creaks when it breathes.', 'Whoever made it left one end untucked.', 'There is room inside for something the size of an egg.', 'The knots are good knots. Old ones.'],
    lost: { snap: 'A loose end, floating.', slip: 'It unpicks itself and is reeds again.', missed: 'The bait has been plaited.' },
  },
  {
    id: 'cousin', name: 'The Cousin', rarity: 'uncommon', size: 'medium', weight: { typical: 1.2, spread: 0.3, max: 2.8 }, nibble: 'jitter', hookWindow: 1.6, revealTime: 1.7, length: 0.6,
    needs: { bait: 'minnow' }, rumour: 'Something takes minnows. Only ever minnows. It looks a little like one.', habit: 'Only comes to a minnow. It always asks after the family.',
    fight: medium(3.4, [m('flutter', 0.7, 1.1, 0.3, 0.16), m('run', 0.8, 1.2, 0.85, 0.2), rest(0.7, 1.1)]),
    notes: ['A Dock Minnow, but far too much of one.', 'It has the minnow’s eyes. Exactly the minnow’s eyes.', 'It is very interested in the bucket.', 'Nobody remembers it from the wedding.', 'It smiles, slightly, at the bait.'],
    lost: { snap: 'It says it will visit.', slip: 'It backs away, still looking at you.', missed: 'The minnow has been moved, and is facing the other way.' },
  },
];

/** Rare fish and beyond. What these want is different in every lake: see src/lake. */
export const HIDDEN: readonly Species[] = [
  {
    id: 'bellmouth', name: 'Bellmouth', rarity: 'rare', size: 'large', weight: { typical: 11, spread: 0.3, max: 26 }, nibble: 'lean', hookWindow: 1.9, revealTime: 2.6, length: 1.02,
    called: 'the one that hums',
    fight: large(6.4, 16, [rest(1.2, 1.6, 0.36), m('dive', 1.5, 2.1, 0.92, 0.06)], [m('still', 1.2, 1.8, 0.42, 0), m('dive', 1.3, 2, 0.95, 0.08), rest(1.2, 1.9, 0.3), m('dive', 0.8, 1.2, 0.9, 0.05), rest(1.4, 2.1, 0.32)], [m('dive', 1.6, 2.1, 0.95, 0.05)]),
    notes: ['It hums one low note, and the mug hums back.', 'A mouth as wide as a bucket, and nothing in it but the sound.', 'You feel it in the boards before you hear it.', 'It stops, politely, when you speak.'],
    lost: { snap: 'The line hums for a while on its own.', slip: 'One low note, going away.', missed: 'The water in the mug has rings in it.' },
  },
  {
    id: 'understudy', name: 'The Understudy', rarity: 'rare', size: 'medium', weight: { typical: 3.4, spread: 0.28, max: 7.5 }, nibble: 'slide', hookWindow: 1.5, revealTime: 2.4, length: 0.68,
    called: 'the one that is not the bream',
    fight: medium(4.8, [m('circle', 0.9, 1.4, 0.34, 0.2), m('run', 1, 1.5, 0.95, 0.24), rest(0.6, 1), m('dive', 0.9, 1.4, 0.95, 0.06), rest(1, 1.6)], { stamina: 14, snatch: 0.27, tugs: 0.35, tell: 0.85 }),
    notes: ['A Copper Bream, learned by heart and very nearly right.', 'Everything is there. Everything is on the other side.', 'It waits to see what you will do, and then does it.', 'The eye is painted on. The other one is not.'],
    lost: { snap: 'It exits on the wrong side.', slip: 'A copper shape bows, and backs into the dark.', missed: 'That was a bream. Was that a bream?' },
  },
  {
    id: 'casement', name: 'Casement', rarity: 'rare', size: 'large', weight: { typical: 14, spread: 0.3, max: 32 }, nibble: 'taps', hookWindow: 1.6, revealTime: 2.6, length: 1.08,
    called: 'the one with windows',
    fight: large(6.6, 17, [rest(1, 1.5, 0.34), m('run', 1.4, 2, 0.88, 0.16)], [rest(1.2, 1.8, 0.3), m('run', 1.2, 1.8, 0.9, 0.18), m('still', 1.2, 1.8, 0.45, 0), m('dive', 1.2, 1.8, 0.92, 0.06), rest(1.2, 1.8, 0.3)], [m('run', 1.5, 2, 0.92, 0.14)], { snatch: 0.44 }),
    notes: ['Four small panes along its side, and a light on behind them.', 'You looked in. It would be rude to say what you saw.', 'Someone drew the curtain as you lifted it.', 'It is warm on that side.'],
    lost: { snap: 'The lights go out one at a time, downstairs first.', slip: 'Four yellow squares, sinking.', missed: 'Somebody was at the window.' },
  },
  {
    id: 'postman', name: 'The Late Postman', rarity: 'rare', size: 'large', weight: { typical: 9, spread: 0.3, max: 21 }, nibble: 'taps', hookWindow: 1.5, revealTime: 2.6, length: 1.12,
    called: 'the one with the red stripe',
    fight: large(6.2, 16, [rest(0.9, 1.3, 0.32), m('run', 1.6, 2.2, 0.9, 0.22)], [rest(0.9, 1.4, 0.28), m('run', 0.9, 1.3, 0.9, 0.24), rest(0.9, 1.4, 0.28), m('run', 0.9, 1.3, 0.9, 0.24), m('charge', 0.8, 1.2, 0, 0.1), rest(1, 1.6, 0.3)], [m('run', 1.6, 2.2, 0.95, 0.2)], { runRate: 0.13, snatch: 0.42 }),
    notes: ['Navy blue, one red stripe, and a flap that will not stay shut.', 'It swims the same way round every day. You were in the way.', 'A corner of an envelope. The address has run.', 'It looked you up and down, as if checking a number.'],
    lost: { snap: 'It has a round to finish.', slip: 'Something white slips out of it and dissolves.', missed: 'Two knocks on the bottom of the float. Then it moved on.' },
  },
  {
    id: 'tenant', name: 'The Tenant', rarity: 'epic', size: 'large', weight: { typical: 38, spread: 0.25, max: 84 }, nibble: 'lean', hookWindow: 2.6, revealTime: 4.6, length: 1.6,
    called: 'the one that moved in',
    // It barely fights. It is only very heavy, and does not care to be hurried.
    fight: large(8.6, 20, [m('still', 2.4, 3.2, 0.52, 0)], [m('still', 1.6, 2.4, 0.5, 0), rest(2, 3, 0.4), m('haul', 1.3, 1.9, 0.86, 0.04), rest(2, 3, 0.42)], [m('still', 1.4, 2, 0.55, 0), m('haul', 1.6, 2.2, 0.95, 0.04)], { band: [0.3, 0.74], tugs: 0.12, snatch: 0.46, tell: 0.8 }),
    notes: ['It lives in a tall clock. It did not build the clock.', 'The clock is running. It is not far wrong.', 'It looked out through the little glass door, and did not come out.'],
    lost: { snap: 'Very far down, the quarter strikes.', slip: 'A small door closes.', missed: 'Somebody is in, but not answering.' },
  },
  {
    id: 'choir', name: 'The Choir', rarity: 'epic', size: 'large', weight: { typical: 27, spread: 0.25, max: 52 }, nibble: 'jitter', hookWindow: 1.7, revealTime: 4.4, length: 1.5,
    called: 'the one that is many',
    fight: large(8.2, 21, [m('flutter', 1.2, 1.8, 0.3, 0.14), m('haul', 1.6, 2.2, 0.95, 0.14)], [m('flutter', 1, 1.6, 0.34, 0.16), m('run', 1, 1.5, 0.92, 0.22), rest(0.9, 1.4, 0.3), m('dive', 1, 1.5, 0.95, 0.08), m('flutter', 1, 1.5, 0.3, 0.16), m('haul', 1.1, 1.6, 0.95, 0.12), rest(1.2, 1.8, 0.32)], [m('shake', 0.9, 1.3, 0.9, 0.08), m('haul', 1.6, 2.1, 1, 0.1)], { snatch: 0.44, tugs: 0.6, tell: 0.74 }),
    notes: ['Sixty small fish, holding very still in the shape of one.', 'They all opened their mouths at once. Then they thought better of it.', 'One of them is out of place, and knows it.'],
    lost: { snap: 'It comes apart into sixty small silences.', slip: 'They all let go together.', missed: 'A great many small mouths, very gently.' },
  },
  {
    id: 'margaret', name: 'Long Margaret', rarity: 'epic', size: 'large', weight: { typical: 31, spread: 0.25, max: 60 }, nibble: 'slide', hookWindow: 1.8, revealTime: 4.8, length: 2.1,
    called: 'the long pale one',
    fight: large(8.8, 22, [rest(1.4, 1.8, 0.38), m('run', 2, 2.6, 0.9, 0.12)], [rest(1.3, 1.9, 0.32), m('haul', 1.5, 2.2, 0.95, 0.12), m('still', 1.1, 1.7, 0.44, 0), m('run', 1.3, 1.9, 0.92, 0.18), rest(1.1, 1.7, 0.32)], [m('still', 0.9, 1.2, 0.45, 0), m('haul', 1.8, 2.4, 1, 0.1)], { snatch: 0.45, tell: 0.76 }),
    notes: ['White as a sheet, and it goes on and on.', 'Her fins move like hair in a bath.', 'She has been called Margaret for as long as anyone will admit to.'],
    lost: { snap: 'One long white hair on the hook.', slip: 'It takes a long time for all of her to leave.', missed: 'Something pale went by, and by, and by.' },
  },
  {
    id: 'bell', name: 'The Fourth Bell', rarity: 'mythic', size: 'large', weight: { typical: 120, spread: 0.28, max: 230 }, nibble: 'none', hookWindow: 2.2, revealTime: 5.2, length: 1.9,
    called: 'the one that is not rung',
    fight: large(9.6, 25, [m('still', 2, 2.8, 0.55, 0), m('haul', 2, 2.6, 1, 0.08)], [m('still', 1.2, 1.8, 0.5, 0), m('haul', 1.4, 2, 0.98, 0.1), rest(1.6, 2.3, 0.36), m('dive', 1.3, 1.9, 1, 0.04), rest(1.6, 2.3, 0.36)], [m('still', 1.2, 1.6, 0.55, 0), m('haul', 2, 2.6, 1, 0.08)], { band: [0.28, 0.75], snatch: 0.46, tell: 0.72 }),
    notes: ['Bronze, all of it, and green where hands would go.', 'There are names around the rim. You know one of them from somewhere.', 'It has never made a sound. That is what it is for.'],
    lost: { snap: 'One. Two. Three. And then the place where a fourth would be.', slip: 'Something enormous declines to ring.', missed: 'All the other sounds stopped, to let it by.' },
  },
  {
    id: 'valley', name: 'The Valley', rarity: 'mythic', size: 'large', weight: { typical: 210, spread: 0.28, max: 430 }, nibble: 'lean', hookWindow: 2.8, revealTime: 6, length: 2.5,
    called: 'the one with fields on its back',
    fight: large(10.2, 27, [m('still', 2.8, 3.6, 0.52, 0), m('haul', 2.4, 3, 1, 0.08)], [rest(1.8, 2.6, 0.38), m('haul', 1.6, 2.4, 0.97, 0.08), m('still', 1.4, 2, 0.5, 0), m('haul', 1.3, 1.9, 1, 0.1), rest(1.8, 2.6, 0.38)], [m('still', 1.4, 1.8, 0.52, 0), m('haul', 2.2, 2.8, 1, 0.08)], { band: [0.28, 0.75], snatch: 0.46, tell: 0.72 }),
    notes: ['Hedges. A lane. Nine lit windows, and somebody has just put a tenth one out.', 'It turned very slowly, so as not to spill anyone.', 'You could smell bread.'],
    lost: { snap: 'The whole lake drops by an inch.', slip: 'A lane, a gate, a lit window, all going down together.', missed: 'For a moment there was a hill there.' },
  },
];

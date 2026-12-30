import type { Depth, Needs, Spot } from './world';
import { HIDDEN, ODD, ORDINARY } from './fish.more';

export type MoveKind = 'rest' | 'flutter' | 'circle' | 'dive' | 'run' | 'shake' | 'still' | 'haul' | 'charge';

export interface Move {
  kind: MoveKind;
  /** Seconds, shortest to longest. */
  t: readonly [number, number];
  /** How hard it pulls, 0..1. */
  pull: number;
  /** Sideways travel, screen widths per second. Direction is random. */
  side?: number;
}

export interface FightSpec {
  /** Seconds of steady reeling to bring it in if it did nothing. */
  reelTime: number;
  /** Seconds of good tension that tire it out. */
  stamina: number;
  /** Seconds of loose line before it slips the hook. */
  slackTime: number;
  /** How fast it takes line when it runs and you let it, lines per second. */
  runRate: number;
  /** Safe tension, low to high. Heavier fish leave less room. */
  band: readonly [number, number];
  /** Unannounced tugs per second while it is not doing anything else. */
  tugs: number;
  /** Line strain from still reeling when a hard move lands, 0..1. */
  snatch: number;
  opening: readonly Move[];
  loop: readonly Move[];
  /** Multiplies the warning before hard moves. Clever fish give less. */
  tell?: number;
  /** One last effort when it sees the dock. */
  last?: readonly Move[];
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';
export type Nibble = 'jitter' | 'slide' | 'taps' | 'none' | 'lean';

export interface Species {
  id: string;
  name: string;
  rarity: Rarity;
  size: 'small' | 'medium' | 'large';
  /** Kilograms: typical, and how widely it spreads. */
  weight: { typical: number; spread: number; max: number };
  nibble: Nibble;
  /** Seconds the bobber stays under. */
  hookWindow: number;
  fight: FightSpec;
  /** A heavy one of its kind, this many times the typical weight, fights differently. */
  heavy?: { from: number; fight: FightSpec };
  /** Common fish: where they are plentiful, and how far out. They turn up a little everywhere. */
  home?: { spots: readonly Spot[]; depth?: Depth };
  /** Uncommon fish: the one thing they insist on, the same in every lake. */
  needs?: Needs;
  /** Uncommon fish: what people say, before you have met it. */
  rumour?: string;
  /** What the collection book adds once you know it better. */
  habit?: string;
  /** Rare fish and beyond: how the papers speak of it. */
  called?: string;
  /** Shown under the name on the reveal. */
  notes: readonly string[];
  /** What the lake leaves you when it gets away. */
  lost: { snap: string; slip: string; missed: string };
  /** Seconds the reveal needs before it can be dismissed. */
  revealTime: number;
  /** Body length on screen, in screen widths, at typical weight. */
  length: number;
}

const rest = (a: number, b: number, pull = 0.25): Move => ({ kind: 'rest', t: [a, b], pull, side: 0.03 });

const FAMILIAR: readonly Species[] = [
  {
    id: 'minnow',
    name: 'Dock Minnow',
    rarity: 'common',
    home: { spots: ['dock', 'reeds'], depth: 'shallow' },
    habit: 'Gathers under planks. Other fish find it delicious.',
    size: 'small',
    weight: { typical: 0.02, spread: 0.45, max: 0.06 },
    nibble: 'jitter',
    hookWindow: 1.7,
    revealTime: 0.9,
    length: 0.2,
    fight: {
      reelTime: 0.9, stamina: 9, slackTime: 5, runRate: 0, band: [0.2, 0.85], tugs: 0, snatch: 0,
      opening: [], loop: [{ kind: 'flutter', t: [0.4, 0.8], pull: 0.14, side: 0.12 }],
    },
    notes: ['Mostly eyes.', 'Quick, cold and gone.', 'It was never alone down there.', 'You can nearly see through it.', 'It weighs about as much as a promise.', 'A bright scratch on the dark.', 'It holds very still, hoping you will forget.'],
    lost: { snap: 'A tiny flick, and nothing.', slip: 'The hook comes up clean.', missed: 'The worm is a little shorter.' },
  },
  {
    id: 'bream',
    name: 'Copper Bream',
    rarity: 'common',
    home: { spots: ['dock', 'still'], depth: 'middle' },
    habit: 'Likes open water on an easy evening.',
    size: 'small',
    weight: { typical: 0.45, spread: 0.55, max: 1.9 },
    nibble: 'slide',
    hookWindow: 1.7,
    revealTime: 1.0,
    length: 0.44,
    fight: {
      reelTime: 1.9, stamina: 8, slackTime: 4, runRate: 0.05, band: [0.2, 0.85], tugs: 0, snatch: 0,
      opening: [], loop: [{ kind: 'circle', t: [0.8, 1.3], pull: 0.3, side: 0.2 }],
    },
    heavy: {
      from: 1.35,
      fight: {
        reelTime: 2.9, stamina: 8, slackTime: 3.2, runRate: 0.08, band: [0.2, 0.84], tugs: 0.2, snatch: 0.12,
        opening: [rest(0.8, 1.1, 0.34)],
        loop: [{ kind: 'dive', t: [0.7, 1.1], pull: 0.85, side: 0.16 }, { kind: 'circle', t: [1.1, 1.7], pull: 0.34, side: 0.2 }],
      },
    },
    notes: ['The colour of an old kettle.', 'Turns its flat side to you, out of manners.', 'Warm to the touch, oddly.', 'It smells faintly of rain.', 'One scale is on backwards.', 'It rings, very slightly, if you listen.', 'Broad as a plate, and about as talkative.'],
    lost: { snap: 'One copper scale, stuck to the line.', slip: 'A flat, bright shape turns over and sinks.', missed: 'The bait has been neatly folded in half.' },
  },
  {
    id: 'lantern',
    name: 'Lantern Perch',
    rarity: 'uncommon',
    needs: { time: 'night' },
    rumour: 'After dark, something down there carries a lamp.',
    habit: 'Only ever at night. By day there is no sign of it, or of the light.',
    size: 'medium',
    weight: { typical: 1.3, spread: 0.35, max: 3.4 },
    nibble: 'taps',
    hookWindow: 1.5,
    revealTime: 1.7,
    length: 0.6,
    fight: {
      reelTime: 4, stamina: 8, slackTime: 2.6, runRate: 0.1, band: [0.2, 0.8], tugs: 0.15, snatch: 0.17,
      opening: [rest(0.7, 1.1, 0.32)],
      loop: [{ kind: 'dive', t: [1, 1.6], pull: 1, side: 0.05 }, rest(1.1, 1.9, 0.3)],
    },
    notes: ['A steady light behind the gills. It does not flicker.', 'It keeps looking back at the water.', 'The light stays on for a while after.', 'Your hand shows red through the glow.', 'Smaller lights are waiting under the dock.'],
    lost: { snap: 'A small light goes straight down, and keeps going.', slip: 'Something glowed, then thought better of it.', missed: 'For a second the water under the bobber was lit.' },
  },
  {
    id: 'pike',
    name: 'Drift Pike',
    rarity: 'uncommon',
    needs: { depth: 'deep' },
    rumour: 'As far out as you can cast, something long is waiting.',
    habit: 'Only from the deep water, at the end of a long cast.',
    size: 'large',
    weight: { typical: 6.5, spread: 0.32, max: 16 },
    nibble: 'none',
    hookWindow: 1.5,
    revealTime: 2.0,
    length: 0.98,
    fight: {
      reelTime: 6.6, stamina: 17, slackTime: 2.3, runRate: 0.13, band: [0.24, 0.755], tugs: 0.42, snatch: 0.4,
      opening: [rest(1, 1.4, 0.34), { kind: 'run', t: [1.6, 2.2], pull: 0.85, side: 0.16 }],
      loop: [
        rest(1.5, 2.4, 0.3),
        { kind: 'run', t: [1.3, 2.2], pull: 0.9, side: 0.2 },
        rest(1.2, 2, 0.28),
        { kind: 'shake', t: [0.8, 1.3], pull: 0.7, side: 0.05 },
        { kind: 'charge', t: [0.9, 1.4], pull: 0, side: 0.08 },
      ],
      last: [{ kind: 'run', t: [1.5, 2], pull: 0.88, side: 0.14 }],
    },
    notes: ['Shaped like a thing that waits.', 'Old hooks in its jaw. None of them yours.', 'It watched you the whole way in.', 'Its shadow is slower than it is.', 'All that length, and not one sound.'],
    lost: { snap: 'The end of the line is cut, not torn.', slip: 'A long shape hangs there a moment, then is not there.', missed: 'Something took the shine off the hook.' },
  },
  {
    id: 'sexton',
    name: 'The Sexton',
    rarity: 'rare',
    called: 'the one with the collar',
    size: 'large',
    weight: { typical: 44, spread: 0.28, max: 96 },
    nibble: 'lean',
    hookWindow: 2.4,
    revealTime: 4.8,
    length: 1.95,
    fight: {
      reelTime: 9.4, stamina: 24, slackTime: 2.6, runRate: 0.09, band: [0.27, 0.76], tugs: 0.45, snatch: 0.47,
      opening: [{ kind: 'still', t: [2.6, 3.4], pull: 0.48 }, { kind: 'haul', t: [2.2, 2.8], pull: 1, side: 0.12 }],
      loop: [
        rest(1.8, 2.6, 0.36),
        { kind: 'haul', t: [1.6, 2.6], pull: 0.95, side: 0.1 },
        rest(1.4, 2.2, 0.34),
        { kind: 'still', t: [1.6, 2.6], pull: 0.5 },
        { kind: 'haul', t: [1.2, 1.8], pull: 1, side: 0.14 },
      ],
      last: [{ kind: 'still', t: [1, 1.4], pull: 0.5 }, { kind: 'haul', t: [2, 2.6], pull: 1, side: 0.1 }],
    },
    notes: ['There is a pale collar round its neck, as if someone dressed it.', 'It breathes out, slowly, like a person sitting down.', 'Silt in the folds of its skin, and one brass button.'],
    lost: {
      snap: 'A scale the size of your palm floats up. Catfish do not have scales.',
      slip: 'The line goes light. Far below, something settles back into place.',
      missed: 'The bobber comes back up slowly, as if set down.',
    },
  },
];

export const SPECIES: readonly Species[] = [...FAMILIAR.slice(0, 2), ...ORDINARY, ...FAMILIAR.slice(2, 4), ...ODD, FAMILIAR[4]!, ...HIDDEN];

export const speciesById = (id: string): Species => {
  const s = SPECIES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown species ${id}`);
  return s;
};

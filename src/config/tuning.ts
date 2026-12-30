/** Every number that changes how the game feels lives here or in fish.ts. */
export const TUNING = {
  cast: {
    minDist: 6, // metres from the dock
    maxDist: 30,
    airTime: [0.7, 1.15] as const, // seconds, short cast to long cast
    /** Finger travel (fraction of screen height) that counts as a full cast. */
    fullTravel: 0.34,
    /** Finger speed (screen heights per second) that counts as a full cast. */
    fullSpeed: 2.6,
    travelShare: 0.6, // rest comes from speed
    minTravel: 0.035, // less than this is a tap, not a cast
  },
  /** Metres of cast at which the water turns middling, then deep. */
  depth: { middle: 13, deep: 21 },
  wait: {
    first: [2.6, 6.5] as const, // seconds until something shows interest
    afterSpook: [2.2, 5] as const,
    holdToRetrieve: 0.4,
    retrieveSpeed: 9, // metres per second
  },
  fight: {
    nearDist: 6.6, // where it is lifted out, clear of the thumb and the gauge
    pullToTension: 0.74,
    reelToTension: 0.38,
    riseTau: 0.3,
    fallTau: 0.2,
    /** Seconds at full overload before the line goes. */
    snapTime: 1.25,
    overBase: 0.08, // strain that starts the instant you leave the band
    /** Frayed line barely recovers, so a long fight gets more precious. */
    strainRecover: 0.075, // per second
    slackRecover: 1.6, // per second
    spinUp: 0.25,
    spinDown: 0.35, // slow enough that easing off for a moment costs nothing
    tell: 0.7, // warning before each hard move
    /** The closer a fish with a last stand gets, the shorter its warnings: seconds at the dock. */
    tellNear: 0.42,
    grace: 0.14, // seconds into a hard move before it matters whether you let go
    gaveTires: 0.05, // stamina a fish loses when you give line at the right moment
    /** Line strain in a player's first big fights, while they learn. */
    mercy: { fights: 2, strain: 0.7, each: 0.35, most: 5 }, // and a little more each time the same fish gets away
    maxLine: 1.12,
    lastStandAt: 0.2,
    jerk: 0.06, // tension added by grabbing the reel during a hard move
    tiredBonus: 1.5,
    tug: { pull: 0.5, seconds: [0.35, 0.6] as const },
  },
  landTime: 1.0,
  lostTime: 1.4,
  clock: {
    daySeconds: 5 * 3600, // one lake day, in real seconds
    /** Where each part of the day begins, 0..1 from first light. */
    day: 0.14, dusk: 0.5, night: 0.7,
    fade: 0.022, // share of a day over which weather changes
    startAt: 0.56, // a new lake opens as the evening turns gold
  },
  /** What the fairness check assumes. Never change these: existing lakes would draw different answers. */
  fair: { boatAt: 7, lineAt: 12 },
  /** Coins. Only ordinary and not quite ordinary fish are bought. */
  trade: {
    worth: { common: 2.4, uncommon: 7 }, // for one of typical weight
    byWeight: 0.45, // how much of the price depends on how heavy it is
    odd: 4, // times as much for an odd-coloured one
    basket: 12, bigBasket: 30,
    boat: 40, line: 70, trap: 25, trap2: 60, bigBasketCost: 35, float: 15, glass: 60, lamps: 80, wireless: 110,
  },
  trap: {
    fullHours: 8, most: 6,
    /** Hours down before something odd can be in it, and how likely that is once full. */
    oddAfter: 1.5, odd: 0.7,
  },
  /** New things a person says before they have to get on, and lake seconds until they have more. */
  talk: { lines: 3, rest: 1500 },
  /** Hours away before there is a note on the dock. */
  notes: { after: 0.75 },
  /** The rope by the steeple. */
  rope: { stroke: 0.3, settle: 3.6 },
  papers: {
    firstAfter: 3, // casts
    every: 7,
    /** Slower once this many secrets are fully written down and still unsolved. */
    busyAt: 3, busyEvery: 16,
    /** Casts with every paper in hand and no luck, before a blunt one turns up. */
    stuckAfter: 45,
    /** Casts between pages of the story. They come on their own clock, beside the ones about fish. */
    tale: 9,
    /** Casts after the end before the last post. */
    postcard: 8,
    /** Casts between one thing asked for and the next. */
    ask: 6,
    /** Casts with the whole story in hand and the bell not rung, before someone says how. */
    taleStuck: 40,
  },
  /** When everything a hidden fish wants is true: how often it is the next bite, by rarity. */
  hidden: { rare: 0.42, epic: 0.34, mythic: 0.3, again: 0.22, sureAfter: 5, nearly: 0.16, notBefore: 10 },
  mutation: 0.014,
  sit: {
    /** Lake seconds per real second when just sitting. */
    rate: 90,
    /** Any wished-for hour or weather arrives within this many real seconds. */
    longest: 26,
    shortest: 7,
  },
  /** The lake holds its breath when something hidden is willing. */
  quiet: { fade: 3.5, wait: [4, 6.4] as const },
} as const;

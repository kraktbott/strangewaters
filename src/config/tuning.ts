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
    mercy: { fights: 2, strain: 0.7 },
    maxLine: 1.12,
    lastStandAt: 0.2,
    jerk: 0.06, // tension added by grabbing the reel during a hard move
    tiredBonus: 1.5,
    tug: { pull: 0.5, seconds: [0.35, 0.6] as const },
  },
  landTime: 1.0,
  lostTime: 1.4,
  /** The evening in this milestone runs faster than the real game clock. */
  light: { cycleSeconds: 26 * 60, startAt: 0.15 },
  quiet: { firstAfter: 120, every: [210, 310] as const, lasts: 50, fade: 7 },
} as const;

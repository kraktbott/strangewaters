/** Every loudness in the game. Linear gain. */
export const MIX = {
  master: 1.45,
  water: 0.075, lap: 0.34, wind: 0.075,
  crickets: 0.034, frog: 0.09, bird: 0.05, loon: 0.075,
  rain: 0.12, drops: 0.13, reeds: 0.05, thunder: 0.4,
  creak: 0.11, bell: 0.07, music: 0.11,
  fx: 0.66,
  echo: 0.55,
} as const;

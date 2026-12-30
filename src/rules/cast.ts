import { TUNING } from '../config/tuning';

const C = TUNING.cast;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** travel: finger distance up, in screen heights. speed: screen heights per second at release. */
export function castPower(travel: number, speed: number): number {
  const raw = C.travelShare * clamp01(travel / C.fullTravel) + (1 - C.travelShare) * clamp01(speed / C.fullSpeed);
  return clamp01(raw);
}

export const castDistance = (power: number) => C.minDist + (C.maxDist - C.minDist) * power;
export const castAirTime = (power: number) => C.airTime[0] + (C.airTime[1] - C.airTime[0]) * power;

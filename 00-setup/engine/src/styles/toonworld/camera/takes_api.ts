// ToonWorld camera/takes_api: types and K() key helper for subject-driven camera choreography
import type { Flash, Kick, Move, Props, Setup, Size, Take, Whip } from "../types";

export type { Flash, Kick, Move, Props, Setup, Size, Take, Whip };

export const U = (
  at: number,
  sub: string | string[],
  size: Size,
  az: number,
  el: number,
  fov: number,
  o: Partial<Setup> = {}
): Setup => ({
  at,
  sub: Array.isArray(sub) ? sub : [sub],
  size,
  az,
  el,
  fov,
  ...o,
});

export const K = U;

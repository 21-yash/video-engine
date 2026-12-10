export function smootherstep(e0: number, e1: number, x: number): number;
export function glideSchedule(
  opts?: Record<string, any>
): ((t: number) => number) & { samples: Float64Array; duration: number; fps: number };
export function polarCameraPos(opts?: {
  target?: [number, number, number];
  azim?: number;
  pitchDeg?: number;
  dist?: number;
  time?: number;
  drift?: number;
}): [number, number, number];
export function windSway(
  t: number,
  x: number,
  z: number,
  opts?: { amp?: number; hz?: number; phase?: number; dir?: number; heroHeight?: number }
): number;

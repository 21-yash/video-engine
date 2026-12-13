// explainer-shorts-studio continuous single-take 3D camera evaluator.
import * as THREE from "three";
import { ExplainerShotSpec } from "./tokens";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const easings = {
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  linear: (t: number) => t,
};

export type ExplainerCameraState = {
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
};

/** Evaluates continuous camera position, lookAt, and vertical FOV for any time inside a shot. */
export function evaluateExplainerCamera(
  shot: ExplainerShotSpec,
  shotLocalSec: number,
  absSec: number,
  width: number,
  height: number
): ExplainerCameraState {
  const dur = Math.max(0.05, shot.t1 - shot.t0);
  const uRaw = clamp01(shotLocalSec / dur);
  const easeKey = shot.camera.ease ?? (shot.move === "follow" ? "linear" : "inOutCubic");
  const u = easings[easeKey](uRaw);

  const fromPos = new THREE.Vector3(...shot.camera.fromPos);
  const toPos = new THREE.Vector3(...shot.camera.toPos);
  const pos = fromPos.lerp(toPos, u);

  const fromLook = new THREE.Vector3(...shot.camera.fromLook);
  const toLook = new THREE.Vector3(...shot.camera.toLook);
  const lookAt = fromLook.lerp(toLook, u);

  // Subtle deterministic breath on holds so no second is ever 100% frozen (04_CAMERA_GRAMMAR)
  if (shot.move === "hold" && pos.distanceTo(fromPos) < 0.001) {
    pos.x += Math.sin(absSec * 2.1) * 0.012;
    pos.y += Math.cos(absSec * 1.7) * 0.008;
  }

  // Impact / strike quarter-second micro-shake
  if (shot.camera.shake && shotLocalSec < 0.25) {
    const amp = shot.camera.shake * (1 - shotLocalSec / 0.25);
    pos.x += Math.sin(absSec * 58) * amp * 0.06;
    pos.y += Math.cos(absSec * 71) * amp * 0.05;
  }

  const baseFov = shot.camera.fov ?? 44;
  const endFov = shot.camera.toFov ?? baseFov;
  let fov = THREE.MathUtils.lerp(baseFov, endFov, u);

  // Keep framing legible in 16:9 landscape if film was authored primarily for 9:16
  if (width > height) {
    fov = Math.max(24, fov * 0.72);
  }

  return { pos, lookAt, fov };
}

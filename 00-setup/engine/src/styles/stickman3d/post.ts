// EffectComposer post-processing chain (RenderPass -> UnrealBloomPass -> Grade/Vignette/Grain -> OutputPass)
// plus deterministic camera kinematics (never stops moving) and shot transitions.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { CameraMoveType, LightingPresetSpec, ShotSpec } from "./tokens";

const GradeVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.05 },
    uSaturation: { value: 1.05 },
    uWarmLift: { value: new THREE.Vector3(0, 0, 0) },
    uVignette: { value: 0.28 },
    uGrainSeed: { value: 0.0 },
    uFlash: { value: 0.0 },
    uFlashColor: { value: new THREE.Color("#ffffff") },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uWarmLift;
    uniform float uVignette;
    uniform float uGrainSeed;
    uniform float uFlash;
    uniform vec3 uFlashColor;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      // Lift + contrast
      col = (col - 0.5) * uContrast + 0.5 + uWarmLift;
      // Saturation
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(luma), col, uSaturation);
      // Vignette
      float d = distance(vUv, vec2(0.5, 0.48));
      col *= smoothstep(0.95, 0.32, d * (0.85 + uVignette));
      // Subtle 2% deterministic film grain
      float n = (hash12(vUv * 800.0 + uGrainSeed) - 0.5) * 0.024;
      col += n;
      // Flash transition
      col = mix(col, uFlashColor, clamp(uFlash, 0.0, 1.0));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export type PostPipeline = {
  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  updateParams: (spec: LightingPresetSpec, frameIndex: number, flashAmount?: number) => void;
  dispose: () => void;
};

/** Creates EffectComposer for deterministic frame rendering. */
export function createPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number
): PostPipeline {
  const composer = new EffectComposer(renderer);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.4, 0.5, 0.85);
  const gradePass = new ShaderPass(GradeVignetteShader);
  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(gradePass);
  composer.addPass(outputPass);

  return {
    composer,
    renderPass,
    bloomPass,
    gradePass,
    updateParams: (spec, frameIndex, flashAmount = 0) => {
      bloomPass.strength = spec.bloomStrength;
      bloomPass.threshold = spec.bloomThreshold;
      gradePass.uniforms.uContrast.value = spec.grade.contrast;
      gradePass.uniforms.uSaturation.value = spec.grade.saturation;
      gradePass.uniforms.uWarmLift.value.set(spec.grade.warmLift[0], spec.grade.warmLift[1], spec.grade.warmLift[2]);
      gradePass.uniforms.uVignette.value = spec.vignette;
      gradePass.uniforms.uGrainSeed.value = (frameIndex % 240) * 0.137;
      gradePass.uniforms.uFlash.value = flashAmount;
    },
    dispose: () => {
      composer.dispose();
    },
  };
}

const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

/** Computes deterministic camera position, lookAt, and vertical FOV from focal length & format. */
export function evaluateShotCamera(
  shot: ShotSpec,
  shotLocalTime: number,
  width: number,
  height: number
): { pos: THREE.Vector3; lookAt: THREE.Vector3; fov: number; roll: number } {
  const dur = Math.max(0.2, shot.t1 - shot.t0);
  const uRaw = THREE.MathUtils.clamp(shotLocalTime / dur, 0, 1);
  const move: CameraMoveType = shot.camera.move;
  const u = move === "snapZoom" || move === "whipPan" ? easeOutExpo(Math.min(1, uRaw * 3.5)) : easeInOutSine(uRaw);

  const from = new THREE.Vector3(...shot.camera.from);
  const to = new THREE.Vector3(...shot.camera.to);
  const pos = from.clone().lerp(to, u);

  // Subtle living motion guarantee: camera NEVER stops completely
  const microArc = Math.sin(uRaw * Math.PI) * 0.04;
  if (move === "arcLeft") pos.x -= microArc * 2.5;
  if (move === "arcRight") pos.x += microArc * 2.5;
  if (move === "handheld") {
    pos.x += Math.sin(shotLocalTime * 5.3) * 0.022;
    pos.y += Math.cos(shotLocalTime * 6.7) * 0.018;
  }

  const lookA = new THREE.Vector3(...shot.camera.lookAt);
  const lookB = shot.camera.toLookAt ? new THREE.Vector3(...shot.camera.toLookAt) : lookA;
  const lookAt = lookA.clone().lerp(lookB, u);

  // Focal length -> vertical FOV (24mm sensor height for 16:9, taller 36mm equivalent for 9:16)
  const lens = shot.camera.lens ?? 40;
  const sensorH = height > width ? 34 : 24;
  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(sensorH / (2 * lens)));
  const roll = move === "handheld" ? Math.sin(shotLocalTime * 4.2) * 0.008 : 0;

  return { pos, lookAt, fov, roll };
}

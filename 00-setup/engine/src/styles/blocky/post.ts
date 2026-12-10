// EffectComposer postprocessing (RenderPass -> SSAOPass -> BokehPass -> UnrealBloomPass -> GradeGlitchPass -> OutputPass)
// plus deterministic camera rigs for all 15 blocky shot codes.
import * as THREE from "three";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { BlockyLightMeta } from "./lighting";
import { BlockyShotCode, BlockyShotSpec } from "./tokens";

const GradeGlitchShader = {
  uniforms: {
    tDiffuse: { value: null },
    uGrade: { value: 0.82 },
    uGlitch: { value: 0.0 },
    uJitter: { value: 0.0 },
    uImpact: { value: 0.0 },
    uFlash: { value: 0.0 },
    uFlashColor: { value: new THREE.Color("#FFFFFF") },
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
    uniform float uGrade;
    uniform float uGlitch;
    uniform float uJitter;
    uniform float uImpact;
    uniform float uFlash;
    uniform vec3 uFlashColor;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      uv.x += uJitter;

      vec3 col;
      if (uGlitch > 0.001) {
        float r = texture2D(tDiffuse, vec2(clamp(uv.x + uGlitch, 0.0, 1.0), uv.y)).r;
        float g = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).g;
        float b = texture2D(tDiffuse, vec2(clamp(uv.x - uGlitch, 0.0, 1.0), uv.y)).b;
        col = vec3(r, g, b);
      } else {
        col = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
      }

      // Apply 3D-only dimming grade (~0.82 standard, ~0.95 high-key clinic) so captions pop at 255 white
      col *= uGrade;

      // 2-frame pure B/W threshold impact frame + radial white speed lines (ref 28)
      if (uImpact > 0.5) {
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        float bw = step(0.32, luma);
        vec2 p = vUv - vec2(0.5, 0.5);
        float ang = atan(p.y, p.x);
        float dist = length(p);
        float rays = step(0.84, fract(ang * 14.0 / 3.14159265)) * smoothstep(0.12, 0.55, dist);
        col = vec3(max(bw, rays));
      }

      // Colour or white flash frame (ref 28, 31)
      col = mix(col, uFlashColor, clamp(uFlash, 0.0, 1.0));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export type BlockyPostPipeline = {
  composer: EffectComposer;
  ssaoPass: SSAOPass;
  bokehPass: BokehPass;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  updateParams: (
    lightMeta: BlockyLightMeta,
    shot: BlockyShotSpec,
    shotLocalTime: number,
    fps: number,
    focusDist: number,
    width: number
  ) => void;
  dispose: () => void;
};

export function createBlockyPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number
): BlockyPostPipeline {
  const composer = new EffectComposer(renderer);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  const ssaoPass = new SSAOPass(scene, camera, width, height, 16);
  ssaoPass.kernelRadius = 0.65;
  ssaoPass.minDistance = 0.002;
  ssaoPass.maxDistance = 0.12;

  const bokehPass = new BokehPass(scene, camera, {
    focus: 4.5,
    aperture: 0.00028,
    maxblur: 0.012,
  });
  bokehPass.enabled = false;

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.25, 0.4, 0.9);
  const gradePass = new ShaderPass(GradeGlitchShader);
  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(ssaoPass);
  composer.addPass(bokehPass);
  composer.addPass(bloomPass);
  composer.addPass(gradePass);
  composer.addPass(outputPass);

  return {
    composer,
    ssaoPass,
    bokehPass,
    bloomPass,
    gradePass,
    updateParams: (lightMeta, shot, shotLocalTime, fps, focusDist, w) => {
      ssaoPass.enabled = shot.set !== "ribbed_tunnel";
      bokehPass.enabled = !!shot.dof;
      if (shot.dof) {
        (bokehPass.uniforms as Record<string, { value: number }>)["focus"].value = Math.max(1.0, focusDist);
        (bokehPass.uniforms as Record<string, { value: number }>)["aperture"].value = 0.00032;
        (bokehPass.uniforms as Record<string, { value: number }>)["maxblur"].value = 0.011;
      }

      bloomPass.strength = lightMeta.bloomStrength;
      bloomPass.threshold = lightMeta.bloomThreshold;

      const localFrame = Math.floor(shotLocalTime * fps + 0.001);
      let glitch = 0;
      let jitter = 0;
      let impact = 0;
      let flash = 0;
      let flashColor = "#FFFFFF";

      if (shot.transitionIn === "glitch" && localFrame < 3) {
        glitch = 8.0 / Math.max(1, w);
        jitter = ((localFrame % 2 === 0 ? 1 : -1) * 2.0) / Math.max(1, w);
      } else if (shot.transitionIn === "impact_bw") {
        if (localFrame < 2) {
          impact = 1.0;
        } else if (localFrame === 6) {
          flash = 0.9;
          flashColor = "#FFFFFF";
        }
      } else if (shot.transitionIn === "flash_color" && localFrame < 2) {
        flash = 1.0;
        flashColor = shot.flashColor ?? "#49E664";
      } else if (shot.transitionIn === "flash_white" && localFrame < 2) {
        flash = 1.0;
        flashColor = "#FFFFFF";
      }

      gradePass.uniforms.uGrade.value = shot.grade ?? lightMeta.defaultGrade;
      gradePass.uniforms.uGlitch.value = glitch;
      gradePass.uniforms.uJitter.value = jitter;
      gradePass.uniforms.uImpact.value = impact;
      gradePass.uniforms.uFlash.value = flash;
      gradePass.uniforms.uFlashColor.value.set(flashColor);
    },
    dispose: () => {
      ssaoPass.dispose();
      bokehPass.dispose();
      bloomPass.dispose();
      composer.dispose();
    },
  };
}

type DefaultRig = {
  from: [number, number, number];
  to: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
};

const SHOT_RIG_DEFAULTS: Record<BlockyShotCode, DefaultRig> = {
  HOME_WIDE: { from: [0, 5.65, 22.4], to: [0, 5.45, 21.0], lookAt: [0, 3.1, -12], fov: 45 },
  CHANT_MCU: { from: [0.6, 3.0, 8.6], to: [0.4, 3.1, 7.8], lookAt: [0, 4.0, 0], fov: 40 },
  FACEOFF_2SHOT: { from: [0, 3.55, 11.6], to: [0, 3.55, 10.8], lookAt: [0, 3.3, -8], fov: 44 },
  LOW_GAG: { from: [0.35, 1.9, 9.2], to: [0.35, 1.85, 8.2], lookAt: [0, 1.15, -4], fov: 44 },
  NIGHT_SIGN: { from: [-0.85, 3.65, -2.6], to: [-0.6, 3.65, -4.0], lookAt: [-0.25, 3.3, -20], fov: 44 },
  INTRO_CU: { from: [0, 4.25, 5.4], to: [0.18, 4.25, 5.1], lookAt: [0, 4.05, 0], fov: 38 },
  SECRET_SPOT: { from: [4.2, 3.6, 6.2], to: [3.9, 3.6, 5.8], lookAt: [-1.0, 3.2, -1.5], fov: 42 },
  AUTHORITY_FULL: { from: [0, 3.1, 9.4], to: [0, 3.1, 8.8], lookAt: [0, 2.8, 0], fov: 40 },
  ARMIES_MARCH: { from: [0, 6.0, 17.0], to: [0, 5.8, 16.0], lookAt: [0, 2.8, -10], fov: 42 },
  CROWD_CHANT: { from: [0, 4.8, 12.8], to: [0, 4.8, 12.0], lookAt: [0, 3.4, -6], fov: 42 },
  HEROES_CENTRE: { from: [0, 3.4, 12.2], to: [0, 3.4, 9.6], lookAt: [0, 3.2, -6], fov: 42 },
  SIGN_CHANGE: { from: [0, 3.8, 11.2], to: [0, 3.8, 10.2], lookAt: [0, 3.6, -10], fov: 42 },
  TWIST_ECU: { from: [0, 4.5, 3.6], to: [0, 4.5, 3.35], lookAt: [0, 4.45, 0], fov: 36 },
  TUNNEL_FPV: { from: [0, 0.8, 6.2], to: [0, 0.7, 5.8], lookAt: [0, 0, -14], fov: 65 },
  REVEAL_ROOM: { from: [0, 3.5, 11.2], to: [0, 3.5, 10.6], lookAt: [0, 2.9, -1], fov: 40 },
};

/** Evaluates slow continuous camera motion + Perlin/multi-sine handheld shake for a blocky shot. */
export function evaluateBlockyCamera(
  shot: BlockyShotSpec,
  shotLocalTime: number,
  width: number,
  height: number
): { pos: THREE.Vector3; lookAt: THREE.Vector3; fov: number; roll: number } {
  const def = SHOT_RIG_DEFAULTS[shot.code];
  const dur = Math.max(0.25, shot.t1 - shot.t0);
  const u = THREE.MathUtils.clamp(shotLocalTime / dur, 0, 1);

  const from = new THREE.Vector3(...(shot.camera?.from ?? def.from));
  const to = new THREE.Vector3(...(shot.camera?.to ?? def.to));
  const pos = from.clone().lerp(to, u);

  const lookA = new THREE.Vector3(...(shot.camera?.lookAt ?? def.lookAt));
  const lookB = shot.camera?.toLookAt ? new THREE.Vector3(...shot.camera.toLookAt) : lookA;
  const lookAt = lookA.clone().lerp(lookB, u);

  // Handheld shake on CHANT_MCU, CROWD_CHANT, or when shot.shake is true (0.02 u, ~6 Hz)
  const useShake = shot.shake ?? (shot.code === "CHANT_MCU" || shot.code === "CROWD_CHANT");
  if (useShake) {
    pos.x += (Math.sin(shotLocalTime * 37.7) * 0.65 + Math.cos(shotLocalTime * 23.1) * 0.35) * 0.025;
    pos.y += (Math.cos(shotLocalTime * 39.2) * 0.65 + Math.sin(shotLocalTime * 19.3) * 0.35) * 0.022;
  }

  let fov = shot.camera?.fov ?? def.fov;
  // Slightly widen vertical FOV in 16:9 landscape so characters keep comfortable headroom
  if (width > height) {
    fov = Math.max(28, fov - 4);
  }

  let roll = THREE.MathUtils.degToRad(shot.camera?.rollDeg ?? 0);
  if (shot.code === "TUNNEL_FPV") {
    roll += Math.sin(shotLocalTime * 1.4) * THREE.MathUtils.degToRad(6);
  }

  return { pos, lookAt, fov, roll };
}

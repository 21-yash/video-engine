// explainer-shorts-studio Normal + Object-ID + Depth Ink Outline Pass + Time-of-Day Grade Pass.
// Implements the exact 3-channel edge detection pass described in coded-3d-shorts-with-claude & 06_LOOK_AND_COLOUR.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { EXPLAINER_NOINK_LAYER } from "./materials";
import { EXPLAINER_T, ExplainerTimeOfDay } from "./tokens";

const NORMAL_ID_VERT = /* glsl */ `
#include <common>
varying vec3 vN;
varying vec2 vUv;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  vN = normalize(transformedNormal);
  vUv = uv;
  #include <begin_vertex>
  #include <project_vertex>
}
`;

const NORMAL_ID_FRAG = /* glsl */ `
uniform float uObjId;
uniform sampler2D uAlphaMap;
uniform float uHasAlpha;
varying vec3 vN;
varying vec2 vUv;
void main() {
  if (uHasAlpha > 0.5 && texture2D(uAlphaMap, vUv).a < 0.45) discard;
  float nLen = length(vN);
  vec3 n = (nLen > 0.0001 ? vN / nLen : vec3(0.0, 0.0, 1.0)) * (gl_FrontFacing ? 1.0 : -1.0);
  // Encode view-space normal in RGB [0..1] and normalized object ID in A (0 = empty background)
  gl_FragColor = vec4(n * 0.5 + 0.5, uObjId);
}
`;

const INK_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tNormId: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2(1 / 1080, 1 / 1920) },
    uNear: { value: 0.1 },
    uFar: { value: 120.0 },
    uInkColor: { value: new THREE.Color(EXPLAINER_T.inkHex) },
    uInkWidth: { value: 2.2 },
    uNightMix: { value: 0.0 },
    uDuskMix: { value: 0.0 },
    uGlitch: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    #include <packing>
    uniform sampler2D tDiffuse;
    uniform sampler2D tNormId;
    uniform sampler2D tDepth;
    uniform vec2 uTexel;
    uniform float uNear;
    uniform float uFar;
    uniform vec3 uInkColor;
    uniform float uInkWidth;
    uniform float uNightMix;
    uniform float uDuskMix;
    uniform float uGlitch;
    uniform float uTime;
    varying vec2 vUv;

    float linearDepth(vec2 uv) {
      float d = texture2D(tDepth, uv).x;
      return -perspectiveDepthToViewZ(d, uNear, uFar);
    }

    vec3 decodeNormal(vec3 rgb, vec3 fallback) {
      vec3 raw = rgb * 2.0 - 1.0;
      float len = length(raw);
      return len > 0.001 ? raw / len : fallback;
    }

    float edgeAt(vec2 uv) {
      vec4 c = texture2D(tNormId, uv);

      vec2 offs[8];
      offs[0] = vec2(1.0, 0.0);
      offs[1] = vec2(-1.0, 0.0);
      offs[2] = vec2(0.0, 1.0);
      offs[3] = vec2(0.0, -1.0);
      offs[4] = vec2(0.7071, 0.7071);
      offs[5] = vec2(-0.7071, 0.7071);
      offs[6] = vec2(0.7071, -0.7071);
      offs[7] = vec2(-0.7071, -0.7071);

      // Symmetric half ink width (~2.2px total at 1080w) across silhouettes, ID jumps, and convex creases
      float halfW = uInkWidth * 0.5;
      float r1 = max(0.5, halfW * 0.55);
      float r2 = max(0.95, halfW * 1.05);

      if (c.a <= 0.0001) {
        float skyEdge = 0.0;
        for (int r = 1; r <= 2; r++) {
          float radius = (r == 1) ? r1 : r2;
          float w = (r == 1) ? 1.0 : 0.78;
          for (int i = 0; i < 8; i++) {
            vec4 q = texture2D(tNormId, uv + offs[i] * uTexel * radius);
            if (q.a > 0.0001) {
              skyEdge = max(skyEdge, w);
            }
          }
        }
        return skyEdge;
      }

      vec3 n0 = decodeNormal(c.rgb, vec3(0.0, 0.0, 1.0));
      float id0 = c.a;
      float z0 = linearDepth(uv);
      float invZ0 = 1.0 / max(z0, 0.05);

      float maxEdge = 0.0;
      for (int r = 1; r <= 2; r++) {
        float radius = (r == 1) ? r1 : r2;
        float w = (r == 1) ? 1.0 : 0.78;
        for (int i = 0; i < 8; i++) {
          vec2 stepUv = offs[i] * uTexel * radius;
          vec2 suv = uv + stepUv;
          vec4 q = texture2D(tNormId, suv);

          // 1. Silhouette edge (object hits empty background)
          if (q.a <= 0.0001) {
            maxEdge = max(maxEdge, w);
            continue;
          }

          // 2. Object ID jump (separates shirt, arm, casing, bullet, drawer, baseboard cleanly)
          if (abs(q.a - id0) > 0.001) {
            maxEdge = max(maxEdge, w);
            continue;
          }

          // 3. Same-ID depth jump with 1/z planar-linearity check so grazing flat planes never trigger false lines
          float zq = linearDepth(suv);
          float dz = (zq - z0) / max(z0, 0.25);
          if (dz > 0.035) {
            float zOpp = linearDepth(uv - stepUv);
            float invZq = 1.0 / max(zq, 0.05);
            float invZopp = 1.0 / max(zOpp, 0.05);
            float planarDev = abs(invZq - (2.0 * invZ0 - invZopp)) / invZ0;
            if (planarDev > 0.045) {
              maxEdge = max(maxEdge, smoothstep(0.045, 0.11, planarDev) * w);
            }
          }

          // 4. Convex surface normal crease ONLY (rejects concave corners and flat planes)
          vec3 n1 = decodeNormal(q.rgb, n0);
          float nd = dot(n0, n1);
          if (nd < 0.72 && abs(zq - z0) < z0 * 0.035) {
            float convex = dot((n1 - n0).xy, offs[i]);
            if (convex > 0.02) {
              maxEdge = max(maxEdge, smoothstep(0.72, 0.48, nd) * w);
            }
          }
        }
      }
      return clamp(maxEdge, 0.0, 1.0);
    }

    void main() {
      vec2 uv = vUv;
      // Optional VHS / tape glitch horizontal shift for time jumps
      if (uGlitch > 0.01) {
        float band = floor(uv.y * 28.0);
        float rnd = fract(sin(band * 127.1 + floor(uTime * 24.0) * 311.7) * 43758.5453);
        if (rnd > 0.65) {
          uv.x += (rnd - 0.8) * 0.045 * uGlitch;
        }
      }

      vec4 base = texture2D(tDiffuse, uv);

      // 2x2 sub-pixel resolve over the 2.0x NearestFilter normIdRT eliminates near-horizontal stair-steps
      vec2 qx = vec2(0.25 * uTexel.x, 0.0);
      vec2 qy = vec2(0.0, 0.25 * uTexel.y);
      float e = 0.25 * (
        edgeAt(uv - qx - qy) +
        edgeAt(uv + qx - qy) +
        edgeAt(uv - qx + qy) +
        edgeAt(uv + qx + qy)
      );

      // Blend ink in display gamma space so lines read crisp and dark
      vec3 gCol = pow(max(base.rgb, 0.0), vec3(1.0 / 2.2));
      vec3 gInk = pow(max(uInkColor, 0.0), vec3(1.0 / 2.2));
      vec3 inked = mix(gCol, gInk, e);

      // Day -> Dusk / Night atmospheric colour wash (preserving warm lit glows)
      float luma = dot(inked, vec3(0.2126, 0.7152, 0.0722));
      float isBrightWarm = smoothstep(0.72, 0.96, inked.r) * smoothstep(0.45, 0.85, inked.g) * (1.0 - smoothstep(0.4, 0.78, inked.b));
      if (uDuskMix > 0.001) {
        vec3 duskTint = vec3(1.06, 0.90, 0.78);
        inked = mix(inked, inked * duskTint, uDuskMix * 0.55);
      }
      if (uNightMix > 0.001) {
        vec3 nightWash = vec3(0.32, 0.42, 0.58);
        float keepWarm = clamp(isBrightWarm * 0.85, 0.0, 0.85);
        inked = mix(inked, inked * nightWash + vec3(0.03, 0.05, 0.09), uNightMix * (1.0 - keepWarm));
      }

      // Lift deep blacks slightly and keep creamy highlights (06_LOOK_AND_COLOUR)
      inked = max(inked, vec3(0.045, 0.042, 0.062));
      if (uGlitch > 0.01 && luma > 0.1) {
        inked.r = mix(inked.r, texture2D(tDiffuse, uv + vec2(0.008 * uGlitch, 0.0)).r, 0.35);
      }

      gl_FragColor = vec4(pow(clamp(inked, 0.0, 1.0), vec3(2.2)), base.a);
    }
  `,
};

export type ExplainerPostPipeline = {
  composer: EffectComposer;
  render: (timeOfDay: ExplainerTimeOfDay, nightBlend: number, glitchAmt: number, absSec: number) => void;
  dispose: () => void;
};

/** Builds the deterministic 3-pass pipeline: Main Cel Render -> Normal+ID+Depth Pass -> Ink+Grade+Output. */
export function createExplainerPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): ExplainerPostPipeline {
  // Supersample normal+ID+depth buffer at 2.0x with NearestFilter so IDs never bleed and 2x2 sub-pixel resolve stays crisp
  const ss = 2.0;
  const rtW = Math.round(width * ss);
  const rtH = Math.round(height * ss);

  const depthTexture = new THREE.DepthTexture(rtW, rtH, THREE.UnsignedIntType);
  depthTexture.minFilter = THREE.NearestFilter;
  depthTexture.magFilter = THREE.NearestFilter;
  depthTexture.generateMipmaps = false;

  const normIdRT = new THREE.WebGLRenderTarget(rtW, rtH, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
    depthTexture,
  });

  const normalIdMat = new THREE.ShaderMaterial({
    vertexShader: NORMAL_ID_VERT,
    fragmentShader: NORMAL_ID_FRAG,
    side: THREE.DoubleSide,
    uniforms: {
      uObjId: { value: 0.01 },
      uAlphaMap: { value: null },
      uHasAlpha: { value: 0.0 },
    },
  });

  normalIdMat.onBeforeRender = (_r, _s, _c, _g, object) => {
    const idNum = typeof object.userData.inkId === "number" ? object.userData.inkId : object.id;
    // Exact power-of-two denominator (512) avoids float16 quantization drift between adjacent IDs
    const packed = ((idNum % 509) + 2) / 512.0;
    normalIdMat.uniforms.uObjId.value = packed;
    const mat = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    const first = Array.isArray(mat) ? mat[0] : mat;
    const map = first && (first as THREE.MeshBasicMaterial).alphaTest > 0 ? (first as THREE.MeshBasicMaterial).map : null;
    normalIdMat.uniforms.uAlphaMap.value = map;
    normalIdMat.uniforms.uHasAlpha.value = map ? 1.0 : 0.0;
    normalIdMat.uniformsNeedUpdate = true;
  };

  const composer = new EffectComposer(renderer);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  const inkPass = new ShaderPass(INK_GRADE_SHADER);
  inkPass.uniforms.tNormId.value = normIdRT.texture;
  inkPass.uniforms.tDepth.value = normIdRT.depthTexture;
  inkPass.uniforms.uTexel.value.set(1 / width, 1 / height);
  inkPass.uniforms.uInkWidth.value = Math.max(1.7, (width / 1080) * 2.2);

  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(inkPass);
  composer.addPass(outputPass);

  const savedClear = new THREE.Color();

  return {
    composer,
    render: (timeOfDay, nightBlend, glitchAmt, absSec) => {
      // Ensure camera sees NOINK objects during the color render pass
      camera.layers.enable(EXPLAINER_NOINK_LAYER);

      // 1) Hidden Normal + Object-ID + Depth pass (excluding NOINK layer)
      const prevBg = scene.background;
      const prevOverride = scene.overrideMaterial;
      const prevMask = camera.layers.mask;
      const prevShadowAuto = renderer.shadowMap.autoUpdate;
      renderer.getClearColor(savedClear);
      const savedAlpha = renderer.getClearAlpha();

      camera.layers.disable(EXPLAINER_NOINK_LAYER);
      scene.background = null;
      scene.overrideMaterial = normalIdMat;
      renderer.shadowMap.autoUpdate = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(normIdRT);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      // Restore scene state
      renderer.setRenderTarget(null);
      camera.layers.mask = prevMask;
      scene.overrideMaterial = prevOverride;
      scene.background = prevBg;
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.setClearColor(savedClear, savedAlpha);

      // 2) Update ink & grade uniforms and execute main composer
      inkPass.uniforms.uNear.value = camera.near;
      inkPass.uniforms.uFar.value = camera.far;
      inkPass.uniforms.uNightMix.value = timeOfDay === "night" ? Math.max(0.85, nightBlend) : nightBlend;
      inkPass.uniforms.uDuskMix.value = timeOfDay === "dusk" ? 0.8 : 0.0;
      inkPass.uniforms.uGlitch.value = glitchAmt;
      inkPass.uniforms.uTime.value = absSec;

      composer.render();
    },
    dispose: () => {
      normIdRT.depthTexture?.dispose();
      normIdRT.dispose();
      normalIdMat.dispose();
      composer.dispose();
    },
  };
}

// Three-point stylized lighting presets, practical glows, starfields, and volumetric shafts.
import * as THREE from "three";
import { buildGodRayMesh } from "./fx";
import { hashStr, LIGHTING_PRESETS, LightingPresetId, LightingPresetSpec, mulberry32 } from "./tokens";

export type ActiveLightingInfo = {
  spec: LightingPresetSpec;
  keyPos: THREE.Vector3;
  ambientTint: string;
  ambientStrength: number;
  rimColor?: string;
};

/** Applies one of the 9 named lighting presets (plus optional within-shot lightingCue) to `scene`. */
export function applyLightingPreset(
  scene: THREE.Scene,
  presetId: LightingPresetId,
  shotLocalTime: number,
  lightingCue?: { at: number; color: string; intensity?: number },
  enableGodRays = false
): ActiveLightingInfo {
  const spec = LIGHTING_PRESETS[presetId];
  scene.background = new THREE.Color(spec.bg);
  scene.fog = spec.fogColor ? new THREE.FogExp2(spec.fogColor, spec.fogDensity ?? 0.02) : null;

  // Hemisphere fill
  const hemi = new THREE.HemisphereLight(spec.hemiSky, spec.hemiGround, spec.hemiIntensity);
  scene.add(hemi);

  // Key directional light with 2048 PCFSoftShadowMap
  const key = new THREE.DirectionalLight(spec.keyColor, spec.keyIntensity);
  key.position.set(spec.keyPos[0], spec.keyPos[1], spec.keyPos[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5.5;
  key.shadow.camera.right = 5.5;
  key.shadow.camera.top = 5.5;
  key.shadow.camera.bottom = -5.5;
  key.shadow.bias = -0.0005;
  scene.add(key);

  // Subtle opposite rim fill
  const backFill = new THREE.DirectionalLight(spec.hemiSky, spec.hemiIntensity * 0.35);
  backFill.position.set(-spec.keyPos[0] * 0.6, 2.4, -4.0);
  scene.add(backFill);

  // Volumetric god ray shaft (opt-in per shot so windowless interiors stay clean)
  if (enableGodRays && spec.godRays) {
    const gr = spec.godRays;
    scene.add(buildGodRayMesh(gr.pos, gr.dir, gr.color, gr.opacity, gr.radius, gr.length));
  }

  let rimColor = spec.practical?.rimColor;

  // Practical point light (e.g. glowing floor hole or desk lamp)
  if (spec.practical) {
    const p = spec.practical;
    const pl = new THREE.PointLight(p.color, p.intensity, p.distance, 1.5);
    pl.position.set(p.pos[0], p.pos[1], p.pos[2]);
    scene.add(pl);
  }

  // Theatrical spotlight cone (e.g. canteen-spotlight)
  if (spec.spotlight) {
    const sp = spec.spotlight;
    const spot = new THREE.SpotLight(sp.color, sp.intensity, 14, sp.angle, 0.35, 1.4);
    spot.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    spot.target.position.set(sp.target[0], sp.target[1], sp.target[2]);
    spot.castShadow = true;
    scene.add(spot, spot.target);

    if (sp.coneOpacity) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(Math.tan(sp.angle) * 4.2, 4.4, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: sp.color,
          transparent: true,
          opacity: sp.coneOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      cone.position.set(sp.pos[0], sp.pos[1] - 2.2, sp.pos[2]);
      scene.add(cone);
    }
  }

  // Space starfield + sun glint for space-sun
  if (presetId === "space-sun") {
    const rng = mulberry32(hashStr("space-stars"));
    const count = 320;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const r = 18 + rng() * 6;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: "#ffffff", size: 0.14, transparent: true, opacity: 0.9 })));

    // Sun flare orb
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshBasicMaterial({ color: "#fff8db" }));
    sun.position.set(5.5, 3.8, -8);
    scene.add(sun);
  }

  // Dynamic lighting cue within a shot (e.g. door opens / alarm flashes / hole glows)
  let ambientTint = spec.ambientTint;
  if (lightingCue && shotLocalTime >= lightingCue.at) {
    const cueLight = new THREE.PointLight(lightingCue.color, lightingCue.intensity ?? 12, 8, 1.4);
    cueLight.position.set(0, 2.0, 1.2);
    scene.add(cueLight);
    const mix = new THREE.Color(ambientTint).lerp(new THREE.Color(lightingCue.color), 0.35);
    ambientTint = `#${mix.getHexString()}`;
    rimColor = lightingCue.color;
  }

  return {
    spec,
    keyPos: new THREE.Vector3(spec.keyPos[0], spec.keyPos[1], spec.keyPos[2]),
    ambientTint,
    ambientStrength: spec.ambientStrength,
    rimColor,
  };
}

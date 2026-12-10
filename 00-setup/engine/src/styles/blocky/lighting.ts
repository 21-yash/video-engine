// 5 lighting presets (DAY, GOLDEN, NIGHT, TUNNEL, CLINIC) + sky gradient domes for blocky-story-studio.
import * as THREE from "three";
import { BLOCKY_T, BlockyLightPreset } from "./tokens";

const skyTexCache = new Map<string, THREE.CanvasTexture>();

function getSkyGradientTexture(topHex: string, midHex: string, botHex: string): THREE.CanvasTexture {
  const key = `sky-${topHex}-${midHex}-${botHex}`;
  const hit = skyTexCache.get(key);
  if (hit) return hit;

  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(0.65, botHex);
  grad.addColorStop(1.0, botHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  skyTexCache.set(key, tex);
  return tex;
}

export type BlockyLightMeta = {
  bloomStrength: number;
  bloomThreshold: number;
  defaultGrade: number;
};

/** Applies one of the 5 measured lighting presets + sky gradient dome to the Three.js scene. */
export function applyBlockyLighting(scene: THREE.Scene, preset: BlockyLightPreset): BlockyLightMeta {
  scene.fog = null;

  if (preset === "DAY") {
    scene.background = new THREE.Color(BLOCKY_T.color.skyHorizon);
    scene.fog = new THREE.FogExp2(BLOCKY_T.color.skyHorizon, 0.0065);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(85, 20, 14),
      new THREE.MeshBasicMaterial({
        map: getSkyGradientTexture(BLOCKY_T.color.skyTop, "#6BA0BE", BLOCKY_T.color.skyHorizon),
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    scene.add(dome);

    const key = new THREE.DirectionalLight("#FFF4E5", 2.2);
    key.position.set(-14, 22, 16);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0005;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 70;
    key.shadow.camera.left = -24;
    key.shadow.camera.right = 24;
    key.shadow.camera.top = 24;
    key.shadow.camera.bottom = -24;
    scene.add(key);

    const hemi = new THREE.HemisphereLight("#BFD9EA", "#5E7A4C", 0.9);
    scene.add(hemi);

    return { bloomStrength: 0.25, bloomThreshold: 0.9, defaultGrade: BLOCKY_T.grade.standard };
  }

  if (preset === "GOLDEN") {
    scene.background = new THREE.Color("#E8BA94");
    scene.fog = new THREE.FogExp2("#E8BA94", 0.0075);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(85, 20, 14),
      new THREE.MeshBasicMaterial({
        map: getSkyGradientTexture("#5E929C", "#B9A996", "#F0BE93"),
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    scene.add(dome);

    const rimKey = new THREE.DirectionalLight("#FFB36B", 2.1);
    rimKey.position.set(16, 6.5, -18);
    rimKey.castShadow = true;
    rimKey.shadow.mapSize.set(2048, 2048);
    rimKey.shadow.radius = 4;
    rimKey.shadow.bias = -0.0005;
    rimKey.shadow.camera.left = -20;
    rimKey.shadow.camera.right = 20;
    rimKey.shadow.camera.top = 20;
    rimKey.shadow.camera.bottom = -20;
    scene.add(rimKey);

    const bounce = new THREE.DirectionalLight("#FFE6CE", 0.85);
    bounce.position.set(-8, 10, 14);
    scene.add(bounce);

    const hemi = new THREE.HemisphereLight("#F3C299", "#5C7568", 0.78);
    scene.add(hemi);

    return { bloomStrength: 0.28, bloomThreshold: 0.88, defaultGrade: BLOCKY_T.grade.standard };
  }

  if (preset === "NIGHT") {
    scene.background = new THREE.Color("#070B16");
    scene.fog = new THREE.FogExp2("#0A1328", 0.009);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(85, 20, 14),
      new THREE.MeshBasicMaterial({
        map: getSkyGradientTexture("#04070E", "#091022", "#101B34"),
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    scene.add(dome);

    const key = new THREE.DirectionalLight("#9FB8FF", 1.65);
    key.position.set(-10, 16, 14);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0005;
    key.shadow.camera.left = -20;
    key.shadow.camera.right = 20;
    key.shadow.camera.top = 20;
    key.shadow.camera.bottom = -20;
    scene.add(key);

    const hemi = new THREE.HemisphereLight("#283B6B", "#101D18", 0.55);
    scene.add(hemi);

    const signLamp = new THREE.PointLight("#FFCF78", 16, 26, 1.3);
    signLamp.position.set(0, 6.2, -14.5);
    scene.add(signLamp);

    return { bloomStrength: 0.28, bloomThreshold: 0.86, defaultGrade: 0.88 };
  }

  if (preset === "TUNNEL") {
    scene.background = new THREE.Color(BLOCKY_T.color.tunnelDeep);
    scene.fog = new THREE.FogExp2("#380010", 0.026);

    const headlight = new THREE.DirectionalLight("#FFFFFF", 1.8);
    headlight.position.set(2, 6, 10);
    scene.add(headlight);

    for (const pz of [2, -10, -22, -34]) {
      const pt = new THREE.PointLight("#FF4B77", 28, 22, 1.3);
      pt.position.set(0, 3.2, pz);
      scene.add(pt);
    }

    const hemi = new THREE.HemisphereLight("#9E2447", "#2A040F", 0.72);
    scene.add(hemi);

    return { bloomStrength: 0.4, bloomThreshold: 0.85, defaultGrade: 0.9 };
  }

  // CLINIC (high-key cool grey-blue hospital room)
  scene.background = new THREE.Color("#C7D2D8");
  const topArea = new THREE.DirectionalLight("#F5FAFF", 1.55);
  topArea.position.set(4, 18, 12);
  topArea.castShadow = true;
  topArea.shadow.mapSize.set(2048, 2048);
  topArea.shadow.radius = 5;
  topArea.shadow.bias = -0.0005;
  topArea.shadow.camera.left = -18;
  topArea.shadow.camera.right = 18;
  topArea.shadow.camera.top = 18;
  topArea.shadow.camera.bottom = -18;
  scene.add(topArea);

  const hemi = new THREE.HemisphereLight("#EDF3F7", "#8B9DA6", 1.15);
  scene.add(hemi);

  return { bloomStrength: 0.18, bloomThreshold: 0.92, defaultGrade: BLOCKY_T.grade.highKey };
}

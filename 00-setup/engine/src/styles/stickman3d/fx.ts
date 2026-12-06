// Deterministic, seeded procedural 3D FX library (zero Math.random()).
import * as THREE from "three";
import { addHeroOutline, makePaintedMaterial, roundedBox } from "./painted";
import { FxInShot, hashStr, mulberry32, T } from "./tokens";

/** Builds a soft volumetric god-ray cone shaft using a Fresnel + vertical fade ShaderMaterial (zero hard edges). */
export function buildGodRayMesh(
  pos: [number, number, number],
  dir: [number, number, number],
  color: string,
  opacity: number,
  radius: number,
  length: number
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius * 0.45, radius * 1.45, length, 32, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float facing = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float edgeFade = pow(facing, 2.4);
        float topFade = smoothstep(1.0, 0.85, vUv.y);
        float botFade = smoothstep(0.0, 0.35, vUv.y);
        float alpha = uOpacity * edgeFade * topFade * botFade;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  const dirVec = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirVec);
  mesh.position.set(pos[0], pos[1], pos[2]).addScaledVector(dirVec, length * 0.5);
  return mesh;
}

/** Builds deterministic procedural FX group for a given shotLocalTime & frameIndex. */
export function buildFxGroup(fx: FxInShot, shotLocalTime: number, frameIndex: number, shotId: string): THREE.Group {
  const g = new THREE.Group();
  const origin = fx.pos ?? [0, 1.2, 0];
  const at = fx.at ?? 0;
  const elapsed = Math.max(0, shotLocalTime - at);
  const seed = hashStr(`${shotId}|${fx.type}|${fx.count ?? 40}`);
  const rng = mulberry32(seed);
  const count = fx.count ?? 45;

  if (fx.type === "dust") {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const bx = (rng() - 0.5) * 4.5 + origin[0];
      const by = rng() * 3.4 + 0.2;
      const bz = (rng() - 0.5) * 3.5 + origin[2];
      const ph = rng() * Math.PI * 2;
      positions[i * 3] = bx + Math.sin(shotLocalTime * 0.7 + ph) * 0.14;
      positions[i * 3 + 1] = by + Math.cos(shotLocalTime * 0.55 + ph) * 0.12;
      positions[i * 3 + 2] = bz;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: fx.color ?? "#fff4d8",
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    g.add(new THREE.Points(geo, mat));
  } else if (fx.type === "sparkles") {
    const starMat = new THREE.MeshBasicMaterial({ color: fx.color ?? "#fff8d6", transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    const diamondSh = new THREE.Shape();
    diamondSh.moveTo(0, 1);
    diamondSh.quadraticCurveTo(0.14, 0.14, 1, 0);
    diamondSh.quadraticCurveTo(0.14, -0.14, 0, -1);
    diamondSh.quadraticCurveTo(-0.14, -0.14, -1, 0);
    diamondSh.quadraticCurveTo(-0.14, 0.14, 0, 1);
    const diamondGeo = new THREE.ShapeGeometry(diamondSh);
    for (let i = 0; i < Math.min(20, count); i++) {
      const sx = origin[0] + (rng() - 0.5) * 3.2;
      const sy = origin[1] + (rng() - 0.5) * 1.9;
      const sz = origin[2] + (rng() - 0.5) * 1.2;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(shotLocalTime * 3.2 + i * 1.7));
      const s = (0.045 + rng() * 0.035) * tw;
      const star = new THREE.Mesh(diamondGeo, starMat);
      star.scale.setScalar(s);
      star.position.set(sx, sy, sz);
      g.add(star);
    }
  } else if (fx.type === "debris") {
    if (shotLocalTime < at) return g;
    const rockMat = makePaintedMaterial({ color: "#8f969e", seed: "debris", roughness: 0.85 });
    for (let i = 0; i < Math.min(18, count); i++) {
      const ang = rng() * Math.PI * 2;
      const spd = 0.6 + rng() * 1.6;
      const vy0 = 1.6 + rng() * 2.2;
      const t = Math.min(1.4, elapsed);
      const x = origin[0] + Math.cos(ang) * spd * t;
      const z = origin[2] + Math.sin(ang) * spd * t;
      const y = Math.max(0.06, origin[1] + vy0 * t - 4.8 * t * t);
      const sz = 0.05 + rng() * 0.06;
      const rock = new THREE.Mesh(roundedBox(sz, sz * 0.85, sz * 0.9, sz * 0.25, 1), rockMat);
      rock.position.set(x, y, z);
      rock.rotation.set(t * 4 + i, t * 3, i);
      rock.name = `deb-${i}`;
      addHeroOutline(rock, 1.08, 0.8, frameIndex);
      g.add(rock);
    }
  } else if (fx.type === "cracks") {
    const progress = THREE.MathUtils.clamp((shotLocalTime - at) / 0.35, 0, 1);
    if (progress <= 0) return g;
    const crackMat = new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
      const len = (0.55 + rng() * 0.65) * progress;
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.032), crackMat);
      bar.rotation.x = -Math.PI / 2;
      bar.rotation.z = a;
      bar.position.set(origin[0] + Math.cos(a) * len * 0.5, 0.015, origin[2] + Math.sin(a) * len * 0.5);
      g.add(bar);
    }
  } else if (fx.type === "money") {
    const billMat = new THREE.MeshStandardMaterial({ color: "#5cb860", roughness: 0.65, side: THREE.DoubleSide });
    for (let i = 0; i < Math.min(20, count); i++) {
      const x = origin[0] + (rng() - 0.5) * 1.8 + Math.sin(shotLocalTime * 2.5 + i) * 0.22;
      const y = Math.max(0.05, origin[1] + 1.4 - ((elapsed * (0.6 + rng() * 0.4) + rng()) % 1.6));
      const z = origin[2] + (rng() - 0.5) * 1.4;
      const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), billMat);
      bill.position.set(x, y, z);
      bill.rotation.set(Math.sin(shotLocalTime * 4 + i) * 0.7, shotLocalTime * 2 + i, Math.cos(shotLocalTime * 3 + i) * 0.5);
      g.add(bill);
    }
  } else if (fx.type === "smoke") {
    if (shotLocalTime < at) return g;
    const smokeMat = new THREE.MeshStandardMaterial({ color: "#e8ecef", roughness: 0.95, transparent: true, opacity: Math.max(0, 0.78 - elapsed * 0.35) });
    for (let i = 0; i < Math.min(12, count); i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.09 + rng() * 0.08, 10, 8), smokeMat);
      puff.position.set(
        origin[0] + (rng() - 0.5) * 0.8,
        origin[1] + elapsed * (0.4 + rng() * 0.5) + rng() * 0.25,
        origin[2] + (rng() - 0.5) * 0.6
      );
      g.add(puff);
    }
  } else if (fx.type === "leaves") {
    for (let i = 0; i < Math.min(22, count); i++) {
      const col = i % 3 === 0 ? "#e07a2f" : i % 3 === 1 ? "#eab308" : "#65a30d";
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.055), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
      const bx = origin[0] + (rng() - 0.5) * 4.5 + Math.sin(shotLocalTime * 1.8 + i) * 0.3;
      const by = 3.6 - ((shotLocalTime * (0.45 + rng() * 0.3) + rng() * 3.6) % 3.55);
      const bz = origin[2] + (rng() - 0.5) * 3.0;
      leaf.position.set(bx, Math.max(0.03, by), bz);
      leaf.rotation.set(shotLocalTime * 2 + i, shotLocalTime * 1.5, i);
      g.add(leaf);
    }
  } else if (fx.type === "ice") {
    const iceMat = new THREE.MeshStandardMaterial({ color: "#b8f2ff", emissive: "#70d6ff", emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.1 });
    for (let i = 0; i < Math.min(28, count); i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.045 + rng() * 0.045, 0), iceMat);
      shard.position.set(
        origin[0] + (rng() - 0.5) * 3.2,
        origin[1] + (rng() - 0.5) * 2.2,
        origin[2] + (rng() - 0.5) * 2.0
      );
      shard.rotation.set(shotLocalTime + i, shotLocalTime * 0.8 + i, 0);
      g.add(shard);
    }
  } else if (fx.type === "impact-lines") {
    if (shotLocalTime < at || shotLocalTime > at + 0.35) return g;
    const mat = new THREE.MeshBasicMaterial({ color: fx.color ?? T.color.ink, side: THREE.DoubleSide });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.026), mat);
      line.position.set(origin[0] + Math.cos(a) * 0.42, origin[1] + Math.sin(a) * 0.42, origin[2]);
      line.rotation.z = a;
      g.add(line);
    }
  } else if (fx.type === "alarm-sweep") {
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 3.6, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: "#ff4d6d", transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.position.set(origin[0], 3.3, origin[2]);
    beam.rotation.z = Math.sin(shotLocalTime * 4.5) * 0.55;
    g.add(beam);
  }

  return g;
}

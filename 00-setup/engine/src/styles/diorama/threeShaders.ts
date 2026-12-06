import * as THREE from "three";

let _toonGrad: THREE.DataTexture | null = null;
export function getToonGradient(): THREE.DataTexture {
  if (_toonGrad) return _toonGrad;
  // Lifted, cool-tinted 4-band cel ramp for high-key comic shading without muddy shadows
  const data = new Uint8Array([
    158, 164, 188, 255,
    202, 204, 216, 255,
    238, 238, 242, 255,
    255, 255, 255, 255,
  ]);
  _toonGrad = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  _toonGrad.minFilter = THREE.LinearFilter;
  _toonGrad.magFilter = THREE.LinearFilter;
  _toonGrad.needsUpdate = true;
  return _toonGrad;
}

export function toonMat(
  color: THREE.ColorRepresentation,
  opts?: { map?: THREE.Texture; emissive?: THREE.ColorRepresentation; emissiveIntensity?: number; transparent?: boolean; opacity?: number; side?: THREE.Side; alphaTest?: number }
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    map: opts?.map ?? null,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    side: opts?.side ?? THREE.FrontSide,
    alphaTest: opts?.alphaTest ?? 0,
  });
}

const _outlineMat = new THREE.MeshBasicMaterial({ color: 0x0f1218, side: THREE.BackSide });
const _edgeMat = new THREE.LineBasicMaterial({ color: 0x0f1218 });

/**
 * Builds an unbroken inverted-hull outline geometry by extruding welded vertex positions
 * along angle-weighted smooth normals. Prevents split box corners, partial cylinder sides,
 * and shifted torus handles across any BufferGeometry.
 */
export function buildWeldedOutlineGeometry(
  srcGeo: THREE.BufferGeometry,
  pad = 0.016,
  invScale: [number, number, number] = [1, 1, 1]
): THREE.BufferGeometry {
  const geo = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const count = pos.count;

  const map = new Map<string, { sum: THREE.Vector3; minDot: number; vertIndices: number[]; triNormals: THREE.Vector3[] }>();
  const keyOf = (x: number, y: number, z: number) => `${Math.round(x * 1e4)}_${Math.round(y * 1e4)}_${Math.round(z * 1e4)}`;

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const bc = new THREE.Vector3();
  const faceN = new THREE.Vector3();

  for (let i = 0; i + 2 < count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    faceN.crossVectors(ab, ac);
    if (faceN.lengthSq() < 1e-12) continue;
    faceN.normalize();

    const lenAB = ab.length() || 1e-6;
    const lenAC = ac.length() || 1e-6;
    bc.subVectors(c, b);
    const lenBC = bc.length() || 1e-6;

    const angA = Math.acos(Math.max(-1, Math.min(1, ab.dot(ac) / (lenAB * lenAC))));
    const angB = Math.acos(Math.max(-1, Math.min(1, (-ab.dot(bc)) / (lenAB * lenBC))));
    const angC = Math.max(0.01, Math.PI - angA - angB);

    const triVerts: [number, THREE.Vector3, number][] = [
      [i, a, angA],
      [i + 1, b, angB],
      [i + 2, c, angC],
    ];
    for (const [vi, vp, ang] of triVerts) {
      const k = keyOf(vp.x, vp.y, vp.z);
      let entry = map.get(k);
      if (!entry) {
        entry = { sum: new THREE.Vector3(), minDot: 1, vertIndices: [], triNormals: [] };
        map.set(k, entry);
      }
      entry.sum.addScaledVector(faceN, ang);
      entry.vertIndices.push(vi);
      entry.triNormals.push(faceN.clone());
    }
  }

  for (const entry of map.values()) {
    const dir = entry.sum.lengthSq() > 1e-12 ? entry.sum.normalize() : new THREE.Vector3(0, 1, 0);
    let minDot = 1.0;
    for (const fn of entry.triNormals) {
      minDot = Math.min(minDot, dir.dot(fn));
    }
    const miter = 1.0 / Math.max(0.58, minDot);
    const dist = pad * Math.min(1.65, miter);
    const ox = dir.x * dist * invScale[0];
    const oy = dir.y * dist * invScale[1];
    const oz = dir.z * dist * invScale[2];
    for (const vi of entry.vertIndices) {
      pos.setXYZ(vi, pos.getX(vi) + ox, pos.getY(vi) + oy, pos.getZ(vi) + oz);
    }
  }

  pos.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Uniform welded-normal inverted-hull ink outline on curved/thin/multi-part meshes (cylinders, tori, spheres, capsules). */
export function addInkOutline(mesh: THREE.Mesh, thickness = 1.055): THREE.Mesh {
  // Convert legacy scale multiplier (e.g. 1.06..1.18) or direct world pad (< 0.25) into consistent world-space pad
  let pad = thickness < 0.25 ? thickness : 0.016;
  if (thickness >= 1.0) {
    mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    if (bb) {
      const size = new THREE.Vector3();
      bb.getSize(size);
      const minDim = Math.max(0.04, Math.min(size.x, size.y, size.z));
      pad = Math.max(0.010, Math.min(0.024, minDim * (thickness - 1.0) * 0.55));
    }
  }
  const sx = Math.max(0.1, Math.abs(mesh.scale.x || 1));
  const sy = Math.max(0.1, Math.abs(mesh.scale.y || 1));
  const sz = Math.max(0.1, Math.abs(mesh.scale.z || 1));
  const outGeo = buildWeldedOutlineGeometry(mesh.geometry, pad, [1 / sx, 1 / sy, 1 / sz]);
  const out = new THREE.Mesh(outGeo, _outlineMat);
  out.castShadow = false;
  out.receiveShadow = false;
  out.userData.isInkOutline = true;
  mesh.add(out);
  return out;
}

/** Crisp architectural edge lines on boxy furniture, doors, rooms, and buildings. */
export function addInkEdges(mesh: THREE.Mesh, thresholdAngle = 24): THREE.LineSegments {
  const geo = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lines = new THREE.LineSegments(geo, _edgeMat);
  mesh.add(lines);
  return lines;
}

/** Uniform world-space welded inverted-hull ink outline for BoxGeometry / RoundedBoxGeometry props. */
export function addBoxInkOutline(mesh: THREE.Mesh, pad = 0.022): THREE.Mesh {
  const sx = Math.max(0.1, Math.abs(mesh.scale.x || 1));
  const sy = Math.max(0.1, Math.abs(mesh.scale.y || 1));
  const sz = Math.max(0.1, Math.abs(mesh.scale.z || 1));
  const outGeo = buildWeldedOutlineGeometry(mesh.geometry, pad, [1 / sx, 1 / sy, 1 / sz]);
  const out = new THREE.Mesh(outGeo, _outlineMat);
  out.castShadow = false;
  out.receiveShadow = false;
  out.userData.isInkOutline = true;
  mesh.add(out);
  return out;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.needsUpdate = true;
  return t;
}

export function texCeilingGrid(bg = "#dde5ee", line = "rgba(40,58,86,0.28)", rx = 4, ry = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();
  return toTex(c, rx, ry);
}

export function texBrickWall(top = "#82be7c", bot = "#60995d", line = "rgba(22,48,26,0.34)", rx = 4, ry = 3): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  const rows = 8;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = (r % 2) * 64;
    for (let x = offset; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rh);
      ctx.stroke();
    }
  }
  return toTex(c, rx, ry);
}

export function texWoodPanel(base = "#b26a3c", dark = "#874a24", rx = 3, ry = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, base);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Warm vertical tongue-and-groove planks with quiet wood grain
  const plankW = 64;
  for (let x = 0; x < 512; x += plankW) {
    if ((x / plankW) % 2 === 1) {
      ctx.fillStyle = "rgba(255,215,170,0.045)";
      ctx.fillRect(x, 0, plankW, 512);
    }
    ctx.strokeStyle = "rgba(42,16,6,0.38)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,220,175,0.10)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, 0);
    ctx.lineTo(x + 3, 512);
    ctx.stroke();
    // Subtle vertical wood grain streaks
    ctx.fillStyle = "rgba(65,24,8,0.08)";
    ctx.fillRect(x + 18, 0, 4, 512);
    ctx.fillRect(x + 42, 0, 3, 512);
  }
  return toTex(c, rx, ry);
}

export function texFloorTiles(c1 = "#667e98", c2 = "#546b84", line = "rgba(18,28,42,0.35)", rx = 6, ry = 6): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = c2;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();
  return toTex(c, rx, ry);
}

export function texHazardRing(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#181d26";
  ctx.fillRect(0, 0, 512, 512);
  ctx.save();
  ctx.translate(256, 256);
  const segs = 28;
  for (let i = 0; i < segs; i++) {
    ctx.rotate((Math.PI * 2) / segs);
    ctx.fillStyle = i % 2 === 0 ? "#eab308" : "#181d26";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 252, -0.14, 0.14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#141922";
  ctx.beginPath();
  ctx.arc(0, 0, 178, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b0e14";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 246, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return toTex(c);
}

export function texSignPlaque(main: string, sub: string, bg = "#f59e0b", fg = "#b91c1c"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = "#11141a";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 178);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fs = 84;
  ctx.font = `900 ${fs}px 'Segoe UI', Arial, sans-serif`;
  const w = ctx.measureText(main).width;
  if (w > 440) {
    fs = Math.max(36, Math.floor(fs * (440 / w)));
    ctx.font = `900 ${fs}px 'Segoe UI', Arial, sans-serif`;
  }
  ctx.fillText(main, 256, sub ? 78 : 96);
  if (sub) {
    ctx.font = "800 32px 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = "#450a0a";
    ctx.fillText(sub, 256, 146);
  }
  return toTex(c);
}

export function texDoorSign(line1 = "CAREER", line2 = "DEVELOPMENT", line3 = "ROOM"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(16, 16, 480, 288);
  ctx.strokeStyle = "#11141a";
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 480, 288);
  // Masking tape strips at corners
  ctx.fillStyle = "#f2df9f";
  ctx.save(); ctx.translate(30, 34); ctx.rotate(-0.5); ctx.fillRect(-32, -12, 64, 24); ctx.restore();
  ctx.save(); ctx.translate(482, 34); ctx.rotate(0.5); ctx.fillRect(-32, -12, 64, 24); ctx.restore();
  ctx.fillStyle = "#1d4ed8";
  ctx.textAlign = "center";
  ctx.font = "900 48px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(line1, 256, 102);
  ctx.fillText(line2, 256, 162);
  ctx.fillStyle = "#dc2626";
  ctx.font = "900 62px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(line3, 256, 242);
  return toTex(c);
}

export function texClockFace(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  ctx.strokeStyle = "#11141a";
  for (let i = 0; i < 60; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 30);
    ctx.lineWidth = i % 5 === 0 ? 9 : 3;
    ctx.beginPath();
    ctx.moveTo(0, -222);
    ctx.lineTo(0, i % 5 === 0 ? -185 : -204);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = "#11141a";
  ctx.font = "800 40px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let n = 1; n <= 12; n++) {
    const a = (n * Math.PI) / 6;
    ctx.fillText(String(n), Math.sin(a) * 145, -Math.cos(a) * 145);
  }
  return toTex(c);
}

export function texEmptyDeskTop(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#eab308";
  ctx.lineWidth = 10;
  ctx.strokeRect(110, 44, 240, 105);
  ctx.strokeRect(130, 168, 200, 42);
  // Sticky note
  ctx.fillStyle = "#fde047";
  ctx.fillRect(36, 90, 54, 48);
  ctx.strokeStyle = "#11141a";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 90, 54, 48);
  return toTex(c);
}

export function texPhoneDeposit(amount = "+$4,850"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(360, 640);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 360, 640);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(24, 150, 312, 220);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 150, 312, 220);
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "center";
  ctx.font = "800 24px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("9:41", 180, 52);
  ctx.fillText("PAYROLL DEPOSIT", 180, 210);
  ctx.fillStyle = "#10b981";
  ctx.font = "900 62px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(amount, 180, 286);
  ctx.fillStyle = "#475569";
  ctx.font = "700 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Direct Deposit", 180, 340);
  return toTex(c);
}

export function texCalligraphy(char = "誠"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(320, 480);
  ctx.fillStyle = "#f9eed7";
  ctx.fillRect(0, 0, 320, 480);
  // Subtle mat border + warm wooden frame
  ctx.strokeStyle = "#e6cfa3";
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, 286, 446);
  ctx.strokeStyle = "#7c4a21";
  ctx.lineWidth = 20;
  ctx.strokeRect(10, 10, 300, 460);
  ctx.strokeStyle = "#181412";
  ctx.lineWidth = 4;
  ctx.strokeRect(21, 21, 278, 438);
  ctx.fillStyle = "#181412";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 185px serif";
  ctx.fillText(char, 160, 244);
  return toTex(c);
}

export function texVolumetricBeam(color = "#ffd65c"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.0, "rgba(255,220,105,0.62)");
  g.addColorStop(0.55, "rgba(255,215,90,0.28)");
  g.addColorStop(1.0, "rgba(255,215,90,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Soft vertical edge feather
  const v = ctx.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(0.18, "rgba(255,255,255,1)");
  v.addColorStop(0.82, "rgba(255,255,255,1)");
  v.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 256, 256);
  void color;
  return toTex(c);
}

export function texTwilightSky(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, "#08143b");
  g.addColorStop(0.55, "#2b3778");
  g.addColorStop(0.85, "#df6a6a");
  g.addColorStop(1.0, "#f59e0b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return toTex(c);
}

export type FaceOpts = {
  skin: string;
  hairColor: string;
  hairStyle: "parted" | "slick" | "bob" | "spiky";
  mood: "neutral" | "fakeSmile" | "smug" | "smugGrin" | "shocked" | "stressed" | "chill" | "deadpan" | "evilGrin" | "sad";
  talkOpen?: number; // 0..1 lip-sync mouth opening while speaking (ONLY when character speaks!)
  sunglasses?: boolean;
  sunglassesStyle?: "dark" | "sunset";
  blush?: boolean;
  sweat?: boolean;
  blink?: boolean;
  lookX?: number;
  lookY?: number;
  browLift?: number; // 0..1 expressive eyebrow raise
};

/** Draws crisp unstretched comic face decal onto a 512x512 circular alpha canvas for 3D heads. */
export function drawCharacterFace(ctx: CanvasRenderingContext2D, opts: FaceOpts) {
  const W = 512;
  const cx = 256;
  ctx.clearRect(0, 0, W, W);

  // Clip strictly inside circular face disc so decal sits seamlessly on 3D head sphere
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cx, 246, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = opts.skin;
  ctx.fillRect(0, 0, W, W);

  // Subtle cool-tinted cel shadow crescent
  ctx.fillStyle = "rgba(85, 102, 145, 0.13)";
  ctx.fillRect(W * 0.68, 0, W * 0.32, W);

  // Hair cap across upper head with crisp ink contour & highlight
  ctx.fillStyle = opts.hairColor;
  if (opts.hairStyle === "parted") {
    ctx.beginPath();
    ctx.moveTo(0, 152);
    ctx.quadraticCurveTo(210, 82, 512, 162);
    ctx.lineTo(512, 0);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(145, 102);
    ctx.quadraticCurveTo(256, 72, 366, 112);
    ctx.stroke();
  } else if (opts.hairStyle === "slick") {
    ctx.beginPath();
    ctx.moveTo(0, 142);
    ctx.quadraticCurveTo(165, 116, 232, 92);
    ctx.quadraticCurveTo(360, 102, 512, 142);
    ctx.lineTo(512, 0);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 7;
    ctx.stroke();
    // Glossy side-part highlight
    ctx.strokeStyle = "rgba(255,255,255,0.42)";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(126, 104);
    ctx.quadraticCurveTo(212, 74, 286, 86);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 154);
    ctx.quadraticCurveTo(256, 92, 512, 154);
    ctx.lineTo(512, 0);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  const ey = 234;

  if (opts.blush) {
    ctx.fillStyle = "rgba(251, 113, 133, 0.48)";
    ctx.beginPath(); ctx.ellipse(138, 296, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(374, 296, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
  }

  if (opts.sweat) {
    ctx.fillStyle = "#60a5fa";
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(116, 166);
    ctx.quadraticCurveTo(88, 214, 116, 232);
    ctx.quadraticCurveTo(144, 214, 116, 166);
    ctx.fill();
    ctx.stroke();
  }

  // Eyes & Brows (smaller calmer eyes by default; closed ^ ^ arcs for fakeSmile/smugGrin/chill)
  ctx.strokeStyle = "#11141a";
  ctx.lineCap = "round";
  if (opts.sunglasses) {
    ctx.fillStyle = "#0f172a";
    ctx.lineWidth = 10;
    const drawLens = (lx: number) => {
      ctx.beginPath();
      ctx.roundRect(lx - 54, ey - 34, 108, 68, 22);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.38)";
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(lx - 32, ey - 16); ctx.lineTo(lx + 6, ey + 14); ctx.stroke();
      ctx.strokeStyle = "#11141a";
      ctx.lineWidth = 10;
    };
    drawLens(186);
    drawLens(326);
    ctx.beginPath(); ctx.moveTo(240, ey - 8); ctx.lineTo(272, ey - 8); ctx.stroke();
  } else if (opts.mood === "fakeSmile" || opts.mood === "smugGrin" || opts.mood === "chill") {
    // Happy/smug closed eyes (^ ^) + distinct expressive brows above
    const bRaise = (opts.browLift ?? 0) * 20;
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(140, ey + 6); ctx.quadraticCurveTo(186, ey - 34, 232, ey + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(280, ey + 6); ctx.quadraticCurveTo(326, ey - 34, 372, ey + 6); ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(138, ey - 46 - bRaise); ctx.quadraticCurveTo(186, ey - 68 - bRaise * 1.15, 232, ey - 46 - bRaise); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(280, ey - 46 - bRaise); ctx.quadraticCurveTo(326, ey - 68 - bRaise * 1.15, 374, ey - 46 - bRaise); ctx.stroke();
  } else if (opts.blink) {
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(148, ey); ctx.lineTo(224, ey); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(288, ey); ctx.lineTo(364, ey); ctx.stroke();
  } else {
    ctx.lineWidth = 11;
    const browLift = (opts.talkOpen ?? 0) * 8 + (opts.browLift ?? 0) * 18;
    if (opts.mood === "stressed" || opts.mood === "sad") {
      ctx.beginPath(); ctx.moveTo(142, ey - 44 - browLift); ctx.quadraticCurveTo(186, ey - 68 - browLift, 224, ey - 60 - browLift); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(288, ey - 60 - browLift); ctx.quadraticCurveTo(326, ey - 68 - browLift, 370, ey - 44 - browLift); ctx.stroke();
    } else if (opts.mood === "smug" || opts.mood === "evilGrin") {
      ctx.beginPath(); ctx.moveTo(144, ey - 52 - browLift); ctx.quadraticCurveTo(186, ey - 72 - browLift, 228, ey - 48 - browLift); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(284, ey - 48 - browLift); ctx.quadraticCurveTo(326, ey - 72 - browLift, 368, ey - 52 - browLift); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(146, ey - 54 - browLift); ctx.quadraticCurveTo(186, ey - 68 - browLift, 224, ey - 54 - browLift); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(288, ey - 54 - browLift); ctx.quadraticCurveTo(326, ey - 68 - browLift, 366, ey - 54 - browLift); ctx.stroke();
    }
    const isWide = opts.mood === "shocked" || opts.mood === "stressed";
    const rx = isWide ? 40 : 32;
    const ry = isWide ? 44 : 36;
    for (const ex of [186, 326]) {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#11141a";
      ctx.beginPath(); ctx.arc(ex + (opts.lookX ?? 0) * 12, ey + (opts.lookY ?? 0) * 12, isWide ? 12 : 14, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Mouth (animated lip-sync ONLY if talkOpen > 0.12)
  const my = 342;
  const talk = opts.talkOpen ?? 0;
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#11141a";
  if (talk > 0.12 && opts.mood !== "shocked") {
    const h = 14 + talk * 34;
    const w = 36 + talk * 16;
    ctx.fillStyle = "#451520";
    ctx.beginPath();
    ctx.ellipse(cx, my, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - w * 0.6, my - h * 0.8, w * 1.2, Math.min(14, h * 0.5));
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(cx, my + h * 0.48, w * 0.5, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.mood === "fakeSmile" || opts.mood === "smugGrin" || opts.mood === "evilGrin") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(cx - 68, my - 28, 136, 56, 24);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(cx - 66, my); ctx.lineTo(cx + 66, my);
    ctx.moveTo(cx - 24, my - 28); ctx.lineTo(cx - 24, my + 28);
    ctx.moveTo(cx + 24, my - 28); ctx.lineTo(cx + 24, my + 28);
    ctx.stroke();
  } else if (opts.mood === "shocked") {
    ctx.fillStyle = "#3f1d28";
    ctx.beginPath(); ctx.ellipse(cx, my, 34, 44, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (opts.mood === "stressed" || opts.mood === "sad") {
    ctx.beginPath(); ctx.moveTo(cx - 46, my + 14); ctx.quadraticCurveTo(cx, my - 22, cx + 46, my + 14); ctx.stroke();
  } else if (opts.mood === "chill" || opts.mood === "smug") {
    ctx.beginPath(); ctx.moveTo(cx - 48, my - 10); ctx.quadraticCurveTo(cx, my + 30, cx + 48, my - 10); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 38, my); ctx.lineTo(cx + 38, my); ctx.stroke();
  }

  ctx.restore();
}

export function texKeyFob(label = "STORAGE"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(192, 420);
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(0, 0, 192, 420);
  // Subtle plastic bevel highlight
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(10, 10, 20, 400);
  ctx.strokeStyle = "#11141a";
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 180, 408);
  ctx.fillStyle = "#11141a";
  ctx.beginPath(); ctx.arc(96, 38, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(96, 38, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(96, 236);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 62px 'Arial Black', 'Segoe UI', Arial, sans-serif";
  ctx.strokeStyle = "#7f1d1d";
  ctx.lineWidth = 7;
  ctx.strokeText(label, 0, 0);
  ctx.fillText(label, 0, 0);
  ctx.restore();
  return toTex(c);
}

export function texTorsoSuit(suitColor: string, tieColor: string, isSuit: boolean, badge: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = suitColor;
  ctx.fillRect(0, 0, 512, 256);
  // Front-facing UV center is at x = 256
  if (isSuit) {
    // White dress shirt V
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(210, 0); ctx.lineTo(256, 138); ctx.lineTo(302, 0); ctx.fill();
    // Suit lapels with crisp comic ink outlines
    ctx.fillStyle = "#263a66";
    ctx.strokeStyle = "#11141a";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(192, 0); ctx.lineTo(244, 145); ctx.lineTo(208, 132); ctx.lineTo(170, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(268, 145); ctx.lineTo(304, 132); ctx.lineTo(342, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Striped red tie
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(243, 0); ctx.lineTo(269, 0); ctx.lineTo(277, 160); ctx.lineTo(256, 192); ctx.lineTo(235, 160); ctx.closePath();
    ctx.fillStyle = tieColor;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 7;
    for (let y = 16; y < 200; y += 26) {
      ctx.beginPath(); ctx.moveTo(225, y); ctx.lineTo(285, y - 22); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#11141a"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(243, 0); ctx.lineTo(269, 0); ctx.lineTo(277, 160); ctx.lineTo(256, 192); ctx.lineTo(235, 160); ctx.closePath(); ctx.stroke();
    // Crisp white pocket square
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(306, 88, 38, 18);
    ctx.strokeStyle = "#11141a"; ctx.lineWidth = 4;
    ctx.strokeRect(306, 88, 38, 18);
  } else if (tieColor) {
    ctx.fillStyle = "#e8f1fa";
    ctx.beginPath(); ctx.moveTo(214, 0); ctx.lineTo(256, 66); ctx.lineTo(298, 0); ctx.fill();
    ctx.fillStyle = tieColor;
    ctx.beginPath(); ctx.moveTo(245, 18); ctx.lineTo(267, 18); ctx.lineTo(274, 150); ctx.lineTo(256, 178); ctx.lineTo(238, 150); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#11141a"; ctx.lineWidth = 5; ctx.stroke();
  }
  if (badge) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(306, 116, 40, 54);
    ctx.strokeStyle = "#11141a"; ctx.lineWidth = 4;
    ctx.strokeRect(306, 116, 40, 54);
    ctx.fillStyle = "#93c5fd";
    ctx.fillRect(312, 124, 28, 16);
  }
  return toTex(c);
}

export function texBreakerLabel(text: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = "#11141a";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = "#11141a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 44px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(text, 128, 48);
  return toTex(c);
}

/** Hand-painted stylized artwork textures for framed wall art (`painting | poster | blueprint | portrait`). */
export function texWallArt(
  variant: "painting" | "poster" | "blueprint" | "portrait" = "painting",
  label?: string
): THREE.CanvasTexture {
  const W = 512;
  const H = 640;
  const [c, ctx] = makeCanvas(W, H);
  const ink = "#1c1917";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (variant === "blueprint") {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#102a6b");
    bg.addColorStop(1, "#1e40af");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Fine architectural grid
    ctx.strokeStyle = "rgba(147, 197, 253, 0.18)";
    ctx.lineWidth = 1.5;
    for (let x = 24; x < W; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 24; y < H; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Outer technical border + title block
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Room schematic floorplan + vault door arc + sightline cones
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(86, 98, 340, 290);
    ctx.beginPath();
    ctx.moveTo(86, 236); ctx.lineTo(230, 236);
    ctx.moveTo(286, 236); ctx.lineTo(426, 236);
    ctx.moveTo(260, 98); ctx.lineTo(260, 190);
    ctx.stroke();

    // Door swing dashed arc
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(230, 236, 56, 0, Math.PI * 0.5);
    ctx.stroke();

    // Camera FOV cone + target marker
    ctx.strokeStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(120, 128); ctx.lineTo(360, 200);
    ctx.moveTo(120, 128); ctx.lineTo(210, 350);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(120, 128, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(320, 310, 22, 0, Math.PI * 2); ctx.stroke();

    // Dimension ticks
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(86, 424); ctx.lineTo(426, 424);
    ctx.moveTo(86, 412); ctx.lineTo(86, 436);
    ctx.moveTo(426, 412); ctx.lineTo(426, 436);
    ctx.stroke();

    // Bottom title box
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(48, 466, W - 96, 124);
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 3.5;
    ctx.strokeRect(48, 466, W - 96, 124);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "900 34px 'Courier New', monospace";
    ctx.fillText(label || "SECTOR 04 PLAN", W / 2, 514);
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 22px 'Courier New', monospace";
    ctx.fillText("SCALE 1:50  ·  CAM SPEC", W / 2, 558);
    return toTex(c);
  }

  if (variant === "poster") {
    // Retro safety / exhibition graphic poster
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(0, 0, W, H);

    // Subtle paper grain bands
    ctx.fillStyle = "rgba(217, 119, 6, 0.08)";
    for (let y = 0; y < H; y += 24) {
      ctx.fillRect(0, y, W, 10);
    }

    // Thick poster border
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Top red banner
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(36, 36, W - 72, 96);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, 96);
    ctx.fillStyle = "#fef08a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 48px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(label || "NOTICE", W / 2, 86);

    // Central illustrated diamond/starburst + coffee/alert emblem
    ctx.fillStyle = "#0f766e";
    ctx.beginPath();
    ctx.arc(W / 2, 316, 134, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.stroke();

    // Sunburst rays inside circle
    ctx.strokeStyle = "rgba(254, 240, 138, 0.35)";
    ctx.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * 40, 316 + Math.sin(a) * 40);
      ctx.lineTo(W / 2 + Math.cos(a) * 124, 316 + Math.sin(a) * 124);
      ctx.stroke();
    }

    // Bold illustrated coffee mug / exhibit trophy inside medallion
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 54, 272, 92, 102, 14);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2 + 42, 322, 26, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    // Steam curls
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 7;
    for (const sx of [-24, 6]) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + sx, 254);
      ctx.quadraticCurveTo(W / 2 + sx - 14, 232, W / 2 + sx + 4, 210);
      ctx.stroke();
    }

    // Bottom graphic rule + caption bar
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(36, 488, W - 72, 108);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 488, W - 72, 108);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("EMPLOYEES ONLY", W / 2, 528);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("STAY SHARP · NO SNACKS", W / 2, 568);
    return toTex(c);
  }

  if (variant === "portrait") {
    // Classic framed founder / curator bust portrait
    ctx.fillStyle = "#f5efe2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, W - 84, H - 110);

    // Rich burgundy velvet backdrop inside oval/rect matte
    const bg = ctx.createRadialGradient(W / 2, 250, 30, W / 2, 280, 260);
    bg.addColorStop(0, "#991b1b");
    bg.addColorStop(1, "#450a0a");
    ctx.fillStyle = bg;
    ctx.fillRect(50, 50, W - 100, H - 126);

    // Ornate gold inner ellipse frame
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(W / 2, 290, 175, 220, 0, 0, Math.PI * 2);
    ctx.clip();
    // Bust shoulders (navy suit + tie)
    ctx.fillStyle = "#1e3a8a";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(W / 2, 485, 130, 95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(W / 2 - 36, 405); ctx.lineTo(W / 2, 465); ctx.lineTo(W / 2 + 36, 405); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(W / 2 - 12, 420); ctx.lineTo(W / 2 + 12, 420); ctx.lineTo(W / 2 + 16, 495); ctx.lineTo(W / 2 - 16, 495); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Stickman founder head + mustache + monocle + crown/hat
    ctx.fillStyle = "#fbfbf9";
    ctx.beginPath();
    ctx.arc(W / 2, 275, 102, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Grey slick hair
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(W / 2, 258, 100, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.stroke();
    // Eyes + monocle
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(W / 2 - 34, 274, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2 + 34, 274, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(W / 2 + 34, 274, 26, 0, Math.PI * 2); ctx.stroke();
    // Handlebar mustache
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2, 312);
    ctx.quadraticCurveTo(W / 2 - 42, 300, W / 2 - 58, 326);
    ctx.quadraticCurveTo(W / 2 - 26, 330, W / 2, 320);
    ctx.quadraticCurveTo(W / 2 + 26, 330, W / 2 + 58, 326);
    ctx.quadraticCurveTo(W / 2 + 42, 300, W / 2, 312);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(W / 2, 290, 175, 220, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Brass museum plaque at bottom
    ctx.fillStyle = "#eab308";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.fillRect(W / 2 - 120, H - 56, 240, 38);
    ctx.strokeRect(W / 2 - 120, H - 56, 240, 38);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 22px serif";
    ctx.fillText(label || "FOUNDER, 1924", W / 2, H - 37);
    return toTex(c);
  }

  // Default "painting": Hand-painted stylized mountain & sea sunset landscape with mat border
  ctx.fillStyle = "#f7f3e8";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 42, W - 84, H - 110);

  ctx.save();
  ctx.beginPath();
  ctx.rect(45, 45, W - 90, H - 116);
  ctx.clip();

  // Painted sunset sky gradient
  const sky = ctx.createLinearGradient(0, 45, 0, 360);
  sky.addColorStop(0.0, "#1e3a8a");
  sky.addColorStop(0.45, "#f97316");
  sky.addColorStop(1.0, "#fde047");
  ctx.fillStyle = sky;
  ctx.fillRect(45, 45, W - 90, 320);

  // Soft painterly brush dabs in sky
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.14)" : "rgba(251,146,60,0.16)";
    ctx.beginPath();
    ctx.ellipse(90 + ((i * 73) % 340), 90 + ((i * 41) % 180), 48, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing sun disc
  ctx.fillStyle = "#fffbeb";
  ctx.beginPath();
  ctx.arc(340, 190, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Distant purple-blue mountain ridge
  ctx.fillStyle = "#3b5998";
  ctx.beginPath();
  ctx.moveTo(45, 340);
  ctx.lineTo(130, 225);
  ctx.lineTo(220, 295);
  ctx.lineTo(315, 210);
  ctx.lineTo(420, 285);
  ctx.lineTo(470, 250);
  ctx.lineTo(470, 380);
  ctx.lineTo(45, 380);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Midground teal rolling hills
  ctx.fillStyle = "#0f766e";
  ctx.beginPath();
  ctx.moveTo(45, 370);
  ctx.quadraticCurveTo(175, 305, 305, 365);
  ctx.quadraticCurveTo(400, 405, 470, 335);
  ctx.lineTo(470, 440);
  ctx.lineTo(45, 440);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Foreground ocean/lake + sailboat + pine trees
  const sea = ctx.createLinearGradient(0, 390, 0, H - 70);
  sea.addColorStop(0, "#0284c7");
  sea.addColorStop(1, "#0f172a");
  ctx.fillStyle = sea;
  ctx.fillRect(45, 390, W - 90, H - 460);
  ctx.strokeRect(45, 390, W - 90, H - 460);

  // Shimmering sun reflection ripples on water
  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const ry = 412 + i * 22;
    const rw = 54 - i * 6;
    ctx.beginPath();
    ctx.moveTo(340 - rw, ry);
    ctx.lineTo(340 + rw, ry);
    ctx.stroke();
  }

  // Stylized inked sailboat on the lake
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(195, 435); ctx.lineTo(235, 355); ctx.lineTo(255, 435); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.moveTo(180, 442); ctx.lineTo(270, 442); ctx.lineTo(254, 466); ctx.lineTo(196, 466); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Pine silhouettes on left shore
  ctx.fillStyle = "#14532d";
  for (const [tx, th] of [[92, 96], [134, 72]] as const) {
    ctx.beginPath();
    ctx.moveTo(tx, 460 - th);
    ctx.lineTo(tx - 26, 460);
    ctx.lineTo(tx + 26, 460);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Brass gallery plaque under painting
  ctx.fillStyle = "#eab308";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.fillRect(W / 2 - 110, H - 54, 220, 34);
  ctx.strokeRect(W / 2 - 110, H - 54, 220, 34);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 20px serif";
  ctx.fillText(label || "HARBOR DUSK", W / 2, H - 37);

  return toTex(c);
}

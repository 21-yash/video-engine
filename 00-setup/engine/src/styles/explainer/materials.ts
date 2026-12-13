// explainer-shorts-studio materials & deterministic Canvas2D textures:
// 3-tone cel ramp, glossy metal sheen, 45-degree diagonal cutaway hatch, pegboard, floor/sidewalk tiles, brick, screens.
import * as THREE from "three";
import { EXPLAINER_T, mulberry32 } from "./tokens";

/** Layer excluded from the normal+ID ink pass (ground shadow blobs, additive glows, glass streaks). */
export const EXPLAINER_NOINK_LAYER = 3;

const texCache = new Map<string, THREE.Texture>();

function getOrCreateTex(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = texCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;
  const tex = builder();
  texCache.set(key, tex);
  return tex;
}

/** 3-tone flat directional cel ramp with lifted cool-tinted shadow band. */
export const EXPLAINER_CEL_RAMP: THREE.DataTexture = (() => {
  // 3 clean steps: shadow (176), mid (228), lit (255)
  const d = new Uint8Array([
    176, 178, 194, 255,
    228, 228, 232, 255,
    255, 255, 255, 255,
  ]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

/** Builds a seamlessly tileable zero-mean smooth value-noise field in [-1, 1] at pixel resolution. */
function buildTileableValueNoise(size: number, grid: number, seed: number): Float32Array {
  const rnd = mulberry32(seed);
  const lattice = new Float32Array(grid * grid);
  for (let i = 0; i < lattice.length; i++) {
    lattice[i] = rnd() * 2 - 1;
  }

  const out = new Float32Array(size * size);
  const scale = grid / size;
  for (let y = 0; y < size; y++) {
    const gy = y * scale;
    const y0 = Math.floor(gy) % grid;
    const y1 = (y0 + 1) % grid;
    const fy = gy - Math.floor(gy);
    const sy = fy * fy * (3 - 2 * fy);
    const row0 = y0 * grid;
    const row1 = y1 * grid;
    for (let x = 0; x < size; x++) {
      const gx = x * scale;
      const x0 = Math.floor(gx) % grid;
      const x1 = (x0 + 1) % grid;
      const fx = gx - Math.floor(gx);
      const sx = fx * fx * (3 - 2 * fx);

      const n00 = lattice[row0 + x0];
      const n10 = lattice[row0 + x1];
      const n01 = lattice[row1 + x0];
      const n11 = lattice[row1 + x1];
      const nx0 = n00 + (n10 - n00) * sx;
      const nx1 = n01 + (n11 - n01) * sx;
      const smooth = nx0 + (nx1 - nx0) * sy;
      // Blend smooth value noise with tiny per-pixel micro-dither so flat areas stay organic
      const micro = rnd() * 2 - 1;
      out[y * size + x] = Math.max(-1, Math.min(1, smooth * 0.72 + micro * 0.28));
    }
  }
  return out;
}

/** Smooth per-pixel deterministic paper grain map (250..255, zero blocky rectangles). */
export function getGrainTexture(seed = 101): THREE.CanvasTexture {
  return getOrCreateTex(`grain_${seed}`, () => {
    const N = 256;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    const img = g.createImageData(N, N);
    const noise = buildTileableValueNoise(N, 32, seed);
    for (let i = 0; i < N * N; i++) {
      // Smooth 250..255 paper grain so flat painted surfaces stay crisp and clean
      const v = Math.max(250, Math.min(255, Math.round(252.5 + noise[i] * 2.5)));
      const p = i * 4;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = Math.min(255, v + 1);
      img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(3, 3);
    return t;
  });
}

/** 45-degree diagonal cutaway hatch texture (128x128, lineWidth = 5, ~24px seamless spacing). */
export function getHatchTexture(fillHex: string, hatchHex?: string, repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const key = `hatch_${fillHex}_${hatchHex ?? "auto"}_${repeatX}_${repeatY}`;
  return getOrCreateTex(key, () => {
    const N = 128;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    g.fillStyle = fillHex;
    g.fillRect(0, 0, N, N);

    let lineCol = hatchHex;
    if (!lineCol) {
      const col = new THREE.Color(fillHex);
      col.offsetHSL(0, 0.04, -0.16);
      lineCol = `#${col.getHexString()}`;
    }
    g.strokeStyle = lineCol;
    g.lineWidth = 5;
    g.lineCap = "square";
    // 5 stripes per 128px tile (25.6px horizontal step, ~18.1px perpendicular) tiles seamlessly
    const step = N / 5;
    for (let x = -N; x <= N * 2; x += step) {
      g.beginPath();
      g.moveTo(x, N);
      g.lineTo(x + N, 0);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    return t;
  });
}

/** Warm beige pegboard dot-grid back wall texture (Structure A, 512x512 smooth grain + crisp staggered peg dots). */
export function getPegboardTexture(wallHex = EXPLAINER_T.diagramWorld.wall[0], dotHex = EXPLAINER_T.diagramWorld.wallDots[0]): THREE.CanvasTexture {
  return getOrCreateTex(`pegboard_${wallHex}_${dotHex}`, () => {
    const N = 512;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    g.fillStyle = wallHex;
    g.fillRect(0, 0, N, N);

    // Subtle <=1.5% brightness value-noise pixel grain (3.5/255 = 1.37%), zero blocky rectangles
    const img = g.getImageData(0, 0, N, N);
    const noise = buildTileableValueNoise(N, 64, 41);
    for (let i = 0; i < N * N; i++) {
      const delta = Math.round(noise[i] * 3.5);
      const p = i * 4;
      img.data[p] = Math.max(0, Math.min(255, img.data[p] + delta));
      img.data[p + 1] = Math.max(0, Math.min(255, img.data[p + 1] + delta));
      img.data[p + 2] = Math.max(0, Math.min(255, img.data[p + 2] + delta));
    }
    g.putImageData(img, 0, 0);

    // Clean crisp circular peg dots in staggered 45-deg diamond grid matching reference wall
    g.fillStyle = dotHex;
    const cols = 3;
    const rows = 6;
    const dx = N / cols;
    const dy = N / rows;
    const dotR = 8.5;
    for (let r = 0; r < rows; r++) {
      const y = (r + 0.5) * dy;
      const offset = (r % 2) * (dx * 0.5);
      const startCol = r % 2 === 1 ? -1 : 0;
      const endCol = r % 2 === 1 ? cols : cols - 1;
      for (let cl = startCol; cl <= endCol; cl++) {
        const x = (cl + 0.5) * dx + offset;
        g.beginPath();
        g.arc(x, y, dotR, 0, Math.PI * 2);
        g.fill();
      }
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(12, 8);
    t.anisotropy = 4;
    return t;
  });
}

/** Perspective floor/sidewalk tile texture (512x512) with crisp thin grout seams and smooth subtle per-tile tint. */
export function getTileTexture(tileHex: string, groutHex: string, repeatX = 8, repeatY = 8, seed = 73): THREE.CanvasTexture {
  return getOrCreateTex(`tiles_${tileHex}_${groutHex}_${repeatX}_${repeatY}_${seed}`, () => {
    const N = 512;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    g.fillStyle = tileHex;
    g.fillRect(0, 0, N, N);

    const rnd = mulberry32(seed);
    const half = N / 2;
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const delta = (rnd() - 0.5) * 0.028;
        g.fillStyle = delta > 0 ? `rgba(255,255,255,${delta.toFixed(4)})` : `rgba(40,30,20,${(-delta).toFixed(4)})`;
        g.fillRect(tx * half, ty * half, half, half);
      }
    }

    // Subtle per-pixel micro-grain (<=1%) so floor tiles read smoothly in perspective
    const img = g.getImageData(0, 0, N, N);
    const noise = buildTileableValueNoise(N, 64, seed + 17);
    for (let i = 0; i < N * N; i++) {
      const delta = Math.round(noise[i] * 2.2);
      const p = i * 4;
      img.data[p] = Math.max(0, Math.min(255, img.data[p] + delta));
      img.data[p + 1] = Math.max(0, Math.min(255, img.data[p + 1] + delta));
      img.data[p + 2] = Math.max(0, Math.min(255, img.data[p + 2] + delta));
    }
    g.putImageData(img, 0, 0);

    // Uniform 4px thin grout seams (2px inside each border pairs with adjacent repeat to equal 4px center seam)
    g.strokeStyle = groutHex;
    g.lineWidth = 4;
    g.strokeRect(0, 0, N, N);
    g.beginPath();
    g.moveTo(half, 0);
    g.lineTo(half, N);
    g.moveTo(0, half);
    g.lineTo(N, half);
    g.stroke();

    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    return t;
  });
}

/** Brick upper-storey / kitchen subway tile wall texture. */
export function getBrickTexture(brickHex: string, mortarHex: string, repeatX = 5, repeatY = 3): THREE.CanvasTexture {
  return getOrCreateTex(`brick_${brickHex}_${mortarHex}_${repeatX}_${repeatY}`, () => {
    const W = 256;
    const H = 128;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = mortarHex;
    g.fillRect(0, 0, W, H);
    const rows = 4;
    const cols = 4;
    const rh = H / rows;
    const cw = W / cols;
    const rnd = mulberry32(91);
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let cl = -1; cl <= cols; cl++) {
        const col = new THREE.Color(brickHex);
        col.offsetHSL(0, (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.06);
        g.fillStyle = `#${col.getHexString()}`;
        g.fillRect(cl * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(repeatX, repeatY);
    return t;
  });
}

/** Striped awning texture (red/white or custom colors). */
export function getStripedTexture(colA = "#d6402f", colB = "#fdf9f6", stripes = 6): THREE.CanvasTexture {
  return getOrCreateTex(`stripes_${colA}_${colB}_${stripes}`, () => {
    const N = 256;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    const sw = N / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? colA : colB;
      g.fillRect(i * sw, 0, sw + 1, N);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

/** Spiral rifling groove texture for cut-open barrels. */
export function getRiflingTexture(steelHex = "#a7b8c8", grooveHex = "#4a5d73"): THREE.CanvasTexture {
  return getOrCreateTex(`rifling_${steelHex}_${grooveHex}`, () => {
    const N = 128;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    g.fillStyle = steelHex;
    g.fillRect(0, 0, N, N);
    g.strokeStyle = grooveHex;
    g.lineWidth = 10;
    for (let x = -N; x < N * 2; x += 28) {
      g.beginPath();
      g.moveTo(x, N);
      g.lineTo(x + N * 0.85, 0);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(4, 1);
    return t;
  });
}

/** Crisp Canvas2D banknote texture ($10/$20/$50/$100). */
export function getBanknoteTexture(denom = "$20", billHex = "#6aa86a"): THREE.CanvasTexture {
  return getOrCreateTex(`bill_${denom}_${billHex}`, () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = billHex;
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#2d5a34";
    g.lineWidth = 8;
    g.strokeRect(10, 10, 236, 108);
    g.fillStyle = "#b7ddb0";
    g.beginPath();
    g.ellipse(128, 64, 34, 42, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1c3b20";
    g.font = "bold 28px Poppins, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(denom, 46, 36);
    g.fillText(denom, 210, 92);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

/** In-world sign/screen Canvas2D texture (ATM screens, DINER sign, handles). */
export function makeWorldTextTexture(
  text: string,
  opts: {
    sub?: string;
    bg?: string;
    fg?: string;
    border?: string;
    w?: number;
    h?: number;
    fontPx?: number;
  } = {}
): THREE.CanvasTexture {
  const {
    sub,
    bg = "#142d22",
    fg = "#f6c744",
    border = "#1c1a24",
    w = 256,
    h = 160,
    fontPx = 56,
  } = opts;
  const key = `wtxt_${text}_${sub ?? ""}_${bg}_${fg}_${border}_${w}_${h}_${fontPx}`;
  return getOrCreateTex(key, () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    if (bg && bg !== "transparent") {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    } else {
      g.clearRect(0, 0, w, h);
    }
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = 8;
      g.strokeRect(4, 4, w - 8, h - 8);
    }
    g.fillStyle = fg;
    g.font = `bold ${fontPx}px Fredoka, Poppins, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, sub ? h * 0.38 : h * 0.52);
    if (sub) {
      g.font = `bold ${Math.round(fontPx * 0.52)}px Poppins, sans-serif`;
      g.fillStyle = "#fdf9f6";
      g.fillText(sub, w / 2, h * 0.72);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

/** Crisp 512x512 circular pressure gauge face with green->yellow->red arc, 11 ticks, black outer ring, and handle. */
export function makeGaugeDialTexture(handleText = "@studio"): THREE.CanvasTexture {
  return getOrCreateTex(`gauge_dial_${handleText}`, () => {
    const N = 512;
    const cx = N / 2;
    const cy = N / 2;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;

    // Warm cream dial face (#fdf9f6) filling full canvas so circular cap margins never bleed
    g.fillStyle = "#fdf9f6";
    g.fillRect(0, 0, N, N);

    const degToRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
    const rInner = 162;
    const rOuter = 204;
    const rMid = (rInner + rOuter) * 0.5;
    const bandW = rOuter - rInner;

    // Green -> Yellow -> Red arc band (-125 deg to +125 deg around top 0 deg)
    const sectors: [number, number, string][] = [
      [-125, -45, "#3ca35a"],
      [-45, 45, "#f6c744"],
      [45, 125, "#e03a2f"],
    ];
    g.lineWidth = bandW;
    g.lineCap = "butt";
    for (const [d0, d1, col] of sectors) {
      g.strokeStyle = col;
      g.beginPath();
      g.arc(cx, cy, rMid, degToRad(d0), degToRad(d1));
      g.stroke();
    }

    // Crisp dark ink outline around colored arc band and sector dividers
    g.strokeStyle = EXPLAINER_T.inkHex;
    g.lineWidth = 4.5;
    for (const r of [rInner, rOuter]) {
      g.beginPath();
      g.arc(cx, cy, r, degToRad(-125), degToRad(125));
      g.stroke();
    }
    for (const d of [-125, -45, 45, 125]) {
      const a = degToRad(d);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      g.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
      g.stroke();
    }

    // 11 dark radial tick marks evenly spaced from -125 deg to +125 deg
    g.strokeStyle = EXPLAINER_T.inkHex;
    g.lineWidth = 6;
    g.lineCap = "butt";
    for (let i = 0; i < 11; i++) {
      const a = degToRad(-125 + i * 25);
      const rTickIn = i % 2 === 0 ? 128 : 136;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * rTickIn, cy + Math.sin(a) * rTickIn);
      g.lineTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      g.stroke();
    }

    // Black outer dial ring
    g.strokeStyle = EXPLAINER_T.inkHex;
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, cy, 245, 0, Math.PI * 2);
    g.stroke();

    // Handle cleanly printed in the lower arc
    g.fillStyle = EXPLAINER_T.inkHex;
    g.font = '700 32px Poppins, "Segoe UI", sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(handleText, cx, 382);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });
}

/** Soft dark offset blob ground shadow texture (25-35% opacity). */
export function getBlobShadowTexture(): THREE.CanvasTexture {
  return getOrCreateTex("blob_shadow", () => {
    const N = 128;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(N / 2, N / 2, N * 0.08, N / 2, N / 2, N * 0.48);
    grad.addColorStop(0, "rgba(28, 26, 36, 0.42)");
    grad.addColorStop(0.65, "rgba(28, 26, 36, 0.24)");
    grad.addColorStop(1, "rgba(28, 26, 36, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, N, N);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

/** Creates a 3-tone flat cel toon material matching the explainer-shorts look. */
export function makeCelMat(
  color: THREE.ColorRepresentation,
  opts: {
    map?: THREE.Texture;
    grain?: boolean;
    gloss?: boolean;
    emissive?: THREE.ColorRepresentation;
    emissiveIntensity?: number;
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
  } = {}
): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: EXPLAINER_CEL_RAMP,
    map: opts.map ?? (opts.grain ? getGrainTexture() : null),
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });

  if (opts.gloss) {
    // Sharp elongated toon-specular highlight streak for metallic brass, copper, and steel
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        {
          vec3 ldir = normalize(vec3(-0.24, 0.48, 0.84));
          vec3 keyDir = normalize(vec3(-0.35, 0.68, 0.64));
          vec3 hvec = normalize(ldir + normalize(vViewPosition));
          float litMask = smoothstep(0.05, 0.28, dot(normal, keyDir));
          float sp = pow(max(dot(normal, hvec), 0.0), 16.0);
          float streak = smoothstep(0.55, 0.62, sp) * litMask;
          reflectedLight.directDiffuse += (diffuseColor.rgb * 0.35 + vec3(0.36, 0.33, 0.28)) * streak;
        }`
      );
    };
    mat.customProgramCacheKey = () => "explainer_metal_gloss_v2";
  }

  return mat;
}

/** Creates a hatched cutaway cross-section material (flat tone + 45 deg diagonal hatch). */
export function makeHatchMat(fillHex: string, hatchHex?: string, repeatX = 4, repeatY = 4): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map: getHatchTexture(fillHex, hatchHex, repeatX, repeatY),
  });
}

/** Assigns unique integer ink IDs to every mesh inside a group so InkPass outlines adjacent parts cleanly. */
export function assignInkIds(root: THREE.Object3D, startId = 1): number {
  let nextId = startId;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.userData.noInk) {
      mesh.layers.set(EXPLAINER_NOINK_LAYER);
      return;
    }
    if (typeof mesh.userData.inkId !== "number") {
      mesh.userData.inkId = nextId++;
    }
  });
  return nextId;
}

/** Adds a soft ground contact shadow plane under an object (excluded from InkPass). */
export function makeGroundShadow(width = 1.2, depth = 0.85, opacity = 0.34): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getBlobShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.noInk = true;
  mesh.layers.set(EXPLAINER_NOINK_LAYER);
  mesh.renderOrder = 1;
  return mesh;
}

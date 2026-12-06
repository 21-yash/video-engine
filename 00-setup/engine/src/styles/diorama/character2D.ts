import * as THREE from "three";

export type Eyes2D = "dot" | "smug" | "wide" | "happy" | "squint" | "side" | "sleep";
export type Brows2D = "flat" | "raised" | "angry" | "worried" | "one-up";
export type Mouth2D =
  | "line"
  | "smirk"
  | "o"
  | "open-shout"
  | "grin-teeth"
  | "grimace"
  | "talk-a"
  | "talk-e"
  | "talk-o"
  | "talk-closed";
export type FaceExtra2D =
  | "sweat-drop"
  | "blush"
  | "stress-lines"
  | "sunglasses"
  | "sunglasses-sunset"
  | "glasses"
  | "mustache"
  | "stubble"
  | "pencil-in-mouth"
  | "headlamp"
  | "bandit-mask";

export type Face2DState = {
  eyes?: Eyes2D;
  brows?: Brows2D;
  mouth?: Mouth2D;
  extras?: FaceExtra2D[];
  sunglassesStyle?: "dark" | "sunset";
  lookX?: number;
  lookY?: number;
  browLift?: number;
  sweatSlidePx?: number;
};

export type ExpressionPreset2DName =
  | "neutral"
  | "smug"
  | "shock"
  | "skeptical"
  | "worried"
  | "stressed"
  | "angry"
  | "happy"
  | "evilGrin"
  | "deadpan"
  | "sleepy"
  | "cool";

/** Reusable modular expression library (instant swaps timed to key words). */
export const EXPRESSIONS_2D: Record<ExpressionPreset2DName, Face2DState> = {
  neutral: { eyes: "dot", brows: "flat", mouth: "line" },
  smug: { eyes: "smug", brows: "one-up", mouth: "smirk" },
  shock: { eyes: "wide", brows: "raised", mouth: "open-shout", extras: ["sweat-drop"] },
  skeptical: { eyes: "side", brows: "one-up", mouth: "line" },
  worried: { eyes: "dot", brows: "worried", mouth: "line", extras: ["sweat-drop"] },
  stressed: { eyes: "squint", brows: "worried", mouth: "grimace", extras: ["sweat-drop", "stress-lines"] },
  angry: { eyes: "dot", brows: "angry", mouth: "open-shout" },
  happy: { eyes: "happy", brows: "raised", mouth: "grin-teeth", extras: ["blush"] },
  evilGrin: { eyes: "smug", brows: "angry", mouth: "grin-teeth" },
  deadpan: { eyes: "smug", brows: "flat", mouth: "line" },
  sleepy: { eyes: "sleep", brows: "flat", mouth: "o" },
  cool: { eyes: "smug", brows: "flat", mouth: "smirk", extras: ["sunglasses"] },
};

/** Maps a spoken word & normalized 0..1 progress into lip-flap mouth shapes (8-10 changes/s; ONLY for quoted character dialogue). */
export function dialogueMouthFromWord(word: string, u: number): Mouth2D {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return "talk-closed";
  const idx = Math.min(clean.length - 1, Math.floor(Math.max(0, Math.min(0.999, u)) * clean.length));
  const ch = clean[idx];
  if ("ao".includes(ch)) return ch === "o" ? "talk-o" : "talk-a";
  if ("eiu".includes(ch)) return ch === "u" ? "talk-o" : "talk-e";
  return "talk-closed";
}

export type Pose2DName =
  | "stand"
  | "walk"
  | "walk-carry"
  | "float"
  | "sit"
  | "sit-on-edge"
  | "hand-on-hip"
  | "arms-crossed"
  | "point"
  | "shrug"
  | "wave"
  | "facepalm"
  | "lean-on-object"
  | "crawl"
  | "dig"
  | "sweep"
  | "carry-bag"
  | "hold-phone"
  | "drink"
  | "sleep-float"
  | "jump-out-of-hole"
  | "dive-into-hole"
  | "shout-with-fist-up"
  | "peek-from-behind"
  | "sneak";

export type Hat2DStyle = "none" | "police" | "captain" | "beanie" | "hardhat" | "crown";

export type Character2DConfig = {
  H?: number; // Head diameter in world units (total height ~ 3H; default 0.68 -> ~2.04u)
  bodyShape?: "bean" | "egg" | "capsule";
  bodyW?: number; // Multiplier of H (0.85..1.0, default 0.90)
  bodyH?: number; // Multiplier of H (0.75..1.3, default 0.96)
  outfitColor?: string;
  tieColor?: string;
  collar?: boolean;
  buttons?: number;
  pocket?: boolean;
  nameTag?: string;
  badge?: boolean;
  belt?: boolean;
  hairStyle?: "cowlick" | "tuft" | "side-part" | "bun" | "buzz";
  hairColor?: string;
  hat?: Hat2DStyle;
  hatColor?: string;
  inkColor?: string;
  headColor?: string;
  shadowTint?: string;
};

const INK_DEFAULT = "#231a17";
const HEAD_DEFAULT = "#fbfbf9";
const CRESCENT_DEFAULT = "#d8d9e2";

const easeOutBack = (t: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = Math.max(0, Math.min(1, t));
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/** Builds a closed perimeter outline ribbon geometry for screen-space stroke expansion. */
function buildOutlineRibbonGeometry(pts2D: THREE.Vector2[], innerTuck = 0.004): THREE.BufferGeometry {
  // Remove duplicate closing point if present
  const pts = pts2D.slice();
  if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-4) {
    pts.pop();
  }
  const n = pts.length;
  // Ensure CCW winding so outward normal is right-hand perpendicular (dy, -dx)
  let signedArea = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    signedArea += a.x * b.y - b.x * a.y;
  }
  if (signedArea < 0) pts.reverse();

  const positions: number[] = [];
  const normals: number[] = [];
  const sides: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const e0 = new THREE.Vector2().subVectors(curr, prev).normalize();
    const e1 = new THREE.Vector2().subVectors(next, curr).normalize();
    const n0 = new THREE.Vector2(e0.y, -e0.x);
    const n1 = new THREE.Vector2(e1.y, -e1.x);
    const miter = new THREE.Vector2().addVectors(n0, n1);
    if (miter.lengthSq() < 1e-5) {
      miter.copy(n1);
    } else {
      miter.normalize();
      const denom = Math.max(0.45, miter.dot(n1));
      miter.multiplyScalar(Math.min(1.8, 1.0 / denom));
    }

    // Inner vertex slightly tucked inside the fill shape to eliminate subpixel gaps
    positions.push(curr.x - miter.x * innerTuck, curr.y - miter.y * innerTuck, 0);
    normals.push(miter.x, miter.y);
    sides.push(0.0);

    // Outer vertex expands in vertex shader by uStrokePx
    positions.push(curr.x, curr.y, 0);
    normals.push(miter.x, miter.y);
    sides.push(1.0);
  }

  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = ((i + 1) % n) * 2;
    const d = c + 1;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aNormal2D", new THREE.Float32BufferAttribute(normals, 2));
  geo.setAttribute("aSide", new THREE.Float32BufferAttribute(sides, 1));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function makeHeadShape(rx: number, ry: number): THREE.Shape {
  const s = new THREE.Shape();
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    // Slight subtle cheek fullness near bottom-mid for hand-drawn charm
    const cheek = 1.0 + 0.025 * Math.exp(-Math.pow(Math.sin(a) + 0.35, 2) * 3.0);
    const x = Math.cos(a) * rx * cheek;
    const y = Math.sin(a) * ry;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function makeBeanBodyShape(w: number, h: number, kind: "bean" | "egg" | "capsule"): THREE.Shape {
  const s = new THREE.Shape();
  const segs = 48;
  const hw = w * 0.5;
  const hh = h * 0.5;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const cy = Math.sin(a); // -1 bottom .. +1 top
    const cx = Math.cos(a);
    let widthFactor = 1.0;
    if (kind === "bean") {
      // Wider rounded jelly-bean bottom, slightly tapered upper shoulders
      widthFactor = 1.0 - 0.17 * cy - 0.06 * cy * cy;
    } else if (kind === "egg") {
      widthFactor = 1.0 - 0.24 * cy;
    }
    // Squircle-rounded box-pill exponent so top/bottom feel substantial like a drawn bean
    const sx = Math.sign(cx) * Math.pow(Math.abs(cx), 0.86) * hw * widthFactor;
    const sy = Math.sign(cy) * Math.pow(Math.abs(cy), 0.90) * hh;
    if (i === 0) s.moveTo(sx, sy);
    else s.lineTo(sx, sy);
  }
  s.closePath();
  return s;
}

function makeHairShape(style: NonNullable<Character2DConfig["hairStyle"]>, rx: number, ry: number): THREE.Shape {
  const s = new THREE.Shape();
  if (style === "tuft") {
    // Playful 3-spike hair tuft with jagged bangs along crown
    s.moveTo(-rx * 0.78, ry * 0.54);
    s.lineTo(-rx * 0.62, ry * 0.92);
    s.lineTo(-rx * 0.36, ry * 1.16);
    s.lineTo(-rx * 0.14, ry * 1.02);
    s.lineTo(rx * 0.04, ry * 1.32);
    s.lineTo(rx * 0.24, ry * 1.04);
    s.lineTo(rx * 0.48, ry * 1.14);
    s.lineTo(rx * 0.78, ry * 0.54);
    s.lineTo(rx * 0.46, ry * 0.72);
    s.lineTo(rx * 0.22, ry * 0.62);
    s.lineTo(-rx * 0.04, ry * 0.76);
    s.lineTo(-rx * 0.32, ry * 0.62);
    s.lineTo(-rx * 0.56, ry * 0.72);
    s.closePath();
    return s;
  }
  if (style === "side-part") {
    // Sleek side-parted hair hugging the skull with a clear V-part notch & swept bang
    s.moveTo(-rx * 0.92, ry * 0.26);
    s.quadraticCurveTo(-rx * 0.86, ry * 0.92, -rx * 0.36, ry * 1.04);
    s.lineTo(-rx * 0.26, ry * 0.84); // part notch
    s.quadraticCurveTo(rx * 0.12, ry * 1.12, rx * 0.56, ry * 1.00);
    s.quadraticCurveTo(rx * 0.88, ry * 0.84, rx * 0.92, ry * 0.26);
    s.lineTo(rx * 0.78, ry * 0.54);
    s.quadraticCurveTo(rx * 0.32, ry * 0.72, -rx * 0.14, ry * 0.56);
    s.lineTo(-rx * 0.28, ry * 0.72);
    s.quadraticCurveTo(-rx * 0.62, ry * 0.68, -rx * 0.78, ry * 0.50);
    s.closePath();
    return s;
  }
  if (style === "bun") {
    // Tight pulled-back hairline hugging head + round top bun
    s.moveTo(-rx * 0.88, ry * 0.36);
    s.quadraticCurveTo(-rx * 0.76, ry * 0.96, -rx * 0.26, ry * 1.02);
    s.bezierCurveTo(-rx * 0.34, ry * 1.44, rx * 0.34, ry * 1.44, rx * 0.26, ry * 1.02);
    s.quadraticCurveTo(rx * 0.76, ry * 0.96, rx * 0.88, ry * 0.36);
    s.quadraticCurveTo(rx * 0.45, ry * 0.68, 0, ry * 0.62);
    s.quadraticCurveTo(-rx * 0.45, ry * 0.68, -rx * 0.88, ry * 0.36);
    s.closePath();
    return s;
  }
  if (style === "buzz") {
    // Close-cropped textured hairline hugging the skull tightly
    s.moveTo(-rx * 0.88, ry * 0.38);
    s.quadraticCurveTo(-rx * 0.64, ry * 1.02, 0, ry * 1.04);
    s.quadraticCurveTo(rx * 0.64, ry * 1.02, rx * 0.88, ry * 0.38);
    s.lineTo(rx * 0.68, ry * 0.70);
    s.lineTo(rx * 0.34, ry * 0.76);
    s.lineTo(0, ry * 0.72);
    s.lineTo(-rx * 0.34, ry * 0.76);
    s.lineTo(-rx * 0.68, ry * 0.70);
    s.closePath();
    return s;
  }
  // Default original "cowlick": hugs head with temple wisps, messy spiked top & swept bangs
  s.moveTo(-rx * 0.90, ry * 0.32);
  s.quadraticCurveTo(-rx * 0.82, ry * 0.92, -rx * 0.38, ry * 1.06);
  s.lineTo(-rx * 0.24, ry * 1.24);
  s.lineTo(-rx * 0.06, ry * 1.08);
  s.lineTo(rx * 0.14, ry * 1.30);
  s.lineTo(rx * 0.26, ry * 1.06);
  s.quadraticCurveTo(rx * 0.78, ry * 0.94, rx * 0.90, ry * 0.32);
  s.lineTo(rx * 0.74, ry * 0.58);
  s.lineTo(rx * 0.46, ry * 0.68);
  s.lineTo(rx * 0.18, ry * 0.52);
  s.lineTo(-rx * 0.08, ry * 0.68);
  s.lineTo(-rx * 0.40, ry * 0.54);
  s.lineTo(-rx * 0.72, ry * 0.60);
  s.closePath();
  return s;
}

function makeHatShape(style: Exclude<Hat2DStyle, "none">, rx: number, ry: number): THREE.Shape {
  const s = new THREE.Shape();
  if (style === "police" || style === "captain") {
    // Peaked officer cap with distinct side visor flare
    s.moveTo(-rx * 0.96, ry * 0.44);
    s.lineTo(-rx * 1.12, ry * 0.48);
    s.lineTo(-rx * 0.92, ry * 0.62);
    s.lineTo(-rx * 1.06, ry * 1.12);
    s.quadraticCurveTo(0, ry * 1.34, rx * 1.06, ry * 1.12);
    s.lineTo(rx * 0.92, ry * 0.62);
    s.lineTo(rx * 1.12, ry * 0.48);
    s.lineTo(rx * 0.96, ry * 0.44);
    s.quadraticCurveTo(rx * 0.45, ry * 0.24, 0, ry * 0.28);
    s.quadraticCurveTo(-rx * 0.45, ry * 0.24, -rx * 0.96, ry * 0.44);
    s.closePath();
    return s;
  }
  if (style === "beanie") {
    s.moveTo(-rx * 0.96, ry * 0.34);
    s.quadraticCurveTo(-rx * 0.90, ry * 1.28, 0, ry * 1.36);
    s.quadraticCurveTo(rx * 0.90, ry * 1.28, rx * 0.96, ry * 0.34);
    s.quadraticCurveTo(0, ry * 0.56, -rx * 0.96, ry * 0.34);
    s.closePath();
    return s;
  }
  if (style === "hardhat") {
    s.moveTo(-rx * 1.10, ry * 0.44);
    s.lineTo(-rx * 0.96, ry * 0.54);
    s.quadraticCurveTo(-rx * 0.86, ry * 1.32, 0, ry * 1.36);
    s.quadraticCurveTo(rx * 0.86, ry * 1.32, rx * 0.96, ry * 0.54);
    s.lineTo(rx * 1.12, ry * 0.42);
    s.quadraticCurveTo(0, ry * 0.56, -rx * 1.10, ry * 0.44);
    s.closePath();
    return s;
  }
  // "crown"
  s.moveTo(-rx * 0.66, ry * 0.64);
  s.lineTo(-rx * 0.78, ry * 1.32);
  s.lineTo(-rx * 0.32, ry * 1.00);
  s.lineTo(0, ry * 1.44);
  s.lineTo(rx * 0.32, ry * 1.00);
  s.lineTo(rx * 0.78, ry * 1.32);
  s.lineTo(rx * 0.66, ry * 0.64);
  s.closePath();
  return s;
}

function makeFootNubShape(len: number, h: number): THREE.Shape {
  // Half-capsule nub sitting flat on y=0, pointing toward +X
  const s = new THREE.Shape();
  const r = h;
  s.moveTo(-r * 0.35, 0);
  s.lineTo(len - r, 0);
  s.quadraticCurveTo(len, 0, len, r * 0.55);
  s.quadraticCurveTo(len, r, len - r * 0.55, r);
  s.lineTo(-r * 0.15, r);
  s.quadraticCurveTo(-r * 0.65, r, -r * 0.65, r * 0.45);
  s.quadraticCurveTo(-r * 0.65, 0, -r * 0.35, 0);
  s.closePath();
  return s;
}

function createScreenOutlineMaterial(inkHex: string, strokePx: number, viewport: THREE.Vector2): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(inkHex) },
      uStrokePx: { value: strokePx },
      uViewport: { value: viewport },
    },
    vertexShader: `
      attribute vec2 aNormal2D;
      attribute float aSide;
      uniform float uStrokePx;
      uniform vec2 uViewport;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vec4 clipPos = projectionMatrix * mvPos;
        if (aSide > 0.5) {
          vec4 mvN = modelViewMatrix * vec4(aNormal2D, 0.0, 0.0);
          vec2 clipN = (projectionMatrix * mvN).xy;
          vec2 pxDir = clipN * uViewport;
          float len = length(pxDir);
          if (len > 1e-5) {
            vec2 dir = pxDir / len;
            clipPos.xy += (dir * (uStrokePx * 2.0) / uViewport) * clipPos.w;
          }
        }
        gl_Position = clipPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: true,
    depthTest: true,
    toneMapped: true,
  });
}

function createLimbRibbonMaterial(inkHex: string, widthPx: number, viewport: THREE.Vector2): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(inkHex) },
      uWidthPx: { value: widthPx },
      uViewport: { value: viewport },
    },
    vertexShader: `
      attribute vec2 aCenter2D;
      attribute vec2 aNormal2D;
      attribute float aSide;
      uniform float uWidthPx;
      uniform vec2 uViewport;
      void main() {
        vec4 mvCenter = modelViewMatrix * vec4(aCenter2D, position.z, 1.0);
        vec4 clipPos = projectionMatrix * mvCenter;
        vec4 mvN = modelViewMatrix * vec4(aNormal2D, 0.0, 0.0);
        vec2 clipN = (projectionMatrix * mvN).xy;
        vec2 pxDir = clipN * uViewport;
        float len = length(pxDir);
        if (len > 1e-5) {
          vec2 dir = pxDir / len;
          float halfPx = uWidthPx * 0.5;
          clipPos.xy += (dir * aSide * (halfPx * 2.0) / uViewport) * clipPos.w;
        }
        gl_Position = clipPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: true,
    depthTest: true,
    toneMapped: true,
  });
}

function createLitFillMaterial(opts: {
  baseHex: string;
  shadowHex: string;
  halfSize: [number, number];
  bottomShade: number;
  crescentThresh: number;
  map?: THREE.Texture | null;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(opts.baseHex) },
      uShadowColor: { value: new THREE.Color(opts.shadowHex) },
      uSceneTint: { value: new THREE.Color(0xffffff) },
      uRimColor: { value: new THREE.Color("#ffefad") },
      uRimStrength: { value: 0.42 },
      uLightDir2D: { value: new THREE.Vector2(-0.7, 0.7) },
      uHalfSize: { value: new THREE.Vector2(opts.halfSize[0], opts.halfSize[1]) },
      uBottomShade: { value: opts.bottomShade },
      uCrescentThresh: { value: opts.crescentThresh },
      uMap: { value: opts.map ?? null },
      uHasMap: { value: opts.map ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec2 vLocalXY;
      varying vec2 vShapeUv;
      uniform vec2 uHalfSize;
      void main() {
        vLocalXY = position.xy / max(uHalfSize, vec2(1e-4));
        vShapeUv = vLocalXY * 0.5 + 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vLocalXY;
      varying vec2 vShapeUv;
      uniform vec3 uBaseColor;
      uniform vec3 uShadowColor;
      uniform vec3 uSceneTint;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform vec2 uLightDir2D;
      uniform float uBottomShade;
      uniform float uCrescentThresh;
      uniform sampler2D uMap;
      uniform float uHasMap;

      void main() {
        vec2 ldir = normalize(uLightDir2D);
        float ld = dot(vLocalXY, ldir);
        float edgeR = length(vLocalXY);

        // Soft 25% shading crescent on the side away from the scene key light (never black: capped drop)
        float shadowAmt = smoothstep(uCrescentThresh, uCrescentThresh - 0.52, ld);
        vec3 col = mix(uBaseColor, uShadowColor, shadowAmt * 0.85);

        // Gentle vertical gradient (10% darker at bottom on body)
        if (uBottomShade > 0.001) {
          float vGrad = mix(1.0 - uBottomShade, 1.02, clamp(vShapeUv.y, 0.0, 1.0));
          col *= vGrad;
        }

        // Subtle soft highlight on the lit side
        float hi = smoothstep(0.45, 0.92, ld) * smoothstep(0.96, 0.55, edgeR);
        col = mix(col, col * 1.07 + vec3(0.03), hi * 0.45);

        // Outfit / pattern canvas detail overlay
        if (uHasMap > 0.5) {
          vec4 ov = texture2D(uMap, clamp(vShapeUv, 0.0, 1.0));
          col = mix(col, ov.rgb, ov.a);
        }

        // Scene-light color tinting
        col *= uSceneTint;

        // Practical rim light edge stroke on side facing key/rim light
        float rimBand = smoothstep(0.76, 0.94, edgeR) * smoothstep(0.10, 0.65, ld);
        col = mix(col, uRimColor, rimBand * uRimStrength);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: true,
    depthTest: true,
    toneMapped: true,
  });
}

function createFaceDecalMaterial(tex: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: tex },
      uSceneTint: { value: new THREE.Color(0xffffff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D uMap;
      uniform vec3 uSceneTint;
      void main() {
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.12) discard;
        // Keep ink dark while tinting whites/accents subtly with scene ambient
        float luma = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        vec3 tinted = mix(c.rgb, c.rgb * uSceneTint, smoothstep(0.15, 0.75, luma));
        gl_FragColor = vec4(tinted, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: true,
    depthTest: true,
    toneMapped: true,
  });
}

/** Draws modular 2D ink face layer onto transparent 512x512 canvas. */
export function drawModularFace2D(ctx: CanvasRenderingContext2D, state: Face2DState, ink = INK_DEFAULT) {
  const W = 512;
  const cx = 256;
  const ey = 238;
  const my = 344;
  ctx.clearRect(0, 0, W, W);

  const extras = new Set(state.extras ?? []);
  const eyes: Eyes2D = state.eyes ?? "dot";
  const brows: Brows2D = state.brows ?? "flat";
  const mouth: Mouth2D = state.mouth ?? "line";
  const lx = (state.lookX ?? 0) * 14;
  const ly = (state.lookY ?? 0) * 12;
  const bLift = (state.browLift ?? 0) * 20;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Extras under eyes: blush, stubble
  if (extras.has("blush")) {
    ctx.fillStyle = "rgba(244, 114, 140, 0.45)";
    ctx.beginPath();
    ctx.ellipse(134, 294, 34, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(378, 294, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (extras.has("stubble")) {
    ctx.fillStyle = "rgba(55, 45, 42, 0.35)";
    for (let i = 0; i < 24; i++) {
      const sx = 165 + ((i * 37) % 182);
      const sy = 330 + ((i * 29) % 86);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stress lines at temple
  if (extras.has("stress-lines")) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    for (const [x0, y0, x1, y1] of [
      [82, 166, 116, 186],
      [74, 198, 112, 206],
      [96, 138, 126, 168],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  // Sweat drop (animated vertical slide via sweatSlidePx)
  if (extras.has("sweat-drop")) {
    const sy = 152 + (state.sweatSlidePx ?? 0);
    ctx.fillStyle = "#7dd3fc";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(404, sy);
    ctx.quadraticCurveTo(378, sy + 44, 404, sy + 60);
    ctx.quadraticCurveTo(430, sy + 44, 404, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(397, sy + 36, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bandit mask (across eye band)
  if (extras.has("bandit-mask")) {
    ctx.fillStyle = "#1c1917";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    drawRoundedRectPath(ctx, 108, ey - 42, 296, 84, 34);
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  const exL = 186;
  const exR = 326;
  const hasSunglasses = extras.has("sunglasses") || extras.has("sunglasses-sunset");
  if (hasSunglasses) {
    const useSunset = extras.has("sunglasses-sunset") || state.sunglassesStyle === "sunset";
    const drawLens = (x: number) => {
      const g = ctx.createLinearGradient(0, ey - 32, 0, ey + 34);
      if (useSunset) {
        g.addColorStop(0.0, "#f97316");
        g.addColorStop(0.48, "#fbbf24");
        g.addColorStop(0.55, "#38bdf8");
        g.addColorStop(1.0, "#1e3a8a");
      } else {
        // Sleek dark reflective shades appropriate for indoor/night/neutral scenes
        g.addColorStop(0.0, "#0f172a");
        g.addColorStop(0.52, "#1e293b");
        g.addColorStop(1.0, "#334155");
      }
      ctx.fillStyle = g;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 12;
      drawRoundedRectPath(ctx, x - 56, ey - 34, 112, 68, 20);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = useSunset ? "rgba(255,255,255,0.65)" : "rgba(226,232,240,0.48)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 36, ey - 18);
      ctx.lineTo(x - 8, ey + 14);
      ctx.stroke();
    };
    drawLens(exL);
    drawLens(exR);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(exL + 56, ey - 6);
    ctx.lineTo(exR - 56, ey - 6);
    ctx.stroke();
  } else if (eyes === "sleep") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12;
    for (const ex of [exL, exR]) {
      ctx.beginPath();
      ctx.moveTo(ex - 34, ey - 4);
      ctx.quadraticCurveTo(ex, ey + 20, ex + 34, ey - 4);
      ctx.stroke();
    }
  } else if (eyes === "happy") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 13;
    for (const ex of [exL, exR]) {
      ctx.beginPath();
      ctx.moveTo(ex - 36, ey + 10);
      ctx.quadraticCurveTo(ex, ey - 28, ex + 36, ey + 10);
      ctx.stroke();
    }
  } else if (eyes === "squint") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(exL - 28, ey - 20);
    ctx.lineTo(exL + 24, ey);
    ctx.lineTo(exL - 28, ey + 20);
    ctx.moveTo(exR + 28, ey - 20);
    ctx.lineTo(exR - 24, ey);
    ctx.lineTo(exR + 28, ey + 20);
    ctx.stroke();
  } else if (eyes === "wide") {
    for (const ex of [exL, exR]) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 40, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + lx * 0.7, ey + ly * 0.7, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (eyes === "smug") {
    for (const ex of [exL, exR]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex + lx * 0.5, ey + 6, 17, 19, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(ex - 32, ey + 2);
      ctx.lineTo(ex + 32, ey + 2);
      ctx.stroke();
    }
  } else if (eyes === "side") {
    for (const ex of [exL, exR]) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 28, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + (lx !== 0 ? lx : 12), ey + ly * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // "dot" (default classic stickman ovals)
    ctx.fillStyle = ink;
    for (const ex of [exL, exR]) {
      ctx.beginPath();
      ctx.ellipse(ex + lx * 0.6, ey + ly * 0.6, 16, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clear eyeglasses over eyes
  if (extras.has("glasses") && !hasSunglasses) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.fillStyle = "rgba(224, 242, 254, 0.22)";
    for (const ex of [exL, exR]) {
      drawRoundedRectPath(ctx, ex - 50, ey - 32, 100, 64, 16);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(exL + 50, ey - 6);
    ctx.lineTo(exR - 50, ey - 6);
    ctx.stroke();
  }

  // Brows (skip only default flat brows when wearing sunglasses so expressive one-up/angry/raised brows still read)
  if (!hasSunglasses || brows !== "flat") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12;
    const by = (hasSunglasses ? ey - 56 : ey - 52) - bLift;
    if (brows === "raised") {
      ctx.beginPath();
      ctx.moveTo(exL - 32, by - 14);
      ctx.quadraticCurveTo(exL, by - 36, exL + 32, by - 14);
      ctx.moveTo(exR - 32, by - 14);
      ctx.quadraticCurveTo(exR, by - 36, exR + 32, by - 14);
      ctx.stroke();
    } else if (brows === "angry") {
      ctx.beginPath();
      ctx.moveTo(exL - 34, by - 12);
      ctx.lineTo(exL + 30, by + 12);
      ctx.moveTo(exR + 34, by - 12);
      ctx.lineTo(exR - 30, by + 12);
      ctx.stroke();
    } else if (brows === "worried") {
      ctx.beginPath();
      ctx.moveTo(exL - 34, by + 10);
      ctx.lineTo(exL + 28, by - 14);
      ctx.moveTo(exR + 34, by + 10);
      ctx.lineTo(exR - 28, by - 14);
      ctx.stroke();
    } else if (brows === "one-up") {
      ctx.beginPath();
      ctx.moveTo(exL - 32, by + 2);
      ctx.lineTo(exL + 32, by + 2);
      ctx.moveTo(exR - 32, by - 14);
      ctx.quadraticCurveTo(exR, by - 34, exR + 32, by - 14);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(exL - 30, by);
      ctx.lineTo(exL + 30, by);
      ctx.moveTo(exR - 30, by);
      ctx.lineTo(exR + 30, by);
      ctx.stroke();
    }
  }

  // Mustache
  if (extras.has("mustache")) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(cx, my - 26);
    ctx.quadraticCurveTo(cx - 46, my - 30, cx - 64, my + 4);
    ctx.quadraticCurveTo(cx - 28, my - 2, cx, my - 10);
    ctx.quadraticCurveTo(cx + 28, my - 2, cx + 64, my + 4);
    ctx.quadraticCurveTo(cx + 46, my - 30, cx, my - 26);
    ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = ink;
  ctx.lineWidth = 11;
  if (mouth === "smirk") {
    ctx.beginPath();
    ctx.moveTo(cx - 38, my + 4);
    ctx.quadraticCurveTo(cx + 6, my + 12, cx + 44, my - 14);
    ctx.stroke();
  } else if (mouth === "o" || mouth === "talk-o") {
    ctx.fillStyle = "#3f1d28";
    ctx.beginPath();
    ctx.ellipse(cx, my, 24, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouth === "open-shout" || mouth === "talk-a") {
    ctx.fillStyle = "#451520";
    ctx.beginPath();
    ctx.moveTo(cx - 52, my - 18);
    ctx.lineTo(cx + 52, my - 18);
    ctx.quadraticCurveTo(cx + 58, my + 46, cx, my + 48);
    ctx.quadraticCurveTo(cx - 58, my + 46, cx - 52, my - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(cx, my + 24, 28, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouth === "grin-teeth" || mouth === "talk-e") {
    ctx.fillStyle = "#ffffff";
    drawRoundedRectPath(ctx, cx - 60, my - 24, 120, 48, 18);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 58, my);
    ctx.lineTo(cx + 58, my);
    ctx.moveTo(cx - 20, my - 24);
    ctx.lineTo(cx - 20, my + 24);
    ctx.moveTo(cx + 20, my - 24);
    ctx.lineTo(cx + 20, my + 24);
    ctx.stroke();
  } else if (mouth === "grimace") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(cx - 56, my + 8);
    ctx.quadraticCurveTo(cx, my - 18, cx + 56, my + 8);
    ctx.lineTo(cx + 52, my + 32);
    ctx.quadraticCurveTo(cx, my + 12, cx - 52, my + 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    for (const tx of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.moveTo(cx + tx, my - 2);
      ctx.lineTo(cx + tx, my + 24);
      ctx.stroke();
    }
  } else {
    // "line" or "talk-closed"
    ctx.beginPath();
    ctx.moveTo(cx - 38, my + 2);
    ctx.quadraticCurveTo(cx, my + 6, cx + 38, my + 2);
    ctx.stroke();
  }

  if (extras.has("pencil-in-mouth")) {
    ctx.save();
    ctx.translate(cx + 12, my + 4);
    ctx.rotate(-0.14);
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.fillRect(-60, -8, 136, 16);
    ctx.strokeRect(-60, -8, 136, 16);
    ctx.restore();
  }

  if (extras.has("headlamp")) {
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(74, 146);
    ctx.quadraticCurveTo(256, 174, 438, 146);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 152, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(256, 152, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function makeOutfitDetailTexture(cfg: Required<Pick<Character2DConfig, "tieColor" | "collar" | "buttons" | "pocket" | "nameTag" | "badge" | "belt" | "inkColor">>): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  const ink = cfg.inkColor;
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Collar V (drawn near top of body UV y = 0..140 in canvas coords where top=0)
  if (cfg.collar) {
    ctx.fillStyle = "#f8fafc";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(192, 16);
    ctx.lineTo(256, 132);
    ctx.lineTo(320, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Collar flaps
    ctx.fillStyle = "#eef2f7";
    ctx.beginPath();
    ctx.moveTo(186, 16);
    ctx.lineTo(234, 118);
    ctx.lineTo(176, 98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(326, 16);
    ctx.lineTo(278, 118);
    ctx.lineTo(336, 98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Tie
  if (cfg.tieColor) {
    ctx.fillStyle = cfg.tieColor;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(240, 64);
    ctx.lineTo(272, 64);
    ctx.lineTo(282, 265);
    ctx.lineTo(256, 304);
    ctx.lineTo(230, 265);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Buttons along center placket
  if (cfg.buttons > 0) {
    ctx.fillStyle = "#f8fafc";
    ctx.lineWidth = 7;
    for (let i = 0; i < cfg.buttons; i++) {
      const by = 190 + i * 74;
      ctx.beginPath();
      ctx.arc(256, by, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Pocket + tiny red pen tip
  if (cfg.pocket) {
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 8;
    drawRoundedRectPath(ctx, 116, 186, 76, 76, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(166, 162, 14, 28);
    ctx.strokeRect(166, 162, 14, 28);
  }

  // ID badge / name tag on right chest
  if (cfg.badge || cfg.nameTag) {
    ctx.fillStyle = "#fbfbf9";
    ctx.lineWidth = 8;
    drawRoundedRectPath(ctx, 304, 178, 116, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(314, 188, 22, 22);
    ctx.fillStyle = ink;
    ctx.font = "900 24px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cfg.nameTag || "ID", 374, 210);
  }

  // Belt
  if (cfg.belt) {
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(40, 412, 432, 38);
    ctx.fillStyle = "#eab308";
    ctx.lineWidth = 7;
    ctx.strokeRect(228, 408, 56, 46);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

type BezierLimb = {
  visMesh: THREE.Mesh;
  visGeo: THREE.BufferGeometry;
  visMat: THREE.ShaderMaterial;
  shadowMesh: THREE.Mesh;
  shadowGeo: THREE.BufferGeometry;
  endCap: THREE.Mesh;
  handSpark?: THREE.Mesh;
  footGroup?: THREE.Group;
};

const LIMB_SEGS = 16;

function createBezierLimb(inkHex: string, limbPx: number, viewport: THREE.Vector2, shadowMat: THREE.Material, dotRadius: number, withHandSpark: boolean): BezierLimb {
  const vertCount = (LIMB_SEGS + 1) * 2;
  const indices: number[] = [];
  for (let i = 0; i < LIMB_SEGS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = (i + 1) * 2;
    const d = c + 1;
    indices.push(a, b, c, b, d, c);
  }

  const makeGeo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3));
    g.setAttribute("aCenter2D", new THREE.BufferAttribute(new Float32Array(vertCount * 2), 2));
    g.setAttribute("aNormal2D", new THREE.BufferAttribute(new Float32Array(vertCount * 2), 2));
    g.setAttribute("aSide", new THREE.BufferAttribute(new Float32Array(vertCount), 1));
    g.setIndex(indices);
    // Generous static bounds so animated limbs are never frustum-culled
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 3.0);
    return g;
  };

  const visGeo = makeGeo();
  const visMat = createLimbRibbonMaterial(inkHex, limbPx, viewport);
  const visMesh = new THREE.Mesh(visGeo, visMat);
  visMesh.frustumCulled = false;

  const shadowGeo = makeGeo();
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.castShadow = true;
  shadowMesh.frustumCulled = false;

  const endCapMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(inkHex) } },
    vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor;
      void main(){
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    depthWrite: true,
    toneMapped: true,
  });
  const endCap = new THREE.Mesh(new THREE.CircleGeometry(dotRadius, 16), endCapMat);
  endCap.position.z = 0.004;

  let handSpark: THREE.Mesh | undefined;
  if (withHandSpark) {
    // Spec §12 signature 2px white highlight spark on dot-hand
    handSpark = new THREE.Mesh(
      new THREE.CircleGeometry(dotRadius * 0.28, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
    );
    handSpark.position.set(-dotRadius * 0.30, dotRadius * 0.30, 0.006);
    endCap.add(handSpark);
  }

  return { visMesh, visGeo, visMat, shadowMesh, shadowGeo, endCap, handSpark };
}

function updateBezierLimbGeo(
  limb: BezierLimb,
  root: [number, number],
  ctrl: [number, number],
  end: [number, number],
  zOffset: number,
  shadowHalfW = 0.028
) {
  const visPos = limb.visGeo.attributes.position as THREE.BufferAttribute;
  const visCtr = limb.visGeo.attributes.aCenter2D as THREE.BufferAttribute;
  const visNrm = limb.visGeo.attributes.aNormal2D as THREE.BufferAttribute;
  const visSide = limb.visGeo.attributes.aSide as THREE.BufferAttribute;

  const shPos = limb.shadowGeo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i <= LIMB_SEGS; i++) {
    const t = i / LIMB_SEGS;
    const omt = 1 - t;
    const x = omt * omt * root[0] + 2 * omt * t * ctrl[0] + t * t * end[0];
    const y = omt * omt * root[1] + 2 * omt * t * ctrl[1] + t * t * end[1];

    // Derivative of quadratic Bezier
    let dx = 2 * omt * (ctrl[0] - root[0]) + 2 * t * (end[0] - ctrl[0]);
    let dy = 2 * omt * (ctrl[1] - root[1]) + 2 * t * (end[1] - ctrl[1]);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy;
    const ny = dx;

    const v0 = i * 2;
    const v1 = v0 + 1;

    visPos.setXYZ(v0, x - nx * 0.015, y - ny * 0.015, zOffset);
    visPos.setXYZ(v1, x + nx * 0.015, y + ny * 0.015, zOffset);
    visCtr.setXY(v0, x, y);
    visCtr.setXY(v1, x, y);
    visNrm.setXY(v0, nx, ny);
    visNrm.setXY(v1, nx, ny);
    visSide.setX(v0, -1);
    visSide.setX(v1, 1);

    shPos.setXYZ(v0, x - nx * shadowHalfW, y - ny * shadowHalfW, 0);
    shPos.setXYZ(v1, x + nx * shadowHalfW, y + ny * shadowHalfW, 0);
  }
  visPos.needsUpdate = true;
  visCtr.needsUpdate = true;
  visNrm.needsUpdate = true;
  visSide.needsUpdate = true;
  shPos.needsUpdate = true;

  limb.visGeo.computeBoundingBox();
  limb.endCap.position.set(end[0], end[1], zOffset + 0.001);
}

/** Creates a flat 2D hand-inked cylindrical-billboard character with vector meshes, rubber-hose limbs, modular face, scene tint & cast shadow. */
export function createCharacter2D(cfg: Character2DConfig = {}) {
  const H = cfg.H ?? 0.68;
  const rx = H * 0.5;
  const ry = H * 0.46; // 1.0 W x 0.92 H
  const bodyW = (cfg.bodyW ?? 0.90) * H;
  const bodyH = (cfg.bodyH ?? 0.96) * H;
  const legLen = H * 1.08; // 1.0..1.15 H
  const armLen = H * 0.80;
  const ink = cfg.inkColor ?? INK_DEFAULT;
  const headColor = cfg.headColor ?? HEAD_DEFAULT;
  const outfitColor = cfg.outfitColor ?? "#2680b8";
  const hairStyle = cfg.hairStyle ?? "cowlick";
  const hairColor = cfg.hairColor ?? "#5c3d28";
  const bodyShapeKind = cfg.bodyShape ?? "bean";

  const root = new THREE.Group();
  root.userData.qaType = "character";

  const billboardPivot = new THREE.Group();
  root.add(billboardPivot);

  const shadowProxyGroup = new THREE.Group();
  root.add(shadowProxyGroup);

  const viewport = new THREE.Vector2(1080, 1920);

  // Invisible shadow-caster material (writes into shadow map only; zero color/depth write in main pass)
  const shadowCasterMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
  });

  const actorPivot = new THREE.Group();
  billboardPivot.add(actorPivot);

  const shadowActorPivot = new THREE.Group();
  shadowProxyGroup.add(shadowActorPivot);

  // --- Body (centered locally at bodyCenter) ---
  const bodyCenterGroup = new THREE.Group();
  actorPivot.add(bodyCenterGroup);
  const shBodyGroup = new THREE.Group();
  shadowActorPivot.add(shBodyGroup);

  const bodyShape = makeBeanBodyShape(bodyW, bodyH, bodyShapeKind);
  const bodyGeo = new THREE.ShapeGeometry(bodyShape, 32);
  const bodyPts = bodyShape.getPoints(48);
  const bodyOutlineGeo = buildOutlineRibbonGeometry(bodyPts);

  const outfitTex = makeOutfitDetailTexture({
    tieColor: cfg.tieColor ?? "#1b3460",
    collar: cfg.collar ?? true,
    buttons: cfg.buttons ?? 3,
    pocket: cfg.pocket ?? true,
    nameTag: cfg.nameTag ?? "STAFF",
    badge: cfg.badge ?? true,
    belt: cfg.belt ?? false,
    inkColor: ink,
  });

  // Darken outfit hex ~24% for shadow crescent
  const darkBodyHex = "#" + new THREE.Color(outfitColor).multiplyScalar(0.74).getHexString();
  const bodyFillMat = createLitFillMaterial({
    baseHex: outfitColor,
    shadowHex: darkBodyHex,
    halfSize: [bodyW * 0.5, bodyH * 0.5],
    bottomShade: 0.12,
    crescentThresh: 0.12,
    map: outfitTex,
  });
  const bodyOutlineMat = createScreenOutlineMaterial(ink, 7.0, viewport);

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyFillMat);
  const bodyOutlineMesh = new THREE.Mesh(bodyOutlineGeo, bodyOutlineMat);
  bodyOutlineMesh.position.z = -0.002;
  bodyCenterGroup.add(bodyOutlineMesh, bodyMesh);

  const shBodyMesh = new THREE.Mesh(bodyGeo, shadowCasterMat);
  shBodyMesh.castShadow = true;
  shBodyGroup.add(shBodyMesh);

  // --- Head (overlaps top of body by ~10%) ---
  const headGroup = new THREE.Group();
  actorPivot.add(headGroup);
  const shHeadGroup = new THREE.Group();
  shadowActorPivot.add(shHeadGroup);

  const headShape = makeHeadShape(rx, ry);
  const headGeo = new THREE.ShapeGeometry(headShape, 40);
  const headOutlineGeo = buildOutlineRibbonGeometry(headShape.getPoints(48));

  const headFillMat = createLitFillMaterial({
    baseHex: headColor,
    shadowHex: cfg.shadowTint ?? CRESCENT_DEFAULT,
    halfSize: [rx, ry],
    bottomShade: 0.0,
    crescentThresh: -0.18,
  });
  const headOutlineMat = createScreenOutlineMaterial(ink, 7.0, viewport);

  const headMesh = new THREE.Mesh(headGeo, headFillMat);
  headMesh.position.z = 0.010;
  const headOutlineMesh = new THREE.Mesh(headOutlineGeo, headOutlineMat);
  headOutlineMesh.position.z = 0.008;
  headGroup.add(headOutlineMesh, headMesh);

  const shHeadMesh = new THREE.Mesh(headGeo, shadowCasterMat);
  shHeadMesh.castShadow = true;
  shHeadGroup.add(shHeadMesh);

  // Hair cap on top of head
  const hairShape = makeHairShape(hairStyle, rx, ry);
  const hairGeo = new THREE.ShapeGeometry(hairShape, 24);
  const hairOutlineGeo = buildOutlineRibbonGeometry(hairShape.getPoints(36));
  const darkHairHex = "#" + new THREE.Color(hairColor).multiplyScalar(0.75).getHexString();
  const hairFillMat = createLitFillMaterial({
    baseHex: hairColor,
    shadowHex: darkHairHex,
    halfSize: [rx, ry * 1.4],
    bottomShade: 0.05,
    crescentThresh: -0.1,
  });
  const hairOutlineMat = createScreenOutlineMaterial(ink, 6.0, viewport);
  const hairMesh = new THREE.Mesh(hairGeo, hairFillMat);
  hairMesh.position.z = 0.015;
  const hairOutlineMesh = new THREE.Mesh(hairOutlineGeo, hairOutlineMat);
  hairOutlineMesh.position.z = 0.013;
  headGroup.add(hairOutlineMesh, hairMesh);

  const shHairMesh = new THREE.Mesh(hairGeo, shadowCasterMat);
  shHairMesh.castShadow = true;
  shHeadGroup.add(shHairMesh);

  // Optional Hat silhouette (police, captain, beanie, hardhat, crown)
  let hatFillMat: THREE.ShaderMaterial | null = null;
  let hatOutlineMat: THREE.ShaderMaterial | null = null;
  if (cfg.hat && cfg.hat !== "none") {
    const defaultHatCol =
      cfg.hat === "police" || cfg.hat === "captain"
        ? "#1e293b"
        : cfg.hat === "hardhat"
        ? "#f5c518"
        : cfg.hat === "crown"
        ? "#facc15"
        : "#d9342b";
    const hatColor = cfg.hatColor ?? defaultHatCol;
    const darkHatHex = "#" + new THREE.Color(hatColor).multiplyScalar(0.75).getHexString();
    const hatShape = makeHatShape(cfg.hat, rx, ry);
    const hatGeo = new THREE.ShapeGeometry(hatShape, 24);
    const hatOutlineGeo = buildOutlineRibbonGeometry(hatShape.getPoints(36));
    hatFillMat = createLitFillMaterial({
      baseHex: hatColor,
      shadowHex: darkHatHex,
      halfSize: [rx * 1.12, ry * 1.45],
      bottomShade: 0.08,
      crescentThresh: -0.08,
    });
    hatOutlineMat = createScreenOutlineMaterial(ink, 6.5, viewport);
    const hatMesh = new THREE.Mesh(hatGeo, hatFillMat);
    hatMesh.position.z = 0.020;
    const hatOutlineMesh = new THREE.Mesh(hatOutlineGeo, hatOutlineMat);
    hatOutlineMesh.position.z = 0.019;
    headGroup.add(hatOutlineMesh, hatMesh);
    if (cfg.hat === "police" || cfg.hat === "captain") {
      // Gold cap emblem + dark visor band so officer cap reads cleanly
      const capBand = new THREE.Mesh(
        new THREE.PlaneGeometry(rx * 1.88, ry * 0.14),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      capBand.position.set(0, ry * 0.46, 0.022);
      const capBadge = new THREE.Mesh(
        new THREE.CircleGeometry(rx * 0.14, 12),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      capBadge.position.set(0, ry * 0.84, 0.022);
      headGroup.add(capBand, capBadge);
    }
    const shHatMesh = new THREE.Mesh(hatGeo, shadowCasterMat);
    shHatMesh.castShadow = true;
    shHeadGroup.add(shHatMesh);
  }

  // Modular 2D Face layer
  const [faceCanvas, faceCtx] = makeCanvas(512, 512);
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = createFaceDecalMaterial(faceTex);
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(rx * 1.92, ry * 1.92), faceMat);
  facePlane.position.z = 0.018;
  headGroup.add(facePlane);

  // --- Limbs (rubber-hose quadratic Bezier) & Feet ---
  const handRadius = H * 0.06; // 0.12 H diameter
  const armL = createBezierLimb(ink, 6.0, viewport, shadowCasterMat, handRadius, true);
  const armR = createBezierLimb(ink, 6.0, viewport, shadowCasterMat, handRadius, true);
  const legL = createBezierLimb(ink, 6.0, viewport, shadowCasterMat, H * 0.025, false);
  const legR = createBezierLimb(ink, 6.0, viewport, shadowCasterMat, H * 0.025, false);

  actorPivot.add(armL.visMesh, armL.endCap, armR.visMesh, armR.endCap, legL.visMesh, legL.endCap, legR.visMesh, legR.endCap);
  shadowActorPivot.add(armL.shadowMesh, armR.shadowMesh, legL.shadowMesh, legR.shadowMesh);

  // World-space hand sockets (updated each frame in animateCharacter2D for exact prop gripping)
  const handSocketL = new THREE.Object3D();
  const handSocketR = new THREE.Object3D();
  actorPivot.add(handSocketL, handSocketR);

  // Rounded half-capsule nub feet (0.18 H long)
  const footShape = makeFootNubShape(H * 0.18, H * 0.075);
  const footGeo = new THREE.ShapeGeometry(footShape, 16);
  const footMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(ink) } },
    vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor;
      void main(){
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    depthWrite: true,
    toneMapped: true,
  });
  const footL = new THREE.Mesh(footGeo, footMat);
  const footR = new THREE.Mesh(footGeo, footMat);
  actorPivot.add(footL, footR);

  const shFootL = new THREE.Mesh(footGeo, shadowCasterMat);
  const shFootR = new THREE.Mesh(footGeo, shadowCasterMat);
  shFootL.castShadow = true;
  shFootR.castShadow = true;
  shadowActorPivot.add(shFootL, shFootR);

  let lastFaceKey = "";
  const setFace = (state: Face2DState) => {
    const key = JSON.stringify({
      e: state.eyes ?? "dot",
      b: state.brows ?? "flat",
      m: state.mouth ?? "line",
      x: state.extras ?? [],
      ss: state.sunglassesStyle ?? "dark",
      lx: +(state.lookX ?? 0).toFixed(2),
      ly: +(state.lookY ?? 0).toFixed(2),
      bl: +(state.browLift ?? 0).toFixed(2),
      sw: Math.round(state.sweatSlidePx ?? 0),
    });
    if (key === lastFaceKey) return;
    lastFaceKey = key;
    drawModularFace2D(faceCtx, state, ink);
    faceTex.needsUpdate = true;
  };
  setFace({ eyes: "dot", brows: "flat", mouth: "line" });

  // Head pivot compatibility for qa/focus tracking
  const headPivot = headGroup;
  const torsoPivot = bodyCenterGroup;

  return {
    H,
    rx,
    ry,
    bodyW,
    bodyH,
    legLen,
    armLen,
    root,
    billboardPivot,
    actorPivot,
    shadowProxyGroup,
    shadowActorPivot,
    headGroup,
    shHeadGroup,
    bodyCenterGroup,
    shBodyGroup,
    headPivot,
    torsoPivot,
    armL,
    armR,
    handSocketL,
    handSocketR,
    legL,
    legR,
    footL,
    footR,
    shFootL,
    shFootR,
    viewport,
    materials: {
      headFillMat,
      bodyFillMat,
      hairFillMat,
      faceMat,
      headOutlineMat,
      bodyOutlineMat,
      hairOutlineMat,
      hatFillMat,
      hatOutlineMat,
    },
    setFace,
  };
}

export type Character2DRig = ReturnType<typeof createCharacter2D>;

export const snapPoseProgress = (s: number, tStart: number, frames = 4, fps = 30): number =>
  Math.max(0, Math.min(1, (s - tStart) / Math.max(0.01, frames / fps)));

export const impactSquash = (s: number, tImpact: number, kind: "land" | "jump" = "land"): number => {
  const dt = s - tImpact;
  if (dt < 0 || dt > 0.22) return 0;
  if (kind === "jump") return dt < 0.08 ? 0.15 : 0.15 * (1 - (dt - 0.08) / 0.14);
  if (dt < 0.067) return -0.20;
  return 0.08 * (1 - (dt - 0.067) / 0.153);
};

export const holdAndHitTime = (s: number, tHoldStart: number, holdFrames = 12, fps = 30): number => {
  const holdDur = holdFrames / fps;
  if (s < tHoldStart) return s;
  if (s < tHoldStart + holdDur) return tHoldStart;
  return s - holdDur;
};

const _tmpCharPos = new THREE.Vector3();
const _tmpCamPos = new THREE.Vector3();
const _tmpCamRight = new THREE.Vector3();
const _tmpCamUp = new THREE.Vector3();
const _tmpLightVec = new THREE.Vector3();

/** Updates cylindrical Y-billboard, scene-light tint, key-light shading direction, screen-pixel stroke clamping, rubber-hose pose, and shadow proxy. */
export function animateCharacter2D(
  c: Character2DRig,
  camera: THREE.PerspectiveCamera,
  opts: {
    s: number;
    pose?: Pose2DName;
    poseProgress?: number; // 0..1 snap transition (applies easeOutBack internally if < 1)
    walkPhase?: number; // continuous time or phase for 12-frame walk cycle
    sweepPhase?: number; // continuous time or phase for sweeping loop
    carryHand?: "left" | "right"; // hand used for carry-bag / walk-carry (default "right")
    holdTargetL?: [number, number]; // optional actor-local [x, y] override for left hand
    holdTargetR?: [number, number]; // optional actor-local [x, y] override for right hand
    facing?: number; // +1 right, -1 left, 0 front (auto-flips feet & gaze slightly)
    seatedY?: number; // chair seat height (default 0.60)
    squash?: number; // -0.2..0.2 volume-preserving
    bodyTilt?: number;
    headTilt?: number;
    face?: Face2DState;
    keyLightPos?: THREE.Vector3;
    keyLightColor?: THREE.ColorRepresentation;
    sceneAmbientTint?: THREE.ColorRepresentation;
    rimColor?: THREE.ColorRepresentation;
    rimStrength?: number;
    viewportSize?: [number, number];
  }
) {
  const { s, pose = "stand" } = opts;
  const vpW = opts.viewportSize?.[0] ?? 1080;
  const vpH = opts.viewportSize?.[1] ?? 1920;
  c.viewport.set(vpW, vpH);

  // 1. Cylindrical Y-billboard (rotate around world Y only so character stays upright on camera tilts)
  c.root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  c.root.getWorldPosition(_tmpCharPos);
  camera.getWorldPosition(_tmpCamPos);
  const dxCam = _tmpCamPos.x - _tmpCharPos.x;
  const dzCam = _tmpCamPos.z - _tmpCharPos.z;
  const targetWorldYaw = Math.atan2(dxCam, dzCam);
  c.billboardPivot.rotation.y = targetWorldYaw - c.root.rotation.y;

  // Shadow proxy faces the key light around world Y so stick limbs always cast full-width shadows
  const keyPos = opts.keyLightPos ?? new THREE.Vector3(-3.8, 4.5, -0.6);
  const dxLight = keyPos.x - _tmpCharPos.x;
  const dzLight = keyPos.z - _tmpCharPos.z;
  const lightWorldYaw = Math.atan2(dxLight, dzLight);
  c.shadowProxyGroup.rotation.y = lightWorldYaw - c.root.rotation.y;

  // 2. Project key light direction into camera screen space for shading crescent & rim
  _tmpCamRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
  _tmpCamUp.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();
  _tmpLightVec.subVectors(keyPos, _tmpCharPos).normalize();
  const lx2D = _tmpLightVec.dot(_tmpCamRight);
  const ly2D = _tmpLightVec.dot(_tmpCamUp);
  const lLen = Math.hypot(lx2D, ly2D) || 1;
  const lDirX = lx2D / lLen;
  const lDirY = ly2D / lLen;

  // 3. Clamp screen-pixel outline thickness (5..9 px, 7 px at medium shot)
  const dist = Math.max(0.8, _tmpCamPos.distanceTo(_tmpCharPos));
  const fovRad = THREE.MathUtils.degToRad(camera.fov || 42);
  const headPx = (c.H / (2 * dist * Math.tan(fovRad * 0.5))) * vpH;
  const outlinePx = Math.max(5.0, Math.min(9.0, headPx * 0.029 * (vpW / 1080)));
  const limbPx = Math.max(5.0, Math.min(8.5, outlinePx * 0.86));

  c.materials.headOutlineMat.uniforms.uStrokePx.value = outlinePx;
  c.materials.bodyOutlineMat.uniforms.uStrokePx.value = outlinePx;
  c.materials.hairOutlineMat.uniforms.uStrokePx.value = Math.max(5.0, outlinePx * 0.88);
  if (c.materials.hatOutlineMat) c.materials.hatOutlineMat.uniforms.uStrokePx.value = Math.max(5.0, outlinePx * 0.92);
  c.armL.visMat.uniforms.uWidthPx.value = limbPx;
  c.armR.visMat.uniforms.uWidthPx.value = limbPx;
  c.legL.visMat.uniforms.uWidthPx.value = limbPx * 1.05;
  c.legR.visMat.uniforms.uWidthPx.value = limbPx * 1.05;

  // 4. Scene-light tint & rim updates
  const tintCol = new THREE.Color(opts.sceneAmbientTint ?? "#eef6ee");
  const rimCol = new THREE.Color(opts.rimColor ?? "#ffefad");
  const rimStr = opts.rimStrength ?? 0.36;

  for (const m of [c.materials.headFillMat, c.materials.bodyFillMat, c.materials.hairFillMat, c.materials.hatFillMat]) {
    if (!m) continue;
    m.uniforms.uLightDir2D.value.set(lDirX, lDirY);
    m.uniforms.uSceneTint.value.copy(tintCol);
    m.uniforms.uRimColor.value.copy(rimCol);
    m.uniforms.uRimStrength.value = rimStr;
  }
  c.materials.faceMat.uniforms.uSceneTint.value.copy(tintCol);

  // 5. Idle breathing + natural blink + squash/stretch
  const seed = Math.abs(_tmpCharPos.x * 1.7 + _tmpCharPos.z * 0.9);
  const breathe = Math.sin(s * (0.4 * Math.PI * 2) + seed) * 0.015;
  const blinkNow = (s + seed * 0.31) % 3.4 > 3.33; // ~2 frames blink every 3.4s
  const sq = (opts.squash ?? 0) + breathe;
  const scaleY = 1 + sq;
  const scaleX = 1 / Math.max(0.65, scaleY);

  const pSnap = opts.poseProgress !== undefined ? easeOutBack(opts.poseProgress) : 1.0;
  const facing = opts.facing ?? 0; // +1 right, -1 left, 0 front

  // Baseline body and head heights
  const H = c.H;
  const legRootY = c.legLen; // ~0.734 standing
  let bodyBottomY = legRootY - 0.03;
  let bodyBob = 0;
  let bodyTilt = opts.bodyTilt ?? 0;
  let headBob = Math.sin(s * 2.5 + seed) * 0.006;

  // Limb endpoints in actorPivot space
  const hipLX = -c.bodyW * 0.22;
  const hipRX = c.bodyW * 0.22;
  let hipY = legRootY + 0.02;

  let footPosL: [number, number] = [hipLX - 0.03, 0.0];
  let footPosR: [number, number] = [hipRX + 0.03, 0.0];
  let kneeCtrlL: [number, number] = [hipLX - 0.02, hipY * 0.52];
  let kneeCtrlR: [number, number] = [hipRX + 0.02, hipY * 0.52];
  let legZOffset = -0.005;
  let footZOffset = -0.004;
  let footDirL = facing < -0.2 ? -1 : facing > 0.2 ? 1 : -1;
  let footDirR = facing < -0.2 ? -1 : 1;

  let shY = bodyBottomY + c.bodyH * 0.72;
  const shLX = -c.bodyW * 0.44;
  const shRX = c.bodyW * 0.44;
  let armCtrlL: [number, number] = [shLX - 0.14, shY - c.armLen * 0.45];
  let armEndL: [number, number] = [shLX - 0.10, shY - c.armLen * 0.90];
  let armCtrlR: [number, number] = [shRX + 0.14, shY - c.armLen * 0.45];
  let armEndR: [number, number] = [shRX + 0.10, shY - c.armLen * 0.90];

  if (pose === "walk" || pose === "walk-carry") {
    // 12-frame bouncy walk cycle @ 30fps -> 0.4s period (2.5 Hz)
    const wPhase = (opts.walkPhase ?? s) * 2.5 * Math.PI * 2;
    const sw = Math.sin(wPhase);
    const liftL = Math.max(0, Math.cos(wPhase)) * H * 0.14;
    const liftR = Math.max(0, -Math.cos(wPhase)) * H * 0.14;
    bodyBob = Math.abs(Math.cos(wPhase)) * (H * 0.045);
    bodyBottomY += bodyBob;
    hipY += bodyBob;
    shY += bodyBob;
    bodyTilt += (facing >= 0 ? -0.05 : 0.05);

    const strideX = H * 0.28;
    const dir = facing === 0 ? 1 : Math.sign(facing);
    footPosL = [hipLX * 0.35 + sw * strideX * dir, liftL];
    footPosR = [hipRX * 0.35 - sw * strideX * dir, liftR];
    kneeCtrlL = [(hipLX * 0.35 + footPosL[0]) * 0.5 + dir * 0.11, (hipY + liftL) * 0.54];
    kneeCtrlR = [(hipRX * 0.35 + footPosR[0]) * 0.5 + dir * 0.07, (hipY + liftR) * 0.54];
    footDirL = dir;
    footDirR = dir;

    const armSw = sw * H * 0.30;
    if (pose === "walk-carry") {
      const carryLeft = opts.carryHand === "left";
      if (carryLeft) {
        armCtrlL = [shLX - 0.22, shY - 0.18];
        armEndL = [shLX - 0.16, bodyBottomY + 0.04 + bodyBob * 0.6];
        armEndR = [shRX * 0.75 + armSw * dir, shY - c.armLen * 0.82 + Math.abs(sw) * 0.06];
        armCtrlR = [(shRX + armEndR[0]) * 0.5 - dir * 0.08, (shY + armEndR[1]) * 0.52];
      } else {
        armEndL = [shLX * 0.75 - armSw * dir, shY - c.armLen * 0.82 + Math.abs(sw) * 0.06];
        armCtrlL = [(shLX + armEndL[0]) * 0.5 - dir * 0.08, (shY + armEndL[1]) * 0.52];
        armCtrlR = [shRX + 0.22, shY - 0.18];
        armEndR = [shRX + 0.16, bodyBottomY + 0.04 + bodyBob * 0.6];
      }
    } else {
      armEndL = [shLX * 0.75 - armSw * dir, shY - c.armLen * 0.82 + Math.abs(sw) * 0.06];
      armCtrlL = [(shLX + armEndL[0]) * 0.5 - dir * 0.08, (shY + armEndL[1]) * 0.52];
      armEndR = [shRX * 0.75 + armSw * dir, shY - c.armLen * 0.82 + Math.abs(sw) * 0.06];
      armCtrlR = [(shRX + armEndR[0]) * 0.5 - dir * 0.08, (shY + armEndR[1]) * 0.52];
    }
  } else if (pose === "sit") {
    const seatY = opts.seatedY ?? 0.625;
    bodyBottomY = seatY + 0.01;
    // Place knees & lower legs cleanly in front of 3D chair/airplane seat edge (+0.36Z) so legs never clip through the seat cushion
    hipY = seatY - 0.02;
    legZOffset = 0.36;
    footZOffset = 0.38;
    shY = bodyBottomY + c.bodyH * 0.72;
    footPosL = [hipLX - 0.04, 0.06];
    footPosR = [hipRX + 0.04, 0.06];
    kneeCtrlL = [hipLX - 0.05, seatY - 0.14];
    kneeCtrlR = [hipRX + 0.05, seatY - 0.14];
    footDirL = -1;
    footDirR = 1;
    // Relaxed seated arms resting forward near desk/lap level
    armCtrlL = [shLX - 0.16, shY - 0.24];
    armEndL = [shLX + 0.08, seatY + 0.34];
    armCtrlR = [shRX + 0.16, shY - 0.24];
    armEndR = [shRX - 0.08, seatY + 0.34];
  } else if (pose === "hand-on-hip") {
    armCtrlL = [shLX - 0.24 * pSnap, shY - 0.16];
    armEndL = [shLX + 0.02, bodyBottomY + c.bodyH * 0.22];
    armCtrlR = [shRX + 0.12, shY - c.armLen * 0.45];
    armEndR = [shRX + 0.08, shY - c.armLen * 0.88];
  } else if (pose === "arms-crossed") {
    armCtrlL = [shLX - 0.16 * pSnap, shY - 0.22];
    armEndL = [shRX * 0.45 * pSnap, shY - 0.24];
    armCtrlR = [shRX + 0.16 * pSnap, shY - 0.26];
    armEndR = [shLX * 0.45 * pSnap, shY - 0.28];
  } else if (pose === "point") {
    armCtrlL = [shLX - 0.12, shY - c.armLen * 0.45];
    armEndL = [shLX - 0.08, shY - c.armLen * 0.88];
    armCtrlR = [shRX + c.armLen * 0.45 * pSnap, shY + 0.06];
    armEndR = [shRX + c.armLen * 0.96 * pSnap, shY + 0.14 * pSnap];
  } else if (pose === "shrug") {
    armCtrlL = [shLX - 0.24 * pSnap, shY - 0.18];
    armEndL = [shLX - 0.34 * pSnap, shY + 0.10 * pSnap];
    armCtrlR = [shRX + 0.24 * pSnap, shY - 0.18];
    armEndR = [shRX + 0.34 * pSnap, shY + 0.10 * pSnap];
    headBob -= 0.03 * pSnap;
  } else if (pose === "wave") {
    const wv = Math.sin(s * 9.0) * 0.09;
    armCtrlL = [shLX - 0.12, shY - c.armLen * 0.45];
    armEndL = [shLX - 0.08, shY - c.armLen * 0.88];
    armCtrlR = [shRX + 0.22 * pSnap, shY + 0.12 * pSnap];
    armEndR = [shRX + (0.28 + wv) * pSnap, shY + 0.46 * pSnap];
  } else if (pose === "facepalm") {
    const hy = bodyBottomY + c.bodyH * 0.90 + c.ry;
    armCtrlR = [shRX + 0.16 * pSnap, shY + 0.10];
    armEndR = [0.05 * pSnap, hy + 0.02 * pSnap];
  } else if (pose === "sit-on-edge") {
    const seatY = opts.seatedY ?? 0.95;
    bodyBottomY = seatY - 0.02;
    hipY = seatY + 0.05;
    legZOffset = 0.26;
    footZOffset = 0.26;
    shY = bodyBottomY + c.bodyH * 0.72;
    const sw = Math.sin(s * 3.0) * 0.05;
    footPosL = [hipLX - 0.04 + sw, seatY - 0.56];
    footPosR = [hipRX + 0.04 - sw, seatY - 0.56];
    kneeCtrlL = [hipLX - 0.10, hipY - 0.18];
    kneeCtrlR = [hipRX + 0.10, hipY - 0.18];
    armCtrlL = [shLX - 0.14, shY - 0.20];
    armEndL = [shLX - 0.04, seatY + 0.02];
    armCtrlR = [shRX + 0.14, shY - 0.20];
    armEndR = [shRX + 0.04, seatY + 0.02];
  } else if (pose === "lean-on-object") {
    const dir = facing < 0 ? -1 : 1;
    bodyTilt = -0.16 * dir;
    armCtrlR = [shRX + 0.18 * dir, shY - 0.14];
    armEndR = [shRX + 0.34 * dir, shY - 0.12];
    footPosL = [hipLX - 0.06, 0.0];
    footPosR = [hipRX + 0.02, 0.04];
    kneeCtrlR = [hipRX + 0.14, hipY * 0.52];
  } else if (pose === "float" || pose === "sleep-float") {
    const driftY = Math.sin(s * 1.4 + seed) * 0.12;
    const lag = s - 0.2;
    bodyBottomY += 0.22 + driftY;
    hipY += 0.22 + driftY;
    shY += 0.22 + driftY;
    bodyTilt = (pose === "sleep-float" ? 0.35 : 0.12) + Math.sin(lag * 1.1) * 0.08;
    footPosL = [hipLX - 0.12, bodyBottomY - c.legLen * 0.72 + Math.sin(lag * 1.6) * 0.08];
    footPosR = [hipRX + 0.12, bodyBottomY - c.legLen * 0.68 + Math.cos(lag * 1.5) * 0.08];
    kneeCtrlL = [hipLX - 0.18, hipY - 0.34];
    kneeCtrlR = [hipRX + 0.18, hipY - 0.34];
    armCtrlL = [shLX - 0.24, shY - 0.12 + Math.sin(lag * 1.8) * 0.06];
    armEndL = [shLX - 0.32, shY - 0.36 + Math.sin(lag * 1.8) * 0.10];
    armCtrlR = [shRX + 0.24, shY - 0.12 + Math.cos(lag * 1.7) * 0.06];
    armEndR = [shRX + 0.32, shY - 0.36 + Math.cos(lag * 1.7) * 0.10];
  } else if (pose === "crawl") {
    const dir = facing < 0 ? -1 : 1;
    const cy = Math.sin(s * 9.0) * 0.04;
    bodyTilt = -1.22 * dir;
    bodyBottomY = 0.28;
    hipY = 0.24;
    shY = 0.42;
    footPosL = [-0.28 * dir + cy, 0.02];
    footPosR = [-0.40 * dir - cy, 0.04];
    kneeCtrlL = [-0.20 * dir, 0.22];
    kneeCtrlR = [-0.30 * dir, 0.24];
    armCtrlL = [0.24 * dir, 0.24];
    armEndL = [0.30 * dir - cy, 0.02];
    armCtrlR = [0.36 * dir, 0.24];
    armEndR = [0.42 * dir + cy, 0.02];
  } else if (pose === "dig") {
    // 2-pose shovel loop with clean diagonal shaft alignment for two-hand tool attachment
    const dir = facing < 0 ? -1 : 1;
    const digPhase = Math.sin(s * 7.5);
    bodyTilt = digPhase > 0 ? -0.16 * dir : 0.06 * dir;
    const upperPos: [number, number] = [0.14 * dir + digPhase * 0.06, bodyBottomY + 0.24];
    const lowerPos: [number, number] = [0.34 * dir + digPhase * 0.12, bodyBottomY + 0.02];
    if (dir >= 0) {
      armCtrlL = [shLX + 0.12, shY - 0.18];
      armEndL = upperPos;
      armCtrlR = [shRX + 0.16, shY - 0.22];
      armEndR = lowerPos;
    } else {
      armCtrlR = [shRX - 0.12, shY - 0.18];
      armEndR = upperPos;
      armCtrlL = [shLX - 0.16, shY - 0.22];
      armEndL = lowerPos;
    }
  } else if (pose === "sweep") {
    // Upright rhythmic two-handed broom sweep along diagonal shaft line
    const dir = facing < 0 ? -1 : 1;
    const sw = Math.sin((opts.sweepPhase ?? s) * 6.5);
    bodyTilt = -0.08 * dir + sw * 0.03;
    const upperPos: [number, number] = [0.06 * dir + sw * 0.05, shY - 0.08];
    const lowerPos: [number, number] = [0.34 * dir + sw * 0.18, bodyBottomY + 0.08];
    if (dir >= 0) {
      armCtrlL = [shLX + 0.14, shY - 0.14];
      armEndL = upperPos;
      armCtrlR = [shRX + 0.20, shY - 0.20];
      armEndR = lowerPos;
    } else {
      armCtrlR = [shRX - 0.14, shY - 0.14];
      armEndR = upperPos;
      armCtrlL = [shLX - 0.20, shY - 0.20];
      armEndL = lowerPos;
    }
  } else if (pose === "carry-bag") {
    const dir = facing < 0 ? -1 : 1;
    bodyTilt = 0.06 * dir;
    if (opts.carryHand === "left") {
      armCtrlL = [shLX - 0.22, shY - 0.18];
      armEndL = [shLX - 0.16, bodyBottomY + 0.04];
      armCtrlR = [shRX + 0.12, shY - c.armLen * 0.45];
      armEndR = [shRX + 0.08, shY - c.armLen * 0.86];
    } else {
      armCtrlL = [shLX - 0.12, shY - c.armLen * 0.45];
      armEndL = [shLX - 0.08, shY - c.armLen * 0.86];
      armCtrlR = [shRX + 0.22, shY - 0.18];
      armEndR = [shRX + 0.16, bodyBottomY + 0.04];
    }
  } else if (pose === "hold-phone" || pose === "drink") {
    const dir = facing < 0 ? -1 : 1;
    if (opts.seatedY !== undefined) {
      const seatY = opts.seatedY;
      bodyBottomY = seatY + 0.01;
      hipY = seatY - 0.02;
      legZOffset = 0.36;
      footZOffset = 0.38;
      shY = bodyBottomY + c.bodyH * 0.72;
      footPosL = [hipLX - 0.04, 0.06];
      footPosR = [hipRX + 0.04, 0.06];
      kneeCtrlL = [hipLX - 0.05, seatY - 0.14];
      kneeCtrlR = [hipRX + 0.05, seatY - 0.14];
      footDirL = -1;
      footDirR = 1;
      armCtrlL = [shLX - 0.16, shY - 0.24];
      armEndL = [shLX + 0.08, seatY + 0.34];
    }
    armCtrlR = [shRX + 0.22 * dir * pSnap, shY - 0.06];
    armEndR = [0.12 * dir * pSnap, shY + (pose === "drink" ? 0.24 : 0.08) * pSnap];
  } else if (pose === "jump-out-of-hole") {
    bodyBottomY += 0.34 * pSnap;
    hipY += 0.34 * pSnap;
    shY += 0.34 * pSnap;
    footPosL = [hipLX - 0.14, bodyBottomY - 0.42];
    footPosR = [hipRX + 0.14, bodyBottomY - 0.36];
    kneeCtrlL = [hipLX - 0.22, hipY - 0.14];
    kneeCtrlR = [hipRX + 0.22, hipY - 0.14];
    armCtrlL = [shLX - 0.22, shY + 0.22];
    armEndL = [shLX - 0.28, shY + 0.52];
    armCtrlR = [shRX + 0.22, shY + 0.22];
    armEndR = [shRX + 0.28, shY + 0.52];
  } else if (pose === "dive-into-hole") {
    const flail = Math.sin(s * 16.0) * 0.12;
    bodyTilt = 2.85;
    bodyBottomY = 0.56;
    hipY = bodyBottomY + c.bodyH * 0.9;
    shY = bodyBottomY + 0.24;
    footPosL = [hipLX - 0.12 + flail, hipY + 0.52];
    footPosR = [hipRX + 0.12 - flail, hipY + 0.56];
    kneeCtrlL = [hipLX - 0.18, hipY + 0.28];
    kneeCtrlR = [hipRX + 0.18, hipY + 0.28];
    armCtrlL = [shLX - 0.10, shY - 0.24];
    armEndL = [shLX - 0.04, shY - 0.44];
    armCtrlR = [shRX + 0.10, shY - 0.24];
    armEndR = [shRX + 0.04, shY - 0.44];
  } else if (pose === "shout-with-fist-up") {
    armCtrlR = [shRX + 0.20 * pSnap, shY + 0.18 * pSnap];
    armEndR = [shRX + 0.14 * pSnap, shY + 0.56 * pSnap];
    armCtrlL = [shLX - 0.18, shY - 0.22];
    armEndL = [shLX - 0.14, shY - 0.48];
    headBob += 0.02 * pSnap;
  } else if (pose === "peek-from-behind") {
    const dir = facing < 0 ? -1 : 1;
    bodyTilt = -0.22 * dir;
    armCtrlR = [shRX + 0.20 * dir, shY - 0.06];
    armEndR = [shRX + 0.30 * dir, shY + 0.04];
  } else if (pose === "sneak") {
    const wPhase = (opts.walkPhase ?? s) * 1.6 * Math.PI * 2;
    const sw = Math.sin(wPhase);
    const dir = facing === 0 ? 1 : Math.sign(facing);
    bodyBottomY -= 0.10;
    hipY -= 0.10;
    shY -= 0.10;
    bodyTilt = -0.24 * dir;
    footPosL = [hipLX * 0.4 + sw * H * 0.24 * dir, Math.max(0, Math.cos(wPhase)) * 0.09];
    footPosR = [hipRX * 0.4 - sw * H * 0.24 * dir, Math.max(0, -Math.cos(wPhase)) * 0.09];
    kneeCtrlL = [(hipLX * 0.4 + footPosL[0]) * 0.5 + dir * 0.16, (hipY + footPosL[1]) * 0.56];
    kneeCtrlR = [(hipRX * 0.4 + footPosR[0]) * 0.5 + dir * 0.16, (hipY + footPosR[1]) * 0.56];
    armCtrlL = [shLX - 0.18 * dir, shY - 0.06];
    armEndL = [shLX - 0.04 * dir, shY - 0.22];
    armCtrlR = [shRX + 0.18 * dir, shY - 0.06];
    armEndR = [shRX + 0.32 * dir, shY - 0.16];
  }

  // Body & Head positioning (10% neck overlap!)
  const bodyCenterY = bodyBottomY + c.bodyH * 0.5;
  c.bodyCenterGroup.position.set(0, bodyCenterY, 0);
  c.bodyCenterGroup.rotation.z = bodyTilt;
  c.bodyCenterGroup.scale.set(scaleX, scaleY, 1);
  c.shBodyGroup.position.copy(c.bodyCenterGroup.position);
  c.shBodyGroup.rotation.copy(c.bodyCenterGroup.rotation);
  c.shBodyGroup.scale.copy(c.bodyCenterGroup.scale);

  const headCenterY = bodyBottomY + c.bodyH * 0.90 + c.ry + headBob;
  c.headGroup.position.set(-Math.sin(bodyTilt) * (c.bodyH * 0.45), headCenterY, 0);
  c.headGroup.rotation.z = opts.headTilt ?? bodyTilt * 0.5;
  c.headGroup.scale.set(1 + (scaleX - 1) * 0.5, 1 + (scaleY - 1) * 0.5, 1);
  c.shHeadGroup.position.copy(c.headGroup.position);
  c.shHeadGroup.rotation.copy(c.headGroup.rotation);
  c.shHeadGroup.scale.copy(c.headGroup.scale);

  if (opts.holdTargetL) {
    armEndL = opts.holdTargetL;
    armCtrlL = [(shLX + armEndL[0]) * 0.5 - 0.10, (shY + armEndL[1]) * 0.5 - 0.08];
  }
  if (opts.holdTargetR) {
    armEndR = opts.holdTargetR;
    armCtrlR = [(shRX + armEndR[0]) * 0.5 + 0.10, (shY + armEndR[1]) * 0.5 - 0.08];
  }

  // Update Bezier limbs (arms in front at z=+0.022 so crossed/facepalm hands sit cleanly over body/head; legs behind body at z=-0.005 or forward in front of chair when seated)
  updateBezierLimbGeo(c.armL, [shLX, shY], armCtrlL, armEndL, 0.022, 0.025);
  updateBezierLimbGeo(c.armR, [shRX, shY], armCtrlR, armEndR, 0.022, 0.025);
  updateBezierLimbGeo(c.legL, [hipLX, hipY], kneeCtrlL, footPosL, legZOffset, 0.028);
  updateBezierLimbGeo(c.legR, [hipRX, hipY], kneeCtrlR, footPosR, legZOffset, 0.028);

  c.handSocketL.position.set(armEndL[0], armEndL[1], 0.028);
  c.handSocketR.position.set(armEndR[0], armEndR[1], 0.028);

  // Update nub feet
  c.footL.position.set(footPosL[0], footPosL[1], footZOffset);
  c.footL.scale.x = footDirL;
  c.footR.position.set(footPosR[0], footPosR[1], footZOffset);
  c.footR.scale.x = footDirR;
  c.shFootL.position.set(footPosL[0], footPosL[1], 0);
  c.shFootL.scale.x = footDirL;
  c.shFootR.position.set(footPosR[0], footPosR[1], 0);
  c.shFootR.scale.x = footDirR;

  // Update modular face
  const fState = opts.face ?? {};
  const hasShades = Boolean(fState.extras?.includes("sunglasses") || fState.extras?.includes("sunglasses-sunset"));
  const resolvedEyes: Eyes2D = blinkNow && !hasShades ? "sleep" : fState.eyes ?? "dot";
  const autoLookX = fState.lookX ?? (facing !== 0 ? facing * 0.45 : 0);
  c.setFace({
    ...fState,
    eyes: resolvedEyes,
    lookX: autoLookX,
    sweatSlidePx: fState.sweatSlidePx ?? ((s * 30 * 4) % 44),
  });
  c.root.updateMatrixWorld(true);
}

const _tmpAttachHand = new THREE.Vector3();
const _tmpAttachHand2 = new THREE.Vector3();
const _tmpAttachLocal = new THREE.Vector3();

/** Returns the exact 3D world-space position of a 2D character's left or right dot-hand. */
export function getHandWorldPosition2D(
  c: Character2DRig,
  hand: "left" | "right" = "right",
  out = new THREE.Vector3()
): THREE.Vector3 {
  c.root.updateMatrixWorld(true);
  const sock = hand === "left" ? c.handSocketL : c.handSocketR;
  return sock.getWorldPosition(out);
}

/**
 * Anchors a carried 3D prop (lunchbox, briefcase, mug, key, phone) so its handle/grip
 * sits directly inside the character's dot-hand in world space.
 */
export function attachPropToHand2D(
  c: Character2DRig,
  hand: "left" | "right",
  prop: THREE.Object3D,
  opts?: {
    handleLocalPos?: THREE.Vector3 | [number, number, number];
    worldOffset?: [number, number, number];
    swingRad?: number;
    yawOffset?: number;
    minFloorY?: number;
  }
) {
  getHandWorldPosition2D(c, hand, _tmpAttachHand);
  const yaw = c.root.rotation.y + c.billboardPivot.rotation.y + (opts?.yawOffset ?? 0);
  prop.rotation.set(0, yaw, opts?.swingRad ?? 0);

  const rawHandle = opts?.handleLocalPos ?? (prop.userData.handleLocalPos as THREE.Vector3 | [number, number, number] | undefined);
  if (rawHandle instanceof THREE.Vector3) {
    _tmpAttachLocal.copy(rawHandle);
  } else if (Array.isArray(rawHandle)) {
    _tmpAttachLocal.set(rawHandle[0], rawHandle[1], rawHandle[2]);
  } else {
    _tmpAttachLocal.set(0, 0, 0);
  }
  _tmpAttachLocal.multiply(prop.scale).applyEuler(prop.rotation);

  prop.position.copy(_tmpAttachHand).sub(_tmpAttachLocal);
  if (opts?.worldOffset) {
    prop.position.x += opts.worldOffset[0];
    prop.position.y += opts.worldOffset[1];
    prop.position.z += opts.worldOffset[2];
  }
  const minFloorY = opts?.minFloorY ?? 0.015;
  if (prop.position.y < minFloorY) {
    prop.position.y = minFloorY;
  }
  prop.updateMatrixWorld(true);
}

/**
 * Aligns a two-handed long-shaft 3D prop (broom, shovel, mop) so its shaft passes
 * directly through both of the character's dot-hands in world space.
 */
export function attachTwoHandTool2D(
  c: Character2DRig,
  tool: THREE.Object3D,
  opts?: {
    upperHand?: "left" | "right";
    gripTopY?: number;
    gripBotY?: number;
    floorPadY?: number;
    forwardOffsetZ?: number;
  }
) {
  c.root.updateMatrixWorld(true);
  const upperHand = opts?.upperHand ?? "left";
  const lowerHand = upperHand === "left" ? "right" : "left";
  const pTop = (upperHand === "left" ? c.handSocketL : c.handSocketR).getWorldPosition(_tmpAttachHand);
  const pBot = (lowerHand === "left" ? c.handSocketL : c.handSocketR).getWorldPosition(_tmpAttachHand2);

  const gripTopY = opts?.gripTopY ?? (typeof tool.userData.gripTopY === "number" ? tool.userData.gripTopY : 1.12);
  const gripBotY = opts?.gripBotY ?? (typeof tool.userData.gripBotY === "number" ? tool.userData.gripBotY : 0.78);
  const midGripY = 0.5 * (gripTopY + gripBotY);

  const dir = pTop.clone().sub(pBot);
  if (dir.lengthSq() < 1e-5) dir.set(-0.25, 1, 0);
  dir.normalize();

  // Build orthonormal frame with +Y along shaft and +Z facing character billboard forward
  const worldYaw = c.root.rotation.y + c.billboardPivot.rotation.y;
  const fwdHint = new THREE.Vector3(Math.sin(worldYaw), 0, Math.cos(worldYaw));
  const right = new THREE.Vector3().crossVectors(dir, fwdHint);
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize();
  const fwd = new THREE.Vector3().crossVectors(right, dir).normalize();
  const basis = new THREE.Matrix4().makeBasis(right, dir, fwd);
  tool.quaternion.setFromRotationMatrix(basis);

  const handMid = pTop.clone().add(pBot).multiplyScalar(0.5);
  tool.position.copy(handMid).addScaledVector(dir, -midGripY * tool.scale.y);
  const fz = opts?.forwardOffsetZ ?? -0.008;
  tool.position.addScaledVector(fwdHint, fz);

  const floorPadY = opts?.floorPadY ?? 0.015;
  if (tool.position.y < floorPadY) {
    tool.position.y = floorPadY;
  }
  tool.updateMatrixWorld(true);
}

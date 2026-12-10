// Procedural cardstock structures & layered-print ground sheets for papercraft-studio.
// Every piece uses paperkit-2d + paperkit-3d primitives: layered collage prints (3+ values, lip + shadow,
// ornament, contrasting accent), thin cut edges, slotted crosses, folded boxes/prisms, and torn ground regions.
import * as THREE from "three";
import { staticFile } from "remotion";
import * as P2 from "./paperkit-2d.js";
import {
  boxFold,
  clusterLayout,
  crossCard,
  extrudedLayerStack,
  hinge,
  imageCard,
  makeCard,
  paperMaterial,
  platform,
  prismFold,
  type PaperHinge,
  type PaperTextureSet,
} from "./paperkit-3d.js";
import {
  PAPERCRAFT_T,
  PapercraftGroundRegion,
  PapercraftPieceSpec,
  PapercraftWorldPalette,
} from "./tokens";

export type AnimatedCardRef = {
  hingeHandle: PaperHinge;
  swayNode: THREE.Object3D;
  x: number;
  z: number;
  delay: number;
  duration: number;
  preOpened: boolean;
  size: number;
  swayAmp: number;
  baseYaw: number;
};

/** Deterministic springy pop-up hinge curve: single ~10% overshoot, settled by ~1.0s. */
export function evalPaperHingeOpen(localSec: number, delay: number, duration = 0.85, preOpened = false): number {
  if (preOpened) return 1;
  const t = Math.max(0, (localSec - delay) / Math.max(0.25, duration));
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Smooth critically-underdamped single overshoot peaking ~1.09 around t=0.62, settling cleanly to 1.0
  const env = Math.exp(-5.4 * t);
  const osc = Math.cos(t * Math.PI * 2.15) * env;
  return Math.max(0, 1 - osc);
}

/** Build the printed ground sheet extending past every camera edge (150 x 130 units). */
export function buildPaperGround(
  paper: PaperTextureSet,
  palette: PapercraftWorldPalette,
  regions: PapercraftGroundRegion[] = [],
  seed = 1
): THREE.Mesh {
  const W = 150;
  const D = 130;
  const texW = 2048;
  const texH = Math.round((texW * D) / W);

  const canvas = document.createElement("canvas");
  canvas.width = texW;
  canvas.height = texH;
  const g = canvas.getContext("2d")!;
  const ink = palette.ink || PAPERCRAFT_T.ink;

  // Base ground sheet
  g.fillStyle = palette.ground;
  g.fillRect(0, 0, texW, texH);

  // Subtle paper sheet mottle & tooth pattern
  const pat = g.createPattern(paper.sheet, "repeat");
  if (pat) {
    g.save();
    g.globalAlpha = 0.34;
    g.globalCompositeOperation = "multiply";
    g.fillStyle = pat;
    g.fillRect(0, 0, texW, texH);
    g.restore();
  }

  const toPx = (x: number, z: number): [number, number] => [
    ((x + W / 2) / W) * texW,
    ((z + D / 2) / D) * texH,
  ];

  // Soft tonal washes for depth variation
  const r = P2.rng(seed * 97 + 13);
  for (let i = 0; i < 16; i++) {
    const cx = r() * texW;
    const cy = r() * texH;
    const rad = (0.09 + r() * 0.16) * texW;
    const grad = g.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
    const col = r() < 0.5 ? P2.shade(palette.ground, 0.09) : P2.shade(palette.ground, -0.08);
    grad.addColorStop(0, P2.rgba(col, 0.32));
    grad.addColorStop(1, P2.rgba(col, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fill();
  }

  // Torn-edge paper regions, roads, and rivers
  for (let idx = 0; idx < regions.length; idx++) {
    const reg = regions[idx];
    const rr = P2.rng((reg.seed ?? idx + 1) * 733 + seed);
    if (reg.type === "patch" && reg.points.length >= 3) {
      const ptsPx = reg.points.map(([x, z]) => toPx(x, z));
      const rough = reg.torn !== false ? P2.roughen(ptsPx, rr, { amp: 6, step: 10, tear: 0.45, keepBase: false }) : ptsPx;
      // Pale fibrous tear fringe + soft shadow
      g.save();
      g.beginPath();
      P2.tracePath(g, rough);
      g.closePath();
      g.shadowColor = P2.rgba(ink, 0.18);
      g.shadowBlur = 7;
      g.shadowOffsetX = 3;
      g.shadowOffsetY = 4;
      g.fillStyle = reg.color;
      g.fill();
      g.shadowColor = "transparent";
      if (reg.torn !== false) {
        g.strokeStyle = P2.rgba(P2.shade(reg.color, 0.42), 0.72);
        g.lineWidth = 3.2;
        g.stroke();
      }
      g.restore();
    } else if ((reg.type === "road" || reg.type === "river" || reg.type === "band") && reg.points.length >= 2) {
      const smoothPts = P2.pathLine(reg.points, { step: 0.9 }).pts.map(([x, z]) => toPx(x, z));
      const wPx = ((reg.width ?? 4.5) / W) * texW;
      g.save();
      g.lineCap = "round";
      g.lineJoin = "round";
      // Torn outer lip
      g.beginPath();
      smoothPts.forEach(([px, py], i) => (i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
      g.strokeStyle = reg.type === "river" ? P2.shade(reg.color, 0.34) : P2.shade(reg.color, -0.22);
      g.lineWidth = wPx + 10;
      g.stroke();
      // Main ribbon
      g.strokeStyle = reg.color;
      g.lineWidth = wPx;
      g.stroke();
      // River paper wave scallops or road dashed track
      if (reg.type === "river") {
        // Layered inner current ribbon + delicate hand-printed paper wave arcs
        g.strokeStyle = P2.rgba(P2.shade(reg.color, 0.2), 0.45);
        g.lineWidth = wPx * 0.56;
        g.stroke();

        g.strokeStyle = P2.rgba("#fff7e8", 0.52);
        g.lineWidth = Math.max(2, wPx * 0.055);
        for (let i = 4; i < smoothPts.length - 4; i += 6) {
          const [px, py] = smoothPts[i];
          const [nx, ny] = smoothPts[i + 1];
          const ang = Math.atan2(ny - py, nx - px);
          const off = ((i % 12 === 4 ? 1 : -1) * wPx) * 0.2;
          const ox = px - Math.sin(ang) * off;
          const oy = py + Math.cos(ang) * off;
          g.beginPath();
          g.moveTo(ox - Math.cos(ang) * 18, oy - Math.sin(ang) * 18);
          g.quadraticCurveTo(
            ox - Math.sin(ang) * 7,
            oy + Math.cos(ang) * 7,
            ox + Math.cos(ang) * 18,
            oy + Math.sin(ang) * 18
          );
          g.stroke();
        }
      } else {
        g.strokeStyle = P2.rgba(P2.shade(reg.color, 0.22), 0.45);
        g.lineWidth = Math.max(2, wPx * 0.1);
        g.setLineDash([14, 22]);
        g.stroke();
      }
      g.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const geo = new THREE.PlaneGeometry(W, D);
  geo.rotateX(-Math.PI / 2);
  const mat = paperMaterial({
    map: tex,
    normalMap: paper.normalMap,
    normalScale: 0.28,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.position.set(0, 0, -6);
  return mesh;
}

// Helper: paint layered paper collage onto a card in shape units (y UP, P.box.y0 = base, P.box.y1 = top)
function paintCollage(
  P: any,
  base: string,
  accent: string,
  ink: string,
  opts: { bands?: number; dots?: boolean; ribs?: boolean; arch?: boolean } = {}
) {
  const { g, box, r } = P;
  const { x0, y0, w, h } = box;
  const darkBand = P2.shade(base, -0.16);
  const lightBand = P2.shade(base, 0.14);
  P.gradient(lightBand, darkBand, 0.15);
  P.innerShade(ink, { alpha: 0.25, blurPx: 8 });

  const nBands = opts.bands ?? 2;
  for (let i = 0; i < nBands; i++) {
    const by = y0 + h * (0.18 + i * 0.3);
    const bh = h * 0.22;
    g.fillStyle = P2.rgba(i % 2 === 0 ? darkBand : lightBand, 0.36);
    g.fillRect(x0 - 0.5, by, w + 1, bh);
    g.fillStyle = P2.rgba(ink, 0.14);
    g.fillRect(x0 - 0.5, by + bh, w + 1, Math.max(0.03, h * 0.015));
  }
  if (opts.ribs) {
    g.strokeStyle = P2.rgba(darkBand, 0.42);
    g.lineWidth = Math.max(0.03, w * 0.025);
    for (let x = x0 + w * 0.16; x < x0 + w * 0.88; x += w * 0.18) {
      g.beginPath();
      g.moveTo(x, y0 + h * 0.12);
      g.lineTo(x + (r() - 0.5) * w * 0.04, y0 + h * 0.88);
      g.stroke();
    }
  }
  if (opts.dots) {
    const n = 5 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const dx = x0 + w * (0.2 + r() * 0.6);
      const dy = y0 + h * (0.24 + r() * 0.56);
      const rad = Math.max(0.05, Math.min(w, h) * (0.045 + r() * 0.03));
      g.fillStyle = P2.rgba(ink, 0.22);
      g.beginPath();
      g.arc(dx + 0.03, dy - 0.04, rad, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = accent;
      g.beginPath();
      g.arc(dx, dy, rad, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (opts.arch) {
    g.fillStyle = P2.rgba(accent, 0.9);
    g.beginPath();
    g.roundRect(x0 + w * 0.34, y0, w * 0.32, h * 0.54, [0, 0, w * 0.15, w * 0.15]);
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = Math.max(0.03, w * 0.02);
    g.stroke();
  }
}

function buildHousePaint(wall: string, roof: string, accent: string, ink: string, isFront: boolean) {
  return (P: any) => {
    const { g, box } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(wall, 0.08), P2.shade(wall, -0.06), 0);
    P.marks("brick", { color: P2.shade(wall, -0.2), alpha: 0.22, size: 0.14 });
    // Lower stone plinth
    g.fillStyle = P2.shade(wall, -0.24);
    g.fillRect(x0 - 0.5, y0 - 0.2, w + 1, h * 0.17 + 0.2);

    if (isFront) {
      // Arched timber door at bottom center
      const dw = w * 0.26;
      const dh = h * 0.46;
      g.fillStyle = P2.shade(accent, -0.24);
      g.beginPath();
      g.roundRect(x0 + (w - dw) * 0.5, y0, dw, dh, [0, 0, dw * 0.48, dw * 0.48]);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = Math.max(0.03, w * 0.02);
      g.stroke();

      // Emissive window panes
      const wins: [number, number, number, number][] = [
        [x0 + w * 0.13, y0 + h * 0.52, w * 0.19, h * 0.22],
        [x0 + w * 0.68, y0 + h * 0.52, w * 0.19, h * 0.22],
      ];
      for (const [wx, wy, ww, wh] of wins) {
        g.fillStyle = P2.shade(roof, -0.28);
        g.fillRect(wx - 0.05, wy - 0.05, ww + 0.1, wh + 0.1);
        g.fillStyle = "#ffe29a";
        g.fillRect(wx, wy, ww, wh);
        g.strokeStyle = ink;
        g.lineWidth = Math.max(0.025, w * 0.016);
        g.strokeRect(wx, wy, ww, wh);
      }
      P.glow((gc: CanvasRenderingContext2D) => {
        for (const [wx, wy, ww, wh] of wins) gc.fillRect(wx, wy, ww, wh);
      });
    } else {
      const wx = x0 + w * 0.36;
      const wy = y0 + h * 0.45;
      const ww = w * 0.28;
      const wh = h * 0.24;
      g.fillStyle = "#ffe29a";
      g.fillRect(wx, wy, ww, wh);
      g.strokeStyle = ink;
      g.lineWidth = Math.max(0.025, w * 0.016);
      g.strokeRect(wx, wy, ww, wh);
      P.glow((gc: CanvasRenderingContext2D) => {
        gc.fillRect(wx, wy, ww, wh);
      });
    }
  };
}

function buildRoofPaint(roof: string, ink: string) {
  return (P: any) => {
    const { g, box } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(roof, 0.1), P2.shade(roof, -0.14), 0.1);
    P.marks("scallop", { color: P2.shade(roof, -0.26), alpha: 0.45, size: 0.15, width: 1.5 });
    g.strokeStyle = P2.rgba(ink, 0.22);
    g.lineWidth = Math.max(0.02, h * 0.015);
    g.strokeRect(x0 + w * 0.04, y0 + h * 0.04, w * 0.92, h * 0.92);
  };
}

/** Build one papercraft piece wrapped in a hinge group at its world (x, y, z). */
export function buildPapercraftPiece(
  spec: PapercraftPieceSpec,
  paper: PaperTextureSet,
  palette: PapercraftWorldPalette,
  camYawRad: number,
  loadedImages?: Map<string, HTMLImageElement>
): { ref: AnimatedCardRef; lampPos?: THREE.Vector3 } {
  const seed = spec.seed ?? 11;
  const r = P2.rng(seed);
  const scale = spec.scale ?? 1.0;
  const ink = palette.ink || PAPERCRAFT_T.ink;
  const thickness = PAPERCRAFT_T.cardThickness;
  const edgeWidth = PAPERCRAFT_T.edgeWidth;
  const rimLight: [number, number] = [-0.55, 0.83];

  // Auto-face camera if yaw omitted (prevents edge-on slivers per look.md law 3)
  const autoYaw =
    spec.kind === "tree_round" || spec.kind === "tree_pine" || spec.kind === "tree_palm" || spec.kind === "lamp_post"
      ? camYawRad + 0.42
      : camYawRad + (r() - 0.5) * 0.35;
  const yaw = spec.yaw !== undefined ? spec.yaw : autoYaw;

  const content = new THREE.Group();
  let pieceH = 3.2 * scale;
  let lampPos: THREE.Vector3 | undefined;

  const mainCol = spec.colors?.main ?? palette.foliageA;
  const accentCol = spec.colors?.accent ?? palette.accent;
  const roofCol = spec.colors?.roof ?? palette.roofA;
  const wallCol = spec.colors?.wall ?? palette.wallA;
  const trunkCol = spec.colors?.trunk ?? palette.stone;

  switch (spec.kind) {
    case "tree_round": {
      const w = 2.8 * scale;
      const h = 4.2 * scale;
      pieceH = h;
      const crown = P2.shape.radial(r, {
        cx: 0,
        cy: h * 0.62,
        rx: w * 0.48,
        ry: h * 0.36,
        lobes: 7,
        depth: 0.14,
        stalk: { w: w * 0.16, base: 0 },
      });
      const node = crossCard(crown, {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paint: (P: any) => {
          paintCollage(P, mainCol, accentCol, ink, { bands: 2, dots: true });
          // Trunk strip at bottom (y UP: y0..y0+h*0.32)
          P.g.fillStyle = trunkCol;
          P.g.fillRect(P.box.x0 + P.box.w * 0.41, P.box.y0, P.box.w * 0.18, P.box.h * 0.34);
        },
      });
      content.add(node);
      break;
    }

    case "tree_pine": {
      const w = 2.6 * scale;
      const h = 4.8 * scale;
      pieceH = h;
      const pts: [number, number][] = [
        [-w * 0.08, 0],
        [w * 0.08, 0],
        [w * 0.1, h * 0.18],
        [w * 0.48, h * 0.18],
        [w * 0.22, h * 0.46],
        [w * 0.38, h * 0.46],
        [w * 0.14, h * 0.72],
        [w * 0.25, h * 0.72],
        [0, h],
        [-w * 0.25, h * 0.72],
        [-w * 0.14, h * 0.72],
        [-w * 0.38, h * 0.46],
        [-w * 0.22, h * 0.46],
        [-w * 0.48, h * 0.18],
        [-w * 0.1, h * 0.18],
      ];
      const node = crossCard(P2.roughen(pts, r, { amp: 0.03 * scale, keepBase: true }), {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paint: (P: any) => paintCollage(P, mainCol, accentCol, ink, { bands: 3 }),
      });
      content.add(node);
      break;
    }

    case "tree_palm": {
      const w = 3.2 * scale;
      const h = 4.9 * scale;
      pieceH = h;
      const palmPts = P2.shape.radial(r, {
        cx: 0,
        cy: h * 0.72,
        rx: w * 0.5,
        ry: h * 0.28,
        lobes: 6,
        spiky: true,
        depth: 0.22,
        stalk: { w: w * 0.12, base: 0 },
      });
      const node = crossCard(palmPts, {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paint: (P: any) => {
          paintCollage(P, mainCol, accentCol, ink, { bands: 2, ribs: true });
          P.g.fillStyle = trunkCol;
          P.g.fillRect(P.box.x0 + P.box.w * 0.43, P.box.y0, P.box.w * 0.14, P.box.h * 0.56);
        },
      });
      content.add(node);
      break;
    }

    case "bush_cluster": {
      pieceH = 1.6 * scale;
      const spots = clusterLayout(0, 0, { n: 3, size: 1.4 * scale, seed, spread: 0.7 });
      spots.forEach((sp, i) => {
        const rr = P2.rng(seed + i * 31);
        const pts = P2.shape.mound(rr, { w: 1.9 * sp.scale, h: 1.15 * sp.scale, lobes: 6, depth: 0.18 });
        const c = makeCard(pts, {
          paper,
          thickness,
          edgeWidth,
          ink,
          seed: seed + i * 19,
          back: "mirror",
          rimLight,
          paint: (P: any) => paintCollage(P, i === 1 ? palette.foliageB : mainCol, accentCol, ink, { dots: i === 0 }),
        });
        c.position.set(sp.x, 0, sp.z);
        c.rotation.y = (rr() - 0.5) * 0.3;
        content.add(c);
      });
      break;
    }

    case "rock_cluster": {
      pieceH = 1.8 * scale;
      const spots = clusterLayout(0, 0, { n: 3, size: 1.45 * scale, seed, spread: 0.65 });
      spots.forEach((sp, i) => {
        const rr = P2.rng(seed + i * 47);
        const pts = P2.shape.mound(rr, { w: 2.1 * sp.scale, h: 1.35 * sp.scale, lobes: 4, depth: 0.1 });
        const c = makeCard(P2.roughen(pts, rr, { amp: 0.04, keepBase: true }), {
          paper,
          thickness,
          edgeWidth,
          ink,
          seed: seed + i * 23,
          back: "mirror",
          rimLight,
          paint: (P: any) => paintCollage(P, i === 0 ? trunkCol : P2.shade(trunkCol, -0.14), accentCol, ink, { bands: 2 }),
        });
        c.position.set(sp.x, 0, sp.z);
        c.rotation.y = (rr() - 0.5) * 0.25;
        content.add(c);
      });
      break;
    }

    case "house_box": {
      const [w, wallH, d] = spec.size ?? [3.8 * scale, 2.7 * scale, 3.2 * scale];
      const roofH = 1.65 * scale;
      pieceH = wallH + roofH;
      const node = boxFold({
        w,
        d,
        wallH,
        roofH,
        overhang: 0.24 * scale,
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paints: {
          front: buildHousePaint(wallCol, roofCol, accentCol, ink, true),
          gable: buildHousePaint(P2.shade(wallCol, -0.08), roofCol, accentCol, ink, false),
          roof: buildRoofPaint(roofCol, ink),
        },
      });
      content.add(node);
      if (spec.lamp) lampPos = new THREE.Vector3(spec.pos[0], spec.pos[1] + wallH * 0.55, spec.pos[2] + d * 0.65);
      break;
    }

    case "tower_prism": {
      const rRad = (spec.size?.[0] ?? 1.55) * scale;
      const h = (spec.size?.[1] ?? 4.6) * scale;
      const roofH = 1.8 * scale;
      pieceH = h + roofH;
      const footprint = P2.shape.ngon(6, rRad, { phase: Math.PI / 6 });
      const node = prismFold(footprint, {
        h,
        roofH,
        overhang: 0.2 * scale,
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paints: {
          wall: (P: any) => buildHousePaint(wallCol, roofCol, accentCol, ink, P.seed % 2 === 0)(P),
          roof: buildRoofPaint(roofCol, ink),
        },
      });
      content.add(node);
      if (spec.lamp) lampPos = new THREE.Vector3(spec.pos[0], spec.pos[1] + h * 0.72, spec.pos[2] + rRad * 1.1);
      break;
    }

    case "market_stall": {
      const w = 3.2 * scale;
      const h = 2.4 * scale;
      pieceH = h;
      const stall = boxFold({
        w,
        d: 2.0 * scale,
        wallH: h * 0.65,
        roofH: h * 0.35,
        overhang: 0.32 * scale,
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paints: {
          front: (P: any) => paintCollage(P, wallCol, accentCol, ink, { bands: 2, arch: true }),
          gable: (P: any) => paintCollage(P, P2.shade(wallCol, -0.1), accentCol, ink, { bands: 2 }),
          roof: (P: any) => {
            P.fill(roofCol);
            const { x0, y0, w: rw, h: rh } = P.box;
            const nStripes = 6;
            const sw = rw / nStripes;
            for (let i = 0; i < nStripes; i += 2) {
              P.g.fillStyle = palette.stock || PAPERCRAFT_T.stock;
              P.g.fillRect(x0 + i * sw, y0, sw, rh);
            }
          },
        },
      });
      content.add(stall);
      break;
    }

    case "platform_deck": {
      const [w, h, d] = spec.size ?? [5.4 * scale, 1.0 * scale, 3.6 * scale];
      pieceH = h;
      const node = platform({
        w,
        d,
        h,
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        paints: {
          face: (P: any) => paintCollage(P, wallCol, accentCol, ink, { ribs: true }),
          deck: (P: any) => paintCollage(P, P2.shade(wallCol, 0.14), accentCol, ink, { ribs: true }),
        },
      });
      content.add(node);
      break;
    }

    case "bridge": {
      const [w, h, d] = spec.size ?? [6.2 * scale, 1.3 * scale, 2.8 * scale];
      pieceH = h;
      const node = platform({
        w,
        d,
        h,
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        paints: {
          face: (P: any) => paintCollage(P, trunkCol, accentCol, ink, { arch: true, ribs: true }),
          deck: (P: any) => paintCollage(P, P2.shade(trunkCol, 0.16), accentCol, ink, { ribs: true }),
        },
      });
      content.add(node);
      break;
    }

    case "lamp_post": {
      const h = 3.5 * scale;
      pieceH = h;
      const postPts: [number, number][] = [
        [-0.14 * scale, 0],
        [0.14 * scale, 0],
        [0.11 * scale, h * 0.78],
        [0.44 * scale, h * 0.84],
        [0.36 * scale, h],
        [-0.22 * scale, h],
        [-0.22 * scale, h * 0.8],
        [-0.11 * scale, h * 0.78],
      ];
      const post = crossCard(postPts, {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        rimLight,
        paint: (P: any) => {
          P.fill(trunkCol);
          const { x0, y0, w: lw, h: lh } = P.box;
          const lx = x0 + lw * 0.55;
          const ly = y0 + lh * 0.78;
          const ww = lw * 0.28;
          const wh = lh * 0.14;
          P.g.fillStyle = "#ffd578";
          P.g.fillRect(lx, ly, ww, wh);
          P.glow((gc: CanvasRenderingContext2D) => gc.fillRect(lx, ly, ww, wh));
        },
      });
      content.add(post);
      lampPos = new THREE.Vector3(spec.pos[0], spec.pos[1] + h * 0.88, spec.pos[2]);
      break;
    }

    case "layered_emblem": {
      const rad = 2.1 * scale;
      pieceH = rad * 2;
      const star = P2.shape.radial(r, { cx: 0, cy: rad, rx: rad, ry: rad, lobes: 8, spiky: true, depth: 0.22 });
      const node = extrudedLayerStack(star, {
        paper,
        seed,
        layers: [
          { depth: 0.14, color: P2.shade(mainCol, -0.22), z: 0 },
          { depth: 0.14, color: mainCol, z: 0.16 },
          { depth: 0.12, color: accentCol, z: 0.32 },
        ],
      });
      content.add(node);
      break;
    }

    case "hill_card": {
      const [w, h] = [spec.size?.[0] ?? 9.5 * scale, spec.size?.[1] ?? 3.8 * scale];
      pieceH = h;
      const pts = P2.shape.mound(r, { w, h, lobes: 5, depth: 0.16 });
      const card = makeCard(pts, {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        back: "mirror",
        rimLight,
        paint: (P: any) => paintCollage(P, mainCol, accentCol, ink, { bands: 3 }),
      });
      content.add(card);
      break;
    }

    case "ship_cutout": {
      const w = 6.2 * scale;
      const h = 4.6 * scale;
      pieceH = h;
      // Hull + mast/sail layered cards (no Z clipping)
      const hullPts: [number, number][] = [
        [-w * 0.44, 0],
        [w * 0.44, 0],
        [w * 0.52, h * 0.28],
        [w * 0.26, h * 0.24],
        [-w * 0.26, h * 0.24],
        [-w * 0.52, h * 0.3],
      ];
      const hull = makeCard(hullPts, {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed,
        back: "mirror",
        rimLight,
        paint: (P: any) => paintCollage(P, wallCol, accentCol, ink, { bands: 2, dots: true }),
      });
      hull.position.z = 0.12;
      const sailPts: [number, number][] = [
        [-w * 0.04, h * 0.22],
        [w * 0.04, h * 0.22],
        [w * 0.04, h * 0.35],
        [w * 0.26, h * 0.42],
        [w * 0.22, h * 0.88],
        [0, h],
        [-w * 0.24, h * 0.86],
        [-w * 0.22, h * 0.4],
        [-w * 0.04, h * 0.35],
      ];
      const sail = makeCard(sailPts, {
        paper,
        thickness,
        edgeWidth,
        ink,
        seed: seed + 5,
        back: "mirror",
        rimLight,
        paint: (P: any) => paintCollage(P, roofCol, accentCol, ink, { bands: 2, ribs: true }),
      });
      sail.position.z = -0.12;
      content.add(hull, sail);
      break;
    }

    case "cutout_image": {
      const h = (spec.size?.[1] ?? 3.6) * scale;
      pieceH = h;
      const img = spec.imageSrc ? loadedImages?.get(spec.imageSrc) ?? loadedImages?.get(staticFile(spec.imageSrc)) : undefined;
      if (img) {
        const card = imageCard(img, {
          height: h,
          paper,
          thickness,
          back: "mirror",
          cross: spec.imageCross ?? false,
          rim: 0,
        });
        content.add(card);
      } else {
        // Fallback placeholder printed card if cutout image wasn't loaded yet
        const card = makeCard(P2.shape.rect(h * 0.8, h), {
          paper,
          thickness,
          edgeWidth,
          ink,
          seed,
          back: "mirror",
          paint: (P: any) => paintCollage(P, mainCol, accentCol, ink, { dots: true }),
        });
        content.add(card);
      }
      break;
    }
  }

  const hingeHandle = hinge(content, {
    at: new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]),
    yaw,
    open: spec.preOpened ? 1 : 0,
    size: pieceH,
  });

  return {
    ref: {
      hingeHandle,
      swayNode: content,
      x: spec.pos[0],
      z: spec.pos[2],
      delay: spec.hingeDelay ?? 0.1,
      duration: spec.hingeDuration ?? 0.85,
      preOpened: spec.preOpened ?? false,
      size: pieceH,
      swayAmp: spec.swayAmp ?? (spec.kind.startsWith("tree") ? 1.3 : 0.25),
      baseYaw: yaw,
    },
    lampPos,
  };
}

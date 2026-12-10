// Procedural Canvas2D Painted Textures for Diorama v2 (brick, wood planks, paving, labels, TV screens, catalogs, checks)
import * as THREE from "three";
import { LOOK_SKY } from "../look/look";
import type { Tod } from "../types";

const _texCache = new Map<string, THREE.CanvasTexture>();

function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rngFrom(seed: string): () => number {
  let a = hashStr(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === "undefined") {
    const noop = new Proxy(() => ({ addColorStop: () => {} }), {
      get: (_t, prop) => (prop === "createLinearGradient" || prop === "createRadialGradient" ? () => ({ addColorStop: () => {} }) : () => {}),
    });
    return [{ width: w, height: h } as unknown as HTMLCanvasElement, noop as unknown as CanvasRenderingContext2D];
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function finalizeTex(canvas: HTMLCanvasElement, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function cached(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = _texCache.get(key);
  if (hit) return hit;
  const tex = builder();
  _texCache.set(key, tex);
  return tex;
}

export function texBrickWall(baseHex = "#b85c48", mortarHex = "#d8cabd", seed = "b1", repeat: [number, number] = [2, 2]): THREE.CanvasTexture {
  const k = `brick:${baseHex}:${mortarHex}:${seed}:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 512;
    const [c, g] = makeCanvas(S, S);
    const rnd = rngFrom(k);
    g.fillStyle = mortarHex;
    g.fillRect(0, 0, S, S);
    const rows = 12;
    const cols = 6;
    const rh = S / rows;
    const cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 1 ? cw * 0.5 : 0;
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 3;
        const by = r * rh + 3;
        const bw = cw - 6;
        const bh = rh - 5;
        g.fillStyle = baseHex;
        g.fillRect(bx, by, bw, bh);
        const tint = (rnd() - 0.5) * 0.22;
        if (tint > 0) {
          g.fillStyle = `rgba(255,245,235,${tint})`;
          g.fillRect(bx, by, bw, bh);
        } else {
          g.fillStyle = `rgba(40,20,30,${-tint})`;
          g.fillRect(bx, by, bw, bh);
        }
        g.strokeStyle = "rgba(32,18,28,0.22)";
        g.lineWidth = 1.5;
        g.strokeRect(bx, by, bw, bh);
      }
    }
    return finalizeTex(c, repeat);
  });
}

export function texWoodPlanks(baseHex = "#9e6a40", darkHex = "#784c29", seed = "w1", repeat: [number, number] = [2, 2]): THREE.CanvasTexture {
  const k = `wood:${baseHex}:${darkHex}:${seed}:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 512;
    const [c, g] = makeCanvas(S, S);
    const rnd = rngFrom(k);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, S, S);
    const planks = 7;
    const ph = S / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      g.fillStyle = p % 2 === 0 ? baseHex : darkHex;
      g.globalAlpha = p % 2 === 0 ? 1 : 0.32;
      g.fillRect(0, y, S, ph);
      g.globalAlpha = 1;
      for (let s = 0; s < 10; s++) {
        const gy = y + rnd() * ph;
        g.strokeStyle = rnd() > 0.5 ? "rgba(55,30,15,0.2)" : "rgba(255,230,200,0.14)";
        g.lineWidth = 1 + rnd() * 2;
        g.beginPath();
        g.moveTo(0, gy);
        g.bezierCurveTo(S * 0.3, gy + (rnd() - 0.5) * 6, S * 0.7, gy + (rnd() - 0.5) * 6, S, gy);
        g.stroke();
      }
      // Plank seam
      g.fillStyle = "rgba(30,16,12,0.42)";
      g.fillRect(0, y, S, 3);
      const joinX = Math.floor(rnd() * S);
      g.fillRect(joinX, y, 2.5, ph);
    }
    return finalizeTex(c, repeat);
  });
}

export function texCheckerTile(c1 = "#f0eae0", c2 = "#2e3545", cells = 6, repeat: [number, number] = [4, 4]): THREE.CanvasTexture {
  const k = `tile:${c1}:${c2}:${cells}:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 512;
    const [c, g] = makeCanvas(S, S);
    const cell = S / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
        g.fillRect(x * cell, y * cell, cell, cell);
        g.strokeStyle = "rgba(25,20,30,0.24)";
        g.lineWidth = 2;
        g.strokeRect(x * cell, y * cell, cell, cell);
      }
    }
    return finalizeTex(c, repeat);
  });
}

export function texAsphaltRoad(crosswalk = false, repeat: [number, number] = [4, 1]): THREE.CanvasTexture {
  const k = `asphalt:${crosswalk}:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 512;
    const [c, g] = makeCanvas(S, S);
    const rnd = rngFrom(k);
    g.fillStyle = "#5b606e";
    g.fillRect(0, 0, S, S);
    // Subtle road speckle
    for (let i = 0; i < 650; i++) {
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(20,20,30,0.08)";
      g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 4);
    }
    // Dashed center stripe
    g.fillStyle = "#f2c65a";
    g.fillRect(28, S * 0.485, 196, 15);
    g.fillRect(284, S * 0.485, 196, 15);
    if (crosswalk) {
      g.fillStyle = "#eef0f4";
      for (let y = 32; y < S - 32; y += 64) {
        g.fillRect(S * 0.36, y, 140, 36);
      }
    }
    return finalizeTex(c, repeat);
  });
}

export function texSidewalkPaving(repeat: [number, number] = [10, 2]): THREE.CanvasTexture {
  const k = `sidewalk:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 512;
    const [c, g] = makeCanvas(S, S);
    const rnd = rngFrom(k);
    g.fillStyle = "#d9d0c3";
    g.fillRect(0, 0, S, S);
    const cols = 4;
    const rows = 4;
    const cw = S / cols;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,250,240,0.12)" : "rgba(70,60,55,0.07)";
        g.fillRect(col * cw + 2, r * rh + 2, cw - 4, rh - 4);
        g.strokeStyle = "rgba(70,60,58,0.28)";
        g.lineWidth = 3;
        g.strokeRect(col * cw, r * rh, cw, rh);
      }
    }
    return finalizeTex(c, repeat);
  });
}

export function texShopSign(title: string, sub = "", bg = "#1c2b4a", fg = "#fbf6ea", accent = "#f4b740"): THREE.CanvasTexture {
  const k = `sign:${title}:${sub}:${bg}:${fg}:${accent}`;
  return cached(k, () => {
    const W = 512;
    const H = 192;
    const [c, g] = makeCanvas(W, H);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = accent;
    g.lineWidth = 10;
    g.strokeRect(10, 10, W - 20, H - 20);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fontSize = title.length > 14 ? 42 : title.length > 9 ? 54 : 66;
    g.font = `900 ${fontSize}px Poppins, Arial, sans-serif`;
    g.fillText(title, W / 2, sub ? H * 0.42 : H * 0.52, W - 52);
    if (sub) {
      g.fillStyle = accent;
      g.font = `700 24px Poppins, Arial, sans-serif`;
      g.fillText(sub.toUpperCase(), W / 2, H * 0.74, W - 64);
    }
    return finalizeTex(c, [1, 1]);
  });
}

/** Cylindrical wrap-around soda can label texture (zero-cube cylindrical craft) */
export function texSodaCanLabel(brand = "FIZZ", primary = "#0d47a1", accent = "#d9252d", stripe = "#ffffff"): THREE.CanvasTexture {
  const k = `can:${brand}:${primary}:${accent}:${stripe}`;
  return cached(k, () => {
    const W = 512;
    const H = 256;
    const [c, g] = makeCanvas(W, H);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.5, primary);
    grad.addColorStop(1, "#092d6e");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // Sweeping wave band
    g.fillStyle = stripe;
    g.beginPath();
    g.moveTo(0, H * 0.56);
    g.bezierCurveTo(W * 0.32, H * 0.32, W * 0.68, H * 0.76, W, H * 0.46);
    g.lineTo(W, H * 0.68);
    g.bezierCurveTo(W * 0.68, H * 0.92, W * 0.32, H * 0.48, 0, H * 0.72);
    g.closePath();
    g.fill();

    // Accent medallion on front center
    g.fillStyle = accent;
    g.beginPath();
    g.arc(W * 0.5, H * 0.44, 56, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = stripe;
    g.lineWidth = 6;
    g.stroke();

    // Crisp brand typography
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 44px Poppins, Arial, sans-serif`;
    g.strokeStyle = "#111827";
    g.lineWidth = 6;
    g.strokeText(brand, W * 0.5, H * 0.45);
    g.fillText(brand, W * 0.5, H * 0.45);

    // Metallic rim band indicators top & bottom
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.fillRect(0, 0, W, 14);
    g.fillRect(0, H - 14, W, 14);
    return finalizeTex(c, [1, 1]);
  });
}

export function texScreenTV(headline: string, subline = "", accent = "#e0312d"): THREE.CanvasTexture {
  const k = `tv:${headline}:${subline}:${accent}`;
  return cached(k, () => {
    const W = 512;
    const H = 384;
    const [c, g] = makeCanvas(W, H);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#12264f");
    bg.addColorStop(1, "#091228");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle broadcast grid
    g.strokeStyle = "rgba(130, 180, 255, 0.14)";
    g.lineWidth = 2;
    for (let x = 32; x < W; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
    }

    // Center graphic medallion
    g.fillStyle = accent;
    g.beginPath();
    g.arc(W * 0.5, H * 0.42, 74, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 6;
    g.stroke();

    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 ${headline.length > 10 ? 38 : 48}px Poppins, Arial, sans-serif`;
    g.fillText(headline, W * 0.5, H * 0.42, W - 72);

    // Broadcast lower third
    g.fillStyle = "#f4b740";
    g.fillRect(28, H - 96, W - 56, 62);
    g.fillStyle = "#111827";
    g.font = `800 26px Poppins, Arial, sans-serif`;
    g.fillText(subline || "SPECIAL OFFER", W * 0.5, H - 64, W - 80);

    // Scanlines
    g.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
    return finalizeTex(c, [1, 1]);
  });
}

export function texOpenBook(leftTitle = "CATALOG", rightTitle = "SPECIAL PRIZE", accent = "#d9252d"): THREE.CanvasTexture {
  const k = `book:${leftTitle}:${rightTitle}:${accent}`;
  return cached(k, () => {
    const W = 512;
    const H = 340;
    const [c, g] = makeCanvas(W, H);
    g.fillStyle = "#f9f4e8";
    g.fillRect(0, 0, W, H);
    // Center crease
    const cr = g.createLinearGradient(W * 0.46, 0, W * 0.54, 0);
    cr.addColorStop(0, "rgba(0,0,0,0)");
    cr.addColorStop(0.5, "rgba(40,30,20,0.22)");
    cr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = cr;
    g.fillRect(W * 0.46, 0, W * 0.08, H);

    // Left page header + mock columns
    g.fillStyle = "#1d2738";
    g.font = "900 26px Poppins, Arial, sans-serif";
    g.textAlign = "center";
    g.fillText(leftTitle, W * 0.25, 48, W * 0.42);
    g.fillStyle = "#8a94a6";
    for (let y = 84; y < 290; y += 22) {
      g.fillRect(36, y, W * 0.36, 9);
    }

    // Right page feature box
    g.fillStyle = accent;
    g.fillRect(W * 0.57, 46, W * 0.36, 128);
    g.fillStyle = "#ffffff";
    g.font = "900 24px Poppins, Arial, sans-serif";
    g.fillText(rightTitle, W * 0.75, 118, W * 0.32);
    g.fillStyle = "#1d2738";
    for (let y = 200; y < 290; y += 22) {
      g.fillRect(W * 0.57, y, W * 0.36, 9);
    }
    return finalizeTex(c, [1, 1]);
  });
}

export function texCheckSlip(payee = "PAYEE", amount = "\$700,000.00"): THREE.CanvasTexture {
  const k = `chk:${payee}:${amount}`;
  return cached(k, () => {
    const W = 512;
    const H = 240;
    const [c, g] = makeCanvas(W, H);
    g.fillStyle = "#e8f3e8";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#2d5a42";
    g.lineWidth = 8;
    g.strokeRect(10, 10, W - 20, H - 20);
    g.fillStyle = "#1b3a2b";
    g.font = "700 20px 'Courier Prime', monospace";
    g.fillText("CERTIFIED BANK DRAFT", 28, 46);
    g.font = "800 26px Poppins, Arial, sans-serif";
    g.fillText(`PAY TO: ${payee}`, 28, 108, W - 60);
    g.fillStyle = "#ffffff";
    g.fillRect(W - 210, 134, 180, 48);
    g.strokeStyle = "#2d5a42";
    g.lineWidth = 3;
    g.strokeRect(W - 210, 134, 180, 48);
    g.fillStyle = "#1b3a2b";
    g.font = "800 24px 'Courier Prime', monospace";
    g.textAlign = "center";
    g.fillText(amount, W - 120, 166, 168);
    return finalizeTex(c, [1, 1]);
  });
}

export function texWallClockFace(): THREE.CanvasTexture {
  return cached("clock:v2", () => {
    const S = 256;
    const [c, g] = makeCanvas(S, S);
    g.fillStyle = "#fcfaf4";
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#241726";
    g.lineWidth = 10;
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.strokeStyle = "#241726";
      g.lineWidth = i % 3 === 0 ? 7 : 3;
      g.beginPath();
      g.moveTo(S / 2 + Math.cos(a) * 86, S / 2 + Math.sin(a) * 86);
      g.lineTo(S / 2 + Math.cos(a) * 106, S / 2 + Math.sin(a) * 106);
      g.stroke();
    }
    return finalizeTex(c, [1, 1]);
  });
}

export function texShelfGoods(seed = "s1"): THREE.CanvasTexture {
  const k = `goods:${seed}`;
  return cached(k, () => {
    const W = 512;
    const H = 256;
    const [c, g] = makeCanvas(W, H);
    const rnd = rngFrom(k);
    g.fillStyle = "#5a4132";
    g.fillRect(0, 0, W, H);
    const colors = ["#d9252d", "#2e86de", "#f4b740", "#10ac84", "#ee5253", "#5f27cd", "#ff9f43"];
    for (let row = 0; row < 2; row++) {
      let x = 14;
      const yBase = row === 0 ? 114 : 240;
      while (x < W - 24) {
        const w = 22 + rnd() * 24;
        const h = 58 + rnd() * 34;
        g.fillStyle = colors[Math.floor(rnd() * colors.length)];
        g.fillRect(x, yBase - h, w, h);
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.fillRect(x + 3, yBase - h * 0.72, w - 6, h * 0.28);
        g.strokeStyle = "#1b1322";
        g.lineWidth = 2;
        g.strokeRect(x, yBase - h, w, h);
        x += w + 8 + rnd() * 8;
      }
      g.fillStyle = "#a47449";
      g.fillRect(0, yBase, W, 12);
    }
    return finalizeTex(c, [1, 1]);
  });
}

export function texStorefrontWindow(seed = "sw1", tint = "#8fbbe6"): THREE.CanvasTexture {
  const k = `storewin:${seed}:${tint}`;
  return cached(k, () => {
    const W = 512;
    const H = 320;
    const [c, g] = makeCanvas(W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#ffe4aa");
    gr.addColorStop(1, "#c89d6c");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    // Warm interior display shelf silhouette inside window
    g.fillStyle = "#7a5338";
    g.fillRect(28, H * 0.62, W - 56, 22);
    const boxCols = ["#d9252d", "#2e86de", "#10ac84", "#f4b740"];
    for (let i = 0; i < 6; i++) {
      g.fillStyle = boxCols[i % boxCols.length];
      g.fillRect(46 + i * 74, H * 0.42, 42, H * 0.20);
    }

    // Diagonal sky glass glint
    g.fillStyle = "rgba(255,255,255,0.28)";
    g.beginPath();
    g.moveTo(40, 0);
    g.lineTo(135, 0);
    g.lineTo(35, H);
    g.lineTo(0, H);
    g.closePath();
    g.fill();

    // Window frame & mullions
    g.strokeStyle = "#2d2428";
    g.lineWidth = 14;
    g.strokeRect(7, 7, W - 14, H - 14);
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(W * 0.5, 0);
    g.lineTo(W * 0.5, H);
    g.moveTo(0, H * 0.36);
    g.lineTo(W, H * 0.36);
    g.stroke();
    return finalizeTex(c, [1, 1]);
  });
}

export function texMarsSurface(): THREE.CanvasTexture {
  return cached("mars:surface:v2", () => {
    const W = 512;
    const H = 256;
    const [c, g] = makeCanvas(W, H);
    const rnd = rngFrom("mars-v2");
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#f5ede8"); // north ice cap
    gr.addColorStop(0.11, "#d96a42");
    gr.addColorStop(0.5, "#c44d2d");
    gr.addColorStop(0.89, "#b24226");
    gr.addColorStop(1, "#f2e7e0"); // south cap
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    // Canyon scarf + basalt dark patches
    g.fillStyle = "rgba(88, 28, 18, 0.32)";
    g.beginPath();
    g.ellipse(W * 0.52, H * 0.54, 118, 22, -0.08, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 34; i++) {
      g.fillStyle = rnd() > 0.5 ? "rgba(235,145,95,0.28)" : "rgba(96,32,20,0.22)";
      g.beginPath();
      g.ellipse(rnd() * W, 32 + rnd() * (H - 64), 10 + rnd() * 34, 6 + rnd() * 14, rnd() * 0.6, 0, Math.PI * 2);
      g.fill();
    }
    return finalizeTex(c, [1, 1]);
  });
}

export function texBlueprintSheet(title = "SPEC: METRIC (N-s)", sub = "DENVER -> JPL"): THREE.CanvasTexture {
  const k = `bp:${title}:${sub}`;
  return cached(k, () => {
    const W = 512;
    const H = 360;
    const [c, g] = makeCanvas(W, H);
    g.fillStyle = "#174b8c";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(180,220,255,0.24)";
    g.lineWidth = 2;
    for (let x = 24; x < W; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
    }
    for (let y = 24; y < H; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    g.strokeStyle = "#e8f3ff";
    g.lineWidth = 5;
    g.strokeRect(18, 18, W - 36, H - 36);
    // Schematic orbiter outline
    g.strokeRect(110, 120, 120, 96);
    g.beginPath();
    g.arc(170, 96, 36, Math.PI, Math.PI * 2);
    g.stroke();
    g.strokeRect(230, 148, 175, 42);
    g.fillStyle = "#ffffff";
    g.font = "900 30px Poppins, Arial, sans-serif";
    g.fillText(title, 34, 62, W - 68);
    g.fillStyle = "#ffd43b";
    g.font = "800 22px Poppins, Arial, sans-serif";
    g.fillText(sub, 34, H - 34, W - 68);
    return finalizeTex(c, [1, 1]);
  });
}

export function texTelemetryScreen(
  headline = "ALT: 226 KM",
  sub = "NOMINAL ORBIT",
  mode: "nominal" | "warn" | "crash" = "nominal"
): THREE.CanvasTexture {
  const k = `tele:${headline}:${sub}:${mode}`;
  return cached(k, () => {
    const W = 512;
    const H = 320;
    const [c, g] = makeCanvas(W, H);
    const bgCol = mode === "crash" ? "#2e0b10" : mode === "warn" ? "#2d1d0c" : "#0b1e36";
    const lineCol = mode === "crash" ? "#ff4d4f" : mode === "warn" ? "#ffb703" : "#38e89e";
    g.fillStyle = bgCol;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,0.1)";
    g.lineWidth = 2;
    for (let y = 32; y < H; y += 40) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    // Trajectory curve (kept clear of bottom text band)
    g.strokeStyle = lineCol;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(28, 118);
    if (mode === "crash") {
      g.quadraticCurveTo(220, 122, 355, 232);
      g.lineTo(484, 232);
    } else if (mode === "warn") {
      g.quadraticCurveTo(240, 134, 484, 212);
    } else {
      g.quadraticCurveTo(250, 96, 484, 128);
    }
    g.stroke();

    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = "900 44px Poppins, Arial, sans-serif";
    g.fillText(headline, W * 0.5, 68, W - 48);
    g.fillStyle = lineCol;
    g.font = "800 26px Poppins, Arial, sans-serif";
    g.fillText(sub, W * 0.5, H - 30, W - 48);
    return finalizeTex(c, [1, 1]);
  });
}

/** Painted sky dome panorama with soft clouds and two hazy skyline layers (from LOOK_SKY) */
export function texSkyDome(tod: Tod): THREE.CanvasTexture {
  const k = `skydome:${tod}`;
  return cached(k, () => {
    const W = 2048;
    const H = 512;
    const [c, g] = makeCanvas(W, H);
    const sky = LOOK_SKY[tod] ?? LOOK_SKY.day;
    const gr = g.createLinearGradient(0, 0, 0, H);
    for (const [pos, col] of sky.stops) gr.addColorStop(pos, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    if (sky.glow) {
      const [gy, gc] = sky.glow;
      const rg = g.createRadialGradient(W * 0.25, H * gy, 10, W * 0.25, H * gy, 440);
      rg.addColorStop(0, gc);
      rg.addColorStop(1, "rgba(255,220,160,0)");
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
    }

    // Soft puffy cartoon clouds
    const rnd = rngFrom(k);
    for (let i = 0; i < 14; i++) {
      const cx = (i / 14) * W + (rnd() - 0.5) * 90;
      const cy = H * (0.36 + rnd() * 0.28);
      const cw = 90 + rnd() * 110;
      g.fillStyle = sky.cloudShade;
      for (const [dx, dy, r] of [[-0.28, 0.08, 0.24], [0, 0.06, 0.34], [0.28, 0.08, 0.24]]) {
        g.beginPath();
        g.arc(cx + dx * cw, cy + dy * cw + 6, r * cw, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = sky.cloud;
      for (const [dx, dy, r] of [[-0.28, 0, 0.24], [0, -0.08, 0.35], [0.28, 0.02, 0.24]]) {
        g.beginPath();
        g.arc(cx + dx * cw, cy + dy * cw, r * cw, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 2-layer distant hazy skyline silhouettes along horizon
    const hy = H * 0.86;
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = sky.skyline[layer];
      let x = 0;
      while (x < W) {
        const bw = 44 + Math.floor(rnd() * 68);
        const bh = (layer === 0 ? 46 : 30) + rnd() * (layer === 0 ? 96 : 62);
        g.fillRect(x, hy - bh, bw - 3, bh + H * 0.16);
        x += bw;
      }
    }
    const t = finalizeTex(c, [1, 1]);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

/** Crisp striped awning canvas with alternating cream & accent stripes */
export function texStripedAwning(mainHex: string, stripeHex = "#f7efe0"): THREE.CanvasTexture {
  const k = `awning:${mainHex}:${stripeHex}`;
  return cached(k, () => {
    const S = 256;
    const [c, g] = makeCanvas(S, S);
    const cols = 8;
    const w = S / cols;
    for (let i = 0; i < cols; i++) {
      g.fillStyle = i % 2 === 0 ? mainHex : stripeHex;
      g.fillRect(i * w, 0, w + 1, S);
    }
    g.fillStyle = "rgba(32,18,28,0.16)";
    g.fillRect(0, S - 28, S, 28);
    return finalizeTex(c, [1, 1]);
  });
}

/** Upper-story apartment window with warm interior, mullions, and curtains or blinds */
export function texUpperWindow(seed = "uw1", variant: "curtains" | "blinds" | "glow" = "curtains"): THREE.CanvasTexture {
  const k = `uwin:${seed}:${variant}`;
  return cached(k, () => {
    const W = 192;
    const H = 256;
    const [c, g] = makeCanvas(W, H);
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, variant === "glow" ? "#ffe39f" : "#6b88a8");
    grad.addColorStop(1, variant === "glow" ? "#ffc66b" : "#3a4f6b");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    if (variant === "curtains") {
      g.fillStyle = "#efe3cf";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(64, 0);
      g.quadraticCurveTo(36, H * 0.55, 54, H);
      g.lineTo(0, H);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(W, 0);
      g.lineTo(W - 64, 0);
      g.quadraticCurveTo(W - 36, H * 0.55, W - 54, H);
      g.lineTo(W, H);
      g.closePath();
      g.fill();
    } else if (variant === "blinds") {
      g.fillStyle = "#e6d8be";
      for (let y = 10; y < H * 0.55; y += 16) g.fillRect(8, y, W - 16, 8);
    }

    // Cross mullions + diagonal glass glint
    g.strokeStyle = "rgba(255,255,255,0.22)";
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(22, 34);
    g.lineTo(94, 146);
    g.stroke();

    g.strokeStyle = "#f2e7d5";
    g.lineWidth = 10;
    g.strokeRect(5, 5, W - 10, H - 10);
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(W * 0.5, 0);
    g.lineTo(W * 0.5, H);
    g.moveTo(0, H * 0.52);
    g.lineTo(W, H * 0.52);
    g.stroke();
    return finalizeTex(c, [1, 1]);
  });
}

/** Warm red-ochre Australian Outback dirt with subtle pebble speckles and sun-baked cracks */
export function texOutbackDirt(repeat: [number, number] = [10, 10], seed = "outback"): THREE.CanvasTexture {
  const k = `dirt:${seed}:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 512;
    const [c, g] = makeCanvas(S, S);
    const rnd = rngFrom(k);
    g.fillStyle = "#c9834b";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const rx = 6 + rnd() * 24;
      const ry = 4 + rnd() * 12;
      g.fillStyle = rnd() > 0.5 ? "rgba(232,175,110,0.22)" : "rgba(132,74,36,0.20)";
      g.beginPath();
      g.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 180; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 1.5 + rnd() * 3.5;
      g.fillStyle = rnd() > 0.4 ? "rgba(92,50,24,0.35)" : "rgba(244,212,172,0.35)";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    return finalizeTex(c, repeat);
  });
}

/** Corrugated galvanized iron texture for Outback sheds & rainwater tanks */
export function texCorrugatedIron(baseHex = "#9aa3ad", seed = "iron", repeat: [number, number] = [2, 2]): THREE.CanvasTexture {
  const k = `corr:${baseHex}:${seed}:${repeat.join(",")}`;
  return cached(k, () => {
    const S = 256;
    const [c, g] = makeCanvas(S, S);
    const rnd = rngFrom(k);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, S, S);
    const ribs = 16;
    const rw = S / ribs;
    for (let i = 0; i < ribs; i++) {
      g.fillStyle = "rgba(255,255,255,0.22)";
      g.fillRect(i * rw, 0, rw * 0.42, S);
      g.fillStyle = "rgba(25,32,42,0.24)";
      g.fillRect(i * rw + rw * 0.52, 0, rw * 0.48, S);
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(148,84,42,${0.08 + rnd() * 0.14})`;
      g.fillRect(rnd() * S, rnd() * S, 8 + rnd() * 24, 4 + rnd() * 14);
    }
    return finalizeTex(c, repeat);
  });
}

/** High-contrast wooden stencil / tally / noticeboard face */
export function texStencilLabel(
  title: string,
  line1: string,
  line2 = "",
  bgHex = "#f5ead2",
  fgHex = "#1f2430",
  accentHex = "#9a3412",
  stampText?: string
): THREE.CanvasTexture {
  const k = `stencil:${title}:${line1}:${line2}:${bgHex}:${fgHex}:${accentHex}:${stampText ?? ""}`;
  return cached(k, () => {
    const W = 512;
    const H = 384;
    const [c, g] = makeCanvas(W, H);
    g.fillStyle = bgHex;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = fgHex;
    g.lineWidth = 10;
    g.strokeRect(16, 16, W - 32, H - 32);

    g.textAlign = "center";
    g.fillStyle = fgHex;
    g.font = "900 46px sans-serif";
    g.fillText(title, W * 0.5, 108);

    g.fillStyle = accentHex;
    g.font = "900 54px sans-serif";
    g.fillText(line1, W * 0.5, 198);

    if (line2) {
      g.fillStyle = fgHex;
      g.font = "800 36px sans-serif";
      g.fillText(line2, W * 0.5, 274);
    }

    if (stampText) {
      g.save();
      g.translate(W * 0.5, H * 0.58);
      g.rotate(-0.22);
      g.strokeStyle = "#dc2626";
      g.lineWidth = 11;
      g.fillStyle = "rgba(254,242,242,0.92)";
      g.fillRect(-185, -48, 370, 96);
      g.strokeRect(-185, -48, 370, 96);
      g.fillStyle = "#dc2626";
      g.font = "900 56px sans-serif";
      g.fillText(stampText, 0, 20);
      g.restore();
    }
    return finalizeTex(c, [1, 1]);
  });
}

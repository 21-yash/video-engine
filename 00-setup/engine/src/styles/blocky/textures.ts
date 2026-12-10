// Procedural Canvas2D textures for blocky-story-studio:
// knit micro-normal map, printed clothing decals, 2-tone shoes, face decals, signs, clipboards, and world surfaces.
import * as THREE from "three";
import { BLOCKY_T, BlockyFaceName, BlockyTopStyle, hashStr, mulberry32 } from "./tokens";

const texCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Fine vertical knit/rib micro-normal map (~60 ribs per torso width). */
export function getKnitNormalMap(): THREE.CanvasTexture {
  const key = "knit-normal-v1";
  const hit = texCache.get(key);
  if (hit) return hit;

  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const rng = mulberry32(4049);
  const ribs = 60;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * ribs * Math.PI * 2;
      const nx = Math.cos(u) * 0.45 + (rng() - 0.5) * 0.08;
      const ny = Math.sin((y / size) * 40 * Math.PI * 2) * 0.08 + (rng() - 0.5) * 0.06;
      const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeTex(canvas, 1, 1, false);
  texCache.set(key, tex);
  return tex;
}

/** Torso front clothing detail decal (transparent bg so beveled torso color + knit normal show seamlessly). */
export function getTorsoDetailTexture(top: BlockyTopStyle): THREE.CanvasTexture | null {
  if (top === "tee") return null;
  const key = `torso-detail-${top}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  if (top === "hoodie") {
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, -12, 92, 0.28 * Math.PI, 0.72 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = "#F0EFEA";
    ctx.fillRect(216, 22, 12, 130);
    ctx.fillRect(284, 22, 12, 130);
    ctx.beginPath();
    ctx.arc(222, 154, 9, 0, Math.PI * 2);
    ctx.arc(290, 154, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.strokeStyle = "rgba(0,0,0,0.32)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(120, 355);
    ctx.lineTo(392, 355);
    ctx.lineTo(426, 488);
    ctx.lineTo(86, 488);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (top === "jacket") {
    ctx.fillStyle = "#ECEFF3";
    ctx.fillRect(210, 0, 92, 512);
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3;
    ctx.strokeRect(210, -2, 92, 516);
  } else if (top === "uniform") {
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();

    ctx.fillStyle = "#F6D13B";
    ctx.strokeStyle = "#C94030";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(150, 180, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (top === "coat") {
    ctx.fillStyle = "#48B584";
    ctx.beginPath();
    ctx.moveTo(185, 0);
    ctx.lineTo(327, 0);
    ctx.lineTo(256, 145);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2A3038";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(185, 0);
    ctx.lineTo(256, 175);
    ctx.lineTo(327, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 175);
    ctx.lineTo(256, 512);
    ctx.stroke();
  } else if (top === "suit") {
    ctx.fillStyle = "#F1F3F6";
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(322, 0);
    ctx.lineTo(256, 175);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1E222A";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 175);
    ctx.lineTo(256, 512);
    ctx.stroke();
  } else if (top === "sweater") {
    // Cozy ribbed collar & hem bands + chest knit band
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(0, 140, 512, 68);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, 456, 512, 56);
    ctx.strokeStyle = "#F2F4F7";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, -8, 72, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (top === "vest") {
    // Inner buttoned shirt V + quilted horizontal stitch lines
    ctx.fillStyle = "#EFF3F6";
    ctx.beginPath();
    ctx.moveTo(175, 0);
    ctx.lineTo(337, 0);
    ctx.lineTo(256, 190);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 4;
    for (const qy of [160, 270, 380]) {
      ctx.beginPath();
      ctx.moveTo(24, qy);
      ctx.lineTo(488, qy);
      ctx.stroke();
    }
  } else if (top === "overalls") {
    ctx.fillStyle = "#2E4F82";
    ctx.fillRect(92, 165, 328, 347);
    ctx.fillRect(108, 0, 54, 175);
    ctx.fillRect(350, 0, 54, 175);
    ctx.fillStyle = "#F4C946";
    ctx.beginPath();
    ctx.arc(135, 192, 14, 0, Math.PI * 2);
    ctx.arc(377, 192, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(184, 240, 144, 118);
  } else if (top === "apron") {
    ctx.fillStyle = "#F6F5F0";
    ctx.fillRect(96, 130, 320, 382);
    ctx.strokeStyle = "#D4CEC2";
    ctx.lineWidth = 5;
    ctx.strokeRect(96, 130, 320, 382);
    ctx.strokeRect(160, 275, 192, 120);
  }

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Torso front clothing decal texture (hoodie strings/pocket, jacket stripe, uniform badge, lab coat, suit). */
export function getTorsoTexture(top: BlockyTopStyle, color: string): THREE.CanvasTexture {
  const key = `torso-${top}-${color}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 512);

  if (top === "hoodie") {
    // Collar seam arc
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, -12, 92, 0.28 * Math.PI, 0.72 * Math.PI);
    ctx.stroke();

    // Two hoodie drawstrings
    ctx.fillStyle = "#F0EFEA";
    ctx.fillRect(216, 22, 12, 130);
    ctx.fillRect(284, 22, 12, 130);
    ctx.beginPath();
    ctx.arc(222, 154, 9, 0, Math.PI * 2);
    ctx.arc(290, 154, 9, 0, Math.PI * 2);
    ctx.fill();

    // Kangaroo pocket
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.strokeStyle = "rgba(0,0,0,0.32)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(120, 355);
    ctx.lineTo(392, 355);
    ctx.lineTo(426, 488);
    ctx.lineTo(86, 488);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (top === "jacket") {
    // Center cream/white inner tee stripe
    ctx.fillStyle = "#ECEFF3";
    ctx.fillRect(210, 0, 92, 512);
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3;
    ctx.strokeRect(210, -2, 92, 516);
  } else if (top === "uniform") {
    // Center seam + pockets + gold oval badge
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();

    ctx.fillStyle = "#F6D13B";
    ctx.strokeStyle = "#C94030";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(150, 180, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (top === "coat") {
    // Doctor coat with green scrubs V-neck
    ctx.fillStyle = "#48B584";
    ctx.beginPath();
    ctx.moveTo(185, 0);
    ctx.lineTo(327, 0);
    ctx.lineTo(256, 145);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2A3038";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(185, 0);
    ctx.lineTo(256, 175);
    ctx.lineTo(327, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 175);
    ctx.lineTo(256, 512);
    ctx.stroke();
  } else if (top === "suit") {
    // White shirt V + dark tie line
    ctx.fillStyle = "#F1F3F6";
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(322, 0);
    ctx.lineTo(256, 175);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1E222A";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 175);
    ctx.lineTo(256, 512);
    ctx.stroke();
  } else if (top === "tee") {
    ctx.strokeStyle = "#F3F4F6";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, -8, 66, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Arm texture: top ~72% sleeve, bottom ~28% warm beige skin. */
export function getArmTexture(sleeveColor: string, skinColor: string): THREE.CanvasTexture {
  const key = `arm-${sleeveColor}-${skinColor}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = sleeveColor;
  ctx.fillRect(0, 0, 128, 184);
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 184, 128, 72);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(0, 182, 128, 4);

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Leg texture: pants top 85%, 2-tone shoe band with white sole & 3 lace stripes at bottom 15%. */
export function getLegTexture(pantsColor: string, shoeColor: string, isFront = true): THREE.CanvasTexture {
  const key = `leg-${pantsColor}-${shoeColor}-${isFront ? "f" : "s"}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = pantsColor;
  ctx.fillRect(0, 0, 128, 212);

  // Shoe upper
  ctx.fillStyle = shoeColor;
  ctx.fillRect(0, 212, 128, 28);
  // White sole
  ctx.fillStyle = "#F1F3F5";
  ctx.fillRect(0, 240, 128, 16);

  if (isFront) {
    ctx.fillStyle = "#F5F6F8";
    ctx.fillRect(46, 217, 36, 4);
    ctx.fillRect(46, 224, 36, 4);
    ctx.fillRect(46, 231, 36, 4);
  }

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Instant-swap Canvas2D face decal texture with eye look direction & facial details. */
export function getFaceTexture(
  face: BlockyFaceName,
  opts?: {
    glasses?: boolean;
    blush?: boolean;
    freckles?: boolean;
    mustache?: boolean;
    lookX?: number;
    lookY?: number;
  }
): THREE.CanvasTexture {
  const lx = Math.max(-1, Math.min(1, Math.round(opts?.lookX ?? 0)));
  const ly = Math.max(-1, Math.min(1, Math.round(opts?.lookY ?? 0)));
  const key = `face-${face}-g${opts?.glasses ? 1 : 0}-b${opts?.blush ? 1 : 0}-f${opts?.freckles ? 1 : 0}-m${
    opts?.mustache ? 1 : 0
  }-x${lx}-y${ly}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  const eyeY = 235 + ly * 10;
  const leftX = 175 + lx * 14;
  const rightX = 337 + lx * 14;

  // Cheek blush & freckles
  if (opts?.blush || face === "baby_happy") {
    ctx.fillStyle = "rgba(235, 128, 156, 0.48)";
    ctx.beginPath();
    ctx.ellipse(116, 298, 36, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(396, 298, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (opts?.freckles) {
    ctx.fillStyle = "rgba(135, 76, 46, 0.55)";
    for (const [fx, fy] of [
      [110, 286], [130, 296], [148, 284],
      [364, 284], [382, 296], [402, 286],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Eyes
  if (face === "blink" || face === "baby_happy") {
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    for (const ex of [leftX, rightX]) {
      ctx.beginPath();
      if (face === "baby_happy") {
        ctx.arc(ex, eyeY + 10, 26, 1.15 * Math.PI, 1.85 * Math.PI);
      } else {
        ctx.moveTo(ex - 28, eyeY);
        ctx.lineTo(ex + 28, eyeY);
      }
      ctx.stroke();
    }
  } else if (face === "wink") {
    // Left normal oval, right wink curve
    drawDefaultEye(ctx, leftX, eyeY);
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(rightX, eyeY + 12, 28, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else if (face === "shocked" || face === "sweat_shock") {
    for (const ex of [leftX, rightX]) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#16181D";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#16181D";
      ctx.beginPath();
      ctx.arc(ex, eyeY + 4, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex + 4, eyeY - 1, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawDefaultEye(ctx, leftX, eyeY);
    drawDefaultEye(ctx, rightX, eyeY);
  }

  // Round glasses overlay
  if (opts?.glasses) {
    ctx.strokeStyle = "#1E242D";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(leftX, eyeY, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightX, eyeY, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(leftX + 60, eyeY);
    ctx.lineTo(rightX - 60, eyeY);
    ctx.stroke();
  }

  // Eyebrows
  if (face !== "baby_happy") {
    ctx.strokeStyle = face === "shocked" && opts?.glasses ? "#6D737D" : "#16181D";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    const browY = face === "shocked" || face === "sweat_shock" ? 136 : 152;
    if (face === "angry_shout" || face === "stern") {
      ctx.beginPath();
      ctx.moveTo(leftX - 42, browY - 12);
      ctx.lineTo(leftX + 36, browY + 16);
      ctx.moveTo(rightX + 42, browY - 12);
      ctx.lineTo(rightX - 36, browY + 16);
      ctx.stroke();
    } else if (face === "worried" || face === "sweat_shock") {
      ctx.beginPath();
      ctx.moveTo(leftX - 40, browY + 8);
      ctx.lineTo(leftX + 34, browY - 12);
      ctx.moveTo(rightX + 40, browY + 14);
      ctx.lineTo(rightX - 34, browY - 8);
      ctx.stroke();
    } else if (face === "smug") {
      ctx.beginPath();
      ctx.moveTo(leftX - 36, browY);
      ctx.lineTo(leftX + 34, browY - 6);
      ctx.moveTo(rightX - 34, browY - 14);
      ctx.lineTo(rightX + 36, browY - 4);
      ctx.stroke();
    } else if (face === "neutral") {
      ctx.beginPath();
      ctx.moveTo(leftX - 34, browY + 6);
      ctx.lineTo(leftX + 34, browY + 6);
      ctx.moveTo(rightX - 34, browY + 6);
      ctx.lineTo(rightX + 34, browY + 6);
      ctx.stroke();
    } else {
      // Gentle arched brows
      ctx.beginPath();
      ctx.moveTo(leftX - 36, browY + 4);
      ctx.quadraticCurveTo(leftX, browY - 12, leftX + 34, browY + 2);
      ctx.moveTo(rightX - 34, browY + 2);
      ctx.quadraticCurveTo(rightX, browY - 12, rightX + 36, browY + 4);
      ctx.stroke();
    }
  }

  // Mouths
  const mouthY = 355;
  ctx.lineCap = "round";
  if (face === "smile" || face === "wink" || face === "baby_happy") {
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, mouthY - 34, 58, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  } else if (face === "grin") {
    ctx.fillStyle = "#7D1023";
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(192, mouthY - 12);
    ctx.lineTo(320, mouthY - 12);
    ctx.quadraticCurveTo(320, mouthY + 56, 256, mouthY + 56);
    ctx.quadraticCurveTo(192, mouthY + 56, 192, mouthY - 12);
    ctx.closePath();
    ctx.fill();
    // White top teeth
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(202, mouthY - 8, 108, 18);
    // Pink tongue
    ctx.fillStyle = "#E77A8D";
    ctx.beginPath();
    ctx.ellipse(256, mouthY + 38, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Re-stroke outline
    ctx.beginPath();
    ctx.moveTo(192, mouthY - 12);
    ctx.lineTo(320, mouthY - 12);
    ctx.quadraticCurveTo(320, mouthY + 56, 256, mouthY + 56);
    ctx.quadraticCurveTo(192, mouthY + 56, 192, mouthY - 12);
    ctx.closePath();
    ctx.stroke();
  } else if (face === "angry_shout" || face === "sweat_shock") {
    ctx.fillStyle = "#7A0D20";
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.roundRect(194, mouthY - 18, 124, 78, 22);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(204, mouthY - 12, 104, 20);
    ctx.fillStyle = "#E77A8D";
    ctx.beginPath();
    ctx.ellipse(256, mouthY + 42, 36, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(194, mouthY - 18, 124, 78, 22);
    ctx.stroke();
  } else if (face === "o_mouth" || face === "shocked") {
    ctx.fillStyle = "#8C152B";
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(256, mouthY + 12, 36, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#E77A8D";
    ctx.beginPath();
    ctx.ellipse(256, mouthY + 24, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(256, mouthY + 12, 36, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (face === "stern") {
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(256, mouthY + 62, 56, 1.3 * Math.PI, 1.7 * Math.PI);
    ctx.stroke();
  } else if (face === "smug") {
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(214, mouthY + 14);
    ctx.quadraticCurveTo(266, mouthY + 20, 304, mouthY - 4);
    ctx.stroke();
  } else {
    // neutral / worried / blink
    ctx.strokeStyle = "#16181D";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(212, mouthY + 12);
    ctx.lineTo(300, mouthY + 12);
    ctx.stroke();
  }

  // Mustache accent
  if (opts?.mustache) {
    ctx.fillStyle = "#2A2420";
    ctx.beginPath();
    ctx.ellipse(234, 326, 32, 13, -0.14, 0, Math.PI * 2);
    ctx.ellipse(278, 326, 32, 13, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweat drop for sweat_shock (positioned on temple clear of hair brow)
  if (face === "sweat_shock") {
    ctx.fillStyle = "#B8D8EE";
    ctx.strokeStyle = "#5B95BD";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(418, 175);
    ctx.quadraticCurveTo(444, 214, 444, 232);
    ctx.arc(418, 232, 26, 0, Math.PI);
    ctx.quadraticCurveTo(392, 214, 418, 175);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = finalizeTex(canvas, 1, 1, true);
  texCache.set(key, tex);
  return tex;
}

function drawDefaultEye(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#16181D";
  ctx.beginPath();
  ctx.ellipse(x, y, 25, 33, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(x + 9, y - 10, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 6, y + 10, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Speckled asphalt road texture with center white stripe. */
export function getAsphaltTexture(): THREE.CanvasTexture {
  const key = "blocky-asphalt-v1";
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = BLOCKY_T.color.asphalt;
  ctx.fillRect(0, 0, 512, 512);

  const rng = mulberry32(9123);
  for (let i = 0; i < 2400; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const sz = 1 + rng() * 2.5;
    ctx.fillStyle = rng() > 0.35 ? "rgba(215, 226, 236, 0.18)" : "rgba(18, 22, 28, 0.25)";
    ctx.fillRect(x, y, sz, sz);
  }
  // Center white line
  ctx.fillStyle = "#DCE2E8";
  ctx.fillRect(247, 0, 18, 512);

  const tex = finalizeTex(canvas, 1, 4);
  texCache.set(key, tex);
  return tex;
}

/** Bright noise-textured grass. */
export function getGrassTexture(): THREE.CanvasTexture {
  const key = "blocky-grass-v1";
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = BLOCKY_T.color.grass;
  ctx.fillRect(0, 0, 512, 512);

  const rng = mulberry32(3107);
  for (let i = 0; i < 3200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 2 + rng() * 6;
    ctx.fillStyle = rng() > 0.5 ? "rgba(92, 204, 96, 0.32)" : "rgba(56, 152, 60, 0.28)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTex(canvas, 4, 4);
  texCache.set(key, tex);
  return tex;
}

/** Tan brick texture (secret underpass wall & ceiling). */
export function getBrickTexture(base = "#D3AE83", mortar = "#B68E62"): THREE.CanvasTexture {
  const key = `brick-${base}-${mortar}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, 512, 512);

  const rng = mulberry32(hashStr(key));
  const rows = 10;
  const cols = 5;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = Math.round((rng() - 0.5) * 18);
      ctx.fillStyle = shade >= 0 ? `rgba(255,245,230,${shade / 255})` : `rgba(40,25,10,${-shade / 255})`;
      ctx.fillStyle = base;
      ctx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
      if (shade !== 0) {
        ctx.fillStyle = shade > 0 ? `rgba(255,240,220,${shade / 90})` : `rgba(60,35,10,${-shade / 90})`;
        ctx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
      }
    }
  }
  const tex = finalizeTex(canvas, 2, 2);
  texCache.set(key, tex);
  return tex;
}

/** Pale tile texture (underpass path, hospital floor, suburban brick path). */
export function getTileTexture(base = "#E2E6EA", grout = "#C2C9D1", repeat = 4): THREE.CanvasTexture {
  const key = `tile-${base}-${grout}-${repeat}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 256, 256);
  const cells = 4;
  const sz = 256 / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = base;
      ctx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
    }
  }
  const tex = finalizeTex(canvas, repeat, repeat);
  texCache.set(key, tex);
  return tex;
}

/** Town sign board texture (supports normal, crossed-out night repaint, and dual-team climax). */
export function getTownSignTexture(opts: {
  top: string;
  bottom: string;
  topColor: string;
  crossedOut?: string;
  secondTop?: string;
  secondColor?: string;
}): THREE.CanvasTexture {
  const key = `sign-${JSON.stringify(opts)}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(1024, 512);
  // White rounded sign plate
  ctx.fillStyle = "#E9ECEF";
  ctx.fillRect(0, 0, 1024, 512);

  // Dark inner border
  ctx.strokeStyle = "#1E242E";
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, 980, 468);
  ctx.lineWidth = 5;
  ctx.strokeRect(40, 40, 944, 432);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (opts.secondTop && opts.secondColor) {
    // Climax dual-team sign ("TEAM A - TEAM B")
    ctx.font = "900 94px 'Poppins', 'Segoe UI', Arial, sans-serif";
    const full = `${opts.top} - ${opts.secondTop}`;
    const wA = ctx.measureText(opts.top).width;
    const wDash = ctx.measureText(" - ").width;
    const wB = ctx.measureText(opts.secondTop).width;
    const total = wA + wDash + wB;
    const startX = 512 - total / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = opts.topColor;
    ctx.fillText(opts.top, startX, 200);
    ctx.fillStyle = "#1E242E";
    ctx.fillText(" - ", startX + wA, 200);
    ctx.fillStyle = opts.secondColor;
    ctx.fillText(opts.secondTop, startX + wA + wDash, 200);
    ctx.textAlign = "center";
  } else if (opts.crossedOut) {
    // Repainted gag sign (crossed-out old name + new name scribbled above)
    ctx.font = "900 112px 'Poppins', 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = opts.secondColor ?? "#D65A2E";
    ctx.fillText(opts.crossedOut, 512, 225);

    ctx.strokeStyle = opts.topColor;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(210, 260);
    ctx.lineTo(815, 190);
    ctx.stroke();

    ctx.font = "900 78px 'Poppins', 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = opts.topColor;
    ctx.fillText(opts.top, 512, 128);
  } else {
    ctx.font = "900 112px 'Poppins', 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = opts.topColor;
    ctx.fillText(opts.top, 512, 200);
  }

  ctx.font = "700 44px 'Poppins', 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = "#2A303B";
  ctx.fillText(opts.bottom, 512, 348);

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Shop stall header sign texture. */
export function getShopSignTexture(label: string, color: string): THREE.CanvasTexture {
  const key = `shop-${label}-${color}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = "#EEF1F5";
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 484, 164);

  ctx.fillStyle = color;
  ctx.font = "900 62px 'Poppins', 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 98);

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Striped shop awning texture. */
export function getAwningTexture(color: string): THREE.CanvasTexture {
  const key = `awning-${color}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(256, 128);
  const stripes = 6;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? color : "#EFF2F6";
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Clipboard reveal texture (e.g. DELIVERY CHART #631 / DAD HAIR: BLACK / MOM HAIR: BLACK). */
export function getClipboardTexture(title: string, lines: string[], accent = "#3394A8"): THREE.CanvasTexture {
  const key = `clip-${title}-${lines.join("|")}-${accent}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(384, 512);
  ctx.fillStyle = "#F5F7FA";
  ctx.fillRect(0, 0, 384, 512);

  // Header bar
  ctx.fillStyle = accent;
  ctx.fillRect(16, 20, 352, 66);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 26px 'Poppins', 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 192, 54);

  // Text rows
  ctx.textAlign = "left";
  ctx.fillStyle = "#2E3540";
  ctx.font = "700 22px 'Courier Prime', 'Consolas', monospace";
  lines.forEach((line, idx) => {
    const y = 148 + idx * 52;
    ctx.fillText(line, 28, y);
    ctx.strokeStyle = "#CBD4DF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, y + 18);
    ctx.lineTo(356, y + 18);
    ctx.stroke();
  });

  // Red highlight box at bottom
  ctx.strokeStyle = "#E1335D";
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 330, 332, 130);

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Child crayon wall drawing texture (stick figure + heart). */
export function getCrayonWallTexture(colorA = "#5BBCE8", colorB = "#E87A90"): THREE.CanvasTexture {
  const key = `crayon-${colorA}-${colorB}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Heart
  ctx.fillStyle = colorB;
  ctx.beginPath();
  ctx.moveTo(64, 108);
  ctx.bezierCurveTo(64, 82, 26, 82, 26, 112);
  ctx.bezierCurveTo(26, 138, 64, 158, 64, 174);
  ctx.bezierCurveTo(64, 158, 102, 138, 102, 112);
  ctx.bezierCurveTo(102, 82, 64, 82, 64, 108);
  ctx.fill();

  // Stick figure
  ctx.strokeStyle = colorA;
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(178, 84, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(178, 106);
  ctx.lineTo(178, 170);
  ctx.moveTo(140, 128);
  ctx.lineTo(216, 128);
  ctx.moveTo(178, 170);
  ctx.lineTo(152, 214);
  ctx.moveTo(178, 170);
  ctx.lineTo(204, 214);
  ctx.stroke();

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Shop window pane texture (curtains, shelves, daylight reflection or warm night glow). */
export function getShopWindowTexture(accent = "#F8D794", night = false): THREE.CanvasTexture {
  const key = `win-${accent}-${night ? 1 : 0}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = night ? accent : "#3C5568";
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = night ? "rgba(95, 58, 22, 0.35)" : "rgba(25, 36, 48, 0.4)";
  ctx.fillRect(20, 128, 216, 12);
  ctx.fillRect(20, 198, 216, 12);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(34 + i * 50, 96, 28, 32);
    ctx.fillRect(42 + i * 48, 168, 24, 30);
  }

  if (!night) {
    ctx.fillStyle = "rgba(230, 245, 255, 0.22)";
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(95, 0);
    ctx.lineTo(20, 190);
    ctx.lineTo(0, 190);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#ECEFF3";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Cafe menu / community notice chalkboard texture. */
export function getChalkboardMenuTexture(title: string, color: string): THREE.CanvasTexture {
  const key = `menu-${title}-${color}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = "#8C542B";
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = "#222A28";
  ctx.fillRect(16, 16, 224, 288);

  ctx.fillStyle = color;
  ctx.font = "900 32px 'Poppins', 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 128, 68);

  ctx.fillStyle = "#DCE4DF";
  ctx.font = "700 22px 'Courier Prime', monospace";
  ctx.fillText("SPECIAL TODAY", 128, 126);
  ctx.fillText("1. CRUNCHY SNACK", 128, 174);
  ctx.fillText("2. SODA FLOAT", 128, 214);
  ctx.fillStyle = "#F5D742";
  ctx.fillText("OPEN NOW!", 128, 266);

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

/** Animated hospital ECG heart-monitor texture. */
export function getMonitorECGTexture(phaseIndex: number): THREE.CanvasTexture {
  const p = ((Math.round(phaseIndex) % 12) + 12) % 12;
  const key = `ecg-${p}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = "#101E28";
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = "rgba(60, 140, 160, 0.22)";
  ctx.lineWidth = 2;
  for (let gx = 0; gx <= 256; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 192);
    ctx.stroke();
  }
  ctx.strokeStyle = "#4EE880";
  ctx.lineWidth = 5;
  ctx.beginPath();
  const spikeX = 24 + (p / 11) * 208;
  for (let x = 0; x <= 256; x += 6) {
    const d = x - spikeX;
    let y = 104;
    if (Math.abs(d) < 16) {
      y = 104 - Math.sin((1 - Math.abs(d) / 16) * Math.PI) * 52;
    } else if (Math.abs(d - 16) < 8) {
      y = 124;
    }
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = "#4EE880";
  ctx.font = "800 26px 'Courier Prime', monospace";
  ctx.fillText("BPM 88", 18, 36);

  const tex = finalizeTex(canvas);
  texCache.set(key, tex);
  return tex;
}

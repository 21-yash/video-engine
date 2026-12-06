import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const require = createRequire(import.meta.url);

// Minimal headless Canvas 2D & DOM stub so Three.js scene setups run in pure Node in <1s
const noop = () => {};
const ctxProxy = new Proxy(
  {
    fillStyle: "#000",
    strokeStyle: "#000",
    lineWidth: 1,
    font: "10px sans-serif",
    textAlign: "left",
    textBaseline: "alphabetic",
    globalCompositeOperation: "source-over",
    createLinearGradient: () => ({ addColorStop: noop }),
    measureText: () => ({ width: 50 }),
  },
  {
    get(target, prop) {
      if (prop in target) return target[prop];
      return noop;
    },
  }
);

globalThis.document = {
  createElement: (tag) => {
    if (tag === "canvas") {
      return { width: 512, height: 512, getContext: () => ctxProxy, style: {} };
    }
    return { style: {} };
  },
};

const [, , videoTsxPath, startFrameStr = "72", endFrameStr = "153", outJsonPath = "qa_telemetry.json"] = process.argv;
if (!videoTsxPath) {
  console.error("Usage: node qa_probe.mjs <Video.tsx> <startFrame> <endFrame> <out.json>");
  process.exit(1);
}

const absVideo = path.resolve(videoTsxPath);
const tmpOut = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), `_qa_probe_${process.pid}.cjs`);
await esbuild.build({
  entryPoints: [absVideo],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: tmpOut,
  external: ["react", "react/*", "react-dom", "remotion", "three", "@fontsource/*"],
  logLevel: "silent",
});

// Stub React/Remotion hooks & fonts for pure scene-setup extraction
const Module = require("node:module");
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "three") return origLoad.call(this, require.resolve("three"), parent, isMain);
  if (request.startsWith("@fontsource/")) return {};
  if (request.startsWith("react/")) return { jsx: noop, jsxs: noop, Fragment: "Fragment" };
  if (request === "react") {
    return {
      default: { createContext: () => ({}), createElement: () => null },
      createContext: () => ({}),
      useCallback: (fn) => fn,
      useLayoutEffect: noop,
      useRef: (v) => ({ current: v }),
      useContext: () => ({}),
    };
  }
  if (request === "remotion") {
    const clampVal = (v, min, max) => Math.max(min, Math.min(max, v));
    return {
      AbsoluteFill: () => null,
      Audio: () => null,
      Img: () => null,
      staticFile: (s) => s,
      useCurrentFrame: () => 0,
      useVideoConfig: () => ({ fps: 30, width: 1080, height: 1920 }),
      random: () => 0.5,
      spring: () => 1,
      Easing: { bezier: () => (t) => t },
      interpolate: (v, inp, out, opts = {}) => {
        let x = v;
        if (opts.extrapolateLeft === "clamp" && x < inp[0]) x = inp[0];
        if (opts.extrapolateRight === "clamp" && x > inp[inp.length - 1]) x = inp[inp.length - 1];
        for (let i = 0; i < inp.length - 1; i++) {
          if (x <= inp[i + 1] || i === inp.length - 2) {
            const span = Math.max(1e-6, inp[i + 1] - inp[i]);
            let t = clampVal((x - inp[i]) / span, 0, 1);
            if (opts.easing) t = opts.easing(t);
            return out[i] + (out[i + 1] - out[i]) * t;
          }
        }
        return out[0];
      },
    };
  }
  return origLoad.call(this, request, parent, isMain);
};

const THREE = require("three");
const mod = require(tmpOut);
fs.unlinkSync(tmpOut);

const setupFn = mod.setupDioramaTestScene || Object.values(mod).find((v) => typeof v === "function" && v.name?.startsWith("setup"));
if (!setupFn) {
  console.error("No setup*Scene export found in", absVideo);
  process.exit(1);
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 120);
const updateFn = setupFn(scene, camera);

const startF = parseInt(startFrameStr, 10);
const endF = parseInt(endFrameStr, 10);
const fps = 30;
const W = 1080;
const H = 1920;

const projectBox = (obj) => {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return null;
  const pts = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.max.x, box.max.y, box.max.z),
  ];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  let inFront = false;
  for (const p of pts) {
    p.project(camera);
    if (p.z <= 1) inFront = true;
    const sx = (p.x * 0.5 + 0.5) * W;
    const sy = (-p.y * 0.5 + 0.5) * H;
    x0 = Math.min(x0, sx);
    y0 = Math.min(y0, sy);
    x1 = Math.max(x1, sx);
    y1 = Math.max(y1, sy);
  }
  return inFront ? { x0, y0, x1, y1 } : null;
};

const getVisibleBox = (obj) => {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse((child) => {
    // Skip invisible branches (e.g. hidden keyProp, phoneProp, siren)
    let cur = child;
    while (cur) {
      if (!cur.visible) return;
      if (cur === obj) break;
      cur = cur.parent;
    }
    if (child.isMesh && child.geometry) {
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      if (child.geometry.boundingBox) {
        const b = child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld);
        box.union(b);
      }
    }
  });
  return box;
};
// Inspect active groups to find characters and static/furniture meshes
const collectByGroup = (rootGroup) => {
  const chars = [];
  const furniture = [];
  rootGroup.traverse((o) => {
    if (o.userData?.qaType === "character") chars.push(o);
    if (o.userData?.qaType === "obstacle") furniture.push(o);
  });
  return { chars, furniture };
};

const propJumps = [];
const meshIntersections = [];
const croppedFocusText = [];
const captionJumps = [];
const weakRackFocus = [];
const rackFocusFollowErrors = [];

let prevScales = new Map();
let prevCapBottom = null;
let prevShotId = null;
let lastAp = 0;
let lastFocus = 0;
let oldDistEnd = null;

for (let f = startF; f <= endF; f++) {
  const s = f / fps;
  const res = updateFn(s, f) || {};
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);

  const visibleGroups = scene.children.filter((c) => c.visible && c.type === "Group");
  for (const g of visibleGroups) {
    // 1. Prop scale continuity check across tracked world props
    g.traverse((o) => {
      if (o.userData?.qaTrackProp) {
        const key = o.uuid;
        const sc = o.scale.x;
        const p = prevScales.get(key);
        if (p !== undefined && Math.abs(sc - p) > 0.002) {
          propJumps.push({ f, prop: o.userData.qaTrackProp, prev: +p.toFixed(4), curr: +sc.toFixed(4) });
        }
        prevScales.set(key, sc);
      }
    });

    // 2. Mesh intersection check (visible geometry only)
    const { chars, furniture } = collectByGroup(g);
    for (const ch of chars) {
      const chBox = getVisibleBox(ch);
      if (chBox.isEmpty()) continue;
      chBox.expandByScalar(-0.04); // ignore tiny surface grazing
      for (const ob of furniture) {
        if (!ob.visible) continue;
        const obBox = getVisibleBox(ob);
        if (obBox.isEmpty()) continue;
        obBox.expandByScalar(-0.03);
        if (chBox.intersectsBox(obBox)) {
          const inter = chBox.clone().intersect(obBox);
          const sz = new THREE.Vector3();
          inter.getSize(sz);
          if (sz.x > 0.06 && sz.y > 0.08 && sz.z > 0.06) {
            meshIntersections.push({
              f,
              s: +s.toFixed(2),
              obstacle: ob.userData?.qaName || "furniture",
              overlap: [+sz.x.toFixed(2), +sz.y.toFixed(2), +sz.z.toFixed(2)],
            });
          }
        }
      }
    }
  }

  // 3. Cropped focus text check
  if (res.focusSigns) {
    for (const fsItem of res.focusSigns) {
      if (fsItem.active === false || !fsItem.obj.visible) continue;
      const b = projectBox(fsItem.obj);
      if (b && (b.x0 < 12 || b.x1 > W - 12 || b.y0 < 12 || b.y1 > H - 12)) {
        croppedFocusText.push({ f, label: fsItem.label, x0: Math.round(b.x0), x1: Math.round(b.x1), y0: Math.round(b.y0), y1: Math.round(b.y1) });
      }
    }
  }

  // 4. Caption position stability check (within same shot only)
  const sameShot = res.shotId === undefined || prevShotId === null || res.shotId === prevShotId;
  if (res.captionBottom !== undefined) {
    if (sameShot && prevCapBottom !== null && Math.abs(res.captionBottom - prevCapBottom) > 2) {
      captionJumps.push({ f, prev: prevCapBottom, curr: res.captionBottom });
    }
    prevCapBottom = res.captionBottom;
  }
  if (res.shotId !== undefined) prevShotId = res.shotId;

  lastAp = res.aperture ?? 0;
  lastFocus = res.focusDist ?? 0;
  if (res.rackOldTargetDist !== undefined) oldDistEnd = res.rackOldTargetDist;
  if (res.focusTarget && res.focusDist !== undefined) {
    const tv = res.focusTarget instanceof THREE.Vector3
      ? res.focusTarget.clone()
      : (() => { const v = new THREE.Vector3(); res.focusTarget.updateWorldMatrix(true, true); res.focusTarget.getWorldPosition(v); return v; })();
    const cw = new THREE.Vector3();
    const cf = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    camera.getWorldPosition(cw);
    const expectedVz = Math.max(0.2, tv.sub(cw).dot(cf));
    if (Math.abs(res.focusDist - expectedVz) > 0.12) {
      rackFocusFollowErrors.push({ f, focusDist: +res.focusDist.toFixed(2), expectedVz: +expectedVz.toFixed(2) });
    }
  }
}

if (oldDistEnd !== null && lastAp > 0) {
  const blurAmount = Math.abs(lastFocus - oldDistEnd) * lastAp;
  if (blurAmount < 0.012) {
    weakRackFocus.push({ blurAmount: +blurAmount.toFixed(4), focusDist: +lastFocus.toFixed(2), oldDist: +oldDistEnd.toFixed(2), aperture: lastAp });
  }
}

fs.mkdirSync(path.dirname(path.resolve(outJsonPath)), { recursive: true });
fs.writeFileSync(
  outJsonPath,
  JSON.stringify({ startF, endF, propJumps, meshIntersections, croppedFocusText, captionJumps, weakRackFocus, rackFocusFollowErrors }, null, 2)
);
console.log(JSON.stringify({ propJumps: propJumps.length, meshIntersections: meshIntersections.length, croppedFocusText: croppedFocusText.length, captionJumps: captionJumps.length, weakRackFocus: weakRackFocus.length, rackFocusFollowErrors: rackFocusFollowErrors.length }));

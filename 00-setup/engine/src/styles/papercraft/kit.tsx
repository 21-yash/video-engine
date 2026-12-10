// papercraft-studio Remotion kit: deterministic Three.js pop-up diorama stage with PCSS shadows,
// tilt-shift macro PaperPost pipeline, 10 lighting moods, 9:16 safe-area framing, and cardstock captions.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { buildPhraseChunks, WordTiming } from "../captions";
import { BuiltPapercraftActor, buildPapercraftActor, updatePapercraftActor } from "./characters";
import * as P2 from "./paperkit-2d.js";
import {
  enableSoftShadows,
  fitShadow,
  PAPER_LIGHT,
  paperLights,
  PaperPost,
  paperTextures,
  setPrintScale,
  type PaperTextureSet,
} from "./paperkit-3d.js";
import { windSway } from "./paper-motion.js";
import { AnimatedCardRef, buildPaperGround, buildPapercraftPiece, evalPaperHingeOpen } from "./sets";
import {
  PAPERCRAFT_LIGHT_PRESETS,
  PAPERCRAFT_T,
  PapercraftFilmSpec,
  PapercraftLifeSpec,
  PapercraftOverlaySpec,
  PapercraftShotSpec,
} from "./tokens";

export * from "./tokens";
export type { WordTiming } from "../captions";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const usePapercraftSec = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { f, fps, width, height, s: f / fps };
};

function findShot(shots: PapercraftShotSpec[], s: number): PapercraftShotSpec {
  for (let i = 0; i < shots.length; i++) {
    if (s >= shots[i].t0 && s < shots[i].t1) return shots[i];
  }
  return shots[shots.length - 1];
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        const lm = mat as THREE.MeshLambertMaterial;
        lm.map?.dispose();
        lm.normalMap?.dispose();
        lm.emissiveMap?.dispose();
        mat.dispose();
      }
    }
  });
}

// Deterministic ambient paper-cut life particles (leaves, petals, snow, embers, sparkles, ash)
type DeterministicLife = {
  group: THREE.Group;
  update: (absSec: number) => void;
};

function buildDeterministicLife(spec: PapercraftLifeSpec | undefined, seed = 17): DeterministicLife {
  const group = new THREE.Group();
  if (!spec) return { group, update: () => {} };

  const count = spec.count ?? 26;
  const speed = spec.speed ?? 1.0;
  const colors =
    spec.colors ??
    (spec.kind === "snow"
      ? ["#fbf7ef", "#dce7f7"]
      : spec.kind === "embers"
      ? ["#ff9c47", "#ffd269"]
      : spec.kind === "petals"
      ? ["#f7b5c4", "#fde6ec", "#f294a8"]
      : ["#d88a3c", "#b85c28", "#e0b44b"]);

  const isGlow = spec.kind === "embers" || spec.kind === "sparkles";
  const geo = new THREE.PlaneGeometry(spec.kind === "snow" || spec.kind === "sparkles" ? 0.34 : 0.48, 0.3);
  const mat = isGlow
    ? new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })
    : new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.frustumCulled = false;
  inst.castShadow = false;
  inst.receiveShadow = false;
  group.add(inst);

  const r = P2.rng(seed * 419);
  const data = Array.from({ length: count }, (_, i) => {
    const col = new THREE.Color(colors[i % colors.length]);
    inst.setColorAt(i, col);
    return {
      x0: (r() - 0.5) * 46,
      z0: (r() - 0.5) * 38 - 4,
      phase: r() * Math.PI * 2,
      tOff: r() * 14,
      fallRate: (0.9 + r() * 0.8) * speed,
      driftX: (0.4 + r() * 0.7) * speed,
      spin: (0.8 + r() * 1.4) * (r() < 0.5 ? 1 : -1),
      scale: 0.7 + r() * 0.75,
    };
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const maxH = 14;

  return {
    group,
    update: (absSec: number) => {
      for (let i = 0; i < count; i++) {
        const d = data[i];
        const cycle = (absSec * d.fallRate + d.tOff) % maxH;
        const y = isGlow ? 0.8 + cycle * 0.7 : maxH - cycle;
        const swayX = Math.sin(absSec * 1.3 + d.phase) * 1.4;
        const swayZ = Math.cos(absSec * 0.95 + d.phase) * 0.9;
        const fade = isGlow ? Math.sin((cycle / maxH) * Math.PI) : Math.min(1, y * 0.8);
        dummy.position.set(d.x0 + swayX + ((absSec * d.driftX) % 12) - 6, Math.max(0.15, y), d.z0 + swayZ);
        dummy.rotation.set(Math.sin(absSec * 2 + d.phase) * 0.6, absSec * d.spin, Math.cos(absSec * 1.7 + d.phase) * 0.5);
        dummy.scale.setScalar(d.scale * Math.max(0.05, fade));
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Tactile page-turn / thump camera impulse wrapper around the 3D stage. */
export const PapercraftGate: React.FC<{ thumps?: number[]; children: React.ReactNode }> = ({
  thumps = [],
  children,
}) => {
  const { f, s } = usePapercraftSec();
  let dy = 0;
  let rot = 0;
  for (const t of thumps) {
    const k = interpolate(s, [t, t + 0.24], [1, 0], clamp);
    if (s >= t && k > 0) {
      dy += Math.sin(f * 2.5) * 6 * k * k;
      rot += Math.cos(f * 3.1) * 0.25 * k * k;
    }
  }
  return (
    <AbsoluteFill style={{ transform: `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(3)}deg)` }}>
      {children}
    </AbsoluteFill>
  );
};

type CachedWorld = {
  key: string;
  group: THREE.Group;
  paper: PaperTextureSet;
  cards: AnimatedCardRef[];
  lampPositions: THREE.Vector3[];
};

type CachedShotExtras = {
  key: string;
  group: THREE.Group;
  actors: BuiltPapercraftActor[];
  life: DeterministicLife;
};

function collectCutoutUrls(film: PapercraftFilmSpec): string[] {
  const urls = new Set<string>();
  for (const shot of film.shots) {
    for (const p of shot.pieces) {
      if (p.kind === "cutout_image" && p.imageSrc) urls.add(p.imageSrc);
    }
    for (const a of shot.actors ?? []) {
      if (a.cutoutSrc) urls.add(a.cutoutSrc);
    }
  }
  return Array.from(urls);
}

/** Deterministic Three.js + PaperPost stage for papercraft-studio. */
export const PapercraftStage: React.FC<{ film: PapercraftFilmSpec }> = ({ film }) => {
  const { width, height, s } = usePapercraftSec();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Optional async cutout image preloading (only blocks Remotion if cutout URLs are declared)
  const cutoutUrls = React.useMemo(() => collectCutoutUrls(film), [film]);
  const [loadedImages, setLoadedImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const [imagesReady, setImagesReady] = useState(cutoutUrls.length === 0);

  useEffect(() => {
    if (cutoutUrls.length === 0) {
      setImagesReady(true);
      return;
    }
    const handle = delayRender("Loading papercraft cutout sheets");
    let cancelled = false;
    Promise.all(
      cutoutUrls.map(
        (src) =>
          new Promise<[string, HTMLImageElement | null]>((resolve) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve([src, img]);
            img.onerror = () => resolve([src, null]);
            img.src = src.startsWith("http") || src.startsWith("data:") ? src : staticFile(src);
          })
      )
    ).then((pairs) => {
      if (cancelled) return;
      const map = new Map<string, HTMLImageElement>();
      for (const [src, img] of pairs) {
        if (img) map.set(src, img);
      }
      setLoadedImages(map);
      setImagesReady(true);
      continueRender(handle);
    });
    return () => {
      cancelled = true;
      continueRender(handle);
    };
  }, [cutoutUrls]);

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    lights: ReturnType<typeof paperLights>;
    lamps: THREE.PointLight[];
    post: PaperPost;
    worldCache: Map<string, CachedWorld>;
    extrasCache: Map<string, CachedShotExtras>;
    activeWorldKey: string | null;
    activeExtrasKey: string | null;
  } | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || engineRef.current) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    // BasicShadowMap is required because paperkit-3d's PCSS shader reads raw depth
    renderer.shadowMap.type = THREE.BasicShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, width / height, 4, 500);
    const lights = paperLights(scene, { shadowExtent: 34, mapSize: 2048, distance: 65 });
    enableSoftShadows(lights.key, { softness: 0.26, maxPenumbra: 1.25, minPenumbra: 0.02, sheet: 0.3 });

    // Pre-allocate constant pool of 6 practical lamp point lights (never add/remove lights after first render)
    const lamps: THREE.PointLight[] = [];
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight("#ffb070", 0, 12, 1.0);
      scene.add(pl);
      lamps.push(pl);
    }

    const post = new PaperPost(renderer, scene, camera, {
      focusBand: 0.24,
      ramp: 0.22,
      maxBlur: 18,
    });
    post.setSize(width, height);

    engineRef.current = {
      renderer,
      scene,
      camera,
      lights,
      lamps,
      post,
      worldCache: new Map(),
      extrasCache: new Map(),
      activeWorldKey: null,
      activeExtrasKey: null,
    };

    return () => {
      const eng = engineRef.current;
      if (eng) {
        for (const w of eng.worldCache.values()) {
          disposeObject(w.group);
          w.paper.map.dispose();
          w.paper.normalMap.dispose();
        }
        for (const ex of eng.extrasCache.values()) {
          disposeObject(ex.group);
        }
        eng.worldCache.clear();
        eng.extrasCache.clear();
        eng.post.dispose();
        eng.renderer.dispose();
      }
      engineRef.current = null;
    };
  }, [width, height]);

  useLayoutEffect(() => {
    const eng = engineRef.current;
    if (!eng || !imagesReady || film.shots.length === 0) return;

    const { scene, camera, lights, lamps, post, worldCache, extrasCache } = eng;
    const shot = findShot(film.shots, s);
    const shotLocal = Math.max(0, s - shot.t0);
    const shotDur = Math.max(0.05, shot.t1 - shot.t0);
    const u = Math.max(0, Math.min(1, shotLocal / shotDur));
    const smoothU = u * u * (3 - 2 * u);

    // 1. Scale print density to output short side (4K = 2x, 1080p = 1x)
    const shortSide = Math.min(width, height);
    setPrintScale(Math.max(1, shortSide / 1080));

    // 2. Camera framing (with xikhar's 9:16 lensFor + safe-area vertical lift)
    const camSpec = shot.camera;
    const azimDeg = THREE.MathUtils.lerp(camSpec.azimDeg ?? 0, camSpec.azimEndDeg ?? camSpec.azimDeg ?? 0, smoothU);
    const pitchDeg = THREE.MathUtils.lerp(camSpec.pitchDeg ?? 46, camSpec.pitchEndDeg ?? camSpec.pitchDeg ?? 46, smoothU);
    const baseDist = THREE.MathUtils.lerp(camSpec.dist ?? 56, camSpec.distEnd ?? camSpec.dist ?? 56, smoothU);
    const baseFov = camSpec.fov ?? 26;
    const aspect = width / height;
    const REF = 16 / 9;
    const closer = camSpec.closer916 ?? 1.33;
    const zZoom = aspect < 1 ? Math.min(1 / aspect, Math.max(1, closer) ** (Math.log(1 / aspect) / Math.log(REF))) : 1;
    const ty0 = Math.tan(THREE.MathUtils.degToRad(baseFov / 2));
    const ty = aspect >= 1 ? ty0 : ty0 / aspect / zZoom;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(ty));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    post.magnify = zZoom;

    const tx = THREE.MathUtils.lerp(camSpec.target[0], camSpec.targetEnd?.[0] ?? camSpec.target[0], smoothU);
    const tyTarget = THREE.MathUtils.lerp(camSpec.target[1], camSpec.targetEnd?.[1] ?? camSpec.target[1], smoothU);
    const tz = THREE.MathUtils.lerp(camSpec.target[2], camSpec.targetEnd?.[2] ?? camSpec.target[2], smoothU);

    // On 9:16 vertical, lift subject slightly above lower-third caption/UI safe zone by shifting target backward (-Z)
    const azimRad = THREE.MathUtils.degToRad(azimDeg);
    const pitchRad = THREE.MathUtils.degToRad(pitchDeg);
    const liftOffset = aspect < 1 ? 3.2 : 0;
    const aimTarget = new THREE.Vector3(
      tx + Math.sin(azimRad) * liftOffset,
      tyTarget,
      tz + Math.cos(azimRad) * liftOffset
    );

    const drift = camSpec.drift ?? 0.08;
    const bx = drift ? Math.sin(s * 0.62) * drift : 0;
    const by = drift ? Math.sin(s * 0.85 + 1.0) * drift * 0.55 : 0;
    const horiz = baseDist * Math.cos(pitchRad);
    camera.position.set(
      aimTarget.x + Math.sin(azimRad) * horiz + bx,
      aimTarget.y + baseDist * Math.sin(pitchRad) + by,
      aimTarget.z + Math.cos(azimRad) * horiz
    );
    camera.lookAt(aimTarget);
    camera.updateMatrixWorld();

    // 3. Build or activate cached world for this shot
    const worldKey = `${shot.worldId ?? shot.id}_${loadedImages.size}`;
    let world = worldCache.get(worldKey);
    if (!world) {
      const group = new THREE.Group();
      const paper = paperTextures(eng.renderer, {
        color: shot.palette.stock ?? PAPERCRAFT_T.stock,
        seed: 7,
        size: 512,
        unitsPerTile: 5.5,
        fibres: 1.45,
        mottle: 0.075,
        normalStrength: 2.8,
      });

      const ground = buildPaperGround(paper, shot.palette, shot.regions ?? [], 11);
      group.add(ground);

      const cards: AnimatedCardRef[] = [];
      const lampPositions: THREE.Vector3[] = [];
      for (const pieceSpec of shot.pieces) {
        const { ref, lampPos } = buildPapercraftPiece(pieceSpec, paper, shot.palette, azimRad, loadedImages);
        group.add(ref.hingeHandle.group);
        cards.push(ref);
        if (lampPos) lampPositions.push(lampPos);
      }

      world = { key: worldKey, group, paper, cards, lampPositions };
      worldCache.set(worldKey, world);
    }

    if (eng.activeWorldKey !== worldKey) {
      for (const [k, w] of worldCache.entries()) {
        if (k === worldKey) {
          if (w.group.parent !== scene) scene.add(w.group);
          w.group.visible = true;
        } else {
          w.group.visible = false;
        }
      }
      eng.activeWorldKey = worldKey;
    }

    // 3b. Per-shot actors & ambient life (so actor trajectories & weather/particles advance cleanly across shots)
    const extrasKey = `${shot.id}_${loadedImages.size}`;
    let extras = extrasCache.get(extrasKey);
    if (!extras) {
      const exGroup = new THREE.Group();
      const actors: BuiltPapercraftActor[] = [];
      for (const actorSpec of shot.actors ?? []) {
        const built = buildPapercraftActor(actorSpec, world.paper, shot.palette, loadedImages);
        exGroup.add(built.hingeHandle.group);
        actors.push(built);
      }
      const life = buildDeterministicLife(shot.life, 29 + film.shots.indexOf(shot));
      exGroup.add(life.group);
      extras = { key: extrasKey, group: exGroup, actors, life };
      extrasCache.set(extrasKey, extras);
    }

    if (eng.activeExtrasKey !== extrasKey) {
      for (const [k, ex] of extrasCache.entries()) {
        if (k === extrasKey) {
          if (ex.group.parent !== scene) scene.add(ex.group);
          ex.group.visible = true;
        } else {
          ex.group.visible = false;
        }
      }
      eng.activeExtrasKey = extrasKey;
    }

    // 4. Deterministic animation updates (hinge rise, linked fold followers, wind sway, actor walk/stride, ambient life)
    const flatAngle = -Math.PI / 2 + 0.01;
    for (let i = 0; i < world.cards.length; i++) {
      const c = world.cards[i];
      const curSpec = shot.pieces[i];
      const preOpened = curSpec?.preOpened ?? c.preOpened;
      const delay = curSpec?.hingeDelay ?? c.delay;
      const duration = curSpec?.hingeDuration ?? c.duration;
      const openVal = evalPaperHingeOpen(shotLocal, delay, duration, preOpened);
      c.hingeHandle.pivot.rotation.x = THREE.MathUtils.lerp(flatAngle, 0, openVal);
      const follow = (c.swayNode as any)?.userData?.follow;
      if (typeof follow === "function") follow(openVal);
      if (c.swayNode && c.swayAmp > 0 && openVal > 0.85) {
        const sw = windSway(s, c.x, c.z, { amp: c.swayAmp, heroHeight: PAPERCRAFT_T.heroHeight });
        c.swayNode.rotation.z = sw * 0.7;
        c.swayNode.rotation.x = sw * 0.45;
      }
    }

    for (const actor of extras.actors) {
      const openVal = evalPaperHingeOpen(shotLocal, actor.spec.hingeDelay ?? 0.05, 0.75, actor.spec.preOpened ?? false);
      actor.hingeHandle.pivot.rotation.x = THREE.MathUtils.lerp(flatAngle, 0, openVal);
      updatePapercraftActor(actor, shotLocal, shot.t0);
    }

    extras.life.update(s);

    // 5. Lighting mood, PCSS leak/wrap/translucency, lamps, and PaperPost grade
    const preset = PAPERCRAFT_LIGHT_PRESETS[shot.mood] ?? PAPERCRAFT_LIGHT_PRESETS.day;
    scene.background = new THREE.Color(shot.palette.ground);
    lights.key.color.set(preset.key);
    lights.key.intensity = preset.ki;
    lights.key.target.position.copy(aimTarget);
    lights.key.position.copy(aimTarget).addScaledVector(new THREE.Vector3(...preset.dir).normalize(), 60);
    lights.fill.color.set(preset.fill);
    lights.fill.intensity = preset.fi;
    lights.fill.target.position.copy(aimTarget);
    lights.sky.color.set(preset.sky);
    lights.sky.groundColor.set(preset.skyG);
    lights.sky.intensity = preset.si;

    PAPER_LIGHT.wrap.value = preset.wrap;
    PAPER_LIGHT.leak.value.set(preset.leak);
    PAPER_LIGHT.trans.value = preset.trans;
    PAPER_LIGHT.transTint.value.set(preset.transTint);

    fitShadow(lights, aimTarget);

    // Update practical lamps & emissive window glow
    for (let i = 0; i < lamps.length; i++) {
      if (i < world.lampPositions.length && preset.lamp > 0) {
        lamps[i].position.copy(world.lampPositions[i]);
        lamps[i].intensity = preset.lamp;
      } else {
        lamps[i].intensity = 0;
      }
    }
    world.group.traverse((obj) => {
      const fn = (obj as any).userData?.setGlow;
      if (typeof fn === "function") fn(preset.glow);
    });

    const fx = THREE.MathUtils.lerp(
      camSpec.focus?.[0] ?? aimTarget.x,
      camSpec.focusEnd?.[0] ?? camSpec.focus?.[0] ?? aimTarget.x,
      smoothU
    );
    const fy = THREE.MathUtils.lerp(
      camSpec.focus?.[1] ?? aimTarget.y,
      camSpec.focusEnd?.[1] ?? camSpec.focus?.[1] ?? aimTarget.y,
      smoothU
    );
    const fz = THREE.MathUtils.lerp(
      camSpec.focus?.[2] ?? aimTarget.z,
      camSpec.focusEnd?.[2] ?? camSpec.focus?.[2] ?? aimTarget.z,
      smoothU
    );
    post.focus.set(fx, fy, fz);

    // Relief exposure slightly on close-ups
    const closeRelief = baseDist < 24 ? 0.88 : 1.0;
    post.o.exposure = preset.post.exposure * closeRelief;
    post.o.tint = preset.post.tint;
    post.o.saturation = preset.post.saturation;
    post.o.shadowLift = preset.post.shadowLift;
    post.o.shadowTint = preset.post.shadowTint;
    post.o.aoTint = preset.post.aoTint;
    post.o.haze = shot.palette.haze ?? preset.post.haze;
    post.o.hazeStart = preset.post.hazeStart;
    post.o.hazeEnd = preset.post.hazeEnd;
    post.o.hazeAmount = preset.post.hazeAmount;
    post.o.vignette = preset.post.vignette;
    post.o.vignetteColor = preset.post.vignetteColor;
    post.o.focusBand = camSpec.focusBand ?? 0.24;
    post.apply();

    post.render(s);
  }, [s, width, height, film, imagesReady, loadedImages]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </AbsoluteFill>
  );
};

/** 9:16 Vertical Shorts/Reels captions styled as tactile printed cardstock tabs (auto-hidden in 16:9). */
export const PapercraftCaptions: React.FC<{
  words: WordTiming[];
  film: PapercraftFilmSpec;
  bottom?: number;
}> = ({ words, film, bottom = PAPERCRAFT_T.captionBottomPx }) => {
  const { width, height, s } = usePapercraftSec();
  // 16:9 Long-form rule: NO full subtitles
  if (width > height) return null;

  const chunks = React.useMemo(() => buildPhraseChunks(words, 3), [words]);
  const active = chunks.find((c) => {
    const start = c.items[0]?.start ?? 0;
    const end = c.items[c.items.length - 1]?.end ?? 0;
    return s >= start && s <= end + 0.14;
  });
  if (!active) return null;

  const warmWords = new Set((film.emphasisWords?.warm ?? []).map((w) => w.toLowerCase()));
  const alertWords = new Set((film.emphasisWords?.alert ?? []).map((w) => w.toLowerCase()));

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        padding: "0 130px",
      }}
    >
      <div
        style={{
          background: "rgba(38, 26, 17, 0.9)",
          border: "3px solid #f4e6c8",
          borderRadius: 14,
          padding: "14px 26px",
          boxShadow: "0 10px 26px rgba(24, 14, 6, 0.45)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "12px",
          fontFamily: PAPERCRAFT_T.fontSans,
          fontWeight: 800,
          fontSize: 48,
          lineHeight: 1.15,
          letterSpacing: "0.01em",
        }}
      >
        {active.items.map((w, idx) => {
          const clean = w.word.replace(/[^a-zA-Z0-9'-]/g, "").toLowerCase();
          const isCurrent = s >= w.start && s <= w.end + 0.04;
          const color = isCurrent
            ? alertWords.has(clean)
              ? "#ff6e54"
              : warmWords.has(clean)
              ? "#ffd55a"
              : "#ffe169"
            : "#f8efe0";
          return (
            <span key={`${w.start}-${idx}`} style={{ color }}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Optional paper-tab chapter / location callout (for 16:9 native labels or Shorts hooks). */
export const PapercraftCardOverlay: React.FC<{ overlays?: PapercraftOverlaySpec[] }> = ({ overlays = [] }) => {
  const { width, height, s } = usePapercraftSec();
  const isVertical = height > width;
  const active = overlays.find((o) => s >= o.t0 && s <= o.t1);
  if (!active) return null;

  const progress = interpolate(s, [active.t0, active.t0 + 0.35], [0, 1], clamp);
  const fadeOut = interpolate(s, [active.t1 - 0.25, active.t1], [1, 0], clamp);
  const opacity = Math.min(progress, fadeOut);
  const translateY = (1 - progress) * -18;

  return (
    <div
      style={{
        position: "absolute",
        top: isVertical ? 96 : 56,
        left: active.pos === "top-right" ? undefined : isVertical ? 54 : 64,
        right: active.pos === "top-right" ? (isVertical ? 54 : 64) : undefined,
        opacity,
        transform: `translateY(${translateY.toFixed(1)}px) rotate(-1.2deg)`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "#f6ecda",
          border: "2.5px solid #3a291c",
          borderRadius: 6,
          padding: isVertical ? "14px 22px" : "16px 26px",
          boxShadow: "4px 6px 0 rgba(58, 41, 28, 0.26)",
          maxWidth: isVertical ? 760 : 540,
        }}
      >
        {active.badge && (
          <div
            style={{
              fontFamily: PAPERCRAFT_T.fontMono,
              fontSize: isVertical ? 20 : 18,
              fontWeight: 700,
              color: "#9e4326",
              letterSpacing: "0.08em",
              marginBottom: 4,
            }}
          >
            {active.badge}
          </div>
        )}
        <div
          style={{
            fontFamily: PAPERCRAFT_T.fontDisplay,
            fontSize: isVertical ? 36 : 32,
            fontWeight: 700,
            color: "#2b1c11",
            lineHeight: 1.15,
          }}
        >
          {active.title}
        </div>
        {active.subtitle && (
          <div
            style={{
              fontFamily: PAPERCRAFT_T.fontSans,
              fontSize: isVertical ? 22 : 19,
              fontWeight: 600,
              color: "#5b4433",
              marginTop: 4,
            }}
          >
            {active.subtitle}
          </div>
        )}
      </div>
    </div>
  );
};

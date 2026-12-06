// stickman-3d-studio Remotion kit: deterministic Three.js WebGL stage, orthographic post-free captions,
// impact gate, and 1-of-1 end-frame ink-circle iris stamp.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { buildStickmanActor } from "./characters";
import { buildFxGroup } from "./fx";
import { applyLightingPreset } from "./lighting";
import { createPostPipeline, evaluateShotCamera, PostPipeline } from "./post";
import { buildExplodedToilet, buildProp, buildSet } from "./sets";
import { CastMemberSpec, FilmSpec, ShotSpec, T } from "./tokens";
import { WordTiming } from "../captions";

export * from "./tokens";
export type { WordTiming } from "../captions";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const useSec = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { f, fps, width, height, s: f / fps, fr: (t: number) => Math.round(t * fps) };
};

/** Optional impact shake wrapper around the 3D stage. */
export const Stickman3DGate: React.FC<{ shakes?: number[]; children: React.ReactNode }> = ({ shakes = [], children }) => {
  const { f, s } = useSec();
  let dx = 0;
  let dy = 0;
  for (const t of shakes) {
    const k = interpolate(s, [t, t + 0.35], [1, 0], clamp);
    if (s >= t && k > 0) {
      dx += Math.sin(f * 2.4) * 10 * k * k;
      dy += Math.cos(f * 3.1) * 8 * k * k;
    }
  }
  return <AbsoluteFill style={{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }}>{children}</AbsoluteFill>;
};

function findShot(shots: ShotSpec[], s: number): { shot: ShotSpec; index: number } {
  for (let i = 0; i < shots.length; i++) {
    if (s >= shots[i].t0 && s < shots[i].t1) return { shot: shots[i], index: i };
  }
  return { shot: shots[shots.length - 1], index: Math.max(0, shots.length - 1) };
}

function disposeTempGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        // Keep cached CanvasTextures alive, only dispose materials created per-frame
        mat.dispose();
      }
    }
  });
}

/**
 * Deterministic Three.js 3D stage inside Remotion.
 * Driven purely by useCurrentFrame() with zero Math.random() or wall-clock timers.
 */
export const Stickman3DStage: React.FC<{ film: FilmSpec }> = ({ film }) => {
  const { f, fps, width, height, s } = useSec();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    worldGroup: THREE.Group;
    post: PostPipeline;
  } | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || engineRef.current) return;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const post = createPostPipeline(renderer, scene, camera, width, height);
    engineRef.current = { renderer, scene, camera, worldGroup, post };

    return () => {
      post.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, [width, height]);

  // Synchronous deterministic render on every frame change
  useLayoutEffect(() => {
    const eng = engineRef.current;
    if (!eng || film.shots.length === 0) return;

    const { scene, camera, worldGroup, post } = eng;
    // Freeze 6 frames on end-frame iris stamp (1-of-1 signature touch)
    const effectiveSec = film.endIrisAt !== undefined && s >= film.endIrisAt ? film.endIrisAt : s;
    const effectiveFrame = film.endIrisAt !== undefined && s >= film.endIrisAt ? Math.round(film.endIrisAt * fps) : f;

    const { shot } = findShot(film.shots, effectiveSec);
    const shotLocalTime = Math.max(0, effectiveSec - shot.t0);

    // Clear previous frame's scene graph (lights + worldGroup children)
    while (worldGroup.children.length > 0) {
      const child = worldGroup.children[0];
      worldGroup.remove(child);
      if (child instanceof THREE.Group) disposeTempGroup(child);
    }
    const toRemove: THREE.Object3D[] = [];
    for (const c of scene.children) {
      if (c !== worldGroup) toRemove.push(c);
    }
    for (const c of toRemove) scene.remove(c);

    // 1. Lighting & Atmosphere
    const lightInfo = applyLightingPreset(scene, shot.lighting, shotLocalTime, shot.lightingCue, !!shot.godRays);

    // 2. Camera (continuous motion)
    const camState = evaluateShotCamera(shot, shotLocalTime, width, height);
    camera.fov = camState.fov;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.copy(camState.pos);
    camera.lookAt(camState.lookAt);
    if (camState.roll !== 0) camera.rotation.z += camState.roll;

    // 3. Painted 3D Set
    const setGroup = buildSet(shot.set, shot.setOpts ?? {}, shotLocalTime, effectiveFrame);
    worldGroup.add(setGroup);

    // 4. Story Props & Exploded Mechanisms
    if (shot.props) {
      for (const prop of shot.props) {
        worldGroup.add(buildProp(prop, shotLocalTime, effectiveFrame));
      }
    }
    if (shot.explodedToilet) {
      worldGroup.add(
        buildExplodedToilet(shot.explodedToilet.pos, shot.explodedToilet.at, shotLocalTime, effectiveFrame)
      );
    }

    // 5. Flat Ink Stickman Cast
    if (shot.actors) {
      for (const actor of shot.actors) {
        const castCfg = film.cast[actor.id];
        if (!castCfg) continue;
        const spec: CastMemberSpec = { id: actor.id, ...castCfg };
        const actorGroup = buildStickmanActor(
          spec,
          actor,
          shotLocalTime,
          fps,
          effectiveFrame,
          camera.position,
          lightInfo.keyPos,
          lightInfo.ambientTint,
          lightInfo.ambientStrength,
          lightInfo.rimColor
        );
        worldGroup.add(actorGroup);
      }
    }

    // 6. Procedural FX
    if (shot.fx) {
      for (const fxItem of shot.fx) {
        worldGroup.add(buildFxGroup(fxItem, shotLocalTime, effectiveFrame, shot.id));
      }
    }

    // 7. Flash transition pulse on first 2 frames of flashCut
    let flashAmount = 0;
    if (shot.transitionIn === "flashCut" && shotLocalTime < 0.08) {
      flashAmount = 1 - shotLocalTime / 0.08;
    }

    post.updateParams(lightInfo.spec, effectiveFrame, flashAmount);
    post.composer.render();
  }, [f, fps, s, width, height, film]);

  // Dissolve / wipe overlays computed in screen space cleanly
  const { shot } = findShot(film.shots, s);
  const shotLocal = Math.max(0, s - shot.t0);
  const dissolveOpacity =
    shot.transitionIn === "dissolve" ? interpolate(shotLocal, [0, 0.32], [0.45, 1], clamp) : 1;

  // Wipe-by-foreground sweep (foreground matte sweeps across lens in first 0.25s)
  const wipeActive = shot.transitionIn === "wipeByForeground" && shotLocal < 0.25;
  const wipeX = wipeActive ? interpolate(shotLocal, [0, 0.25], [-width * 0.25, width * 1.15], clamp) : -9999;

  // 1-of-1 End-frame ink-circle iris stamp
  let irisRadius = 9999;
  if (film.endIrisAt !== undefined && s >= film.endIrisAt + 6 / fps) {
    const irisDur = 0.38;
    const p = interpolate(s, [film.endIrisAt + 6 / fps, film.endIrisAt + 6 / fps + irisDur], [0, 1], {
      ...clamp,
      easing: Easing.in(Easing.cubic),
    });
    const maxR = Math.hypot(width, height);
    irisRadius = maxR * (1 - p);
  }
  const ix = (film.endIrisTarget?.[0] ?? 0.5) * width;
  const iy = (film.endIrisTarget?.[1] ?? 0.45) * height;

  return (
    <AbsoluteFill style={{ opacity: dissolveOpacity }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%", display: "block" }} />
      {wipeActive ? (
        <div
          style={{
            position: "absolute",
            left: wipeX,
            top: -50,
            width: width * 0.42,
            height: height + 100,
            background: T.color.ink,
            transform: "skewX(-8deg)",
          }}
        />
      ) : null}
      {irisRadius < 9000 ? (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <defs>
            <mask id="stickman-iris-mask">
              <rect width={width} height={height} fill="#ffffff" />
              <circle cx={ix} cy={iy} r={Math.max(0, irisRadius)} fill="#000000" />
            </mask>
          </defs>
          <rect width={width} height={height} fill="#080707" mask="url(#stickman-iris-mask)" />
          {irisRadius > 2 ? (
            <circle cx={ix} cy={iy} r={irisRadius} fill="none" stroke={T.color.ink} strokeWidth={10} />
          ) : null}
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

const easeOutBack4 = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export type EmphasisWordRule = string[];

/**
 * Post-processing-free crisp word-by-word kinetic captions (Poppins ExtraBold 800,
 * white fill, bold 9px black stroke, soft shadow, pop-in scale 0.6->1.08->1.0 over 4 frames).
 * Never boxed; positioned at ~70% frame height (default bottom=520 in 1920h, safely above 360px UI floor).
 */
export const Stickman3DCaptions: React.FC<{
  words: WordTiming[];
  bottom?: number;
  emphasisWords?: string[];
}> = ({ words, bottom = 520, emphasisWords = [] }) => {
  const { s, fps, width } = useSec();
  if (!words || words.length === 0) return null;

  const emphSet = new Set(emphasisWords.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, "")));

  // Group rare ultra-fast (<0.14s) short words together (max 2-3), otherwise 1 word at a time
  const groups: Array<{ text: string; start: number; end: number }> = [];
  let i = 0;
  while (i < words.length) {
    const curr = words[i];
    const next = words[i + 1];
    if (
      next &&
      curr.end - curr.start < 0.14 &&
      curr.word.length <= 4 &&
      next.word.length <= 5 &&
      !curr.breakAfter &&
      next.start - curr.end < 0.05
    ) {
      groups.push({ text: `${curr.word} ${next.word}`, start: curr.start, end: next.end });
      i += 2;
    } else {
      groups.push({ text: curr.word, start: curr.start, end: curr.end });
      i += 1;
    }
  }

  const active = groups.find((g) => s >= g.start && s <= g.end + 0.06);
  if (!active) return null;

  const elapsedFrames = (s - active.start) * fps;
  const p = Math.min(1, Math.max(0, elapsedFrames / T.motion.captionPopFrames));
  const popScale = 0.6 + 0.4 * easeOutBack4(p);
  const cleanKey = active.text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const isEmph = emphSet.has(cleanKey);
  const baseSize = Math.round((74 * width) / 1080);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        padding: "0 130px",
      }}
    >
      <div
        style={{
          fontFamily: T.font.caption,
          fontWeight: 800,
          fontSize: isEmph ? Math.round(baseSize * 1.15) : baseSize,
          lineHeight: 1.05,
          color: isEmph ? T.color.captionEmphasis : T.color.captionWhite,
          WebkitTextStroke: `${Math.max(10, Math.round(baseSize * 0.21))}px ${T.color.captionStroke}`,
          paintOrder: "stroke fill",
          filter: "drop-shadow(0px 4px 6px rgba(0,0,0,0.48))",
          transform: `scale(${popScale.toFixed(4)})`,
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

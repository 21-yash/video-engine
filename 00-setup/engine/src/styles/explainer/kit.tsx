// explainer-shorts-studio Remotion kit: deterministic Three.js WebGL stage with
// Normal+ObjectID+Depth InkPass, 3-tone cel materials, continuous camera, HUD overlays, and Thumbnail component.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { WordTiming } from "../captions";
import { evaluateExplainerCamera } from "./camera";
import { buildExplainerActor } from "./characters";
import { createExplainerPostPipeline, ExplainerPostPipeline } from "./inkpass";
import { assignInkIds } from "./materials";
import { ExplainerCaptions, ExplainerCounters, ExplainerGauges, ExplainerIcons, ExplainerLabels } from "./overlays";
import { applyExplainerLighting, buildExplainerParticles, buildExplainerSet, buildPropMesh } from "./sets";
import { EXPLAINER_T, ExplainerFilmSpec, ExplainerShotSpec } from "./tokens";

export * from "./tokens";
export * from "./materials";
export * from "./sets";
export * from "./characters";
export * from "./camera";
export * from "./overlays";
export type { WordTiming } from "../captions";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const useExplainerSec = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { f, fps, width, height, s: f / fps };
};

function findShot(shots: ExplainerShotSpec[], s: number): { shot: ExplainerShotSpec; index: number } {
  for (let i = 0; i < shots.length; i++) {
    if (s >= shots[i].t0 && s < shots[i].t1) return { shot: shots[i], index: i };
  }
  return { shot: shots[shots.length - 1], index: Math.max(0, shots.length - 1) };
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.geometry.userData?.cached) {
      m.geometry.dispose();
    }
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat.dispose();
    }
  });
}

/** Optional impact shake wrapper around the 3D stage. */
export const ExplainerGate: React.FC<{ shakes?: number[]; children: React.ReactNode }> = ({ shakes = [], children }) => {
  const { f, s } = useExplainerSec();
  let dx = 0;
  let dy = 0;
  for (const t of shakes) {
    const k = interpolate(s, [t, t + 0.25], [1, 0], clamp);
    if (s >= t && k > 0) {
      dx += Math.sin(f * 2.9) * 8 * k * k;
      dy += Math.cos(f * 3.7) * 6 * k * k;
    }
  }
  return <AbsoluteFill style={{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }}>{children}</AbsoluteFill>;
};

const fontsReady =
  typeof document !== "undefined"
    ? Promise.all([
        document.fonts.load('700 60px "Fredoka"'),
        document.fonts.load('400 60px "Lilita One"'),
        document.fonts.load('700 50px "Poppins"'),
      ]).then(() => document.fonts.ready)
    : Promise.resolve();

/** Deterministic Three.js + Normal/ID/Depth InkPass stage for explainer-shorts-studio. */
export const ExplainerStage: React.FC<{
  film: ExplainerFilmSpec;
  words?: WordTiming[];
  hideCaptions?: boolean;
}> = ({ film, words = [], hideCaptions = false }) => {
  const { width, height, s } = useExplainerSec();
  const [fontsOk, setFontsOk] = useState(typeof document === "undefined");
  const [fontDelayHandle] = useState(() => (typeof document !== "undefined" ? delayRender("explainer-fonts") : null));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    worldGroup: THREE.Group;
    post: ExplainerPostPipeline;
  } | null>(null);

  useEffect(() => {
    if (fontsOk) return;
    fontsReady.then(() => {
      setFontsOk(true);
      if (fontDelayHandle !== null) continueRender(fontDelayHandle);
    });
  }, [fontsOk, fontDelayHandle]);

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
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const post = createExplainerPostPipeline(renderer, scene, camera, width, height);
    engineRef.current = { renderer, scene, camera, worldGroup, post };

    return () => {
      post.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, [width, height]);

  useLayoutEffect(() => {
    const eng = engineRef.current;
    if (!eng || film.shots.length === 0) return;

    const { scene, camera, worldGroup, post } = eng;
    const { shot, index } = findShot(film.shots, s);
    const shotLocal = Math.max(0, s - shot.t0);
    const tod = shot.timeOfDay ?? "day";

    // Clear previous frame cleanly
    while (worldGroup.children.length > 0) {
      const child = worldGroup.children[0];
      worldGroup.remove(child);
      if (child instanceof THREE.Group) disposeGroup(child);
    }
    const stale: THREE.Object3D[] = [];
    for (const c of scene.children) {
      if (c !== worldGroup) stale.push(c);
    }
    for (const c of stale) scene.remove(c);

    // 1. Lighting & sky
    applyExplainerLighting(scene, shot.set, tod);

    // 2. Continuous Camera
    const cam = evaluateExplainerCamera(shot, shotLocal, s, width, height);
    camera.fov = cam.fov;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.copy(cam.pos);
    camera.lookAt(cam.lookAt);

    // 3. Base Set
    if (shot.set !== "custom") {
      worldGroup.add(buildExplainerSet(shot.set, tod, film.handle ?? "@studio"));
    }

    // 4. Optional custom world builder hook
    if (film.customWorldBuilder) {
      const customGroup = new THREE.Group();
      film.customWorldBuilder(s, shot, customGroup);
      assignInkIds(customGroup, 200);
      worldGroup.add(customGroup);
    }

    // 5. Props
    if (shot.props) {
      for (const prop of shot.props) {
        worldGroup.add(buildPropMesh({ handleText: film.handle ?? "@studio", ...prop }, shotLocal));
      }
    }

    // 6. Actors (Structure B: <= 3 on screen, 6.5-7 heads tall)
    if (shot.actors) {
      for (let i = 0; i < shot.actors.length; i++) {
        const a = shot.actors[i];
        const cfg = film.cast[a.id];
        if (!cfg) continue;
        worldGroup.add(buildExplainerActor(a, cfg, s, shotLocal, 120 + i * 40));
      }
    }

    // 7. Particles
    if (shot.particles) {
      for (const p of shot.particles) {
        worldGroup.add(buildExplainerParticles(p, s));
      }
    }

    // Smooth day -> night grade transition if adjacent shots differ
    let nightBlend = tod === "night" ? 1 : 0;
    if (index > 0) {
      const prevTod = film.shots[index - 1].timeOfDay ?? "day";
      if (prevTod !== tod && shotLocal < 0.8 && !shot.hardCut) {
        const u = shotLocal / 0.8;
        const fromN = prevTod === "night" ? 1 : 0;
        const toN = tod === "night" ? 1 : 0;
        nightBlend = fromN + (toN - fromN) * u;
      }
    }
    const glitchAmt = shot.tapeGlitch && shotLocal < 0.28 ? 1 - shotLocal / 0.28 : 0;

    post.render(tod, nightBlend, glitchAmt, s);
  }, [s, width, height, film]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%", display: "block" }} />
      {!hideCaptions && (
        <>
          <ExplainerGauges gauges={film.gauges} s={s} width={width} handle={film.handle} />
          <ExplainerCounters counters={film.counters} s={s} width={width} height={height} />
          <ExplainerLabels labels={film.labels} s={s} width={width} height={height} />
          <ExplainerIcons icons={film.icons} s={s} width={width} />
          <ExplainerCaptions words={words} s={s} width={width} height={height} />
        </>
      )}
    </AbsoluteFill>
  );
};

/** Stage 7 Thumbnail / Cover Composition (<PascalSlug>Thumb): zero captions, hero hook text + poster frame. */
export const ExplainerThumb: React.FC<{
  film: ExplainerFilmSpec;
  title: string;
  subtitle?: string;
}> = ({ film, title, subtitle }) => {
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;
  const k = width / 1080;

  return (
    <AbsoluteFill>
      <ExplainerStage film={film} hideCaptions />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: isPortrait ? "14%" : "10%",
          textAlign: "center",
          padding: `0 ${60 * k}px`,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            fontFamily: EXPLAINER_T.font.label,
            fontWeight: 700,
            fontSize: (isPortrait ? 94 : 84) * k,
            lineHeight: 1.02,
            color: EXPLAINER_T.categories.object,
            textTransform: "uppercase",
            WebkitTextStroke: `${14 * k}px ${EXPLAINER_T.outlineDark}`,
            paintOrder: "stroke fill",
            filter: `drop-shadow(0 ${7 * k}px 0 ${EXPLAINER_T.outlineDark})`,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              marginTop: 12 * k,
              fontFamily: EXPLAINER_T.font.caption,
              fontWeight: 700,
              fontSize: (isPortrait ? 40 : 38) * k,
              color: "#ffffff",
              WebkitTextStroke: `${8 * k}px ${EXPLAINER_T.outlineDark}`,
              paintOrder: "stroke fill",
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// blocky-story-studio Remotion kit: deterministic Three.js stage, post-free karaoke/chant captions,
// and Format A/B overlays (CTA card, Stat card, Countdown, Goal swallow).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { buildPhraseChunks, WordTiming } from "../captions";
import { buildBlockyActor } from "./characters";
import { applyBlockyLighting } from "./lighting";
import { BlockyPostPipeline, createBlockyPostPipeline, evaluateBlockyCamera } from "./post";
import { buildBlockyCrowd, buildBlockyProp, buildBlockySet } from "./sets";
import { BLOCKY_T, BlockyFilmSpec, BlockyOverlaySpec, BlockyShotSpec, BlockyTeamSpec } from "./tokens";

export * from "./tokens";
export type { WordTiming } from "../captions";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const useBlockySec = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { f, fps, width, height, s: f / fps };
};

function findShot(shots: BlockyShotSpec[], s: number): BlockyShotSpec {
  for (let i = 0; i < shots.length; i++) {
    if (s >= shots[i].t0 && s < shots[i].t1) return shots[i];
  }
  return shots[shots.length - 1];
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
export const BlockyGate: React.FC<{ shakes?: number[]; children: React.ReactNode }> = ({ shakes = [], children }) => {
  const { f, s } = useBlockySec();
  let dx = 0;
  let dy = 0;
  for (const t of shakes) {
    const k = interpolate(s, [t, t + 0.25], [1, 0], clamp);
    if (s >= t && k > 0) {
      dx += Math.sin(f * 2.7) * 9 * k * k;
      dy += Math.cos(f * 3.4) * 7 * k * k;
    }
  }
  return <AbsoluteFill style={{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }}>{children}</AbsoluteFill>;
};

/** Deterministic Three.js 3D stage for blocky-story-studio. */
export const BlockyStage: React.FC<{ film: BlockyFilmSpec }> = ({ film }) => {
  const { fps, width, height, s } = useBlockySec();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    worldGroup: THREE.Group;
    post: BlockyPostPipeline;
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
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const post = createBlockyPostPipeline(renderer, scene, camera, width, height);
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
    const shot = findShot(film.shots, s);
    const shotLocal = Math.max(0, s - shot.t0);

    // Clear previous frame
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
    const lightMeta = applyBlockyLighting(scene, shot.light);

    // 2. Camera
    const cam = evaluateBlockyCamera(shot, shotLocal, width, height);
    camera.fov = cam.fov;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.copy(cam.pos);
    camera.lookAt(cam.lookAt);
    if (cam.roll !== 0) camera.rotation.z += cam.roll;

    // 3. Set environment
    worldGroup.add(buildBlockySet(shot.set, shot.setOpts ?? {}, film.teams, shot.light, s));

    // 4. Crowd
    if (shot.crowd) {
      worldGroup.add(buildBlockyCrowd(shot.crowd, film.teams, shotLocal));
    }

    // 5. Cast actors
    if (shot.actors) {
      for (let i = 0; i < shot.actors.length; i++) {
        const actor = shot.actors[i];
        const castCfg = film.cast[actor.id];
        if (!castCfg) continue;
        worldGroup.add(buildBlockyActor(actor.id, castCfg, actor, film.teams, shotLocal, i * 13));
      }
    }

    // 6. Props
    if (shot.props) {
      for (const prop of shot.props) {
        worldGroup.add(buildBlockyProp(prop, shotLocal));
      }
    }

    // 7. Focus distance to primary actor (for close-up BokehPass)
    let focusDist = cam.pos.distanceTo(cam.lookAt);
    if (shot.actors && shot.actors.length > 0) {
      const a0 = shot.actors[0].pos;
      focusDist = cam.pos.distanceTo(new THREE.Vector3(a0[0], a0[1] + 4.4, a0[2]));
    }

    post.updateParams(lightMeta, shot, shotLocal, fps, focusDist, width);
    post.composer.render();
  }, [s, fps, width, height, film]);

  return (
    <AbsoluteFill>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%", display: "block" }} />
      {film.overlays?.map((ov, idx) => (
        <BlockyOverlay key={idx} spec={ov} teams={film.teams} s={s} width={width} height={height} />
      ))}
    </AbsoluteFill>
  );
};

const BlockyOverlay: React.FC<{
  spec: BlockyOverlaySpec;
  teams: { A: BlockyTeamSpec; B: BlockyTeamSpec };
  s: number;
  width: number;
  height: number;
}> = ({ spec, teams, s, width, height }) => {
  if (s < spec.t0 || s > spec.t1) return null;
  const local = s - spec.t0;
  const isLandscape = width > height;

  if (spec.type === "cta_card") {
    return (
      <div
        style={{
          position: "absolute",
          top: isLandscape ? 60 : Math.round(height * 0.11),
          left: 0,
          width: "100%",
          textAlign: "center",
          fontFamily: BLOCKY_T.font.sign,
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        <div
          style={{
            fontSize: isLandscape ? 28 : 34,
            fontWeight: 900,
            color: "#FFFFFF",
            letterSpacing: 1.5,
            WebkitTextStroke: "5px #111318",
            paintOrder: "stroke fill",
          }}
        >
          COMMENT
        </div>
        <div
          style={{
            fontSize: isLandscape ? 58 : 72,
            fontWeight: 900,
            lineHeight: 1.05,
            marginTop: 4,
            WebkitTextStroke: "9px #111318",
            paintOrder: "stroke fill",
          }}
        >
          <span style={{ color: teams.A.chantColor }}>{teams.A.name}</span>{" "}
          <span style={{ color: "#FFFFFF" }}>or</span>{" "}
          <span style={{ color: teams.B.chantColor }}>{teams.B.name}</span>
        </div>
        <div
          style={{
            fontSize: isLandscape ? 22 : 28,
            fontWeight: 900,
            color: "#F8D12F",
            marginTop: 4,
            WebkitTextStroke: "4px #111318",
            paintOrder: "stroke fill",
          }}
        >
          MOST COMMENTS WINS PART 2
        </div>
      </div>
    );
  }

  if (spec.type === "stat_card") {
    const slideY = interpolate(local, [0, 0.27], [-220, 0], clamp);
    return (
      <div
        style={{
          position: "absolute",
          top: isLandscape ? 50 : 140,
          left: "50%",
          transform: `translate(-50%, ${slideY.toFixed(1)}px)`,
          width: isLandscape ? "54%" : "86%",
          background: BLOCKY_T.color.statBg,
          border: `3px solid ${BLOCKY_T.color.statBorder}`,
          borderRadius: 16,
          padding: "16px 22px",
          fontFamily: BLOCKY_T.font.caption,
          boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
          <span
            style={{
              background: BLOCKY_T.color.statBorder,
              color: "#FFFFFF",
              fontWeight: 800,
              fontSize: 22,
              padding: "4px 18px",
              borderRadius: 999,
            }}
          >
            {spec.badge}
          </span>
          <span style={{ color: "#AEB9C8", fontWeight: 700, fontSize: 22, letterSpacing: 1 }}>{spec.subtitle}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, fontWeight: 800, marginBottom: 4 }}>
          <div>
            <span style={{ color: "#8E9AAF", marginRight: 10 }}>NAME:</span>
            <span style={{ color: "#FFFFFF" }}>{spec.name}</span>
          </div>
          <div>
            <span style={{ color: "#8E9AAF", marginRight: 10 }}>RANK:</span>
            <span style={{ color: BLOCKY_T.color.captionYellow }}>{spec.rank}</span>
          </div>
        </div>
        <div style={{ fontSize: 28, fontWeight: 800 }}>
          <span style={{ color: "#8E9AAF", marginRight: 10 }}>ODDS:</span>
          <span style={{ color: "#34C9F5" }}>{spec.odds}</span>
        </div>
      </div>
    );
  }

  if (spec.type === "countdown") {
    const active = spec.items.find((it) => s >= it.t && s < it.t + it.dur);
    if (!active) return null;
    return (
      <div
        style={{
          position: "absolute",
          top: isLandscape ? 60 : 210,
          right: isLandscape ? 90 : 80,
          fontFamily: BLOCKY_T.font.sign,
          fontSize: isLandscape ? 96 : 116,
          fontWeight: 900,
          color: BLOCKY_T.color.captionYellow,
          WebkitTextStroke: "10px #111318",
          paintOrder: "stroke fill",
          pointerEvents: "none",
        }}
      >
        {active.text}
      </div>
    );
  }

  if (spec.type === "goal_swallow") {
    const dur = Math.max(0.1, spec.t1 - spec.t0);
    const p = interpolate(local, [0, dur], [0.05, 1.5], clamp);
    const size = Math.max(width, height) * p;
    return (
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: size,
          height: size,
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: spec.color ?? BLOCKY_T.color.goalCream,
          pointerEvents: "none",
        }}
      />
    );
  }

  return null;
};

/** Post-free boxed karaoke captions (9:16 Reels/Shorts; 1–3 words, yellow current word, chant & emotion colors). */
export const BlockyCaptions: React.FC<{
  words: WordTiming[];
  film: BlockyFilmSpec;
}> = ({ words, film }) => {
  const { width, height, s } = useBlockySec();
  const chunks = React.useMemo(() => buildPhraseChunks(words, 3), [words]);
  if (width > height) return null; // 16:9 Long-form uses no subtitles per shared studio rules

  const shot = findShot(film.shots, s);
  const topPx = Math.round(height * 0.69);

  // Chant drop caption overrides chunk in ALL CAPS team color
  if (shot.chantCaption) {
    const color =
      shot.chantCaption.team === "A" ? film.teams.A.chantColor : film.teams.B.chantColor;
    return (
      <div
        style={{
          position: "absolute",
          top: topPx,
          left: "50%",
          transform: "translate(-50%, -50%)",
          background: BLOCKY_T.color.captionBox,
          borderRadius: 12,
          padding: "8px 18px",
          fontFamily: BLOCKY_T.font.caption,
          fontWeight: 700,
          fontSize: 52,
          lineHeight: 1.2,
          color,
          whiteSpace: "nowrap",
          pointerEvents: "none",
        }}
      >
        {shot.chantCaption.text}
      </div>
    );
  }

  if (words.length === 0) return null;
  const activeChunk = chunks.find((c) => {
    const first = c.items[0];
    const last = c.items[c.items.length - 1];
    return s >= first.start - 0.02 && s <= last.end + 0.08;
  });

  if (!activeChunk) return null;

  const dangerSet = new Set((film.emphasisWords?.danger ?? []).map((w) => w.toLowerCase()));
  const successSet = new Set((film.emphasisWords?.success ?? []).map((w) => w.toLowerCase()));
  const teamASet = new Set((film.emphasisWords?.teamA ?? []).map((w) => w.toLowerCase()));
  const teamBSet = new Set((film.emphasisWords?.teamB ?? []).map((w) => w.toLowerCase()));

  return (
    <div
      style={{
        position: "absolute",
        top: topPx,
        left: "50%",
        transform: "translate(-50%, -50%)",
        background: BLOCKY_T.color.captionBox,
        borderRadius: 12,
        padding: "8px 18px",
        fontFamily: BLOCKY_T.font.caption,
        fontWeight: 700,
        fontSize: 52,
        lineHeight: 1.2,
        whiteSpace: "nowrap",
        display: "flex",
        gap: 13,
        pointerEvents: "none",
      }}
    >
      {activeChunk.items.map((w, idx) => {
        const isCurrent = s >= w.start - 0.015 && s <= w.end + 0.03;
        const clean = w.word.toLowerCase().replace(/[^a-z0-9']/g, "");
        let color: string = BLOCKY_T.color.captionWhite;
        if (isCurrent) {
          if (dangerSet.has(clean)) color = BLOCKY_T.color.captionDanger;
          else if (successSet.has(clean)) color = BLOCKY_T.color.captionSuccess;
          else if (teamASet.has(clean)) color = film.teams.A.chantColor;
          else if (teamBSet.has(clean)) color = film.teams.B.chantColor;
          else color = BLOCKY_T.color.captionYellow;
        }
        return (
          <span key={`${activeChunk.startIdx}-${idx}`} style={{ color }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

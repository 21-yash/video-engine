// ToonWorld render/Video: R3F ThreeCanvas + Lights + FX + EffectComposer Post Chain + Captions + Thumb
import "@fontsource/archivo-black/400.css";
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, NoiseEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { GradeEffect, InkPass, LensBlur, type GradeParams } from "../look/ink";
import {
  LOOK_BG,
  LOOK_BLACK,
  LOOK_BLOOM,
  LOOK_CHAR_TINT,
  LOOK_COLOUR,
  LOOK_DOF,
  LOOK_FOG,
  LOOK_GRADE,
  LOOK_HALO,
  LOOK_LIGHT,
  LOOK_NOISE,
  LOOK_PREM,
  todAt,
  X,
  XV,
} from "../look/look";
import { AOPass, ColourEffect, PREM } from "../look/premium";
import { oldF, shotAt } from "../core/clock";
import { velocities } from "../core/staging";
import { applyCam, buildCastMap, camAt, flashAt, type Cam } from "../camera/camera";
import { Character, setCharTint } from "../chars/rig";
import { setFaceLight, sunOffset } from "../chars/faceLight";
import type { StageData, Tod, ToonWorldStory, V3 } from "../types";

const plane = new THREE.PlaneGeometry(1, 1);

const Rig: React.FC<{ c: Cam }> = ({ c }) => {
  const { camera } = useThree();
  applyCam(camera as THREE.PerspectiveCamera, c);
  return null;
};

const col = (h: string) => new THREE.Color(h);
const mix = (a: string, b: string, k: number) => col(a).lerp(col(b), k);

const glowTex = (() => {
  if (typeof document === "undefined") return null as unknown as THREE.CanvasTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,0.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const shaftTex = (() => {
  if (typeof document === "undefined") return null as unknown as THREE.CanvasTexture;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, "rgba(255,255,255,0.9)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "destination-in";
  const h = g.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, "rgba(0,0,0,0)");
  h.addColorStop(0.5, "rgba(0,0,0,1)");
  h.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = h;
  g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const Lights: React.FC<{ story: ToonWorldStory; f: number; k: number; extra: string[]; at: THREE.Vector3 }> = ({
  story,
  f,
  k,
  extra,
  at,
}) => {
  const spotT = useMemo(() => new THREE.Object3D(), []);
  const keyT = useMemo(() => new THREE.Object3D(), []);
  const poolT = useMemo(() => new THREE.Object3D(), []);
  const sh = shotAt(story.timeline, f);
  const INT = story.interior;
  const wk = !!INT && INT.shots.includes(sh.name);
  const ox = wk && INT ? INT.centre[0] : Math.max(-40, Math.min(40, at.x));
  const oz = wk && INT ? INT.centre[1] : Math.max(-12, Math.min(16, at.z));
  const sw = extra.includes("sunsweep") ? (sh.t - 0.5) * 2 : 0;
  const P = LOOK_PREM;
  const IN = wk ? P.interior : null;
  keyT.position.set(ox, 0, oz);
  poolT.position.set(...((IN && INT ? INT.pool : [ox, 0, oz]) as V3));
  const tod = todAt(story.tod, f);
  const L0 = LOOK_LIGHT[tod];
  const L = { ...L0, hemiI: L0.hemiI * XV("fill", 1), ambI: L0.ambI * XV("fill", 1), sunI: L0.sunI * XV("sun", 1) };
  {
    const ev = XV("ev", 1);
    L.sunI *= ev;
    L.hemiI *= ev;
    L.ambI *= ev;
    L.rimI *= ev;
    L.bounceI *= ev;
  }
  if (IN) {
    L.sunI *= IN.sun;
    L.hemiI *= IN.sky;
    L.ambI *= IN.amb;
    L.rimI *= IN.rim;
  }
  const SH = P.shadow.extent;
  const SM = P.shadow.mapSize;
  const sunD = sunOffset(L.sunOff, sw);
  PREM.premSunDir.value.copy(sunD).normalize();
  const sd = PREM.premSunDir.value;
  const sunP: V3 =
    P.shadow.dist > 0
      ? [ox + sd.x * P.shadow.dist, sd.y * P.shadow.dist, oz + sd.z * P.shadow.dist]
      : [ox + sunD.x, sunD.y, oz + sunD.z];
  const sun = mix(L.sun, "#6d86e8", k);
  const amb = mix(L.amb, "#4a62c8", k);
  const spot = extra.includes("spot") || extra.includes("spot2");
  spotT.position.set(...((extra.includes("spot2") ? [1.2, 0, 1.2] : [0, 0, 1.2]) as V3));

  return (
    <>
      <primitive object={spotT} />
      <primitive object={keyT} />
      <primitive object={poolT} />
      <ambientLight intensity={L.ambI + 0.3 * k} color={amb} />
      <hemisphereLight args={[mix(L.skyFill, "#4a62c0", k), mix(L.groundFill, "#141c40", k), L.hemiI + 0.1 * k]} />
      <directionalLight
        position={sunP}
        target={keyT}
        intensity={L.sunI - 1.8 * k}
        color={sun}
        castShadow
        shadow-mapSize={[SM, SM]}
        shadow-camera-left={-SH}
        shadow-camera-right={SH}
        shadow-camera-top={SH}
        shadow-camera-bottom={-SH}
        shadow-camera-near={1}
        shadow-camera-far={P.shadow.far}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={L.shadowRadius}
      />
      <directionalLight position={[ox - 4, 4, oz - 9]} intensity={L.rimI + 0.35 * k} color={mix(L.rim, "#7fa0ff", k)} />
      <directionalLight position={[0, -2, 6]} intensity={L.bounceI * (1 - k)} color={L.bounce} />
      {spot && <spotLight position={[0.3, 3.4, 1.6]} target={spotT} angle={0.38} penumbra={0.9} intensity={70} color="#fff0d4" castShadow shadow-bias={-0.0004} />}
      {k > 0.02 && <spotLight position={[2.6, 3.0, 2.3]} target={poolT} angle={0.62} penumbra={1} decay={1.6} distance={9} intensity={22 * k} color="#ffb35e" />}
      {k > 0.02 && <pointLight position={[2.6, 2.6, 4.6]} intensity={4 * k} distance={7} color="#7f9cff" />}
      {wk && INT && !IN && <pointLight position={INT.warm} intensity={14} distance={9} decay={1.4} color="#ffd9a0" />}
      {IN && INT && (
        <>
          <spotLight position={INT.lamp} target={poolT} angle={0.95} penumbra={0.85} intensity={IN.lamp} distance={8} decay={1.5} color="#ffcf8a" castShadow shadow-bias={-0.0004} shadow-radius={4} />
          <pointLight position={INT.lampPt} intensity={4} distance={5} decay={1.6} color="#ffcf8a" />
          {IN.cool > 0 && <pointLight position={INT.cool} intensity={IN.cool} distance={8} decay={1.4} color="#8eaaf0" />}
        </>
      )}
    </>
  );
};

const addMat = (c: string, o: number, map: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ color: c, map, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

const FX: React.FC<{ tod: Tod; k: number; st: StageData; cam: THREE.Vector3 }> = ({ tod, k, st, cam }) => {
  const mats = useMemo(
    () => ({
      contact: new THREE.MeshBasicMaterial({ color: "#0a0818", map: glowTex, transparent: true, opacity: 0.6, depthWrite: false, fog: false }),
      halo: addMat("#ffffff", 0.2, glowTex),
      shaft: addMat("#ffffff", 0.1, shaftTex),
    }),
    []
  );
  const H = LOOK_HALO[tod];
  mats.halo.color.set(mix(H.color, "#7f9cff", k));
  mats.halo.opacity = H.opacity + 0.1 * k;
  mats.shaft.color.set(mix("#ffe0a8", "#6f8cff", k));
  mats.shaft.opacity = (tod === "day" || tod === "golden" ? 0.09 : 0.04) * (1 - k);
  mats.contact.opacity = 0.55 + 0.1 * k;
  const ry = (p: V3) => Math.atan2(cam.x - p[0], cam.z - p[2]);
  const people = st.people;
  const carts = st.carts ?? [];

  return (
    <>
      {carts.map((c, i) => (
        <mesh key={"c" + i} geometry={plane} material={mats.contact} rotation={[-Math.PI / 2, 0, 0]} position={[c.p[0], c.p[1] + 0.008, c.p[2]]} scale={[1.0, 0.7, 1]} renderOrder={1} />
      ))}
      {people.map((p, i) => (
        <group key={"p" + i}>
          <mesh geometry={plane} material={mats.contact} rotation={[-Math.PI / 2, 0, 0]} position={[p.p[0], p.p[1] + 0.009, p.p[2]]} scale={[0.95, 0.55, 1]} renderOrder={1} />
          <mesh
            geometry={plane}
            material={mats.halo}
            rotation={[0, ry(p.p), 0]}
            position={[p.p[0] - Math.sin(ry(p.p)) * 0.12, p.p[1] + 0.95, p.p[2] - Math.cos(ry(p.p)) * 0.12]}
            scale={[1.7, 2.3, 1]}
            renderOrder={-1}
          />
        </group>
      ))}
    </>
  );
};

const GRADE_NIGHT: GradeParams = LOOK_GRADE.night;
const _sv = new THREE.Vector3();

const Post: React.FC<{ k: number; focus: number; cInf: number; tod: Tod; anchor: THREE.Vector3 }> = ({ k, focus, cInf, tod, anchor }) => {
  const { camera, scene } = useThree();
  const fx = useMemo(() => {
    const b = new BloomEffect({
      blendFunction: BlendFunction.ADD,
      intensity: LOOK_BLOOM.intensity,
      luminanceThreshold: LOOK_BLOOM.threshold,
      luminanceSmoothing: LOOK_BLOOM.smoothing,
      mipmapBlur: true,
      levels: 6,
      radius: LOOK_BLOOM.radius,
    });
    const g = new GradeEffect(LOOK_GRADE.day, 1);
    g.black = LOOK_BLACK;
    const n = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: true });
    n.blendMode.opacity.value = LOOK_NOISE;
    const tm = X("agx") ? ToneMappingMode.AGX : X("aces") ? ToneMappingMode.ACES_FILMIC : X("reinhard") ? ToneMappingMode.REINHARD2 : ToneMappingMode.NEUTRAL;
    const A = LOOK_PREM.ao;
    const ao = new AOPass(camera as THREE.PerspectiveCamera, {
      radius: XV("aor", A.radius),
      strength: XV("ao", A.strength),
      bias: 0.004,
      color: A.color,
      scale: A.scale,
      gain: XV("aog", A.gain),
    });
    const cv = LOOK_COLOUR ? new ColourEffect(LOOK_COLOUR.day) : null;
    return { ao, ink: new InkPass(scene, camera as THREE.PerspectiveCamera), bloom: b, tone: new ToneMappingEffect({ mode: tm }), grade: g, noise: n, lens: new LensBlur({ maxCoC: 18, nearScale: 1.1 }), cv };
  }, [camera, scene]);

  fx.lens.focus = Math.max(0.3, focus);
  fx.lens.cInf = cInf * LOOK_DOF.cInfScale;
  fx.lens.farDim = 0.08;
  {
    const G = LOOK_GRADE[tod];
    fx.grade.set({ ...G, sat: [G.sat[0], G.sat[1], XV("hsat", G.sat[2])] }, GRADE_NIGHT, k);
  }
  fx.bloom.intensity = LOOK_BLOOM.intensity + 0.25 * k;
  const P = LOOK_PREM;
  PREM.premCookie.value.x = XV("cookie", P.cookie.strength);
  PREM.premCookie.value.y = XV("ck", P.cookie.tile);
  PREM.premMacro.value.x = XV("macro", P.macro);
  PREM.premMacro.value.w = XV("macroh", P.macroGround);
  PREM.premGround.value.x = XV("ground", P.ground);
  fx.ao.enabledAO = XV("ao", P.ao.strength) > 0;
  fx.ao.debug = XV("aodbg", 0);
  {
    camera.updateMatrixWorld();
    _sv.copy(anchor).project(camera);
  }
  fx.ao.set({
    subj: new THREE.Vector2(_sv.x * 0.5 + 0.5, _sv.y * 0.5 + 0.5),
    pool: [XV("pool", P.pool.gain), XV("edge", P.pool.edge), XV("poolr", P.pool.radius)],
    fg: [XV("fg", 0), 0.35, 0.85],
    focus,
  });
  fx.bloom.luminanceMaterial.threshold = XV("bt", LOOK_BLOOM.threshold);
  fx.bloom.intensity *= XV("bi", 1);
  fx.ink.set(P.ink);
  if (fx.cv && LOOK_COLOUR) fx.cv.set(LOOK_COLOUR[tod]);
  if (X("nograde")) fx.grade.amount = 0;
  if (X("nolens")) fx.lens.cInf = 0;
  if (X("nonoise")) fx.noise.blendMode.opacity.value = 0;
  if (X("nobloom")) fx.bloom.intensity = 0;

  useEffect(
    () => () => {
      fx.ink.dispose();
      fx.lens.dispose();
      fx.ao.dispose();
    },
    [fx]
  );

  return useMemo(() => {
    const passes: React.ReactElement[] = [
      <primitive key="ao" object={fx.ao} dispose={null} />,
      <primitive key="bloom" object={fx.bloom} dispose={null} />,
    ];
    if (!X("noink")) passes.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    passes.push(
      <primitive key="lensPre" object={fx.lens.pre} dispose={null} />,
      <primitive key="lensMain" object={fx.lens.main} dispose={null} />
    );
    if (!X("notone")) passes.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (fx.cv && !X("nocolour")) passes.push(<primitive key="cv" object={fx.cv} dispose={null} />);
    passes.push(
      <primitive key="grade" object={fx.grade} dispose={null} />,
      <primitive key="noise" object={fx.noise} dispose={null} />
    );
    return <EffectComposer multisampling={4}>{passes}</EffectComposer>;
  }, [fx]);
};

/** 9:16 short captions (auto-hidden on 16:9 landscape): 1-3 words, lowercase, Archivo Black + thick black stroke at 70% height */
export const ToonWorldCaptions: React.FC<{ story: ToonWorldStory; f: number; width: number; height: number }> = ({
  story,
  f,
  width,
  height,
}) => {
  if (width >= height) return null;
  const { WORDS, CAPS } = story.timeline;
  const t = f / 30;
  let ci = -1;
  for (let i = 0; i < CAPS.length; i++) if (WORDS[CAPS[i][0]][1] <= t) ci = i;
  if (ci < 0) return null;
  const [a, b] = CAPS[ci];
  const end = WORDS[b][2] + 0.6;
  const next = CAPS[ci + 1] ? WORDS[CAPS[ci + 1][0]][1] : 1e9;
  if (t > Math.min(end, next)) return null;
  const txt = WORDS.slice(a, b + 1)
    .map((w) => w[0])
    .join(" ")
    .replace(/["\u201d\u201c]/g, "")
    .toLowerCase();
  const k = width / 1080;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: height * 0.703,
        transform: "translateY(-50%)",
        textAlign: "center",
        fontFamily: '"Archivo Black", Impact, sans-serif',
        fontSize: 74 * k,
        lineHeight: 1.1,
        color: "#fff",
        letterSpacing: 0.5 * k,
        WebkitTextStroke: `${11 * k}px #000`,
        paintOrder: "stroke fill",
        textShadow: `0 ${4 * k}px 0 rgba(0,0,0,.5)`,
        padding: `0 ${50 * k}px`,
      }}
    >
      {txt}
    </div>
  );
};

const fontsReady =
  typeof document !== "undefined" ? document.fonts.load('400 80px "Archivo Black"').then(() => document.fonts.ready) : Promise.resolve();

export const ToonWorldVideo: React.FC<{ story: ToonWorldStory; hideCaptions?: boolean }> = ({ story, hideCaptions = false }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("toonworld-fonts"));
  useEffect(() => {
    fontsReady.then(() => {
      setReady(true);
      continueRender(h);
    });
  }, [h]);
  if (!ready) return null;
  return <Inner story={story} f={oldF(story.timeline, f / 30)} rt={f / 30} width={width} height={height} hideCaptions={hideCaptions} />;
};

const Inner: React.FC<{
  story: ToonWorldStory;
  f: number;
  rt: number;
  width: number;
  height: number;
  hideCaptions?: boolean;
}> = ({ story, f, rt, width, height, hideCaptions }) => {
  const castMap = useMemo(() => buildCastMap(story), [story]);
  const aspect = width / height;
  const st = story.stage(f);
  const cc = camAt(story, rt, aspect);
  const cam = cc.p;
  const k = story.mood ? story.mood(f) : 0;
  const fl = flashAt(story, rt);
  const vel = velocities(story, f, st);
  const tod = todAt(story.tod, f);
  const FG = LOOK_FOG[tod];
  const extra = st.extra ?? [];

  setCharTint(new THREE.Color(LOOK_CHAR_TINT[tod]).lerp(new THREE.Color("#a3aedb"), k));
  {
    const sh = shotAt(story.timeline, f);
    const sw = extra.includes("sunsweep") ? (sh.t - 0.5) * 2 : 0;
    const lamp = story.interior && story.interior.shots.includes(sh.name) ? story.interior.lamp : undefined;
    setFaceLight(tod, k, sunOffset(LOOK_LIGHT[tod].sunOff, sw), lamp);
  }

  const bg = new THREE.Color(LOOK_BG[tod]).lerp(new THREE.Color("#1a2350"), k);
  const fogC = new THREE.Color(FG.color).lerp(new THREE.Color("#1a2350"), k);
  const voiceOn = (getInputProps() as Record<string, unknown>).voice !== false;
  const SetBefore = story.SetBefore;
  const SetAfter = story.SetAfter;
  const Overlay2D = story.Overlay2D;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {!hideCaptions && voiceOn && story.audio?.voice && <Audio src={staticFile(story.audio.voice)} />}
      {!hideCaptions && story.audio?.bed && <Audio src={staticFile(story.audio.bed)} />}
      <div
        style={{
          position: "absolute",
          inset: 0,
          filter: cc.blur > 0.5 ? `blur(${cc.blur}px)` : undefined,
          transform: cc.blur > 0.5 ? `scale(${1 + cc.blur * 0.004})` : undefined,
        }}
      >
        <ThreeCanvas width={width} height={height} shadows="percentage" gl={{ antialias: false }} camera={{ fov: 38, near: 0.05, far: 450 }}>
          <color attach="background" args={[bg]} />
          {!X("nofog") && <fog attach="fog" args={[fogC, FG.near, FG.far]} />}
          <Rig c={cc} />
          <Lights story={story} f={f} k={k} extra={extra} at={cc.anchor} />
          <SetBefore f={f} rt={rt} st={st} cam={cam} vel={vel} tod={tod} />
          {st.people.map((p, i) => {
            const style = castMap.get(p.who);
            if (!style) return null;
            if (p.bg && Math.abs(p.p[0] - cam.x) >= 32) return null;
            return <Character key={`${p.who}_${i}`} c={p} style={style} f={f} cam={cam} vel={vel[i]} />;
          })}
          {SetAfter && <SetAfter f={f} rt={rt} st={st} cam={cam} vel={vel} tod={tod} />}
          <FX tod={tod} k={k} st={st} cam={cam} />
          <Post k={k} focus={cc.focus} cInf={cc.cInf} tod={tod} anchor={cc.anchor} />
        </ThreeCanvas>
      </div>
      {Overlay2D && !hideCaptions && <Overlay2D f={f} rt={rt} st={st} width={width} height={height} />}
      {fl > 0 && <AbsoluteFill style={{ backgroundColor: "#fff", opacity: fl }} />}
      {!hideCaptions && <ToonWorldCaptions story={story} f={f} width={width} height={height} />}
    </AbsoluteFill>
  );
};

export const ToonWorldThumb: React.FC<{
  story: ToonWorldStory;
  rtSec: number;
  title: string;
  subtitle?: string;
}> = ({ story, rtSec, title, subtitle }) => {
  const { width, height } = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("toonworld-thumb-fonts"));
  useEffect(() => {
    fontsReady.then(() => {
      setReady(true);
      continueRender(h);
    });
  }, [h]);
  if (!ready) return null;
  const f = oldF(story.timeline, rtSec);
  const isPortrait = height > width;
  const k = width / 1080;

  return (
    <AbsoluteFill>
      <Inner story={story} f={f} rt={rtSec} width={width} height={height} hideCaptions />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: isPortrait ? "13%" : "10%",
          textAlign: "center",
          padding: `0 ${64 * k}px`,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            fontFamily: '"Archivo Black", Impact, sans-serif',
            fontSize: (isPortrait ? 92 : 84) * k,
            lineHeight: 1.02,
            color: "#ffd43b",
            textTransform: "uppercase",
            WebkitTextStroke: `${14 * k}px #161020`,
            paintOrder: "stroke fill",
            textShadow: `0 ${8 * k}px 0 #161020`,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              marginTop: 14 * k,
              fontFamily: '"Archivo Black", Impact, sans-serif',
              fontSize: (isPortrait ? 44 : 40) * k,
              color: "#ffffff",
              textTransform: "uppercase",
              WebkitTextStroke: `${8 * k}px #161020`,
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

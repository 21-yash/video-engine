// Self-tests for both documentary-videos-studio (Dossier) and science-explainer-studio (16:9 & 9:16).
import React from "react";
import { AbsoluteFill } from "remotion";
import { T as DT } from "../styles/dossier/tokens";
import {
  BurstIcon,
  DossierShortCaptions,
  FilmLayer,
  Gate as DossierGate,
  K as DK,
  PulseMarker,
  Roll,
  TankIcon,
  TypeLabel,
  WordTiming,
  WorldCam,
  WorldDesk,
  WPrint,
} from "../styles/dossier/kit";
import { THEMES } from "../styles/science/tokens";
import {
  AtomModel,
  BadgeLabel,
  BarCompare,
  CosmicBackdrop,
  FormulaCard,
  Gate as ScienceGate,
  K as SK,
  MythVsFact,
  NumberCounter,
  OrbitingBody,
  OrbitRing,
  PlanetOrb,
  ScienceWorldCam,
  ShortCaptions as ScienceShortCaptions,
  WarpFlash,
  WaveSim,
} from "../styles/science/kit";
import {
  AlarmButton,
  AtmosphereOverlay,
  BreakerPanel,
  DepthPlane,
  DeskProp,
  DioramaCam,
  DioramaCharacter,
  DioramaGate,
  DioramaShortCaptions,
  Doorway,
  GlintSpark,
  K as DioramaK,
  LightShaft,
  PerspectiveRoom,
  PracticalGlow,
  SceneBeat,
  WallCalendar,
  WallClock,
  WallSconce,
  WordTiming as DioramaWordTiming,
} from "../styles/diorama/kit";
import {
  FilmSpec,
  Stickman3DCaptions,
  Stickman3DGate,
  Stickman3DStage,
  T as S3T,
  WordTiming as S3WordTiming,
} from "../styles/stickman3d/kit";

const DOSSIER_CAM: DK[] = [
  { t: 0, x: 960, y: 540, z: 1 },
  { t: 1.6, x: 960, y: 540, z: 1.05 },
  { t: 2.3, x: 2300, y: 700, z: 0.95, r: -1 },
  { t: 4, x: 2320, y: 700, z: 1.02 },
];

export const SelfTestDossier: React.FC = () => (
  <AbsoluteFill style={{ background: DT.color.desk }}>
    <DossierGate shakes={[3.0]}>
      <WorldCam keys={DOSSIER_CAM}>
        <WorldDesk w={3400} h={1800} />
        <TypeLabel text="SELF TEST" t={0.1} cps={14} size={34} bar={false} style={{ left: 960 - (9 * 0.68 * 34) / 2, top: 395, color: DT.color.title }} />
        <div style={{ position: "absolute", left: 0, width: 1920, top: 450, textAlign: "center", fontFamily: DT.font.serif, fontWeight: 700, fontSize: 190, color: DT.color.title }}>
          <Roll from={1990} to={2026} t={0.6} t2={1.4} />
          <span style={{ color: DT.color.red }}>.</span>
        </div>
        <WPrint src="dossier/paper.jpg" aspect={1.5} w={900} keys={[{ t: 2, x: 2300, y: 700, s: 1, r: -2 }]} t0={2.0}>
          <TypeLabel text="DOSSIER ENGINE OK" t={2.4} cps={18} size={26} style={{ left: -20, top: -40 }} />
          <svg width={1000} height={700} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <TankIcon a={[150, 450]} c={[450, 380]} b={[800, 450]} t={2.4} t2={3.9} />
            <PulseMarker x={600} y={250} t={2.6} />
            <BurstIcon x={400} y={300} t={3.0} />
          </svg>
        </WPrint>
      </WorldCam>
    </DossierGate>
    <FilmLayer />
  </AbsoluteFill>
);

const SAMPLE_DOSSIER_WORDS: WordTiming[] = [
  { word: "CASE", start: 0.1, end: 0.5 },
  { word: "FILE", start: 0.5, end: 0.9 },
  { word: "OPENED", start: 0.9, end: 1.5 },
  { word: "DOSSIER", start: 1.6, end: 2.2 },
  { word: "SHORT", start: 2.2, end: 2.8 },
  { word: "READY", start: 2.8, end: 3.8 },
];

export const SelfTestDossierShort: React.FC = () => (
  <AbsoluteFill style={{ background: DT.color.desk }}>
    <WorldCam keys={[{ t: 0, x: 540, y: 760, z: 1 }, { t: 4, x: 540, y: 760, z: 1.06 }]}>
      <WorldDesk w={1400} h={2200} />
      <TypeLabel text="9:16 CASE FILE" t={0.1} cps={16} size={34} style={{ left: 320, top: 340 }} />
      <WPrint src="dossier/paper.jpg" aspect={1.33} w={740} keys={[{ t: 0.4, x: 540, y: 780, s: 1, r: -2 }]} t0={0.4}>
        <TypeLabel text="SHORT FORMAT OK" t={0.8} cps={18} size={28} style={{ left: -10, top: -36 }} />
      </WPrint>
    </WorldCam>
    <FilmLayer />
    <DossierShortCaptions words={SAMPLE_DOSSIER_WORDS} bottom={240} />
  </AbsoluteFill>
);

const SCIENCE_CAM: SK[] = [
  { t: 0, x: 960, y: 540, z: 1 },
  { t: 1.6, x: 960, y: 540, z: 1.06 },
  { t: 2.3, x: 2740, y: 600, z: 0.94, r: -1 },
  { t: 5.0, x: 2790, y: 600, z: 1.02 },
];

export const SelfTestScience: React.FC = () => (
  <AbsoluteFill style={{ background: THEMES.cosmos.bgDeep }}>
    <ScienceGate pulses={[2.5]}>
      <ScienceWorldCam keys={SCIENCE_CAM}>
        <CosmicBackdrop w={4200} h={1800} theme="cosmos" grid />
        <BadgeLabel text="SCIENCE STUDIO" sub="SELF TEST · ENGINE OK" t={0.1} x={960} y={240} size={36} />
        <NumberCounter from={0} to={299792} t={0.35} t2={1.2} unit="km/s" size={110} x={960} y={405} />
        <svg width={4200} height={1800} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <AtomModel x={560} y={760} size={290} t={0.2} />
          <WaveSim x={880} y={660} w={420} h={160} freq={3} amp={40} t={0.4} />
          <OrbitRing cx={2560} cy={610} rx={360} ry={120} rot={-14} t={1.9} />
          <PlanetOrb x={2560} y={610} r={145} color="#00b4d8" ringColor="#ffb703" bands t={1.8} />
          <OrbitingBody cx={2560} cy={610} rx={360} ry={120} rot={-14} period={3.5} r={20} color="#ff4d6d" />
        </svg>
        <FormulaCard formula="E = mc²" label="MASS-ENERGY" t={2.2} x={3160} y={350} w={420} />
        <BarCompare
          title="ENERGY SCALE"
          items={[
            { label: "Solar Photon", value: 100, color: "#ffb703", unit: "%" },
            { label: "Chemical Bond", value: 32, color: "#38e8ff", unit: "%" },
          ]}
          t={2.4}
          x={3160}
          y={700}
          w={500}
        />
        <MythVsFact
          myth="Space is completely silent"
          fact="Plasma waves carry cosmic sound"
          tMyth={2.8}
          tFact={3.3}
          x={2360}
          y={940}
          w={560}
        />
      </ScienceWorldCam>
    </ScienceGate>
    <WarpFlash t={2.05} dur={0.35} />
    <ScienceShortCaptions words={[]} />
  </AbsoluteFill>
);

const DIORAMA_CAM_WIDE: DioramaK[] = [
  { t: 0, x: 960, y: 540, z: 1, focus: 1.0 },
  { t: 1.2, x: 960, y: 540, z: 1.04, focus: 0.5 },
  { t: 2.2, x: 960, y: 540, z: 1.08, focus: 0.5 },
  { t: 2.7, x: 960, y: 540, z: 1.0, focus: 0.5 },
  { t: 5.0, x: 960, y: 540, z: 1.08, focus: 0.5 },
];

export const SelfTestDiorama: React.FC = () => (
  <AbsoluteFill style={{ background: "#081747" }}>
    <DioramaGate shakes={[0.9]}>
      <DioramaCam keys={DIORAMA_CAM_WIDE}>
        <SceneBeat a={0} b={2.4} fadeIn={0} fadeOut={0.3}>
          <DepthPlane depth={0.5}>
            <PerspectiveRoom w={1920} h={1080} mood="warmStudy" wallPattern="wood" cornerX={1180} ceilingH={220} floorY={780} />
            <PracticalGlow x={960} y={360} r={440} color="#ffb347" intensity={0.45} />
            <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <DioramaCharacter x={960} y={560} scale={1.5} suit shirtColor="#1b2845" tieColor="#e0312d" hairStyle="slick" hairColor="#94a3b8" mood="evilGrin" pose="sit" />
            </svg>
            <GlintSpark x={1060} y={540} t={1.3} size={54} />
          </DepthPlane>
          <DepthPlane depth={1.0}>
            <AlarmButton x={960} y={840} label="FIRE" sub="EMPLOYEE" pressAt={0.9} scale={1.25} />
          </DepthPlane>
        </SceneBeat>

        <SceneBeat a={2.2} b={5.0} fadeIn={0.35} fadeOut={0}>
          <DepthPlane depth={0.5}>
            <PerspectiveRoom w={1920} h={1080} mood="isolationRoom" wallPattern="brick" cornerX={1140} ceilingH={210} floorY={760} />
            <LightShaft x={180} y={240} angle={18} width={300} length={1600} />
            <Doorway x={240} y={280} w={250} h={490} open={0.45} signText="CAREER DEVELOPMENT" signSub="ROOM" />
            <WallClock x={960} y={290} r={62} speed={2} />
            <WallCalendar x={1360} y={360} month="NOV" dayName="FRI" dayNum={18} />
            <DeskProp x={720} y={620} w={460} h={210} emptyTaped trayLabel="TO DO" cobweb />
            <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <DioramaCharacter x={1520} y={620} scale={1.35} shirtColor="#3b92d8" tieColor="#1e4b8f" badge mood="stressed" pose="stand" sweat />
            </svg>
          </DepthPlane>
        </SceneBeat>
      </DioramaCam>
    </DioramaGate>
    <AtmosphereOverlay vignette={0.42} />
  </AbsoluteFill>
);

const SAMPLE_DIORAMA_WORDS: DioramaWordTiming[] = [
  { word: "Your", start: 0.1, end: 0.45 },
  { word: "new", start: 0.45, end: 0.8 },
  { word: "job", start: 0.8, end: 1.3 },
  { word: "is", start: 1.4, end: 1.75 },
  { word: "nothing.", start: 1.75, end: 2.5 },
  { word: "Just", start: 2.6, end: 3.0 },
  { word: "wait", start: 3.0, end: 3.5 },
  { word: "forever.", start: 3.5, end: 4.5 },
];

const DIORAMA_CAM_SHORT: DioramaK[] = [
  { t: 0, x: 540, y: 960, z: 1, focus: 1.0 },
  { t: 1.0, x: 540, y: 940, z: 1.05, focus: 0.5 },
  { t: 2.4, x: 540, y: 920, z: 1.08, focus: 0.5 },
  { t: 2.7, x: 540, y: 960, z: 1.0, focus: 0.5 },
  { t: 5.0, x: 540, y: 920, z: 1.09, focus: 0.5 },
];

export const SelfTestDioramaShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#081747" }}>
    <DioramaGate shakes={[0.7]}>
      <DioramaCam keys={DIORAMA_CAM_SHORT}>
        <SceneBeat a={0} b={2.5} fadeIn={0} fadeOut={0.3}>
          <DepthPlane depth={0.5}>
            <PerspectiveRoom w={1080} h={1920} mood="noirHallway" wallPattern="clean" cornerX={760} ceilingH={360} floorY={1340} />
            <WallSconce x={860} y={420} scale={1.3} />
            <BreakerPanel
              x={680}
              y={840}
              title="SYSTEM PANEL"
              switches={[
                { label: "HOPE", offAt: 0.8 },
                { label: "A/C", offAt: 1.2 },
                { label: "WORK", offAt: 1.6 },
                { label: "FRIENDS", offAt: 2.0 },
              ]}
              scale={1.15}
            />
            <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <DioramaCharacter x={320} y={1020} scale={1.95} suit shirtColor="#1b2845" tieColor="#e0312d" hairStyle="slick" hairColor="#94a3b8" mood="fakeSmile" pose="stand" blush />
            </svg>
          </DepthPlane>
          <DepthPlane depth={1.0}>
            <AlarmButton x={540} y={1520} label="FIRE" sub="LABOR LAW" pressAt={0.7} scale={1.35} />
          </DepthPlane>
        </SceneBeat>

        <SceneBeat a={2.3} b={5.0} fadeIn={0.35} fadeOut={0}>
          <DepthPlane depth={0.5}>
            <PerspectiveRoom w={1080} h={1920} mood="isolationRoom" wallPattern="brick" cornerX={740} ceilingH={340} floorY={1320} />
            <LightShaft x={80} y={380} angle={18} width={340} length={1200} />
            <WallClock x={540} y={450} r={78} speed={2} />
            <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <DioramaCharacter x={690} y={1080} scale={1.85} shirtColor="#0f8c7a" tieColor="" hairStyle="parted" mood="chill" pose="feetUp" sunglasses />
            </svg>
            <DeskProp x={140} y={1080} w={460} h={220} emptyTaped trayLabel="TO DO" cobweb />
          </DepthPlane>
        </SceneBeat>
      </DioramaCam>
    </DioramaGate>
    <AtmosphereOverlay vignette={0.45} />
    <DioramaShortCaptions words={SAMPLE_DIORAMA_WORDS} bottom={520} chunkSize={2} />
  </AbsoluteFill>
);

const STICKMAN3D_FILM: FilmSpec = {
  slug: "selftest-stickman3d",
  cast: {
    rookie: {
      body: "bean",
      bodyH: 0.95,
      color: S3T.color.outfit.teal,
      hair: "tuft",
      hairColor: "#5c3d28",
      nametag: "ROOKIE",
      outfitDetails: ["collar", "buttons"],
    },
    chief: {
      body: "tall",
      bodyH: 1.18,
      color: S3T.color.outfit.red,
      hair: "side-part",
      hairColor: "#231a17",
      hat: "captain-cap",
      outfitDetails: ["collar", "buttons", "tie"],
    },
    scout: {
      body: "pear",
      bodyH: 0.94,
      color: S3T.color.outfit.orange,
      hair: "spiky",
      hairColor: "#4d3321",
      hat: "headlamp",
      outfitDetails: ["collar", "buttons"],
    },
  },
  shots: [
    {
      id: "s01",
      t0: 0,
      t1: 2.5,
      set: "space-bathroom",
      lighting: "day-interior-window",
      godRays: true,
      camera: { move: "pushIn", from: [-0.25, 1.48, 3.3], to: [-0.08, 1.42, 2.75], lookAt: [0, 1.2, -0.8], lens: 40 },
      actors: [
        {
          id: "rookie",
          pos: [-0.45, 0, -0.9],
          pose: "hand-on-hip",
          faces: [
            { at: 0, eyes: "happy", brows: "raised", mouth: "grin-teeth" },
            { at: 1.1, eyes: "wide", brows: "raised", mouth: "o", extras: ["sweat-drop"] },
          ],
        },
        {
          id: "chief",
          pos: [-1.45, 0, -1.2],
          pose: "arms-crossed",
          faces: [{ at: 0, eyes: "smug", brows: "angry", mouth: "smirk" }],
        },
      ],
      fx: [{ type: "dust", count: 60 }],
    },
    {
      id: "s02",
      t0: 2.5,
      t1: 5.0,
      set: "prison-cell",
      setOpts: { night: true },
      lighting: "night-cell-moon",
      transitionIn: "cut",
      camera: { move: "arcRight", from: [-0.4, 1.55, 2.95], to: [0.35, 1.45, 2.55], lookAt: [0.25, 1.0, -0.7], lens: 38 },
      actors: [
        {
          id: "scout",
          pos: [0.35, 0, -0.35],
          pose: "dig",
          poses: [{ at: 0.8, pose: "shout-with-fist-up", squash: 1.12 }],
          faces: [
            { at: 0, eyes: "dot", brows: "one-up", mouth: "smirk", extras: ["sunglasses"] },
            { at: 0.8, eyes: "wide", brows: "raised", mouth: "open-shout", extras: ["sweat-drop"] },
          ],
        },
      ],
      props: [
        { type: "hole", pos: [0.4, 0, 0.2], label: "glow", heroOutline: true },
        { type: "shovel", pos: [0.85, 0, -0.15], rot: [0, 0, -0.2], heroOutline: true },
        { type: "money-bag", pos: [-0.6, 0, -0.5], heroOutline: true },
      ],
      fx: [
        { type: "dust", count: 70 },
        { type: "cracks", pos: [0.4, 0, 0.2], at: 0.1 },
        { type: "sparkles", pos: [0.4, 0.4, 0.2], count: 16 },
      ],
    },
  ],
};

const SAMPLE_S3D_WORDS: S3WordTiming[] = [
  { word: "Wait,", start: 0.1, end: 0.55 },
  { word: "never", start: 0.55, end: 1.1 },
  { word: "press", start: 1.1, end: 1.65 },
  { word: "that", start: 1.65, end: 2.1 },
  { word: "glowing", start: 2.5, end: 3.15 },
  { word: "button", start: 3.15, end: 3.85 },
  { word: "tonight.", start: 3.85, end: 4.8 },
];

export const SelfTestStickman3D: React.FC = () => (
  <AbsoluteFill style={{ background: "#090d16" }}>
    <Stickman3DGate shakes={[2.55]}>
      <Stickman3DStage film={STICKMAN3D_FILM} />
    </Stickman3DGate>
  </AbsoluteFill>
);

export const SelfTestStickman3DShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#090d16" }}>
    <Stickman3DGate shakes={[2.55]}>
      <Stickman3DStage film={STICKMAN3D_FILM} />
    </Stickman3DGate>
    <Stickman3DCaptions words={SAMPLE_S3D_WORDS} bottom={520} emphasisWords={["glowing", "tonight"]} />
  </AbsoluteFill>
);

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
  FilmSpec,
  Stickman3DCaptions,
  Stickman3DGate,
  Stickman3DStage,
  T as S3T,
  WordTiming as S3WordTiming,
} from "../styles/stickman3d/kit";
import {
  BlockyCaptions,
  BlockyFilmSpec,
  BlockyGate,
  BlockyStage,
  WordTiming as BlockyWordTiming,
} from "../styles/blocky/kit";
import {
  PapercraftCaptions,
  PapercraftCardOverlay,
  PapercraftFilmSpec,
  PapercraftGate,
  PapercraftStage,
  WordTiming as PapercraftWordTiming,
} from "../styles/papercraft/kit";
import {
  ExplainerFilmSpec,
  ExplainerGate,
  ExplainerStage,
  WordTiming as ExplainerWordTiming,
} from "../styles/explainer/kit";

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

const BLOCKY_FILM: BlockyFilmSpec = {
  slug: "selftest-blocky",
  format: "FEUD",
  teams: {
    A: { name: "ZIP", color: "#1D79D9", chant: "ZIP! ZIP!", chantColor: "#45C7F0" },
    B: { name: "ZAP", color: "#D65A2E", chant: "ZAAAP!", chantColor: "#EE8E41" },
  },
  cast: {
    hero: { team: "A", hair: "spiky", top: "hoodie" },
    friend: { team: "B", hair: "flat", top: "jacket", headphones: true },
    dad: { hair: "flattop", top: "suit", shirt: "#21466E", pants: "#18212E", shoes: "#18212E" },
    doctor: { hair: "flat", hairColor: "#B7BEC7", top: "coat", shirt: "#EEF1F5", pants: "#2B8A6E", glasses: true },
  },
  shots: [
    {
      id: "b01",
      t0: 0,
      t1: 1.8,
      code: "HOME_WIDE",
      set: "town_road",
      light: "DAY",
      setOpts: { signTop: "ZAP", signBottom: "VALLEY", signColor: "#D65A2E", shopALabel: "ZIP MART", shopBLabel: "ZAP FOODS" },
      crowd: { A: 4, B: 4, pose: "idle", face: "neutral" },
    },
    {
      id: "b02",
      t0: 1.8,
      t1: 3.0,
      code: "CHANT_MCU",
      set: "town_road",
      light: "DAY",
      dof: true,
      setOpts: { signTop: "ZAP", signBottom: "VALLEY", signColor: "#D65A2E", shopALabel: "ZIP MART", shopBLabel: "ZAP FOODS" },
      actors: [{ id: "hero", pos: [0, 0, 0], pose: "chant_pump", face: "angry_shout" }],
      chantCaption: { team: "A", text: "ZIP! ZIP!" },
    },
    {
      id: "b03",
      t0: 3.0,
      t1: 4.2,
      code: "TUNNEL_FPV",
      set: "ribbed_tunnel",
      light: "TUNNEL",
      transitionIn: "glitch",
      setOpts: { racerCount: 14, tunnelSpeed: 12 },
      props: [
        { type: "racer_blob", pos: [0, -0.4, 1.2], ringColor: "#D9342B", face: "worried" },
        { type: "spiky_hazard", pos: [-1.4, 0.8, -5.5], scale: 0.7 },
      ],
    },
    {
      id: "b04",
      t0: 4.2,
      t1: 5.5,
      code: "REVEAL_ROOM",
      set: "hospital_room",
      light: "CLINIC",
      dof: true,
      actors: [
        {
          id: "doctor",
          pos: [-1.5, 0, -1.0],
          rotY: 0.15,
          pose: "clipboard_hold",
          face: "shocked",
          clipboardTitle: "TEST CHART #101",
          clipboardLines: ["DAD HAIR: BLACK", "MOM HAIR: BLACK"],
        },
        { id: "dad", pos: [1.6, 0, -0.6], rotY: -0.25, pose: "idle", face: "sweat_shock" },
      ],
    },
  ],
  overlays: [
    {
      type: "stat_card",
      t0: 3.05,
      t1: 4.15,
      badge: "RACER #404",
      subtitle: "BLOCKY TRIAL",
      name: "KIP",
      rank: "#404",
      odds: "1 IN 1,000,000",
    },
  ],
  emphasisWords: { danger: ["hair?!"] },
};

const SAMPLE_BLOCKY_WORDS: BlockyWordTiming[] = [
  { word: "In", start: 0.05, end: 0.25 },
  { word: "this", start: 0.25, end: 0.55 },
  { word: "town,", start: 0.55, end: 0.95 },
  { word: "rivals", start: 1.0, end: 1.4 },
  { word: "clash.", start: 1.4, end: 1.78 },
  { word: "Beat", start: 3.05, end: 3.45 },
  { word: "the", start: 3.45, end: 3.7 },
  { word: "odds!", start: 3.7, end: 4.15 },
  { word: "Why", start: 4.25, end: 4.55 },
  { word: "blonde", start: 4.55, end: 4.95 },
  { word: "hair?!", start: 4.95, end: 5.4 },
];

export const SelfTestBlocky: React.FC = () => (
  <AbsoluteFill style={{ background: "#090d16" }}>
    <BlockyGate shakes={[3.0]}>
      <BlockyStage film={BLOCKY_FILM} />
    </BlockyGate>
  </AbsoluteFill>
);

export const SelfTestBlockyShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#090d16" }}>
    <BlockyGate shakes={[3.0]}>
      <BlockyStage film={BLOCKY_FILM} />
    </BlockyGate>
    <BlockyCaptions words={SAMPLE_BLOCKY_WORDS} film={BLOCKY_FILM} />
  </AbsoluteFill>
);

const PAPERCRAFT_FILM: PapercraftFilmSpec = {
  slug: "selftest-papercraft",
  title: "Papercraft Self Test",
  aspect: "16:9",
  emphasisWords: { warm: ["paper", "unfolds"] },
  overlays: [
    {
      id: "ov1",
      t0: 0.4,
      t1: 3.4,
      badge: "CHAPTER I · POP-UP WORLD",
      title: "The Folded Harbor",
      subtitle: "Matte cardstock · PCSS shadows · Tilt-shift macro",
      pos: "top-left",
    },
  ],
  shots: [
    {
      id: "p01",
      t0: 0,
      t1: 5.5,
      mood: "golden-hour",
      worldId: "harbor",
      palette: {
        ground: "#dfd3b9",
        stock: "#f7efe0",
        ink: "#3a291c",
        primary: "#c95b3c",
        secondary: "#4b7b8a",
        accent: "#e3a842",
        foliageA: "#6e8f55",
        foliageB: "#4e7042",
        roofA: "#b84a39",
        roofB: "#d67a44",
        wallA: "#efe4cf",
        wallB: "#e3d1b4",
        stone: "#8a7866",
        water: "#4c8494",
        path: "#cbb896",
        haze: "#e6c08a",
      },
      regions: [
        {
          type: "patch",
          points: [
            [-28, -22],
            [6, -24],
            [14, -4],
            [-24, 4],
          ],
          color: "#c5cf9d",
          torn: true,
          seed: 3,
        },
        {
          type: "river",
          points: [
            [-36, 12],
            [-14, 7],
            [6, 11],
            [28, 3],
            [44, -6],
          ],
          color: "#4c8494",
          width: 7.5,
        },
        {
          type: "road",
          points: [
            [-18, -14],
            [-6, -6],
            [4, -3],
            [14, -7],
          ],
          color: "#cbb896",
          width: 3.2,
        },
      ],
      pieces: [
        { id: "hill1", kind: "hill_card", pos: [-16, 0, -20], scale: 1.35, colors: { main: "#9cb078" }, hingeDelay: 0.05 },
        { id: "hill2", kind: "hill_card", pos: [14, 0, -21], scale: 1.2, colors: { main: "#8aa169" }, hingeDelay: 0.1 },
        { id: "house1", kind: "house_box", pos: [-6.5, 0, -8.5], yaw: 0.28, scale: 1.05, lamp: true, hingeDelay: 0.15 },
        { id: "stall1", kind: "market_stall", pos: [-0.8, 0, -5.2], yaw: -0.18, scale: 0.95, hingeDelay: 0.25 },
        { id: "tower1", kind: "tower_prism", pos: [7.8, 0, -7.2], scale: 1.1, colors: { wall: "#f2e7d5", roof: "#c95b3c" }, lamp: true, hingeDelay: 0.2 },
        { id: "bridge1", kind: "bridge", pos: [2.5, 0, 9.2], yaw: 0.22, scale: 0.95, hingeDelay: 0.3 },
        { id: "ship1", kind: "ship_cutout", pos: [-10, 0, 8.6], yaw: 0.15, scale: 0.95, hingeDelay: 0.35 },
        { id: "tree1", kind: "tree_round", pos: [-12.5, 0, -9.0], scale: 1.05, seed: 12, hingeDelay: 0.2 },
        { id: "tree2", kind: "tree_pine", pos: [13.5, 0, -10.5], scale: 1.15, seed: 24, hingeDelay: 0.28 },
        { id: "tree3", kind: "tree_round", pos: [-15.5, 0, -3.5], scale: 0.9, seed: 33, hingeDelay: 0.32 },
        { id: "bush1", kind: "bush_cluster", pos: [-9.2, 0, -4.6], scale: 0.9, seed: 44, hingeDelay: 0.35 },
        { id: "rock1", kind: "rock_cluster", pos: [11.5, 0, -2.8], scale: 0.95, seed: 55, hingeDelay: 0.38 },
        { id: "lamp1", kind: "lamp_post", pos: [2.2, 0, -3.2], scale: 0.9, lamp: true, hingeDelay: 0.42 },
      ],
      actors: [
        {
          id: "hero",
          pos: [-4.0, 0, -4.5],
          moveTo: [2.4, 0, -2.4],
          moveT0: 1.0,
          moveT1: 4.8,
          pose: "walk",
          expression: "happy",
          hat: "cap",
          hingeDelay: 0.22,
        },
      ],
      camera: {
        target: [-1.0, 1.4, -4.5],
        targetEnd: [1.5, 1.4, -3.5],
        azimDeg: -6,
        azimEndDeg: 8,
        pitchDeg: 45,
        dist: 48,
        distEnd: 44,
        focus: [0, 1.4, -4.0],
        focusBand: 0.25,
      },
      life: { kind: "leaves", count: 22, speed: 0.85 },
    },
  ],
};

const SAMPLE_PAPERCRAFT_WORDS: PapercraftWordTiming[] = [
  { word: "Every", start: 0.1, end: 0.45 },
  { word: "paper", start: 0.45, end: 0.9 },
  { word: "world", start: 0.9, end: 1.35 },
  { word: "unfolds", start: 1.4, end: 2.0 },
  { word: "from", start: 2.05, end: 2.4 },
  { word: "one", start: 2.4, end: 2.75 },
  { word: "folded", start: 2.8, end: 3.35 },
  { word: "sheet.", start: 3.35, end: 4.0 },
];

export const SelfTestPapercraft: React.FC = () => (
  <AbsoluteFill style={{ background: "#dfd3b9" }}>
    <PapercraftGate thumps={[0.6]}>
      <PapercraftStage film={PAPERCRAFT_FILM} />
    </PapercraftGate>
    <PapercraftCardOverlay overlays={PAPERCRAFT_FILM.overlays} />
  </AbsoluteFill>
);

export const SelfTestPapercraftShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#dfd3b9" }}>
    <PapercraftGate thumps={[0.6]}>
      <PapercraftStage film={{ ...PAPERCRAFT_FILM, aspect: "9:16" }} />
    </PapercraftGate>
    <PapercraftCaptions words={SAMPLE_PAPERCRAFT_WORDS} film={PAPERCRAFT_FILM} />
  </AbsoluteFill>
);

const EXPLAINER_FILM: ExplainerFilmSpec = {
  slug: "selftest-explainer",
  title: "Explainer Self Test",
  structure: "A",
  aspect: "16:9",
  handle: "@studio",
  loop: false,
  cast: {
    owner: {
      role: "owner",
      top: "#d6402f",
      bottom: "#2f4f8a",
      hair: "#5a3a24",
      skin: "#e3b48a",
    },
    passer: {
      role: "passerby",
      top: "#3aa0e8",
      bottom: "#2b3242",
      hair: "#241726",
      skin: "#8d5c54",
    },
  },
  shots: [
    {
      id: "e01",
      t0: 0,
      t1: 2.0,
      rung: "L1",
      move: "push-in",
      speedPctS: 10,
      set: "diagram_wall",
      camera: {
        fromPos: [0.35, 2.3, 6.2],
        toPos: [0.1, 2.0, 5.4],
        fromLook: [0.05, 0.48, 0.4],
        toLook: [0.05, 0.48, 0.4],
        fov: 42,
      },
      props: [
        {
          id: "cart_main",
          kind: "cartridge",
          pos: [0, 0.39, 0.4],
          rot: [0, 0.25, 0],
          scale: 0.78,
          splitAmt: 0.28,
          glow: false,
        },
      ],
    },
    {
      id: "e02",
      t0: 2.0,
      t1: 3.8,
      rung: "L2",
      move: "pull-back",
      speedPctS: 12,
      set: "diagram_wall",
      camera: {
        fromPos: [0.1, 2.2, 6.2],
        toPos: [-0.15, 2.15, 7.2],
        fromLook: [-0.25, 1.8, 0.2],
        toLook: [-0.25, 1.8, 0.2],
        fov: 42,
      },
      props: [
        {
          id: "pistol_cut",
          kind: "pistol_cutaway",
          pos: [0, 0.6, 0.2],
          scale: 0.85,
          slideBack: 0.32,
          gaugeNorm: 0.88,
        },
      ],
      particles: [
        {
          id: "gas_shot",
          kind: "gas_orbs",
          pos: [-0.08, 2.18, 0.42],
          t0: 2.0,
          t1: 3.8,
          count: 14,
          spread: 0.32,
          dir: [1, 0, 0],
        },
      ],
    },
    {
      id: "e03",
      t0: 3.8,
      t1: 5.5,
      rung: "L1",
      move: "travel",
      speedPctS: 14,
      hardCut: true,
      set: "teal_street",
      timeOfDay: "day",
      camera: {
        fromPos: [-2.6, 2.55, 7.4],
        toPos: [-1.8, 2.4, 6.8],
        fromLook: [-0.55, 1.65, -0.2],
        toLook: [-0.45, 1.65, -0.2],
        fov: 42,
      },
      props: [
        {
          id: "atm_main",
          kind: "atm_housing",
          pos: [-1.4, 0, 0.2],
          rot: [0, 0.28, 0],
          scale: 1.0,
          cutaway: true,
          screenText: "$60",
          screenColor: "#1a5c3a",
        },
        {
          id: "atm_inn",
          kind: "machine_innards",
          pos: [-1.4, 0, 0.2],
          rot: [0, 0.28, 0],
          scale: 1.0,
        },
      ],
      actors: [
        {
          id: "owner",
          pos: [-0.15, 0, 0.75],
          rotY: -0.65,
          pose: "hold_cash",
          carryProp: "cash_fan",
        },
        {
          id: "passer",
          pos: [-3.4, 0, 1.25],
          moveTo: [-2.4, 0, 1.15],
          moveT0: 3.8,
          moveT1: 5.4,
          pose: "walk",
        },
      ],
    },
  ],
  labels: [
    {
      id: "lb_bullet",
      text: "BULLET",
      category: "object",
      t0: 0.2,
      t1: 1.9,
      posPct: [50, 22],
      arrow: "down",
      crossOutAt: 0.9,
    },
    {
      id: "lb_atm",
      text: "Dispenser",
      category: "safety",
      t0: 4.0,
      t1: 5.4,
      posPct: [50, 9],
      sparkles: true,
    },
  ],
  counters: [
    {
      id: "ct_psi",
      steps: [
        { t: 2.05, value: "16,200", color: "#f58a1f" },
        { t: 2.55, value: "33,200", color: "#f58a1f" },
        { t: 3.05, value: "34,000", color: "#e03a2f" },
      ],
      t1: 3.75,
      unit: "PSI",
      posPct: [50, 11],
    },
  ],
  gauges: [],
  icons: [
    {
      id: "ic_q",
      type: "question",
      t0: 2.2,
      t1: 3.6,
      posPct: [22, 34],
      scale: 0.9,
    },
  ],
};

const SAMPLE_EXPLAINER_WORDS: ExplainerWordTiming[] = [
  { word: "this", start: 0.05, end: 0.35 },
  { word: "is", start: 0.35, end: 0.65 },
  { word: "not", start: 0.65, end: 1.05 },
  { word: "a", start: 1.05, end: 1.3 },
  { word: "bullet", start: 1.3, end: 1.95 },
  { word: "pressure", start: 2.05, end: 2.65 },
  { word: "builds", start: 2.65, end: 3.15 },
  { word: "fast", start: 3.15, end: 3.75 },
  { word: "so", start: 3.85, end: 4.1 },
  { word: "stack", start: 4.1, end: 4.55 },
  { word: "the", start: 4.55, end: 4.8 },
  { word: "bills", start: 4.8, end: 5.45 },
];

export const SelfTestExplainer: React.FC = () => (
  <AbsoluteFill style={{ background: "#cab89a" }}>
    <ExplainerGate shakes={[2.1]}>
      <ExplainerStage film={EXPLAINER_FILM} />
    </ExplainerGate>
  </AbsoluteFill>
);

export const SelfTestExplainerShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#cab89a" }}>
    <ExplainerGate shakes={[2.1]}>
      <ExplainerStage film={{ ...EXPLAINER_FILM, aspect: "9:16" }} words={SAMPLE_EXPLAINER_WORDS} />
    </ExplainerGate>
  </AbsoluteFill>
);

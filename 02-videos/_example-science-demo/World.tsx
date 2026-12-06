// Reference demo: supports BOTH 16:9 Long-form (ScienceDemo) and 9:16 Vertical Short (ScienceDemoShort).
import React from "react";
import { AbsoluteFill } from "remotion";
import { T, THEMES } from "../../styles/science/tokens";
import {
  AtomModel,
  BadgeLabel,
  BarCompare,
  CosmicBackdrop,
  CutawayLayer,
  FlowArrow,
  FormulaCard,
  Gate,
  K,
  MythVsFact,
  NumberCounter,
  OrbitingBody,
  OrbitRing,
  ParticleCloud,
  PlanetOrb,
  ProcessNode,
  ScaleRuler,
  ScienceWorldCam,
  ShortCaptions,
  WarpFlash,
  WaveSim,
  WordTiming,
} from "../../styles/science/kit";
import WORDS from "./words.json";

const CAM_WIDE: K[] = [
  { t: 0, x: 960, y: 540, z: 1 },
  { t: 2.8, x: 960, y: 540, z: 1.06 },
  { t: 3.5, x: 2550, y: 560, z: 0.88, r: -1 },
  { t: 7.0, x: 2600, y: 560, z: 0.98 },
  { t: 7.8, x: 2600, y: 1700, z: 0.96, r: 0 },
  { t: 12.0, x: 2620, y: 1700, z: 1.04 },
];

const CAM_SHORT: K[] = [
  { t: 0, x: 540, y: 760, z: 1 },
  { t: 3.0, x: 540, y: 760, z: 1.07 },
  { t: 3.7, x: 1850, y: 760, z: 0.95 },
  { t: 7.2, x: 1850, y: 760, z: 1.04 },
  { t: 8.0, x: 1850, y: 2150, z: 1.0 },
  { t: 12.0, x: 1850, y: 2150, z: 1.06 },
];

export const ScienceDemo: React.FC = () => (
  <AbsoluteFill style={{ background: THEMES.cosmos.bgDeep }}>
    <Gate pulses={[7.6]}>
      <ScienceWorldCam keys={CAM_WIDE}>
        <CosmicBackdrop w={4200} h={2800} theme="cosmos" grid />
        {/* Chapter 1: Hook & Scale */}
        <BadgeLabel text="WHY IS THE SKY BLUE?" sub="RAYLEIGH SCATTERING" t={0.2} x={960} y={240} size={42} />
        <NumberCounter from={0} to={8} t={0.6} t2={1.6} unit="MIN FROM SUN" size={120} color={T.theme.secondary} x={960} y={420} />
        <svg width={4200} height={2800} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <PlanetOrb x={540} y={760} r={140} color="#ffb703" haloColor="#ffb703" t={0.4} />
          <WaveSim x={740} y={680} w={580} h={160} freq={5} amp={36} color="#38e8ff" t={0.7} />
          <AtomModel x={1440} y={760} size={220} t={0.9} />
          {/* Chapter 2: Mechanism & Comparison */}
          <CutawayLayer
            x={2160}
            y={560}
            r={185}
            t={3.6}
            layers={[
              { frac: 1.0, color: "#00b4d8" },
              { frac: 0.72, color: "#1d3557" },
              { frac: 0.4, color: "#f77f00" },
              { frac: 0.18, color: "#ffb703" },
            ]}
          />
          <OrbitRing cx={2160} cy={560} rx={260} ry={260} t={3.8} />
          <OrbitingBody cx={2160} cy={560} rx={260} ry={260} period={5} r={16} color="#38e8ff" />
          <FlowArrow a={[2240, 1520]} c={[2420, 1440]} b={[2580, 1520]} t={8.3} />
          <ParticleCloud x={2950} y={1360} w={460} h={340} count={20} seed={4} color="#06d6a0" t={8.6} />
        </svg>
        <BarCompare
          title="SCATTERING INTENSITY"
          items={[
            { label: "Blue Light (450 nm)", value: 94, color: "#38e8ff", unit: "%" },
            { label: "Green Light (530 nm)", value: 48, color: "#06d6a0", unit: "%" },
            { label: "Red Light (680 nm)", value: 18, color: "#ff4d6d", unit: "%" },
          ]}
          t={4.2}
          x={2920}
          y={560}
          w={600}
        />
        <FormulaCard formula="I ∝ 1 / λ⁴" label="RAYLEIGH LAW" t={8.0} x={2080} y={1540} w={420} />
        <ProcessNode x={2740} y={1540} w={260} title="BLUE SCATTERS" sub="ALL DIRECTIONS" accent={T.theme.primary} t={8.5} />
        <MythVsFact
          myth="Oceans reflect blue onto the sky"
          fact="Nitrogen & oxygen scatter short blue waves"
          tMyth={9.1}
          tFact={10.1}
          x={2580}
          y={1920}
          w={740}
        />
        <ScaleRuler
          items={[
            { label: "Blue Wave", sizeText: "450 nm", color: "#38e8ff" },
            { label: "Red Wave", sizeText: "680 nm", color: "#ff4d6d" },
            { label: "Dust Speck", sizeText: "10 µm", color: "#ffb703" },
          ]}
          t={10.5}
          x={960}
          y={940}
          w={760}
        />
      </ScienceWorldCam>
    </Gate>
    <WarpFlash t={7.6} dur={0.45} />
  </AbsoluteFill>
);

export const ScienceDemoShort: React.FC = () => (
  <AbsoluteFill style={{ background: THEMES.cosmos.bgDeep }}>
    <ScienceWorldCam keys={CAM_SHORT}>
      <CosmicBackdrop w={2800} h={3200} theme="cosmos" grid />
      <BadgeLabel text="WHY IS THE SKY BLUE?" sub="60s SCIENCE" t={0.15} x={540} y={320} size={40} />
      <svg width={2800} height={3200} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <PlanetOrb x={540} y={760} r={160} color="#00b4d8" haloColor="#38e8ff" t={0.3} />
        <WaveSim x={160} y={990} w={760} h={140} freq={4} amp={32} color="#38e8ff" t={0.6} />
        <AtomModel x={1850} y={640} size={290} t={3.8} />
      </svg>
      <BarCompare
        title="SCATTERED IN AIR"
        items={[
          { label: "Blue (450 nm)", value: 94, color: "#38e8ff", unit: "%" },
          { label: "Red (680 nm)", value: 18, color: "#ff4d6d", unit: "%" },
        ]}
        t={4.2}
        x={1850}
        y={1040}
        w={780}
      />
      <MythVsFact
        myth="The sky reflects the ocean"
        fact="Air scatters short blue light waves"
        tMyth={8.1}
        tFact={9.4}
        x={1850}
        y={2120}
        w={820}
      />
    </ScienceWorldCam>
    <WarpFlash t={7.8} dur={0.4} />
    <ShortCaptions words={WORDS as WordTiming[]} bottom={240} />
  </AbsoluteFill>
);

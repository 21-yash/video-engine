import React from "react";
import { Composition } from "remotion";
import { SelfTestBlocky, SelfTestBlockyShort, SelfTestDossier, SelfTestDossierShort, SelfTestPapercraft, SelfTestPapercraftShort, SelfTestScience, SelfTestStickman3D, SelfTestStickman3DShort } from "./selftest/SelfTest";
import { ScienceDemo, ScienceDemoShort } from "./videos/science-demo/World";
import { BlockyTest } from "./videos/blocky-test/Video";
import { CoralReefCity } from "./videos/coral-reef-city/Video";
import { GpsRelativityShort, GpsRelativityThumb } from "./videos/gps-relativity/Video";
import { PepsiHarrierJetShort, PepsiHarrierJetThumb } from "./videos/pepsi-harrier-jet/Video";
import { HumansGlowShort, HumansGlowThumb } from "./videos/humans-glow/Video";
import { LoungeMealLoopholeShort, LoungeMealLoopholeThumb } from "./videos/lounge-meal-loophole/Video";
import { HanoiRatBountyToonShort, HanoiRatBountyToonThumb } from "./videos/hanoi-rat-bounty-toon/story";
import { MagnetNoTouchShort, MagnetNoTouchThumb } from "./videos/magnet-no-touch/Video";
import { GreatEmuWarShort, GreatEmuWarThumb } from "./videos/great-emu-war/story";

// VIDEO-REGISTRY: Gemini adds one <Composition> per video below (16:9 = 1920x1080, 9:16 = 1080x1920).
export const Root: React.FC = () => (
  <>
    <Composition id="SelfTestDossier" component={SelfTestDossier} width={1920} height={1080} fps={30} durationInFrames={120} />
    <Composition id="SelfTestDossierShort" component={SelfTestDossierShort} width={1080} height={1920} fps={30} durationInFrames={120} />
    <Composition id="SelfTestScience" component={SelfTestScience} width={1920} height={1080} fps={30} durationInFrames={150} />
    <Composition id="SelfTestStickman3D" component={SelfTestStickman3D} width={1920} height={1080} fps={30} durationInFrames={150} />
    <Composition id="SelfTestStickman3DShort" component={SelfTestStickman3DShort} width={1080} height={1920} fps={30} durationInFrames={150} />
    <Composition id="SelfTestBlocky" component={SelfTestBlocky} width={1920} height={1080} fps={30} durationInFrames={165} />
    <Composition id="SelfTestBlockyShort" component={SelfTestBlockyShort} width={1080} height={1920} fps={30} durationInFrames={165} />
    <Composition id="SelfTestPapercraft" component={SelfTestPapercraft} width={1920} height={1080} fps={30} durationInFrames={165} />
    <Composition id="SelfTestPapercraftShort" component={SelfTestPapercraftShort} width={1080} height={1920} fps={30} durationInFrames={165} />
    <Composition id="ScienceDemo" component={ScienceDemo} width={1920} height={1080} fps={30} durationInFrames={360} />
    <Composition id="ScienceDemoShort" component={ScienceDemoShort} width={1080} height={1920} fps={30} durationInFrames={360} />
    <Composition id="BlockyTest" component={BlockyTest} width={1080} height={1920} fps={30} durationInFrames={450} />
    <Composition id="CoralReefCity" component={CoralReefCity} width={1080} height={1920} fps={30} durationInFrames={615} />
    <Composition id="GpsRelativityShort" component={GpsRelativityShort} width={1080} height={1920} fps={30} durationInFrames={1684} />
    <Composition id="GpsRelativityThumb" component={GpsRelativityThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="PepsiHarrierJetShort" component={PepsiHarrierJetShort} width={1080} height={1920} fps={30} durationInFrames={1860} />
    <Composition id="PepsiHarrierJetThumb" component={PepsiHarrierJetThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="HumansGlowShort" component={HumansGlowShort} width={1080} height={1920} fps={30} durationInFrames={1757} />
    <Composition id="HumansGlowThumb" component={HumansGlowThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="LoungeMealLoopholeShort" component={LoungeMealLoopholeShort} width={1080} height={1920} fps={30} durationInFrames={1788} />
    <Composition id="LoungeMealLoopholeThumb" component={LoungeMealLoopholeThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="HanoiRatBountyToonShort" component={HanoiRatBountyToonShort} width={1080} height={1920} fps={30} durationInFrames={1747} />
    <Composition id="HanoiRatBountyToonThumb" component={HanoiRatBountyToonThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="MagnetNoTouchShort" component={MagnetNoTouchShort} width={1080} height={1920} fps={30} durationInFrames={1718} />
    <Composition id="MagnetNoTouchThumb" component={MagnetNoTouchThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="GreatEmuWarShort" component={GreatEmuWarShort} width={1080} height={1920} fps={30} durationInFrames={2199} />
    <Composition id="GreatEmuWarThumb" component={GreatEmuWarThumb} width={1080} height={1920} fps={30} durationInFrames={1} />
  </>
);

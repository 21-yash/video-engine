import React from "react";
import { Composition } from "remotion";
import { SelfTestBlocky, SelfTestBlockyShort, SelfTestDossier, SelfTestDossierShort, SelfTestExplainer, SelfTestExplainerShort, SelfTestPapercraft, SelfTestPapercraftShort, SelfTestScience, SelfTestStickman3D, SelfTestStickman3DShort } from "./selftest/SelfTest";
import { ScienceDemo, ScienceDemoShort } from "./videos/science-demo/World";

// VIDEO-REGISTRY: Gemini adds one <Composition> per active video below (16:9 = 1920x1080, 9:16 = 1080x1920).
// Finished compositions are unregistered after export to keep Root.tsx lean.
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
    <Composition id="SelfTestExplainer" component={SelfTestExplainer} width={1920} height={1080} fps={30} durationInFrames={165} />
    <Composition id="SelfTestExplainerShort" component={SelfTestExplainerShort} width={1080} height={1920} fps={30} durationInFrames={165} />
    <Composition id="ScienceDemo" component={ScienceDemo} width={1920} height={1080} fps={30} durationInFrames={360} />
    <Composition id="ScienceDemoShort" component={ScienceDemoShort} width={1080} height={1920} fps={30} durationInFrames={360} />
  </>
);

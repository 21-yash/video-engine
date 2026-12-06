import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ProtectedTarget3D } from "./presets";

export type Diorama3DDissolve = {
  alpha: number; // 0..1 blend from outgoing -> incoming
  prepareOutgoing: () => void;
  prepareIncoming: () => void;
};

export type Diorama3DScreenReveal = {
  prepareScreenSource: () => void;
  restoreMainScene: () => void;
  targetScreenMat: THREE.MeshBasicMaterial;
};

export type Diorama3DUpdateResult = {
  focusDist?: number;
  aperture?: number;
  maxBlur?: number;
  dissolve?: Diorama3DDissolve;
  screenReveal?: Diorama3DScreenReveal;
  protectedTargets?: ProtectedTarget3D[];
  preferredCaptionBottom?: number;
  captionBottom?: number;
  focusSigns?: { obj: THREE.Object3D; label: string; active?: boolean }[];
  rackOldTargetDist?: number;
  focusTarget?: THREE.Object3D | THREE.Vector3;
  shotId?: number;
};

export type Diorama3DSceneSetup = (
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
) => (s: number, f: number) => Diorama3DUpdateResult | void;

/** Deterministic Three.js WebGL canvas synced to Remotion's exact frame, with rack-focus BokehPass & WebGL cross-dissolves. */
export const Diorama3DCanvas: React.FC<{
  setupScene: Diorama3DSceneSetup;
  fov?: number;
  style?: React.CSSProperties;
  postProcessing?: boolean;
  toneMapping?: THREE.ToneMapping;
  exposure?: number;
  captionContainerRef?: React.RefObject<HTMLDivElement>;
}> = ({ setupScene, fov = 42, style, postProcessing = true, toneMapping = THREE.NeutralToneMapping, exposure = 1.06, captionContainerRef }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = f / fps;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    composer: EffectComposer;
    bokehPass: BokehPass;
    rtA: THREE.WebGLRenderTarget;
    rtB: THREE.WebGLRenderTarget;
    blendScene: THREE.Scene;
    blendCam: THREE.OrthographicCamera;
    blendMat: THREE.ShaderMaterial;
    update: (s: number, f: number) => Diorama3DUpdateResult | void;
  } | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!engineRef.current) {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
      });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = toneMapping;
      renderer.toneMappingExposure = exposure;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x09163e);

      const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 120);
      camera.position.set(0, 1.8, 5);

      const update = setupScene(scene, camera);

      const composer = new EffectComposer(renderer);
      composer.setSize(width, height);
      const renderPass = new RenderPass(scene, camera);
      const bokehPass = new BokehPass(scene, camera, {
        focus: 5.0,
        aperture: 0.0,
        maxblur: 0.014,
      });
      bokehPass.setSize(width, height);
      // Exclude transparent volumetric/glass overlays from BokehPass depth override so they never blur distant sharp subjects
      const origBokehRender = bokehPass.render.bind(bokehPass);
      bokehPass.render = (r, writeBuf, readBuf, dt, maskActive) => {
        const hidden: THREE.Object3D[] = [];
        scene.traverse((obj) => {
          if (!obj.visible) return;
          if (obj.userData?.skipBokehDepth) {
            obj.visible = false;
            hidden.push(obj);
            return;
          }
          const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
          if (m && !Array.isArray(m) && (m.depthWrite === false || (m.transparent && m.opacity < 0.85))) {
            obj.visible = false;
            hidden.push(obj);
          }
        });
        try {
          origBokehRender(r, writeBuf, readBuf, dt, maskActive);
        } finally {
          for (const h of hidden) h.visible = true;
        }
      };
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bokehPass);
      composer.addPass(outputPass);

      const rtA = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType });
      const rtB = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType });
      const blendScene = new THREE.Scene();
      const blendCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const blendMat = new THREE.ShaderMaterial({
        uniforms: {
          tA: { value: rtA.texture },
          tB: { value: rtB.texture },
          uAlpha: { value: 0 },
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.0); }`,
        fragmentShader: `uniform sampler2D tA; uniform sampler2D tB; uniform float uAlpha; varying vec2 vUv;
          void main(){
            vec4 a=texture2D(tA,vUv);
            vec4 b=texture2D(tB,vUv);
            gl_FragColor=mix(a,b,uAlpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
        depthTest: false,
        depthWrite: false,
      });
      blendScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendMat));

      engineRef.current = { renderer, scene, camera, composer, bokehPass, rtA, rtB, blendScene, blendCam, blendMat, update };
    }

    const eng = engineRef.current;
    const res = eng.update(s, f);
    if (captionContainerRef?.current) {
      const fixedBottom = res?.captionBottom ?? res?.preferredCaptionBottom ?? 560;
      captionContainerRef.current.style.bottom = `${fixedBottom}px`;
    }
    const dis = res?.dissolve;

    if (res?.screenReveal) {
      res.screenReveal.prepareScreenSource();
      eng.renderer.setRenderTarget(eng.rtA);
      eng.renderer.render(eng.scene, eng.camera);
      eng.renderer.setRenderTarget(null);
      res.screenReveal.targetScreenMat.map = eng.rtA.texture;
      res.screenReveal.targetScreenMat.color.setHex(0xffffff);
      res.screenReveal.targetScreenMat.needsUpdate = true;
      res.screenReveal.restoreMainScene();
    }

    if (dis && dis.alpha > 0.001 && dis.alpha < 0.999) {
      dis.prepareOutgoing();
      eng.renderer.setRenderTarget(eng.rtA);
      eng.renderer.render(eng.scene, eng.camera);
      dis.prepareIncoming();
      eng.renderer.setRenderTarget(eng.rtB);
      eng.renderer.render(eng.scene, eng.camera);
      eng.renderer.setRenderTarget(null);
      eng.blendMat.uniforms.uAlpha.value = dis.alpha;
      eng.renderer.render(eng.blendScene, eng.blendCam);
      return;
    }

    const ap = res?.aperture ?? 0;
    const focus = res?.focusDist ?? 5.0;
    const maxBlur = res?.maxBlur ?? 0.012;

    if (postProcessing && ap > 0.00001) {
      eng.bokehPass.enabled = true;
      const u = eng.bokehPass.uniforms as Record<string, THREE.IUniform>;
      u.focus.value = focus;
      u.aperture.value = ap;
      u.maxblur.value = maxBlur;
      eng.composer.render();
    } else {
      eng.bokehPass.enabled = false;
      eng.renderer.render(eng.scene, eng.camera);
    }
  }, [f, s, width, height, fov, setupScene]);

  useLayoutEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.rtA.dispose();
        engineRef.current.rtB.dispose();
        engineRef.current.blendMat.dispose();
        engineRef.current.composer.dispose();
        engineRef.current.renderer.dispose();
        engineRef.current = null;
      }
    };
  }, []);

  return <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%", display: "block", ...style }} />;
};

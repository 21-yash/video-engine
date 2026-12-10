import * as THREE from "three";

export const PAPER_LIGHT: {
  wrap: { value: number };
  leak: { value: THREE.Color };
  trans: { value: number };
  transTint: { value: THREE.Color };
};

export interface PaperTextureSet {
  sheet: HTMLCanvasElement;
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  unitsPerTile: number;
}

export function paperTextures(
  renderer: THREE.WebGLRenderer,
  opts?: {
    color?: string;
    seed?: number;
    size?: number;
    unitsPerTile?: number;
    normalStrength?: number;
    fibres?: number;
    mottle?: number;
  }
): PaperTextureSet;

export function paperMaterial(opts?: {
  color?: string;
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  normalScale?: number;
  side?: THREE.Side;
  emissive?: string | null;
  emissiveIntensity?: number;
  vertexColors?: boolean;
  alphaTest?: number;
}): THREE.MeshLambertMaterial;

export function cloneMaterial(m: THREE.Material): THREE.Material;
export function edgeColorFor(printColor: string, core?: string): string;
export function setPrintScale(k?: number): void;
export function printScale(): number;
export function makeCard(pts: [number, number][], opts: Record<string, any>): THREE.Mesh;
export function cardClips(root: THREE.Object3D, opts?: { tol?: number; grid?: number }): any[];
export type PaperHinge = {
  group: THREE.Group;
  pivot: THREE.Group;
  sway: number;
  p: number;
  set: (o: number, d?: number) => void;
  reset: (p?: number) => void;
  update: (dt: number) => number;
};

export function hinge(child: THREE.Object3D, opts?: Record<string, any>): PaperHinge;
export function crossCard(pts: [number, number][], opts?: Record<string, any>): THREE.Group;
export function boxFold(opts?: Record<string, any>): THREE.Group;
export function layeredCard(layers: any[], opts?: Record<string, any>): THREE.Group;
export function fanCard(pts: [number, number][], opts?: Record<string, any>): THREE.Group;
export function prismFold(footprint: [number, number][], opts?: Record<string, any>): THREE.Group;
export function platform(opts?: Record<string, any>): THREE.Group;
export function imageCard(img: HTMLImageElement | HTMLCanvasElement, opts?: Record<string, any>): THREE.Group;
export function extrudedLayerStack(shape2d: [number, number][], opts?: Record<string, any>): THREE.Group;
export function clusterLayout(
  x: number,
  z: number,
  opts?: { n?: number; size?: number; seed?: number; spread?: number }
): Array<{ x: number; z: number; scale: number; yaw: number }>;
export function enableSoftShadows(light: THREE.DirectionalLight, opts?: Record<string, any>): void;
export function paperLights(
  scene: THREE.Scene,
  opts?: Record<string, any>
): {
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  sky: THREE.HemisphereLight;
};
export function fitShadow(lights: any, center: THREE.Vector3): void;
export const LENS_DEFAULTS: Record<string, any>;
export class PaperPost {
  o: Record<string, any>;
  focus: THREE.Vector3;
  magnify?: number;
  bandScale?: number;
  view: number;
  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    opts?: Record<string, any>
  );
  apply(): void;
  setSize(w: number, h: number): void;
  render(time?: number): void;
  dispose(): void;
}

export function rng(seed?: number): () => number;
export function toRGB(hex: string): [number, number, number];
export function toHex(rgb: number | [number, number, number], g?: number, b?: number): string;
export function mix(a: string, b: string, t: number): string;
export function shade(c: string, k: number): string;
export function rgba(c: string, a: number): string;
export function tileNoise(size: number, cells: number, r: () => number): Float32Array;
export function paperSheet(opts?: {
  size?: number;
  color?: string;
  seed?: number;
  fibres?: number;
  mottle?: number;
  grain?: number;
  tooth?: number;
  inclusions?: number;
  direction?: number;
}): HTMLCanvasElement;
export function normalMap(sheet: HTMLCanvasElement, strength?: number): HTMLCanvasElement;
export function bbox(pts: [number, number][]): { x0: number; y0: number; x1: number; y1: number; w: number; h: number };
export const shape: {
  rect: (w: number, h: number) => [number, number][];
  mound: (r: () => number, opts?: { w?: number; h?: number; lobes?: number; depth?: number; n?: number }) => [number, number][];
  radial: (r: () => number, opts?: Record<string, any>) => [number, number][];
  ngon: (n?: number, r?: number, opts?: { phase?: number }) => [number, number][];
  roundedRect: (w: number, h: number, r?: number, segs?: number) => [number, number][];
  cloud: (r: () => number, opts?: Record<string, any>) => [number, number][];
  fromDrawing: (draw: (g: CanvasRenderingContext2D) => void, opts?: Record<string, any>) => [number, number][];
};
export function validateOutline(pts: [number, number][]): { ok: boolean; errors: string[] };
export function roughen(
  pts: [number, number][],
  r: () => number,
  opts?: { amp?: number; step?: number; period?: number; tear?: number; keepBase?: boolean }
): [number, number][];
export function tracePath(g: CanvasRenderingContext2D, pts: [number, number][]): void;
export function printCard(pts: [number, number][], opts?: Record<string, any>): HTMLCanvasElement;
export function accentsFor(base: string): [string, string];
export const motif: Record<string, any>;
export function scallopTiles(P: any, region: [number, number, number, number], opts?: Record<string, any>): void;
export function pathLine(ctrl: [number, number][], opts?: { step?: number }): { pts: [number, number][]; dist: (x: number, z: number) => number };

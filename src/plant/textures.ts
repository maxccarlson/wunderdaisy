import * as THREE from 'three';
import type { FlowerColor, LeafShape } from './phenotype.ts';
import { SeededRandom } from './random.ts';

export interface TextureTriplet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

interface CachedTextureEntry {
  triplet: TextureTriplet;
  destroy: () => void;
}

/**
 * Shared procedural CanvasTexture cache keyed by deterministic botanical variant
 * (`ray:purple`, `ray:golden-yellow`, `leaf:broad-ovate`, `leaf:narrow-lance`,
 * `stem`, `bract:purple`, `bract:golden-yellow`).
 *
 * Caching keeps plant rebuilds during rapid pollination at ~2 ms and ensures
 * disposing an individual `BuiltWunderdaisy` never disposes a shared texture
 * still bound in another concurrent viewport.
 */
const proceduralTextureCache = new Map<string, CachedTextureEntry>();

function getOrCreateCachedTriplet(
  cacheKey: string,
  buildMaps: () => {
    map: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  }
): TextureTriplet {
  const existing = proceduralTextureCache.get(cacheKey);
  if (existing) {
    return existing.triplet;
  }

  const { map, bumpMap, roughnessMap } = buildMaps();
  const triplet: TextureTriplet = {
    map,
    bumpMap,
    roughnessMap,
    // No-op on individual specimen teardown so shared textures stay GPU-resident
    // across concurrent viewports and rapid offspring rebuilds.
    dispose: () => {},
  };

  proceduralTextureCache.set(cacheKey, {
    triplet,
    destroy: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  });

  return triplet;
}

/**
 * Explicitly disposes all cached procedural textures (e.g. for full engine teardown).
 */
export function clearProceduralTextureCache(): void {
  for (const entry of proceduralTextureCache.values()) {
    entry.destroy();
  }
  proceduralTextureCache.clear();
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for procedural botanical textures.');
  }
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
  wrapS: THREE.Wrapping = THREE.ClampToEdgeWrapping,
  wrapT: THREE.Wrapping = THREE.ClampToEdgeWrapping
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural albedo, bump, and roughness textures for ray floret ligules.
 * UV convention: u in [0, 1] across ligule width (0.5 = center axis), v in [0, 1] from base to tip.
 */
export function createRayFloretTextures(color: FlowerColor): TextureTriplet {
  return getOrCreateCachedTriplet(`ray:${color}`, () => {
    const w = 512;
    const h = 512;
    const rng = new SeededRandom(color === 'purple' ? 3011 : 4027);

    const [albedoCanvas, aCtx] = makeCanvas(w, h);
    const [bumpCanvas, bCtx] = makeCanvas(w, h);
    const [roughCanvas, rCtx] = makeCanvas(w, h);

    // Note: Canvas y=0 corresponds to UV v=1 (tip) when flipY=true (Three.js default).
    // So y=h is the petal base (v=0) and y=0 is the petal tip (v=1).
    const baseGrad = aCtx.createLinearGradient(0, h, 0, 0);
    if (color === 'purple') {
      baseGrad.addColorStop(0.0, '#270942');
      baseGrad.addColorStop(0.14, '#431270');
      baseGrad.addColorStop(0.32, '#5e1f99');
      baseGrad.addColorStop(0.62, '#732eb5');
      baseGrad.addColorStop(0.86, '#8741c7');
      baseGrad.addColorStop(1.0, '#9c5ad8');
    } else {
      baseGrad.addColorStop(0.0, '#852e00');
      baseGrad.addColorStop(0.14, '#b85000');
      baseGrad.addColorStop(0.32, '#db7b02');
      baseGrad.addColorStop(0.60, '#ee9f06');
      baseGrad.addColorStop(0.85, '#f6b410');
      baseGrad.addColorStop(1.0, '#fcc422');
    }
    aCtx.fillStyle = baseGrad;
    aCtx.fillRect(0, 0, w, h);

    // Subtle lateral edge brightening (gives translucent thin-margin feel)
    const edgeGrad = aCtx.createLinearGradient(0, 0, w, 0);
    const edgeTint = color === 'purple' ? 'rgba(195, 140, 245, 0.12)' : 'rgba(255, 226, 115, 0.14)';
    const centerTint = color === 'purple' ? 'rgba(34, 6, 62, 0.14)' : 'rgba(165, 68, 0, 0.12)';
    edgeGrad.addColorStop(0.0, edgeTint);
    edgeGrad.addColorStop(0.22, 'rgba(255,255,255,0)');
    edgeGrad.addColorStop(0.5, centerTint);
    edgeGrad.addColorStop(0.78, 'rgba(255,255,255,0)');
    edgeGrad.addColorStop(1.0, edgeTint);
    aCtx.fillStyle = edgeGrad;
    aCtx.fillRect(0, 0, w, h);

    // Subtle nectar-guide basal glow halo (Wunderdaisy botanical signature)
    const haloGrad = aCtx.createRadialGradient(w * 0.5, h * 0.94, 8, w * 0.5, h * 0.92, h * 0.28);
    if (color === 'purple') {
      haloGrad.addColorStop(0.0, 'rgba(225, 148, 42, 0.30)');
      haloGrad.addColorStop(0.38, 'rgba(116, 22, 118, 0.36)');
      haloGrad.addColorStop(1.0, 'rgba(94, 31, 153, 0)');
    } else {
      haloGrad.addColorStop(0.0, 'rgba(148, 44, 0, 0.48)');
      haloGrad.addColorStop(0.45, 'rgba(204, 88, 2, 0.28)');
      haloGrad.addColorStop(1.0, 'rgba(240, 166, 10, 0)');
    }
    aCtx.fillStyle = haloGrad;
    aCtx.fillRect(0, 0, w, h);

    // Neutral mid-gray base for bump, velvety matte-satin base for roughness
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    const roughGrad = rCtx.createLinearGradient(0, h, 0, 0);
    roughGrad.addColorStop(0.0, '#888888');
    roughGrad.addColorStop(0.45, '#b2b2b2');
    roughGrad.addColorStop(1.0, '#c4c4c4');
    rCtx.fillStyle = roughGrad;
    rCtx.fillRect(0, 0, w, h);

    // Primary & secondary longitudinal ligule veins (characteristic of Asteraceae ray corollas)
    const veinPositions = [0.16, 0.31, 0.5, 0.69, 0.84];
    for (const vp of veinPositions) {
      const isMajor =
        Math.abs(vp - 0.5) < 0.01 || Math.abs(vp - 0.31) < 0.01 || Math.abs(vp - 0.69) < 0.01;
      const xBase = w * (0.5 + (vp - 0.5) * 0.55);
      const xMid = w * vp;
      const xTip = w * (0.5 + (vp - 0.5) * 0.78);

      // Subtle color vein line
      aCtx.beginPath();
      aCtx.moveTo(xBase, h);
      aCtx.bezierCurveTo(xMid, h * 0.65, xMid, h * 0.28, xTip, h * 0.04);
      aCtx.strokeStyle =
        color === 'purple'
          ? isMajor
            ? 'rgba(54, 16, 92, 0.22)'
            : 'rgba(215, 175, 255, 0.14)'
          : isMajor
            ? 'rgba(182, 92, 8, 0.20)'
            : 'rgba(255, 245, 195, 0.16)';
      aCtx.lineWidth = isMajor ? 4.5 : 2.2;
      aCtx.stroke();

      // Raised flute ridge in bump map
      bCtx.beginPath();
      bCtx.moveTo(xBase, h);
      bCtx.bezierCurveTo(xMid, h * 0.65, xMid, h * 0.28, xTip, h * 0.04);
      bCtx.strokeStyle = isMajor ? 'rgba(220, 220, 220, 0.48)' : 'rgba(195, 195, 195, 0.34)';
      bCtx.lineWidth = isMajor ? 10 : 6;
      bCtx.stroke();
    }

    // Fine silky epidermal striations
    for (let i = 0; i < 120; i++) {
      const u = rng.range(0.05, 0.95);
      const x = u * w;
      const light = rng.chance(0.5);
      aCtx.strokeStyle = light
        ? color === 'purple'
          ? 'rgba(235, 200, 255, 0.055)'
          : 'rgba(255, 252, 210, 0.075)'
        : color === 'purple'
          ? 'rgba(40, 10, 68, 0.06)'
          : 'rgba(175, 86, 0, 0.06)';
      aCtx.lineWidth = rng.range(0.8, 2.2);
      aCtx.beginPath();
      aCtx.moveTo(w * 0.5 + (x - w * 0.5) * 0.6, h);
      aCtx.quadraticCurveTo(x + rng.signed(8), h * 0.45, w * 0.5 + (x - w * 0.5) * 0.85, 0);
      aCtx.stroke();

      bCtx.strokeStyle = light ? 'rgba(165, 165, 165, 0.18)' : 'rgba(98, 98, 98, 0.18)';
      bCtx.lineWidth = rng.range(1, 2.5);
      bCtx.beginPath();
      bCtx.moveTo(w * 0.5 + (x - w * 0.5) * 0.6, h);
      bCtx.quadraticCurveTo(x + rng.signed(6), h * 0.45, w * 0.5 + (x - w * 0.5) * 0.85, 0);
      bCtx.stroke();
    }

    const map = toTexture(albedoCanvas, THREE.SRGBColorSpace);
    const bumpMap = toTexture(bumpCanvas, THREE.NoColorSpace);
    const roughnessMap = toTexture(roughCanvas, THREE.NoColorSpace);

    return { map, bumpMap, roughnessMap };
  });
}

/**
 * Generates procedural leaf venation albedo, bump, and roughness textures
 * tailored to either `broad-ovate` (pinnate reticulate venation) or
 * `narrow-lance` (steeply ascending sub-parallel venation).
 */
export function createLeafTextures(shape: LeafShape): TextureTriplet {
  return getOrCreateCachedTriplet(`leaf:${shape}`, () => {
    const w = 512;
  const h = 512;
  const rng = new SeededRandom(shape === 'broad-ovate' ? 5107 : 6131);

  const [albedoCanvas, aCtx] = makeCanvas(w, h);
  const [bumpCanvas, bCtx] = makeCanvas(w, h);
  const [roughCanvas, rCtx] = makeCanvas(w, h);

  // Rich botanical green base gradient (deep herbaceous chlorophyll, avoids pale plastic shine)
  const baseGrad = aCtx.createLinearGradient(0, h, 0, 0);
  if (shape === 'broad-ovate') {
    baseGrad.addColorStop(0.0, '#365422');
    baseGrad.addColorStop(0.18, '#264819');
    baseGrad.addColorStop(0.62, '#2d551e');
    baseGrad.addColorStop(0.9, '#376424');
    baseGrad.addColorStop(1.0, '#44732d');
  } else {
    baseGrad.addColorStop(0.0, '#3a5727');
    baseGrad.addColorStop(0.22, '#284a20');
    baseGrad.addColorStop(0.65, '#305726');
    baseGrad.addColorStop(0.9, '#3d692f');
    baseGrad.addColorStop(1.0, '#4d7a3a');
  }
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, w, h);

  // Subtle organic chlorophyll mottling (prevents flat plastic green)
  for (let i = 0; i < 140; i++) {
    const cx = rng.range(0, w);
    const cy = rng.range(0, h);
    const rad = rng.range(18, 68);
    const g = aCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    const brighter = rng.chance(0.48);
    g.addColorStop(0, brighter ? 'rgba(92, 134, 54, 0.08)' : 'rgba(18, 36, 12, 0.11)');
    g.addColorStop(1, 'rgba(42, 74, 28, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // Subtle darker margin shading for crisp leaf silhouette definition
  const marginGrad = aCtx.createLinearGradient(0, 0, w, 0);
  marginGrad.addColorStop(0.0, 'rgba(16, 32, 10, 0.28)');
  marginGrad.addColorStop(0.12, 'rgba(16, 32, 10, 0)');
  marginGrad.addColorStop(0.88, 'rgba(16, 32, 10, 0)');
  marginGrad.addColorStop(1.0, 'rgba(16, 32, 10, 0.28)');
  aCtx.fillStyle = marginGrad;
  aCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Natural botanical matte-satin cuticle (prevents overly glossy plastic highlights)
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, w, h);

  // Helper to draw a vein on albedo, bump (recessed adaxial groove + soft raised sides), and roughness
  const drawVein = (
    x0: number,
    y0: number,
    cx1: number,
    cy1: number,
    cx2: number,
    cy2: number,
    x1: number,
    y1: number,
    widthPx: number,
    alpha: number
  ) => {
    // Albedo lighter olive-chartreuse vein
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
    aCtx.strokeStyle = `rgba(116, 148, 68, ${alpha * 0.85})`;
    aCtx.lineWidth = widthPx;
    aCtx.lineCap = 'round';
    aCtx.stroke();

    // Recessed vein channel in bump (sculpted botanical quilting)
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
    bCtx.strokeStyle = `rgba(48, 48, 48, ${Math.min(0.85, alpha * 1.15)})`;
    bCtx.lineWidth = widthPx * 1.45;
    bCtx.lineCap = 'round';
    bCtx.stroke();

    // Slightly rougher matte groove along veins
    rCtx.beginPath();
    rCtx.moveTo(x0, y0);
    rCtx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
    rCtx.strokeStyle = `rgba(218, 218, 218, ${alpha * 0.85})`;
    rCtx.lineWidth = widthPx * 1.3;
    rCtx.stroke();
  };

  // Central midrib (thick near petiole y=h, tapering cleanly toward apex y=16)
  for (let s = 0; s < 24; s++) {
    const t0 = s / 24;
    const t1 = (s + 1) / 24;
    const y0 = h * (1 - t0 * 0.96);
    const y1 = h * (1 - t1 * 0.96);
    const wMid = (1 - t0 * 0.82) * (shape === 'broad-ovate' ? 11.5 : 8.5);
    drawVein(w * 0.5, y0, w * 0.5, (y0 + y1) * 0.5, w * 0.5, (y0 + y1) * 0.5, w * 0.5, y1, wMid, 0.72);
  }

  // Lateral veins
  const pairCount = shape === 'broad-ovate' ? 8 : 11;
  for (let i = 0; i < pairCount; i++) {
    const t = 0.14 + (i / pairCount) * 0.74;
    const yStart = h * (1 - t);
    const taper = 1 - t * 0.55;

    for (const side of [-1, 1]) {
      const asym = rng.signed(0.02);
      const y0 = yStart + asym * h;
      const reachX =
        shape === 'broad-ovate'
          ? w * (0.5 + side * (0.42 - Math.abs(t - 0.42) * 0.34))
          : w * (0.5 + side * (0.37 - Math.abs(t - 0.45) * 0.28));
      const rise = shape === 'broad-ovate' ? h * (0.14 + (1 - t) * 0.05) : h * (0.24 + (1 - t) * 0.08);
      const yEnd = Math.max(h * 0.05, y0 - rise);

      const cx1 = w * 0.5 + side * w * (shape === 'broad-ovate' ? 0.16 : 0.08);
      const cy1 = y0 - rise * (shape === 'broad-ovate' ? 0.22 : 0.42);
      const cx2 = w * 0.5 + side * w * (shape === 'broad-ovate' ? 0.34 : 0.24);
      const cy2 = y0 - rise * (shape === 'broad-ovate' ? 0.62 : 0.78);

      const veinWidth = (shape === 'broad-ovate' ? 4.4 : 2.9) * taper;
      drawVein(w * 0.5, y0, cx1, cy1, cx2, cy2, reachX, yEnd, veinWidth, 0.54 * taper + 0.14);

      // Tertiary veinlets branching off secondary veins (especially visible on broad-ovate)
      const subCount = shape === 'broad-ovate' ? 3 : 2;
      for (let k = 1; k <= subCount; k++) {
        const st = k / (subCount + 1);
        const sx = (1 - st) * (w * 0.5) + st * reachX;
        const sy = (1 - st) * y0 + st * yEnd - rise * 0.08 * Math.sin(st * Math.PI);
        const ex = sx + side * rng.range(18, 46);
        const ey = sy - rng.range(16, 42);
        drawVein(
          sx,
          sy,
          (sx + ex) * 0.5,
          sy - 6,
          ex - side * 4,
          (sy + ey) * 0.5,
          ex,
          ey,
          veinWidth * 0.45,
          0.26
        );
      }
    }
  }

  // Fine cellular leaf micro-grain on bump & roughness
  for (let i = 0; i < 650; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const r = rng.range(1, 3.2);
    const bright = rng.chance(0.5);
    bCtx.fillStyle = bright ? 'rgba(155, 155, 155, 0.14)' : 'rgba(102, 102, 102, 0.14)';
    bCtx.fillRect(x, y, r, r);
  }

  const map = toTexture(albedoCanvas, THREE.SRGBColorSpace);
  const bumpMap = toTexture(bumpCanvas, THREE.NoColorSpace);
  const roughnessMap = toTexture(roughCanvas, THREE.NoColorSpace);

  return { map, bumpMap, roughnessMap };
  });
}

/**
 * Generates herbaceous stem texture with fine longitudinal botanical ridges.
 */
export function createStemTextures(): TextureTriplet {
  return getOrCreateCachedTriplet('stem', () => {
    const w = 256;
  const h = 512;
  const rng = new SeededRandom(7331);

  const [albedoCanvas, aCtx] = makeCanvas(w, h);
  const [bumpCanvas, bCtx] = makeCanvas(w, h);
  const [roughCanvas, rCtx] = makeCanvas(w, h);

  // Subtle base-to-top green gradient (deeper natural herbaceous green)
  const grad = aCtx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#3a4722');
  grad.addColorStop(0.16, '#324e20');
  grad.addColorStop(0.65, '#3a5d25');
  grad.addColorStop(1.0, '#486e2e');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#b8b8b8';
  rCtx.fillRect(0, 0, w, h);

  // Longitudinal stem ribs/fluting
  const ribCount = 24;
  for (let i = 0; i < ribCount; i++) {
    const x = (i / ribCount) * w;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(130, 165, 84, 0.14)' : 'rgba(28, 48, 18, 0.16)';
    aCtx.fillRect(x, 0, w / ribCount * 0.55, h);

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(195, 195, 195, 0.42)' : 'rgba(72, 72, 72, 0.42)';
    bCtx.fillRect(x, 0, w / ribCount * 0.5, h);
  }

  // Fine organic speckles / downy trichome hint
  for (let i = 0; i < 400; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    aCtx.fillStyle = rng.chance(0.5) ? 'rgba(175, 198, 130, 0.10)' : 'rgba(42, 58, 22, 0.12)';
    aCtx.fillRect(x, y, 2, rng.range(6, 22));
  }

  const map = toTexture(albedoCanvas, THREE.SRGBColorSpace, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping);
  const bumpMap = toTexture(bumpCanvas, THREE.NoColorSpace, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping);
  const roughnessMap = toTexture(roughCanvas, THREE.NoColorSpace, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping);

  return { map, bumpMap, roughnessMap };
  });
}

/**
 * Generates involucral bract (phyllary) texture: rich green keel, pale scarious margins,
 * and distinctive purplish-bronze acuminate tips characteristic of Asteraceae phyllaries.
 */
export function createBractTextures(flowerColor: FlowerColor): TextureTriplet {
  return getOrCreateCachedTriplet(`bract:${flowerColor}`, () => {
    const w = 256;
  const h = 256;

  const [albedoCanvas, aCtx] = makeCanvas(w, h);
  const [bumpCanvas, bCtx] = makeCanvas(w, h);
  const [roughCanvas, rCtx] = makeCanvas(w, h);

  const tipHex = flowerColor === 'purple' ? '#4a2d4c' : '#5e4c24';

  const grad = aCtx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#4c6d30');
  grad.addColorStop(0.55, '#3e6327');
  grad.addColorStop(0.84, '#475c28');
  grad.addColorStop(1.0, tipHex);
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, w, h);

  // Scarious (pale papery) side margins
  const marginGrad = aCtx.createLinearGradient(0, 0, w, 0);
  marginGrad.addColorStop(0.0, 'rgba(195, 202, 160, 0.55)');
  marginGrad.addColorStop(0.11, 'rgba(195, 202, 160, 0)');
  marginGrad.addColorStop(0.89, 'rgba(195, 202, 160, 0)');
  marginGrad.addColorStop(1.0, 'rgba(195, 202, 160, 0.55)');
  aCtx.fillStyle = marginGrad;
  aCtx.fillRect(0, 0, w, h);

  // Dorsal central keel
  const keelGrad = aCtx.createLinearGradient(w * 0.38, 0, w * 0.62, 0);
  keelGrad.addColorStop(0.0, 'rgba(140, 175, 86, 0)');
  keelGrad.addColorStop(0.5, 'rgba(140, 175, 86, 0.34)');
  keelGrad.addColorStop(1.0, 'rgba(140, 175, 86, 0)');
  aCtx.fillStyle = keelGrad;
  aCtx.fillRect(0, 0, w, h);

  // Bump map: central keel + subtle parallel striations
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, w, h);
  const bumpKeel = bCtx.createLinearGradient(w * 0.35, 0, w * 0.65, 0);
  bumpKeel.addColorStop(0.0, 'rgba(120,120,120,0)');
  bumpKeel.addColorStop(0.5, 'rgba(225,225,225,0.75)');
  bumpKeel.addColorStop(1.0, 'rgba(120,120,120,0)');
  bCtx.fillStyle = bumpKeel;
  bCtx.fillRect(0, 0, w, h);

  for (let i = 1; i < 16; i++) {
    const x = (i / 16) * w;
    bCtx.strokeStyle = i % 2 === 0 ? 'rgba(165,165,165,0.28)' : 'rgba(90,90,90,0.28)';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.moveTo(x, h);
    bCtx.lineTo(w * 0.5 + (x - w * 0.5) * 0.4, 0);
    bCtx.stroke();
  }

  rCtx.fillStyle = '#8e8e8e';
  rCtx.fillRect(0, 0, w, h);

  const map = toTexture(albedoCanvas, THREE.SRGBColorSpace);
  const bumpMap = toTexture(bumpCanvas, THREE.NoColorSpace);
  const roughnessMap = toTexture(roughCanvas, THREE.NoColorSpace);

  return { map, bumpMap, roughnessMap };
  });
}

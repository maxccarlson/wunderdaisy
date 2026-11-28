import * as THREE from 'three';
import { SeededRandom } from '../random';
import { clamp, lerp, mergeBufferGeometries } from './utils';

export interface ReceptacleParams {
  peduncleRadius: number;
  receptacleRadius: number;
  cupHeight: number;
  domeHeight: number;
  radialSegments?: number;
}

/**
 * Computes the height of the convex domed floral bed on top of the receptacle
 * for a given normalized radius `rNorm` in [0, 1].
 */
export function sampleReceptacleDomeY(
  rNorm: number,
  cupHeight: number,
  domeHeight: number
): number {
  const r = clamp(rNorm, 0, 1);
  // Smooth hemispherical-parabolic Asteraceae torus dome
  return cupHeight + domeHeight * Math.pow(1 - r * r, 0.72);
}

/**
 * Computes the outward unit surface normal on the receptacle dome at (rNorm, theta).
 */
export function sampleReceptacleDomeNormal(
  rNorm: number,
  theta: number,
  receptacleRadius: number,
  domeHeight: number
): THREE.Vector3 {
  const r = clamp(rNorm, 0.001, 0.995);
  // dY/dr = domeHeight * 0.72 * (1 - r^2)^(-0.28) * (-2r) / receptacleRadius
  const slope =
    (-1.44 * domeHeight * r * Math.pow(Math.max(0.04, 1 - r * r), -0.28)) /
    Math.max(0.01, receptacleRadius);
  // Normal in cylindrical coordinates is proportional to (-slope * rHat + yHat)
  const nr = -slope;
  const ny = 1;
  return new THREE.Vector3(nr * Math.cos(theta), ny, nr * Math.sin(theta)).normalize();
}

/**
 * Builds the fleshy common receptacle (torus) supporting both the involucral
 * bracts underneath and the ray & disk florets on top.
 */
export function createReceptacleGeometry(params: ReceptacleParams): THREE.BufferGeometry {
  const {
    peduncleRadius,
    receptacleRadius,
    cupHeight,
    domeHeight,
    radialSegments = 28,
  } = params;

  // Profile rings from peduncle junction (y = -peduncleSwell) up around the cup and across the top dome
  const profile: Array<{ r: number; y: number; color: THREE.Color }> = [];
  const baseColor = new THREE.Color('#5c7c39');
  const cupColor = new THREE.Color('#4f6f2e');
  const rimColor = new THREE.Color('#6a7c38');
  const domeColor = new THREE.Color('#8c7a36');

  // Slight sub-capitular peduncle swelling
  const cupSteps = 8;
  for (let i = 0; i <= cupSteps; i++) {
    const t = i / cupSteps;
    const ease = Math.pow(t, 0.68);
    const r = lerp(peduncleRadius * 0.96, receptacleRadius * 1.03, ease);
    const y = lerp(-cupHeight * 0.25, cupHeight, Math.pow(t, 1.08));
    const col = baseColor.clone().lerp(cupColor, Math.min(1, t * 1.3));
    if (t > 0.75) {
      col.lerp(rimColor, (t - 0.75) / 0.25);
    }
    profile.push({ r, y, color: col });
  }

  // Upper convex receptacle bed (torus) closing neatly to center apex
  const domeSteps = 7;
  for (let i = 1; i <= domeSteps; i++) {
    const u = i / domeSteps; // 0 = rim, 1 = apex
    const rNorm = 1 - u;
    const r = receptacleRadius * rNorm * 0.99;
    const y = sampleReceptacleDomeY(rNorm, cupHeight, domeHeight);
    const col = rimColor.clone().lerp(domeColor, Math.pow(u, 0.55));
    profile.push({ r, y, color: col });
  }

  const rings = profile.length;
  const cols = radialSegments + 1;
  const positions = new Float32Array(rings * cols * 3);
  const uvs = new Float32Array(rings * cols * 2);
  const colors = new Float32Array(rings * cols * 3);
  const indices: number[] = [];

  for (let j = 0; j < rings; j++) {
    const p = profile[j];
    const v = j / (rings - 1);
    for (let i = 0; i <= radialSegments; i++) {
      const u = i / radialSegments;
      const theta = u * Math.PI * 2;
      const idx = j * cols + i;

      // Subtle organic fluting along lower receptacle cup
      const flute = j < cupSteps ? 1 + Math.sin(theta * 10) * 0.018 * (1 - j / cupSteps) : 1;
      const rr = p.r * flute;

      positions[idx * 3] = Math.cos(theta) * rr;
      positions[idx * 3 + 1] = p.y;
      positions[idx * 3 + 2] = Math.sin(theta) * rr;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      colors[idx * 3] = p.color.r;
      colors[idx * 3 + 1] = p.color.g;
      colors[idx * 3 + 2] = p.color.b;
    }
  }

  for (let j = 0; j < rings - 1; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;
      // Outward-facing winding in right-handed XZ (cos theta, sin theta)
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export interface SingleBractParams {
  length: number;
  width: number;
  cupRadius: number;
  cupHeight: number;
  /** Outward tip flare angle in radians (negative curves inward for closed buds). */
  tipFlare: number;
  /** Elevation base offset along the receptacle cup. */
  baseY: number;
  /** Base radial distance from center axis. */
  baseRadius: number;
  /** Slight dorsal keel protrusion for crisp botanical ribbing. */
  keelDepth: number;
  /** Subtle organic twist in radians. */
  twist: number;
  /** Color brightness modulation around 1.0. */
  shade: number;
}

/**
 * Generates a single sculpted, boat-shaped, keeled Asteraceae involucral bract (phyllary)
 * positioned in local coordinates facing outward along +Z.
 */
export function createSingleBractGeometry(params: SingleBractParams): THREE.BufferGeometry {
  const {
    length,
    width,
    cupRadius,
    cupHeight,
    tipFlare,
    baseY,
    baseRadius,
    keelDepth,
    twist,
    shade,
  } = params;

  const segL = 9;
  const segW = 4;
  const cols = segW + 1;
  const rows = segL + 1;

  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const colors = new Float32Array(rows * cols * 3);
  const indices: number[] = [];

  for (let row = 0; row <= segL; row++) {
    const v = row / segL; // 0 = base, 1 = acuminate tip

    // Lanceolate-acuminate bract width profile: clasps smoothly at base, narrows gracefully to crisp point
    const widthProfile =
      v < 0.25
        ? lerp(0.74, 1.0, Math.sin((v / 0.25) * Math.PI * 0.5))
        : Math.pow(Math.max(0.001, 1 - (v - 0.25) / 0.75), 1.18);
    const halfW = width * 0.5 * widthProfile;

    // Hug the rounded receptacle cup along the lower portion, then flare/curve toward the tip
    const hugT = Math.min(1, v * 1.45);
    const radialCurve =
      baseRadius +
      (cupRadius - baseRadius) * Math.sin(hugT * Math.PI * 0.5) +
      Math.pow(Math.max(0, v - 0.35) / 0.65, 1.65) * Math.sin(tipFlare) * length * 0.72;

    const yCurve =
      baseY +
      v * Math.max(cupHeight * 1.05, length * 0.88) +
      Math.pow(Math.max(0, v - 0.45) / 0.55, 1.8) * (Math.cos(tipFlare) - 1) * length * 0.42;

    // Concave cupping across width (tighter at base, flatter at tip)
    const cupAmp = width * 0.16 * (1 - v * 0.65);

    for (let col = 0; col <= segW; col++) {
      const u = col / segW;
      const s = u * 2 - 1; // -1 .. +1 across width
      const idx = row * cols + col;

      // Cross-sectional cupping + subtle dorsal mid-keel ridge
      const keel = Math.exp(-s * s * 6.5) * keelDepth * (1 - v * 0.55);
      const localX = s * halfW;
      const localZOffset = -s * s * cupAmp + keel;

      // Apply subtle organic twist toward the tip
      const tw = twist * v * v;
      const cosT = Math.cos(tw);
      const sinT = Math.sin(tw);
      const rx = localX * cosT - localZOffset * sinT;
      const rz = localX * sinT + localZOffset * cosT;

      positions[idx * 3] = rx;
      positions[idx * 3 + 1] = yCurve;
      positions[idx * 3 + 2] = radialCurve + rz;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // Subtle occlusion near base & bright edge definition
      const ao = lerp(0.76, 1.04, Math.pow(v, 0.6)) * shade;
      colors[idx * 3] = ao;
      colors[idx * 3 + 1] = ao;
      colors[idx * 3 + 2] = ao;
    }
  }

  for (let row = 0; row < segL; row++) {
    for (let col = 0; col < segW; col++) {
      const a = row * cols + col;
      const b = a + 1;
      const c = (row + 1) * cols + col;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export interface InvolucreParams {
  peduncleRadius: number;
  receptacleRadius: number;
  cupHeight: number;
  /** 1.0 = fully open mature flower head; 0.0..0.45 = closed/opening bud. */
  opening?: number;
  /** Base number of phyllaries in the main inner whorl. */
  innerCount: number;
  rng: SeededRandom;
}

export interface InvolucreResult {
  geometry: THREE.BufferGeometry;
  bractCount: number;
}

/**
 * Generates a multi-seriate (3 overlapping shingled whorls) Asteraceae involucre
 * cupping the receptacle cleanly from the swollen peduncle base to the ray-floret rim.
 */
export function createInvolucreGeometry(params: InvolucreParams): InvolucreResult {
  const {
    peduncleRadius,
    receptacleRadius,
    cupHeight,
    opening = 1.0,
    innerCount,
    rng,
  } = params;

  const bracts: THREE.BufferGeometry[] = [];
  const rotY = new THREE.Matrix4();

  // Three imbricate whorls: inner (snug around ray bases without poking through from top), middle, outer
  const whorls = [
    {
      count: innerCount,
      angleOffset: 0,
      lengthScale: lerp(1.52, 1.06, opening),
      widthFactor: 1.32,
      baseY: cupHeight * 0.18,
      baseRadius: lerp(peduncleRadius * 1.15, receptacleRadius * 0.72, 0.55),
      cupRadius: receptacleRadius * (opening < 0.5 ? 0.94 : 1.035),
      tipFlare: lerp(-0.54, 0.36, opening),
      shade: 1.02,
    },
    {
      count: Math.max(8, Math.round(innerCount * 0.88)),
      angleOffset: Math.PI / innerCount,
      lengthScale: lerp(1.28, 0.94, opening),
      widthFactor: 1.44,
      baseY: cupHeight * 0.02,
      baseRadius: lerp(peduncleRadius * 1.08, receptacleRadius * 0.55, 0.45),
      cupRadius: receptacleRadius * (opening < 0.5 ? 1.03 : 1.095),
      tipFlare: lerp(-0.22, 0.58, opening),
      shade: 0.95,
    },
    {
      count: Math.max(6, Math.round(innerCount * 0.68)),
      angleOffset: (Math.PI / innerCount) * 0.5,
      lengthScale: lerp(0.92, 0.76, opening),
      widthFactor: 1.36,
      baseY: -cupHeight * 0.12,
      baseRadius: peduncleRadius * 1.06,
      cupRadius: receptacleRadius * (opening < 0.5 ? 1.08 : 1.13),
      tipFlare: lerp(0.16, 0.92, opening),
      shade: 0.88,
    },
  ];

  let totalBracts = 0;

  for (let wIdx = 0; wIdx < whorls.length; wIdx++) {
    const w = whorls[wIdx];
    const circumference = 2 * Math.PI * w.cupRadius;
    const baseWidth = (circumference / w.count) * w.widthFactor;

    for (let i = 0; i < w.count; i++) {
      const theta = w.angleOffset + (i / w.count) * Math.PI * 2 + rng.signed(0.045);
      const length = cupHeight * w.lengthScale * rng.range(0.92, 1.08);
      const width = baseWidth * rng.range(0.92, 1.08);

      const bract = createSingleBractGeometry({
        length,
        width,
        cupRadius: w.cupRadius * rng.range(0.985, 1.02),
        cupHeight,
        tipFlare: w.tipFlare + rng.signed(0.11),
        baseY: w.baseY + rng.signed(cupHeight * 0.03),
        baseRadius: w.baseRadius,
        keelDepth: receptacleRadius * 0.075,
        twist: rng.signed(0.12),
        shade: w.shade * rng.range(0.94, 1.06),
      });

      rotY.makeRotationY(theta);
      bract.applyMatrix4(rotY);
      bracts.push(bract);
      totalBracts++;
    }
  }

  const merged = mergeBufferGeometries(bracts);
  for (const b of bracts) {
    b.dispose();
  }

  return {
    geometry: merged,
    bractCount: totalBracts,
  };
}

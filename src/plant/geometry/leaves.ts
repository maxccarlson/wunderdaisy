import * as THREE from 'three';
import { LeafShape } from '../phenotype';
import { clamp, lerp, smoothstep } from './utils';

export interface LeafGeometryParams {
  shape: LeafShape;
  length: number;
  /** Width multiplier around the trait's natural aspect ratio. */
  widthScale?: number;
  /** Fraction of total length occupied by the grooved petiole (0.04..0.24). */
  petioleFraction?: number;
  /** Outward downward arching curvature (positive droops gracefully). */
  archAmount: number;
  /** Upward lift at base before arching outward. */
  liftAngle: number;
  /** Natural roll/twist along blade length in radians. */
  twistRad: number;
  /** Subtle left/right curvature asymmetry. */
  lateralBend: number;
  /** Margin undulation / wave amplitude. */
  marginWave: number;
  /** Subtle per-leaf brightness/tint modulation. */
  shade: number;
}

/**
 * Generates a sculpted 3D botanical leaf with grooved petiole, V-channeled midrib,
 * convex interveinal lamina curvature, natural arching, and trait-specific silhouette:
 * - `broad-ovate`: wide, lush ovate blade with gentle crenate-serrate margins.
 * - `narrow-lance`: elongated, slender lanceolate blade with smooth acute taper.
 *
 * Built in local space starting at the node attachment `(0, 0, 0)` and extending along `+Z`,
 * with adaxial (upper) surface facing `+Y`.
 */
export function createLeafGeometry(params: LeafGeometryParams): THREE.BufferGeometry {
  const {
    shape,
    length,
    widthScale = 1.0,
    petioleFraction = shape === 'broad-ovate' ? 0.20 : 0.10,
    archAmount,
    liftAngle,
    twistRad,
    lateralBend,
    marginWave,
    shade,
  } = params;

  const isBroad = shape === 'broad-ovate';

  // Trait-defining width-to-length ratio (strong unmistakable botanical contrast!)
  const maxWidth = length * (isBroad ? 0.64 : 0.19) * widthScale;

  const segL = isBroad ? 18 : 20;
  const segW = isBroad ? 10 : 8;
  const cols = segW + 1;
  const rows = segL + 1;

  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const colors = new Float32Array(rows * cols * 3);
  const indices: number[] = [];

  const petioleW = length * (isBroad ? 0.036 : 0.028);

  for (let row = 0; row <= segL; row++) {
    const v = row / segL; // 0 = stem node attachment, 1 = leaf apex

    // --- Width silhouette ---
    let halfW: number;
    let bladeT = 0;

    if (v <= petioleFraction) {
      const pt = v / Math.max(0.001, petioleFraction);
      // Slight clasping swelling right at the stem node, slim grooved petiole, then gentle flare into lamina
      const baseClasp = Math.exp(-pt * 6.0) * 0.45;
      const laminaTransition = smoothstep(0.68, 1.0, pt);
      halfW = lerp(petioleW * (1 + baseClasp), maxWidth * (isBroad ? 0.24 : 0.22), laminaTransition);
    } else {
      bladeT = (v - petioleFraction) / (1 - petioleFraction);
      let profile: number;

      if (isBroad) {
        // Lush broad-ovate silhouette: full rounded lower-mid belly peaking near bladeT=0.38,
        // tapering smoothly to an ovate-acuminate tip
        if (bladeT < 0.38) {
          const t = bladeT / 0.38;
          profile = lerp(0.24, 1.0, Math.pow(Math.sin(t * Math.PI * 0.5), 0.72));
        } else {
          const t = (bladeT - 0.38) / 0.62;
          profile = Math.pow(Math.max(0.001, Math.cos(t * Math.PI * 0.5)), 0.86);
        }

        // Authentic subtle crenate / softly scalloped margins along mid-blade!
        const crenateMask = Math.sin(clamp(bladeT, 0, 1) * Math.PI) * smoothstep(0.06, 0.22, bladeT);
        const crenation = 1 + Math.sin(bladeT * Math.PI * 15.0) * 0.048 * crenateMask;
        profile *= crenation;
      } else {
        // Sleek narrow-lanceolate silhouette: slender wedge base -> peak near bladeT=0.30 -> long acute taper
        if (bladeT < 0.30) {
          const t = bladeT / 0.30;
          profile = lerp(0.22, 1.0, Math.pow(Math.sin(t * Math.PI * 0.5), 0.85));
        } else {
          const t = (bladeT - 0.30) / 0.70;
          profile = Math.pow(Math.max(0.001, 1 - t), 1.18);
        }
      }

      halfW = maxWidth * 0.5 * profile;
    }

    // --- Longitudinal spine arch (lift upward from node, then arch gracefully outward & downward) ---
    const pitchStart = liftAngle;
    const archCurve = -Math.pow(v, isBroad ? 1.85 : 1.72) * archAmount;
    const spineZ = v * length * Math.cos(pitchStart * 0.55);
    const spineY =
      Math.sin(pitchStart) * v * length * (1 - v * 0.38) +
      archCurve * length * 0.52;
    const spineX = Math.sin(v * Math.PI * 0.9) * lateralBend * length;

    // Approximate spine tangent pitch for cross-section orientation
    const dv = 0.02;
    const vNext = Math.min(1, v + dv);
    const zNext = vNext * length * Math.cos(pitchStart * 0.55);
    const yNext =
      Math.sin(pitchStart) * vNext * length * (1 - vNext * 0.38) -
      Math.pow(vNext, isBroad ? 1.85 : 1.72) * archAmount * length * 0.52;
    const slopeAngle = Math.atan2(yNext - spineY, Math.max(1e-4, zNext - spineZ));

    const tw = twistRad * Math.pow(v, 1.3);
    const cosT = Math.cos(tw);
    const sinT = Math.sin(tw);
    const cosS = Math.cos(slopeAngle);
    const sinS = Math.sin(slopeAngle);

    // Midrib V-channel fold (stronger at petiole/lower lamina, opens softly toward tip)
    const petioleBlend = 1 - smoothstep(petioleFraction * 0.6, petioleFraction * 1.45, v);
    const vFoldDepth =
      (isBroad ? 0.145 : 0.24) *
      maxWidth *
      lerp(1.0, 0.25, Math.pow(bladeT, 1.1));

    for (let col = 0; col <= segW; col++) {
      const u = col / segW;
      const s = u * 2 - 1; // -1 .. +1 across width
      const absS = Math.abs(s);
      const idx = row * cols + col;

      // Cross-sectional profile:
      // 1) Grooved U-channel along the petiole
      const petioleU = petioleBlend * petioleW * 0.72 * (s * s - 0.5);
      // 2) Crisp midrib V-trough transitioning into softly arched lamina wings (pillow/camber)
      const laminaV = (1 - petioleBlend) * vFoldDepth * (Math.pow(absS, 0.78) - 0.38 * absS * absS);
      // 3) Subtle natural margin ruffle/undulation on outer edge
      const ruffle =
        (1 - petioleBlend) *
        marginWave *
        maxWidth *
        Math.pow(absS, 1.6) *
        Math.sin(bladeT * Math.PI * (isBroad ? 5.5 : 3.5) + (s > 0 ? 0.6 : -0.6)) *
        Math.sin(bladeT * Math.PI);

      // Prominent subtle keel thickness down underside of midrib (tiny ridge down s=0)
      const midribDip = -Math.exp(-s * s * 22.0) * maxWidth * (isBroad ? 0.022 : 0.036) * (1 - v * 0.75);

      const localX = s * halfW;
      const localUp = petioleU + laminaV + ruffle + midribDip;

      // Twist around blade axis
      const tx = localX * cosT - localUp * sinT;
      const tup = localX * sinT + localUp * cosT;

      // Project cross-section normal to local spine slope
      positions[idx * 3] = spineX + tx;
      positions[idx * 3 + 1] = spineY + tup * cosS;
      positions[idx * 3 + 2] = spineZ - tup * sinS;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // Subtle botanical vertex coloring: warm lighter petiole/midrib, rich deeper lamina, fresh tip
      const baseAO = lerp(0.82, 1.0, smoothstep(0.0, 0.24, v));
      const midribHighlight = Math.exp(-s * s * 14.0) * 0.08 * (1 - v * 0.6);
      const tipFresh = smoothstep(0.68, 1.0, v) * 0.05;
      const cR = clamp((baseAO + midribHighlight * 1.15 + tipFresh) * shade, 0.5, 1.25);
      const cG = clamp((baseAO + midribHighlight * 1.25 + tipFresh * 1.1) * shade, 0.5, 1.25);
      const cB = clamp((baseAO + midribHighlight * 0.65) * shade, 0.5, 1.25);

      colors[idx * 3] = cR;
      colors[idx * 3 + 1] = cG;
      colors[idx * 3 + 2] = cB;
    }
  }

  for (let row = 0; row < segL; row++) {
    for (let col = 0; col < segW; col++) {
      const a = row * cols + col;
      const b = a + 1;
      const c = (row + 1) * cols + col;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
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

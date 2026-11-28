import * as THREE from 'three';
import { RayFloretShape } from '../phenotype';
import { SeededRandom } from '../random';
import { lerp, mergeBufferGeometries, smoothstep } from './utils';

export interface SingleRayFloretParams {
  shape: RayFloretShape;
  length: number;
  maxWidth: number;
  attachRadius: number;
  attachY: number;
  /** Initial launch elevation pitch in radians. */
  pitchRad: number;
  /** Gentle downward droop/recurvature over blade length. */
  droopAmount: number;
  /** Subtle natural roll/twist around radial axis. */
  twistRad: number;
  /** Slight lateral bend left/right for organic liveliness. */
  lateralWave: number;
  /** Subtle per-floret brightness tint (around 1.0). */
  shade: number;
  /** 1.0 = fully open bloom; 0.15..0.5 = half-opening bud. */
  opening?: number;
}

/**
 * Generates one anatomically detailed Asteraceae ray floret:
 * a narrow basal corolla tube tucked into the receptacle rim transitioning smoothly
 * into a sculpted, subtly veined, slightly cupped ligule with characteristic
 * miniature apical teeth/crenations.
 *
 * Oriented radially along +Z with +Y upward.
 */
export function createSingleRayFloretGeometry(params: SingleRayFloretParams): THREE.BufferGeometry {
  const {
    shape,
    length,
    maxWidth,
    attachRadius,
    attachY,
    pitchRad,
    droopAmount,
    twistRad,
    lateralWave,
    shade,
    opening = 1.0,
  } = params;

  const isBroad = shape === 'broad-rounded';
  const segL = 16;
  const segW = 8;
  const cols = segW + 1;
  const rows = segL + 1;

  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const colors = new Float32Array(rows * cols * 3);
  const indices: number[] = [];

  for (let row = 0; row <= segL; row++) {
    const v = row / segL; // 0 = basal corolla tube, 1 = ligule apex

    // --- Width silhouette profile ---
    let widthNorm: number;
    if (isBroad) {
      // Truly broad, lush obovate/rounded ligule: expands smoothly from narrow throat,
      // holds generous rounded fullness through v=0.78, then finishes in a soft broad rounded apex
      if (v < 0.10) {
        widthNorm = lerp(0.24, 0.48, v / 0.10);
      } else if (v < 0.58) {
        const t = (v - 0.10) / 0.48;
        widthNorm = lerp(0.48, 1.0, Math.sin(t * Math.PI * 0.5));
      } else if (v < 0.78) {
        const t = (v - 0.58) / 0.20;
        widthNorm = lerp(1.0, 0.94, t * t);
      } else {
        const t = (v - 0.78) / 0.22;
        widthNorm = 0.94 * Math.sqrt(Math.max(0.002, 1 - Math.pow(t, 2.15)));
      }
    } else {
      // Narrow, elongated radiant linear-lanceolate ligule: sleek, clean, tapered point
      if (v < 0.10) {
        widthNorm = lerp(0.28, 0.62, v / 0.10);
      } else if (v < 0.40) {
        const t = (v - 0.10) / 0.30;
        widthNorm = lerp(0.62, 1.0, Math.sin(t * Math.PI * 0.5));
      } else {
        const t = (v - 0.40) / 0.60;
        widthNorm = Math.pow(Math.max(0.002, 1 - t), 0.88);
      }
    }

    const halfW = maxWidth * 0.5 * widthNorm;

    // --- Longitudinal centerline curve (natural upward rise -> graceful outward arch -> soft recurved tip) ---
    // For buds (`opening < 1`), rays stand tightly upright and curve gracefully inward into a furled bud cone!
    const effPitch = lerp(1.42, pitchRad, opening);
    const effDroop = lerp(-0.42, droopAmount, opening);

    // Distance along radial axis & elevation
    const reach = v * length;
    const archUp = Math.sin(v * Math.PI * 0.85) * length * (isBroad ? 0.065 : 0.09) * opening;
    const recurve = -Math.pow(v, 2.15) * effDroop * length;
    const zBase = attachRadius + Math.cos(effPitch) * reach;
    const yBase = attachY + Math.sin(effPitch) * reach + archUp + recurve;

    // Subtle lateral S-wave (makes narrow elongated rays look extra graceful and organic)
    const xCenterWave = Math.sin(v * Math.PI * 1.15) * lateralWave * length;

    // Cross-sectional cupping: gentle trough at basal throat, soft camber across blade
    const tubeFactor = 1 - smoothstep(0.02, 0.18, v);
    const bladeCup = (isBroad ? 0.10 : 0.18) * maxWidth * (1 - v * 0.75);
    const tipReflexEdge = isBroad
      ? -0.045 * maxWidth * smoothstep(0.68, 1.0, v)
      : 0.022 * maxWidth * smoothstep(0.55, 1.0, v);

    // Subtle per-row twist
    const tw = twistRad * Math.pow(v, 1.2);
    const cosT = Math.cos(tw);
    const sinT = Math.sin(tw);

    for (let col = 0; col <= segW; col++) {
      const u = col / segW;
      const s = u * 2 - 1; // -1 .. +1 across width
      const idx = row * cols + col;

      // Subtle Asteraceae apical crenations on the very tip rows (soft rounded notches on broad rays!)
      let tipStretch = 0;
      if (v > 0.86 && Math.abs(s) < 0.88) {
        const tipFade = smoothstep(0.86, 1.0, v);
        if (isBroad) {
          // Very gentle 3-scallop rounded apical margin (stays wide & rounded, never pointed!)
          const scallops = Math.cos(s * Math.PI * 2.5) * 0.5 + 0.5;
          tipStretch = 0.011 * length * tipFade * scallops * (1 - s * s * 0.35);
        } else {
          // Crisp delicate tapered apex
          tipStretch = 0.022 * length * tipFade * (1 - s * s);
        }
      }

      // 2-3 fine longitudinal ligule flutes/ribs catching specular studio light
      const veinRib =
        Math.cos(s * Math.PI * 3.0) *
        maxWidth *
        (isBroad ? 0.013 : 0.020) *
        Math.sin(v * Math.PI) *
        (1 - s * s * 0.65);

      // Basal tube curls smoothly upward at edges to form a clean corolla throat
      const tubeCurlY = tubeFactor * maxWidth * 0.19 * (s * s);
      const localX = s * halfW;
      const localY = s * s * (bladeCup + tipReflexEdge) + tubeCurlY + veinRib;

      // Apply twist around radial axis
      const rx = localX * cosT - localY * sinT + xCenterWave;
      const ry = localX * sinT + localY * cosT;

      positions[idx * 3] = rx;
      positions[idx * 3 + 1] = yBase + ry;
      positions[idx * 3 + 2] = zBase + tipStretch;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // Subtle ambient occlusion inside basal throat + clean luminous blade
      const baseAO = lerp(0.84, 1.0, smoothstep(0.0, 0.20, v));
      const edgeHighlight = 1 + s * s * 0.02;
      const c = baseAO * edgeHighlight * shade;

      colors[idx * 3] = c;
      colors[idx * 3 + 1] = c;
      colors[idx * 3 + 2] = c;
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

export interface RayRingParams {
  shape: RayFloretShape;
  receptacleRadius: number;
  cupHeight: number;
  rayLength: number;
  count: number;
  /** 1.0 = mature bloom; <0.6 = emerging bud petals. */
  opening?: number;
  rng: SeededRandom;
}

export interface RayRingResult {
  geometry: THREE.BufferGeometry;
  rayCount: number;
}

/**
 * Generates the complete ray-floret perimeter of an Asteraceae capitulum.
 * Uses subtle alternating elevation staggering so broad overlapping rays never
 * clip or z-fight, plus realistic per-floret variation in length, droop, and twist.
 */
export function createRayFloretRingGeometry(params: RayRingParams): RayRingResult {
  const {
    shape,
    receptacleRadius,
    cupHeight,
    rayLength,
    count,
    opening = 1.0,
    rng,
  } = params;

  const isBroad = shape === 'broad-rounded';
  const ringGeoms: THREE.BufferGeometry[] = [];
  const rotY = new THREE.Matrix4();

  // Compute botanically proportioned ray width relative to head circumference & shape trait
  const attachRadius = receptacleRadius * 0.91;
  const attachY = cupHeight + receptacleRadius * 0.04;
  const ringCircumference = 2 * Math.PI * (attachRadius + rayLength * 0.48);

  // Broad-rounded rays overlap gently (~30%) for lush full corolla;
  // narrow-elongated rays stay slender (~54% angular fill) for a crisp, radiant starburst!
  const baseWidth = isBroad
    ? Math.min(rayLength * 0.48, (ringCircumference / count) * 1.32)
    : Math.min(rayLength * 0.185, (ringCircumference / count) * 0.60);

  const phaseOffset = rng.range(0, Math.PI * 2);

  for (let i = 0; i < count; i++) {
    const theta = phaseOffset + (i / count) * Math.PI * 2 + rng.signed(0.030);
    // Alternate slight elevation/radius staggering between even & odd rays (natural 2-ranked imbrication)
    const tier = i % 2 === 0 ? 1 : -1;
    const tierPitch = tier * (isBroad ? 0.052 : 0.042);
    const tierYOffset = tier * receptacleRadius * 0.024;
    const tierRadOffset = tier * receptacleRadius * 0.022;

    const lengthVar = rayLength * rng.range(0.94, 1.06);
    const widthVar = baseWidth * rng.range(0.94, 1.06);
    const basePitch = isBroad ? 0.16 : 0.22;
    const baseDroop = isBroad ? 0.20 : 0.25;

    const ray = createSingleRayFloretGeometry({
      shape,
      length: lengthVar,
      maxWidth: widthVar,
      attachRadius: attachRadius + tierRadOffset,
      attachY: attachY + tierYOffset,
      pitchRad: basePitch + tierPitch + rng.signed(0.045),
      droopAmount: baseDroop + rng.signed(0.065),
      twistRad: rng.signed(isBroad ? 0.09 : 0.14),
      lateralWave: rng.signed(isBroad ? 0.018 : 0.038),
      shade: rng.range(0.95, 1.05),
      opening,
    });

    rotY.makeRotationY(theta);
    ray.applyMatrix4(rotY);
    ringGeoms.push(ray);
  }

  const merged = mergeBufferGeometries(ringGeoms);
  for (const g of ringGeoms) {
    g.dispose();
  }

  return {
    geometry: merged,
    rayCount: count,
  };
}

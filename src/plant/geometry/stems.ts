import * as THREE from 'three';
import { FlowerHeadSize, PlantForm } from '../phenotype';
import { SeededRandom } from '../random';
import {
  clamp,
  computeParallelTransportFrames,
  GOLDEN_ANGLE,
  lerp,
  mergeBufferGeometries,
} from './utils';

export interface StemNodeAttachment {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  radialDir: THREE.Vector3;
  stemRadius: number;
  /** Relative height along the stem (0 = crown/base, 1 = apex). */
  heightFraction: number;
  /** Suggested leaf scale factor based on node position and branch order. */
  leafScale: number;
  /** Whether this node sits in the basal rosette cluster. */
  isBasal: boolean;
}

export interface CapitulumMount {
  position: THREE.Vector3;
  /** Upward normal direction of the flower head (aligned with peduncle + natural phototropic tilt). */
  upDirection: THREE.Vector3;
  peduncleRadius: number;
  /** Relative scale multiplier (central primary head slightly larger than lateral secondary heads). */
  sizeMultiplier: number;
  /** `mature` = full blooming capitulum; `bud` = closed/opening secondary flower bud. */
  stage: 'mature' | 'bud';
  /** For buds, how far open the involucre and emerging ray tips are (0.12..0.48). */
  budOpening: number;
}

export interface PlantArchitecture {
  stemGeometry: THREE.BufferGeometry;
  leafNodes: StemNodeAttachment[];
  capitulumMounts: CapitulumMount[];
  stemCount: number;
}

interface StemSegmentSpec {
  curve: THREE.CatmullRomCurve3;
  baseRadius: number;
  tipRadius: number;
  segments: number;
  radialSegments: number;
  /** Normalized positions [0..1] where leaf nodes create gentle organic nodal swelling. */
  nodeTs: number[];
  /** Whether the tip swells subtly right beneath a capitulum. */
  hasCapitulumApex: boolean;
  /** Relative darkness near ground crown (0 = at crown, 1 = upper branch). */
  baseShade: number;
}

/**
 * Skins a curved botanical stem using twist-free parallel transport frames,
 * subtle 6-ribbed herbaceous fluting, gentle nodal swellings, and tapered tip.
 */
function buildTaperedStemGeometry(spec: StemSegmentSpec): THREE.BufferGeometry {
  const {
    curve,
    baseRadius,
    tipRadius,
    segments,
    radialSegments,
    nodeTs,
    hasCapitulumApex,
    baseShade,
  } = spec;

  const sampledPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    sampledPoints.push(curve.getPoint(i / segments));
  }
  const frames = computeParallelTransportFrames(sampledPoints);

  const cols = radialSegments + 1;
  const rows = segments + 1;

  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const colors = new Float32Array(rows * cols * 3);
  const indices: number[] = [];

  const tmpPos = new THREE.Vector3();

  for (let row = 0; row <= segments; row++) {
    const v = row / segments;
    const frame = frames[row];

    // Smooth herbaceous stem taper
    let radius = lerp(baseRadius, tipRadius, Math.pow(v, 0.85));

    // Slight flaring right at ground crown
    if (baseShade < 0.15 && v < 0.12) {
      radius *= 1 + Math.pow(1 - v / 0.12, 2.0) * 0.34;
    }

    // Gentle nodal swelling where leaves/branches attach
    for (const nt of nodeTs) {
      const d = (v - nt) / 0.045;
      if (Math.abs(d) < 2.2) {
        radius *= 1 + Math.exp(-d * d) * 0.11;
      }
    }

    // Subtle sub-capitular peduncle thickening right under the involucre
    if (hasCapitulumApex && v > 0.88) {
      const t = (v - 0.88) / 0.12;
      radius *= 1 + Math.pow(t, 1.8) * 0.24;
    }

    // Subtle basal shadow/woodiness gradient
    const shade = lerp(lerp(0.76, 0.94, baseShade), 1.03, Math.pow(v, 0.65));

    for (let col = 0; col <= radialSegments; col++) {
      const u = col / radialSegments;
      const theta = u * Math.PI * 2;
      const idx = row * cols + col;

      // Subtle 6-ribbed herbaceous Asteraceae stem fluting
      const rib = 1 + Math.cos(theta * 6) * 0.032;
      const r = radius * rib;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      tmpPos
        .copy(frame.position)
        .addScaledVector(frame.normal, cosT * r)
        .addScaledVector(frame.binormal, sinT * r);

      positions[idx * 3] = tmpPos.x;
      positions[idx * 3 + 1] = tmpPos.y;
      positions[idx * 3 + 2] = tmpPos.z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // Slightly warmer olive-brown tint right at the crown base
      const crownWarmth = baseShade < 0.15 ? Math.max(0, 1 - v * 5.0) * 0.08 : 0;
      colors[idx * 3] = shade + crownWarmth;
      colors[idx * 3 + 1] = shade;
      colors[idx * 3 + 2] = shade - crownWarmth * 0.6;
    }
  }

  for (let row = 0; row < segments; row++) {
    for (let col = 0; col < radialSegments; col++) {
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

/**
 * Builds the herbaceous basal root-crown collar resting cleanly at y = 0
 * so all primary stems and basal rosette petioles radiate from a believable botanical crown.
 */
function buildRootCrownGeometry(crownRadius: number, crownHeight: number): THREE.BufferGeometry {
  const segR = 16;
  const segH = 6;
  const cols = segR + 1;
  const rows = segH + 1;

  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const colors = new Float32Array(rows * cols * 3);
  const indices: number[] = [];

  for (let row = 0; row <= segH; row++) {
    const v = row / segH;
    const rProfile =
      v < 0.25
        ? lerp(crownRadius * 0.92, crownRadius, v / 0.25)
        : lerp(crownRadius, crownRadius * 0.28, Math.pow((v - 0.25) / 0.75, 0.85));
    const y = v * crownHeight;
    const shade = lerp(0.58, 0.84, v);

    for (let col = 0; col <= segR; col++) {
      const u = col / segR;
      const theta = u * Math.PI * 2;
      const idx = row * cols + col;
      const lump = 1 + Math.sin(theta * 5) * 0.08 + Math.cos(theta * 3 + 0.7) * 0.06;
      const r = rProfile * lump;

      positions[idx * 3] = Math.cos(theta) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(theta) * r;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      colors[idx * 3] = shade * 1.05;
      colors[idx * 3 + 1] = shade * 0.96;
      colors[idx * 3 + 2] = shade * 0.82;
    }
  }

  for (let row = 0; row < segH; row++) {
    for (let col = 0; col < segR; col++) {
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

export interface PlantArchitectureParams {
  plantForm: PlantForm;
  flowerHeadSize: FlowerHeadSize;
  rng: SeededRandom;
}

/**
 * Generates the complete branching stem skeleton, cauline & basal leaf attachment sites,
 * and terminal/lateral capitulum + bud mount frames for either growth habit:
 * - `tall-upright`: stately architectural upright stems with corymbose upper branching
 * - `compact-bushy`: low mounding cushion with dense basal branching and wide spread
 */
export function buildPlantArchitecture(params: PlantArchitectureParams): PlantArchitecture {
  const { plantForm, flowerHeadSize, rng } = params;
  const isCompact = plantForm === 'compact-bushy';
  const isLargeHeads = flowerHeadSize === 'large';

  // Slightly increase head-to-head spacing when flower heads are large so blooms breathe cleanly
  const spreadFactor = isLargeHeads ? 1.24 : 0.96;
  const peduncleScale = isLargeHeads ? 1.04 : 0.80;

  const stemGeoms: THREE.BufferGeometry[] = [];
  const leafNodes: StemNodeAttachment[] = [];
  const capitulumMounts: CapitulumMount[] = [];

  // Compact root crown resting flush on the studio plane y = 0
  const crownRadius = isCompact ? 0.145 : 0.115;
  const crownHeight = isCompact ? 0.13 : 0.14;
  stemGeoms.push(buildRootCrownGeometry(crownRadius, crownHeight));

  let stemCount = 0;

  // --- Basal Rosette Leaf Nodes (radiating cleanly around the crown) ---
  const basalLeafCount = isCompact ? 17 : 12;
  const basalPhase = rng.range(0, Math.PI * 2);
  for (let i = 0; i < basalLeafCount; i++) {
    const tier = i / basalLeafCount; // 0 = outer larger rosette leaves, 1 = inner slightly steeper leaves
    const theta = basalPhase + i * GOLDEN_ANGLE + rng.signed(0.08);
    const radDir = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
    const attachR = lerp(crownRadius * 0.72, crownRadius * 0.40, tier);
    const attachY = lerp(0.045, crownHeight * 0.94, tier);

    leafNodes.push({
      position: new THREE.Vector3(radDir.x * attachR, attachY, radDir.z * attachR),
      tangent: new THREE.Vector3(radDir.x * 0.3, 0.95, radDir.z * 0.3).normalize(),
      radialDir: radDir,
      stemRadius: crownRadius * 0.28,
      heightFraction: tier * 0.12,
      leafScale: lerp(isCompact ? 1.18 : 1.10, 0.82, tier) * rng.range(0.92, 1.08),
      isBasal: true,
    });
  }

  // Helper to spawn a secondary lateral flowering shoot (either mature head or bud)
  const addLateralBranch = (
    parentCurve: THREE.CatmullRomCurve3,
    attachT: number,
    azimuth: number,
    length: number,
    outwardReach: number,
    upwardRise: number,
    baseRadius: number,
    stage: 'mature' | 'bud',
    sizeMultiplier: number,
    leafCountOnBranch: number
  ) => {
    const p0 = parentCurve.getPoint(attachT);
    const parentTan = parentCurve.getTangent(attachT).normalize();
    const outDir = new THREE.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));

    // Smooth S-curving ascending lateral peduncle/branch
    const p1 = p0
      .clone()
      .addScaledVector(parentTan, length * 0.24)
      .addScaledVector(outDir, outwardReach * 0.36)
      .add(new THREE.Vector3(0, upwardRise * 0.22, 0));

    const p2 = p0
      .clone()
      .addScaledVector(outDir, outwardReach * 0.84 + rng.signed(0.06))
      .add(new THREE.Vector3(rng.signed(0.05), upwardRise * 0.72, rng.signed(0.05)));

    const p3 = p0
      .clone()
      .addScaledVector(outDir, outwardReach)
      .add(new THREE.Vector3(0, upwardRise, 0));

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const tipRadius = (stage === 'bud' ? 0.015 : 0.019) * peduncleScale * Math.sqrt(sizeMultiplier);
    const nodeTs: number[] = [];

    for (let k = 0; k < leafCountOnBranch; k++) {
      const lt = lerp(0.20, 0.62, leafCountOnBranch === 1 ? 0.35 : k / Math.max(1, leafCountOnBranch - 1));
      nodeTs.push(lt);
      const pos = curve.getPoint(lt);
      const tan = curve.getTangent(lt).normalize();
      const leafAz = azimuth + (k % 2 === 0 ? 1.15 : -1.15) + rng.signed(0.25);
      const rDir = new THREE.Vector3(Math.cos(leafAz), 0, Math.sin(leafAz));

      leafNodes.push({
        position: pos,
        tangent: tan,
        radialDir: rDir,
        stemRadius: lerp(baseRadius, tipRadius, lt),
        heightFraction: clamp(0.42 + lt * 0.40, 0, 1),
        leafScale: lerp(0.68, 0.40, lt) * rng.range(0.9, 1.1),
        isBasal: false,
      });
    }

    stemGeoms.push(
      buildTaperedStemGeometry({
        curve,
        baseRadius,
        tipRadius,
        segments: 14,
        radialSegments: 8,
        nodeTs,
        hasCapitulumApex: true,
        baseShade: 0.62,
      })
    );
    stemCount++;

    // Phototropic tilt: flowers face mostly skyward with graceful outward lean
    const tipTan = curve.getTangent(1).normalize();
    const headUp = tipTan
      .clone()
      .lerp(new THREE.Vector3(outDir.x * 0.38, 0.92, outDir.z * 0.38).normalize(), 0.58)
      .normalize();

    capitulumMounts.push({
      position: p3.clone(),
      upDirection: headUp,
      peduncleRadius: tipRadius,
      sizeMultiplier,
      stage,
      budOpening: stage === 'bud' ? rng.range(0.24, 0.44) : 1.0,
    });
  };

  if (!isCompact) {
    // =========================================================================
    // TALL & UPRIGHT GROWTH HABIT
    // Stately central vertical stem + 2 erect companion stems + corymbose upper forks
    // Well-separated azimuthally so large flower heads breathe without clipping!
    // =========================================================================
    const mainHeight = 4.35 * rng.range(0.98, 1.03);
    const primaryConfigs = [
      // Dominant central leader (tallest unobstructed hero head)
      {
        azimuth: 0.35,
        baseOffsetR: 0.015,
        midLeanR: 0.08 * spreadFactor,
        topLeanR: 0.14 * spreadFactor,
        height: mainHeight,
        baseRadius: 0.048,
        tipRadius: 0.024 * peduncleScale,
        headSize: 1.06,
        caulineLeaves: 8,
        laterals: [
          { t: 0.48, azDelta: 0.30, reach: 0.84, rise: 1.46, stage: 'mature' as const, size: 0.89 },
          { t: 0.58, azDelta: 2.38, reach: 0.82, rise: 1.24, stage: 'mature' as const, size: 0.86 },
          { t: 0.68, azDelta: -1.65, reach: 0.72, rise: 0.96, stage: 'mature' as const, size: 0.82 },
          { t: 0.74, azDelta: 1.35, reach: 0.50, rise: 0.70, stage: 'bud' as const, size: 0.64 },
        ],
      },
      // Upright companion stem A (front-left-side)
      {
        azimuth: 1.92 + rng.signed(0.10),
        baseOffsetR: 0.055,
        midLeanR: 0.42 * spreadFactor,
        topLeanR: 0.76 * spreadFactor,
        height: mainHeight * 0.78,
        baseRadius: 0.040,
        tipRadius: 0.022 * peduncleScale,
        headSize: 0.94,
        caulineLeaves: 6,
        laterals: [
          { t: 0.50, azDelta: 0.95, reach: 0.64, rise: 1.08, stage: 'mature' as const, size: 0.84 },
          { t: 0.66, azDelta: -1.10, reach: 0.44, rise: 0.68, stage: 'bud' as const, size: 0.60 },
        ],
      },
      // Upright companion stem B (back-right-side)
      {
        azimuth: 4.55 + rng.signed(0.10),
        baseOffsetR: 0.055,
        midLeanR: 0.44 * spreadFactor,
        topLeanR: 0.80 * spreadFactor,
        height: mainHeight * 0.72,
        baseRadius: 0.039,
        tipRadius: 0.021 * peduncleScale,
        headSize: 0.92,
        caulineLeaves: 6,
        laterals: [
          { t: 0.48, azDelta: -0.95, reach: 0.64, rise: 1.02, stage: 'mature' as const, size: 0.82 },
          { t: 0.64, azDelta: 1.12, reach: 0.42, rise: 0.64, stage: 'bud' as const, size: 0.58 },
        ],
      },
    ];

    for (let sIdx = 0; sIdx < primaryConfigs.length; sIdx++) {
      const cfg = primaryConfigs[sIdx];
      const out = new THREE.Vector3(Math.cos(cfg.azimuth), 0, Math.sin(cfg.azimuth));
      const perp = new THREE.Vector3(-out.z, 0, out.x);

      const p0 = new THREE.Vector3(out.x * cfg.baseOffsetR, 0.045, out.z * cfg.baseOffsetR);
      const p1 = new THREE.Vector3(
        out.x * (cfg.midLeanR * 0.52) + perp.x * rng.signed(0.06),
        cfg.height * 0.32,
        out.z * (cfg.midLeanR * 0.52) + perp.z * rng.signed(0.06)
      );
      const p2 = new THREE.Vector3(
        out.x * cfg.midLeanR + perp.x * rng.signed(0.08),
        cfg.height * 0.68,
        out.z * cfg.midLeanR + perp.z * rng.signed(0.08)
      );
      const p3 = new THREE.Vector3(
        out.x * cfg.topLeanR + perp.x * rng.signed(0.06),
        cfg.height,
        out.z * cfg.topLeanR + perp.z * rng.signed(0.06)
      );

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      const nodeTs: number[] = [];

      // Alternate spiral phyllotaxis cauline leaves along stem
      const leafPhase = cfg.azimuth + sIdx * 1.4;
      for (let i = 0; i < cfg.caulineLeaves; i++) {
        const lt = lerp(0.12, 0.80, i / Math.max(1, cfg.caulineLeaves - 1)) + rng.signed(0.02);
        nodeTs.push(lt);
        const pos = curve.getPoint(lt);
        const tan = curve.getTangent(lt).normalize();
        const leafAz = leafPhase + i * GOLDEN_ANGLE;
        const rDir = new THREE.Vector3(Math.cos(leafAz), 0, Math.sin(leafAz));

        leafNodes.push({
          position: pos,
          tangent: tan,
          radialDir: rDir,
          stemRadius: lerp(cfg.baseRadius, cfg.tipRadius, lt),
          heightFraction: lt,
          // Natural acropetal grading: lush lower cauline leaves -> dainty upper bract-like leaves
          leafScale: lerp(1.06, 0.42, Math.pow(lt, 1.0)) * rng.range(0.92, 1.08),
          isBasal: false,
        });
      }

      for (const lat of cfg.laterals) {
        nodeTs.push(lat.t);
      }

      stemGeoms.push(
        buildTaperedStemGeometry({
          curve,
          baseRadius: cfg.baseRadius,
          tipRadius: cfg.tipRadius,
          segments: 22,
          radialSegments: 10,
          nodeTs,
          hasCapitulumApex: true,
          baseShade: 0.0,
        })
      );
      stemCount++;

      // Terminal capitulum on this primary stem (gentle natural phototropic tilt)
      const tipTan = curve.getTangent(1).normalize();
      const tiltVec =
        sIdx === 0
          ? new THREE.Vector3(0.24, 0.95, 0.22).normalize()
          : new THREE.Vector3(out.x * 0.30, 0.95, out.z * 0.30).normalize();
      const headUp = tipTan.clone().lerp(tiltVec, 0.55).normalize();

      capitulumMounts.push({
        position: p3.clone(),
        upDirection: headUp,
        peduncleRadius: cfg.tipRadius,
        sizeMultiplier: cfg.headSize,
        stage: 'mature',
        budOpening: 1.0,
      });

      // Spawn lateral branches
      for (const lat of cfg.laterals) {
        const latAz = cfg.azimuth + lat.azDelta + rng.signed(0.10);
        const latBaseR = lerp(cfg.baseRadius, cfg.tipRadius, lat.t) * 0.72;
        addLateralBranch(
          curve,
          lat.t,
          latAz,
          Math.hypot(lat.reach, lat.rise),
          lat.reach * spreadFactor,
          lat.rise,
          latBaseR,
          lat.stage,
          lat.size,
          lat.stage === 'mature' ? 2 : 1
        );
      }
    }
  } else {
    // =========================================================================
    // COMPACT & BUSHY GROWTH HABIT
    // Low, dense rounded cushion with 6 spreading basal stems + lush mid-canopy foliage
    // =========================================================================
    const domeHeight = 2.15 * rng.range(0.97, 1.03);
    const stemRingCount = 6;
    const ringPhase = rng.range(0, Math.PI * 2);

    // 1 short sturdy central crown stem holding the apex dome flower
    {
      const cCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.045, 0),
        new THREE.Vector3(rng.signed(0.06), domeHeight * 0.36, rng.signed(0.06)),
        new THREE.Vector3(rng.signed(0.09), domeHeight * 0.72, rng.signed(0.09)),
        new THREE.Vector3(rng.signed(0.08), domeHeight * 1.08, rng.signed(0.08)),
      ]);
      const cNodeTs: number[] = [];
      for (let i = 0; i < 5; i++) {
        const lt = lerp(0.14, 0.74, i / 4);
        cNodeTs.push(lt);
        const az = ringPhase + i * GOLDEN_ANGLE;
        leafNodes.push({
          position: cCurve.getPoint(lt),
          tangent: cCurve.getTangent(lt).normalize(),
          radialDir: new THREE.Vector3(Math.cos(az), 0, Math.sin(az)),
          stemRadius: lerp(0.039, 0.022 * peduncleScale, lt),
          heightFraction: lt,
          leafScale: lerp(0.98, 0.50, lt) * rng.range(0.92, 1.08),
          isBasal: false,
        });
      }

      stemGeoms.push(
        buildTaperedStemGeometry({
          curve: cCurve,
          baseRadius: 0.039,
          tipRadius: 0.022 * peduncleScale,
          segments: 16,
          radialSegments: 10,
          nodeTs: cNodeTs,
          hasCapitulumApex: true,
          baseShade: 0.0,
        })
      );
      stemCount++;

      capitulumMounts.push({
        position: cCurve.getPoint(1),
        upDirection: new THREE.Vector3(0.16 + rng.signed(0.08), 0.97, 0.16 + rng.signed(0.08)).normalize(),
        peduncleRadius: 0.022 * peduncleScale,
        sizeMultiplier: 1.04,
        stage: 'mature',
        budOpening: 1.0,
      });
    }

    // 6 low-spreading bushy radiating stems forming a rich hemispherical mound
    for (let i = 0; i < stemRingCount; i++) {
      const az = ringPhase + (i / stemRingCount) * Math.PI * 2 + rng.signed(0.12);
      const out = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
      const perp = new THREE.Vector3(-out.z, 0, out.x);

      const isOuterTier = i % 2 === 0;
      const reach = (isOuterTier ? 1.24 : 0.94) * spreadFactor * rng.range(0.94, 1.06);
      const height = domeHeight * (isOuterTier ? 0.76 : 0.92) * rng.range(0.94, 1.05);
      const baseR = 0.035;
      const tipR = 0.020 * peduncleScale;

      // Arch outward cleanly from the crown, then curve gently upward toward the sun!
      const p0 = new THREE.Vector3(out.x * 0.07, 0.05, out.z * 0.07);
      const p1 = new THREE.Vector3(
        out.x * reach * 0.48 + perp.x * rng.signed(0.06),
        height * 0.26,
        out.z * reach * 0.48 + perp.z * rng.signed(0.06)
      );
      const p2 = new THREE.Vector3(
        out.x * reach * 0.86 + perp.x * rng.signed(0.07),
        height * 0.64,
        out.z * reach * 0.86 + perp.z * rng.signed(0.07)
      );
      const p3 = new THREE.Vector3(out.x * reach, height, out.z * reach);

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      const nodeTs: number[] = [];

      // Dense, lush bushy cauline foliage clothing the mound generously
      const caulineCount = 6;
      for (let k = 0; k < caulineCount; k++) {
        const lt = lerp(0.12, 0.78, k / (caulineCount - 1));
        nodeTs.push(lt);
        const pos = curve.getPoint(lt);
        const tan = curve.getTangent(lt).normalize();
        const leafAz = az + (k - 2.5) * 0.95 + rng.signed(0.22);
        const rDir = new THREE.Vector3(Math.cos(leafAz), 0, Math.sin(leafAz));

        leafNodes.push({
          position: pos,
          tangent: tan,
          radialDir: rDir,
          stemRadius: lerp(baseR, tipR, lt),
          heightFraction: lt,
          leafScale: lerp(1.02, 0.48, lt) * rng.range(0.92, 1.08),
          isBasal: false,
        });
      }

      // Forking bushy sub-branches on alternating stems: mature secondary head + buds
      const forkT = 0.42;
      nodeTs.push(forkT);

      stemGeoms.push(
        buildTaperedStemGeometry({
          curve,
          baseRadius: baseR,
          tipRadius: tipR,
          segments: 18,
          radialSegments: 9,
          nodeTs,
          hasCapitulumApex: true,
          baseShade: 0.0,
        })
      );
      stemCount++;

      // Outward-facing sunlit cushion tilt
      const headUp = new THREE.Vector3(out.x * 0.48, 0.88, out.z * 0.48).normalize();
      capitulumMounts.push({
        position: p3.clone(),
        upDirection: headUp,
        peduncleRadius: tipR,
        sizeMultiplier: isOuterTier ? 0.90 : 0.96,
        stage: 'mature',
        budOpening: 1.0,
      });

      // Add a lush lateral bloom or bud tucked into the cushion perimeter
      const sideSign = i % 2 === 0 ? 1 : -1;
      const latAz = az + sideSign * 0.88 + rng.signed(0.14);
      const isBud = i % 2 === 1;
      addLateralBranch(
        curve,
        forkT,
        latAz,
        isBud ? 0.68 : 0.98,
        (isBud ? 0.48 : 0.68) * spreadFactor,
        isBud ? 0.54 : 0.72,
        baseR * 0.70,
        isBud ? 'bud' : 'mature',
        isBud ? 0.62 : 0.84,
        isBud ? 1 : 2
      );
    }
  }

  const mergedStems = mergeBufferGeometries(stemGeoms);
  for (const g of stemGeoms) {
    g.dispose();
  }

  return {
    stemGeometry: mergedStems,
    leafNodes,
    capitulumMounts,
    stemCount,
  };
}

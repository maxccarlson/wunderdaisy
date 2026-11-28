import * as THREE from 'three';
import { WunderdaisyPhenotype } from '../phenotype';
import { SeededRandom } from '../random';
import { createInvolucreGeometry, createReceptacleGeometry } from './bracts';
import {
  DiskFloretPlacements,
  generateDiskFloretPlacements,
} from './diskFlorets';
import { createRayFloretRingGeometry } from './rayFlorets';
import { CapitulumMount } from './stems';
import { quaternionFromUp } from './utils';

export interface CapitulumDimensions {
  receptacleRadius: number;
  cupHeight: number;
  domeHeight: number;
  rayLength: number;
  rayCount: number;
  diskFloretCount: number;
  bractInnerCount: number;
  totalDiameterWorld: number;
}

/**
 * Computes cohesive botanical capitulum proportions from the visual phenotype.
 * Ensures a dramatic, immediately readable size contrast between `small` and `large`,
 * and natural scaling between `broad-rounded` and `narrow-elongated` ray florets.
 */
export function computeCapitulumDimensions(
  phenotype: WunderdaisyPhenotype,
  sizeMultiplier = 1.0
): CapitulumDimensions {
  const isLarge = phenotype.flowerHeadSize === 'large';
  const isBroadRay = phenotype.rayFloretShape === 'broad-rounded';

  // ~2.15x diameter ratio between small and large heads with refined botanical proportions
  const sizeScale = (isLarge ? 0.88 : 0.41) * sizeMultiplier;

  const receptacleRadius = 0.245 * sizeScale;
  const cupHeight = 0.165 * sizeScale;
  const domeHeight = 0.095 * sizeScale;

  // Narrow-elongated rays extend notably further outward for a slender radiant silhouette
  const rayLength = (isBroadRay ? 0.46 : 0.61) * sizeScale;

  const rayCount = isBroadRay
    ? isLarge
      ? 21
      : 15
    : isLarge
      ? 29
      : 21;

  const diskFloretCount = isLarge
    ? Math.round(168 * sizeMultiplier)
    : Math.round(76 * sizeMultiplier);

  const bractInnerCount = isLarge ? 15 : 11;

  return {
    receptacleRadius,
    cupHeight,
    domeHeight,
    rayLength,
    rayCount,
    diskFloretCount,
    bractInnerCount,
    totalDiameterWorld: (receptacleRadius * 0.91 + rayLength) * 2,
  };
}

export interface AssembledCapitulum {
  receptacleGeometry: THREE.BufferGeometry;
  involucreGeometry: THREE.BufferGeometry;
  rayFloretGeometry: THREE.BufferGeometry | null;
  diskPlacements: DiskFloretPlacements | null;
  rayCount: number;
  diskCount: number;
  bractCount: number;
  outerDiameterWorld: number;
}

/**
 * Assembles one complete Asteraceae capitulum (receptacle + multi-seriate involucral bracts +
 * ray florets + Fibonacci disk floret placement batch) transformed into world plant coordinates.
 */
export function buildCapitulum(
  phenotype: WunderdaisyPhenotype,
  mount: CapitulumMount,
  rng: SeededRandom
): AssembledCapitulum {
  const isBud = mount.stage === 'bud';
  const dims = computeCapitulumDimensions(
    phenotype,
    mount.sizeMultiplier * (isBud ? 0.68 : 1.0)
  );

  // World transform placing local (0, 0, 0) at the peduncle apex and +Y along head normal
  const twist = rng.range(0, Math.PI * 2);
  const quat = quaternionFromUp(mount.upDirection, twist);
  const worldMatrix = new THREE.Matrix4().compose(
    mount.position,
    quat,
    new THREE.Vector3(1, 1, 1)
  );

  // 1. Common Receptacle (torus)
  const receptacleGeometry = createReceptacleGeometry({
    peduncleRadius: mount.peduncleRadius,
    receptacleRadius: dims.receptacleRadius,
    cupHeight: dims.cupHeight,
    domeHeight: isBud ? dims.domeHeight * 0.55 : dims.domeHeight,
  });
  receptacleGeometry.applyMatrix4(worldMatrix);

  // 2. Multi-seriate Involucral Bracts (phyllaries)
  const involucre = createInvolucreGeometry({
    peduncleRadius: mount.peduncleRadius,
    receptacleRadius: dims.receptacleRadius,
    cupHeight: dims.cupHeight,
    opening: isBud ? mount.budOpening : 1.0,
    innerCount: dims.bractInnerCount,
    rng: rng.fork('bracts'),
  });
  involucre.geometry.applyMatrix4(worldMatrix);

  // 3. Outer Ray Florets (mature heads + charming furled peeking colored tips on EVERY developing bud!)
  const rayRing = createRayFloretRingGeometry({
    shape: phenotype.rayFloretShape,
    receptacleRadius: dims.receptacleRadius * (isBud ? 0.86 : 1.0),
    cupHeight: dims.cupHeight,
    rayLength: isBud ? dims.rayLength * (0.42 + mount.budOpening * 0.45) : dims.rayLength,
    count: isBud ? Math.max(12, Math.round(dims.rayCount * 0.68)) : dims.rayCount,
    opening: isBud ? Math.max(0.18, mount.budOpening * 0.52) : 1.0,
    rng: rng.fork('rays'),
  });
  rayRing.geometry.applyMatrix4(worldMatrix);
  const rayFloretGeometry = rayRing.geometry;
  const rayCount = isBud ? 0 : rayRing.rayCount;

  // 4. Central Fibonacci Disk Florets (mature heads get full centripetal bloom; buds get tight central bud dome!)
  const diskPlacements = generateDiskFloretPlacements({
    flowerColor: phenotype.flowerColor,
    receptacleRadius: dims.receptacleRadius * (isBud ? 0.85 : 1.0),
    cupHeight: dims.cupHeight,
    domeHeight: isBud ? dims.domeHeight * 0.65 : dims.domeHeight,
    floretCount: isBud ? Math.max(24, Math.round(dims.diskFloretCount * 0.28)) : dims.diskFloretCount,
    budsOnly: isBud,
    headWorldMatrix: worldMatrix,
    rng: rng.fork('disk'),
  });
  const diskCount = isBud ? 0 : diskPlacements.totalCount;

  return {
    receptacleGeometry,
    involucreGeometry: involucre.geometry,
    rayFloretGeometry,
    diskPlacements,
    rayCount,
    diskCount,
    bractCount: involucre.bractCount,
    outerDiameterWorld: dims.totalDiameterWorld,
  };
}

import * as THREE from 'three';
import { createBotanicalMaterials } from './materials';
import {
  DEFAULT_SPECIMEN_SEED,
  formatSpecimenCode,
  SpecimenMetrics,
  WunderdaisyBuildOptions,
  WunderdaisyPhenotype,
} from './phenotype';
import { SeededRandom } from './random';
import { buildCapitulum } from './geometry/capitulum';
import {
  createDiskFloretPrototypes,
  DiskInstanceTransform,
} from './geometry/diskFlorets';
import { createLeafGeometry } from './geometry/leaves';
import { buildPlantArchitecture, StemNodeAttachment } from './geometry/stems';
import { lerp, mergeBufferGeometries } from './geometry/utils';

export interface BuiltWunderdaisy {
  group: THREE.Group;
  metrics: SpecimenMetrics;
  bounds: THREE.Box3;
  /** World-space center of the primary hero flower head for close-up inspection. */
  heroHeadCenter: THREE.Vector3;
  /** Upward normal of the primary hero flower head. */
  heroHeadUp: THREE.Vector3;
  /** Approximate outer radius of the primary hero flower head. */
  heroHeadRadius: number;
  dispose: () => void;
}

/**
 * Builds a single oriented world-space leaf BufferGeometry anchored cleanly to its stem node.
 */
function buildPlacedLeaf(
  node: StemNodeAttachment,
  phenotype: WunderdaisyPhenotype,
  rng: SeededRandom
): THREE.BufferGeometry {
  const isBroad = phenotype.leafShape === 'broad-ovate';
  const isCompact = phenotype.plantForm === 'compact-bushy';

  // Trait-specific base leaf length: lush broad-ovate blades & gracefully arched narrow-lance blades
  const baseLength = (isBroad ? 1.04 : 1.24) * (isCompact ? 0.96 : 1.0);
  const length = baseLength * node.leafScale * rng.range(0.92, 1.08);

  // Basal rosette leaves spread wider and lower; upper cauline leaves lift gracefully outward
  const liftAngle = node.isBasal
    ? lerp(0.30, 0.70, node.heightFraction * 8) + rng.signed(0.08)
    : lerp(0.42, 0.78, node.heightFraction) + rng.signed(0.10);

  const archAmount = node.isBasal
    ? (isBroad ? 0.42 : 0.50) + rng.signed(0.08)
    : lerp(isBroad ? 0.58 : 0.66, 0.28, node.heightFraction) + rng.signed(0.08);

  const leafGeom = createLeafGeometry({
    shape: phenotype.leafShape,
    length,
    widthScale: rng.range(0.92, 1.08),
    petioleFraction: node.isBasal
      ? isBroad
        ? 0.24
        : 0.14
      : lerp(isBroad ? 0.18 : 0.09, 0.04, node.heightFraction),
    archAmount,
    liftAngle,
    twistRad: rng.signed(isBroad ? 0.14 : 0.22),
    lateralBend: rng.signed(isBroad ? 0.045 : 0.085),
    marginWave: isBroad ? rng.range(0.035, 0.07) : rng.range(0.015, 0.035),
    shade: rng.range(0.92, 1.08),
  });

  // Construct an orthonormal frame pointing local +Z horizontally outward along `node.radialDir`
  // and +Y approximately upward (tilted slightly with stem tangent so attachment looks natural)
  const forward = node.radialDir.clone().setY(0);
  if (forward.lengthSq() < 1e-6) {
    forward.set(0, 0, 1);
  }
  forward.normalize();

  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, forward).normalize();
  const up = new THREE.Vector3().crossVectors(forward, right).normalize();

  const rotMat = new THREE.Matrix4().makeBasis(right, up, forward);

  // Slight inset into the stem node surface so petiole emerges seamlessly without gap
  const anchorPos = node.position
    .clone()
    .addScaledVector(forward, Math.max(0, node.stemRadius * 0.62));

  const placeMat = new THREE.Matrix4()
    .makeTranslation(anchorPos.x, anchorPos.y, anchorPos.z)
    .multiply(rotMat);

  leafGeom.applyMatrix4(placeMat);

  // Prevent low basal leaf tips from dipping beneath the studio floor plane y = 0
  const posAttr = leafGeom.getAttribute('position');
  let minY = Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    if (y < minY) minY = y;
  }
  if (minY < 0.018) {
    const lift = 0.018 - minY;
    for (let i = 0; i < posAttr.count; i++) {
      // Gently lift vertices proportionally to their distance from the stem attachment
      const px = posAttr.getX(i) - anchorPos.x;
      const pz = posAttr.getZ(i) - anchorPos.z;
      const distFactor = Math.min(1, Math.hypot(px, pz) / Math.max(0.15, length * 0.65));
      posAttr.setY(i, posAttr.getY(i) + lift * distFactor);
    }
    posAttr.needsUpdate = true;
    leafGeom.computeVertexNormals();
  }

  return leafGeom;
}

/**
 * Helper to create a batched InstancedMesh for one stage of disk florets across all flower heads.
 */
function buildDiskInstancedMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  transforms: DiskInstanceTransform[],
  name: string
): THREE.InstancedMesh | null {
  if (transforms.length === 0) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  for (let i = 0; i < transforms.length; i++) {
    mesh.setMatrixAt(i, transforms[i].matrix);
    mesh.setColorAt(i, transforms[i].color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) {
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}

/**
 * Procedurally generates a complete, deterministic 3D Wunderdaisy (Asteraceae) specimen
 * strictly from the five visual phenotype parameters.
 */
export function buildWunderdaisy(
  phenotype: WunderdaisyPhenotype,
  options: WunderdaisyBuildOptions = {}
): BuiltWunderdaisy {
  const seed = options.seed ?? DEFAULT_SPECIMEN_SEED;
  const rootRng = new SeededRandom(seed);

  // Separate deterministic streams per subsystem so toggling e.g. flowerColor or leafShape
  // preserves the rest of the specimen architecture for clear side-by-side comparison.
  const archRng = rootRng.fork(`arch:${phenotype.plantForm}`);
  const leafRng = rootRng.fork('leaves');
  const headRng = rootRng.fork('capitula');

  const materials = createBotanicalMaterials(phenotype);
  const group = new THREE.Group();
  group.name = `Wunderdaisy_${formatSpecimenCode(phenotype)}`;

  const disposableGeometries: THREE.BufferGeometry[] = [];

  // 1. Stems, branching skeleton, root crown, leaf nodes & capitulum mounts
  const arch = buildPlantArchitecture({
    plantForm: phenotype.plantForm,
    flowerHeadSize: phenotype.flowerHeadSize,
    rng: archRng,
  });
  disposableGeometries.push(arch.stemGeometry);

  const stemMesh = new THREE.Mesh(arch.stemGeometry, materials.stem);
  stemMesh.name = 'Stems';
  stemMesh.castShadow = true;
  stemMesh.receiveShadow = true;
  group.add(stemMesh);

  // 2. Sculpted basal & cauline leaves
  const leafGeoms: THREE.BufferGeometry[] = [];
  for (let i = 0; i < arch.leafNodes.length; i++) {
    leafGeoms.push(buildPlacedLeaf(arch.leafNodes[i], phenotype, leafRng.fork(i)));
  }
  const mergedLeaves = mergeBufferGeometries(leafGeoms);
  for (const g of leafGeoms) g.dispose();
  disposableGeometries.push(mergedLeaves);

  const leafMesh = new THREE.Mesh(mergedLeaves, materials.leaf);
  leafMesh.name = 'Leaves';
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  group.add(leafMesh);

  // 3. Asteraceae Capitula (receptacles, multi-seriate involucral bracts, ray florets, Fibonacci disk florets)
  const receptacleGeoms: THREE.BufferGeometry[] = [];
  const involucreGeoms: THREE.BufferGeometry[] = [];
  const rayGeoms: THREE.BufferGeometry[] = [];

  const allBudDisks: DiskInstanceTransform[] = [];
  const allOpeningDisks: DiskInstanceTransform[] = [];
  const allOpenDisks: DiskInstanceTransform[] = [];
  const allStigmas: DiskInstanceTransform[] = [];

  let matureHeadCount = 0;
  let budCount = 0;
  let totalRays = 0;
  let totalDisks = 0;
  let totalBracts = 0;
  let maxHeadDiameter = 0;

  // Track primary hero flower head (highest / largest mature bloom) for close-up inspection
  let heroHeadCenter = new THREE.Vector3(0, 2.2, 0);
  let heroHeadUp = new THREE.Vector3(0, 1, 0);
  let heroHeadRadius = 0.65;
  let bestHeroScore = -Infinity;

  for (let i = 0; i < arch.capitulumMounts.length; i++) {
    const mount = arch.capitulumMounts[i];
    const cap = buildCapitulum(phenotype, mount, headRng.fork(i));

    receptacleGeoms.push(cap.receptacleGeometry);
    involucreGeoms.push(cap.involucreGeometry);
    if (cap.rayFloretGeometry) {
      rayGeoms.push(cap.rayFloretGeometry);
    }

    if (cap.diskPlacements) {
      allBudDisks.push(...cap.diskPlacements.buds);
      allOpeningDisks.push(...cap.diskPlacements.opening);
      allOpenDisks.push(...cap.diskPlacements.open);
      allStigmas.push(...cap.diskPlacements.stigmas);
    }

    if (mount.stage === 'mature') {
      matureHeadCount++;
      if (cap.outerDiameterWorld > maxHeadDiameter) {
        maxHeadDiameter = cap.outerDiameterWorld;
      }
      const heroScore = mount.sizeMultiplier * 2.0 + mount.position.y * 0.5;
      if (heroScore > bestHeroScore) {
        bestHeroScore = heroScore;
        heroHeadCenter = mount.position
          .clone()
          .addScaledVector(mount.upDirection, cap.outerDiameterWorld * 0.14);
        heroHeadUp = mount.upDirection.clone();
        heroHeadRadius = cap.outerDiameterWorld * 0.5;
      }
    } else {
      budCount++;
    }

    totalRays += cap.rayCount;
    totalDisks += cap.diskCount;
    totalBracts += cap.bractCount;
  }

  const mergedReceptacles = mergeBufferGeometries(receptacleGeoms);
  for (const g of receptacleGeoms) g.dispose();
  disposableGeometries.push(mergedReceptacles);

  const receptacleMesh = new THREE.Mesh(mergedReceptacles, materials.receptacle);
  receptacleMesh.name = 'Receptacles';
  receptacleMesh.castShadow = true;
  receptacleMesh.receiveShadow = true;
  group.add(receptacleMesh);

  const mergedInvolucres = mergeBufferGeometries(involucreGeoms);
  for (const g of involucreGeoms) g.dispose();
  disposableGeometries.push(mergedInvolucres);

  const bractMesh = new THREE.Mesh(mergedInvolucres, materials.bract);
  bractMesh.name = 'InvolucralBracts';
  bractMesh.castShadow = true;
  bractMesh.receiveShadow = true;
  group.add(bractMesh);

  if (rayGeoms.length > 0) {
    const mergedRays = mergeBufferGeometries(rayGeoms);
    for (const g of rayGeoms) g.dispose();
    disposableGeometries.push(mergedRays);

    const rayMesh = new THREE.Mesh(mergedRays, materials.rayFloret);
    rayMesh.name = 'RayFlorets';
    rayMesh.castShadow = true;
    rayMesh.receiveShadow = true;
    group.add(rayMesh);
  }

  // Batched InstancedMeshes for all central Fibonacci disk florets & exerted stigmas
  const diskProtos = createDiskFloretPrototypes();
  const budDiskMesh = buildDiskInstancedMesh(diskProtos.bud, materials.diskFloret, allBudDisks, 'DiskFloretBuds');
  const openingDiskMesh = buildDiskInstancedMesh(
    diskProtos.opening,
    materials.diskFloret,
    allOpeningDisks,
    'DiskFloretOpening'
  );
  const openDiskMesh = buildDiskInstancedMesh(diskProtos.open, materials.diskFloret, allOpenDisks, 'DiskFloretOpen');
  const stigmaMesh = buildDiskInstancedMesh(diskProtos.stigma, materials.diskStigma, allStigmas, 'DiskFloretStigmas');

  if (budDiskMesh) group.add(budDiskMesh);
  if (openingDiskMesh) group.add(openingDiskMesh);
  if (openDiskMesh) group.add(openDiskMesh);
  if (stigmaMesh) group.add(stigmaMesh);

  // Measure actual geometric bounding box for studio framing & botanical telemetry
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  bounds.getSize(size);

  // World scale convention: 1 world unit ≈ 6.5 cm (botanically plausible herbaceous perennial Asteraceae)
  const WORLD_TO_CM = 6.5;
  const metrics: SpecimenMetrics = {
    specimenCode: formatSpecimenCode(phenotype),
    matureHeadCount,
    budCount,
    rayFloretCount: totalRays,
    diskFloretCount: totalDisks,
    bractCount: totalBracts,
    leafCount: arch.leafNodes.length,
    stemCount: arch.stemCount,
    heightCm: Math.round(size.y * WORLD_TO_CM * 10) / 10,
    spreadCm: Math.round(Math.max(size.x, size.z) * WORLD_TO_CM * 10) / 10,
    capitulumDiameterCm: Math.round(maxHeadDiameter * WORLD_TO_CM * 10) / 10,
  };

  const dispose = () => {
    for (const g of disposableGeometries) {
      g.dispose();
    }
    diskProtos.dispose();
    materials.dispose();
  };

  return {
    group,
    metrics,
    bounds,
    heroHeadCenter,
    heroHeadUp,
    heroHeadRadius,
    dispose,
  };
}

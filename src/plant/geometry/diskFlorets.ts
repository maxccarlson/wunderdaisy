import * as THREE from 'three';
import { FlowerColor } from '../phenotype';
import { SeededRandom } from '../random';
import { GOLDEN_ANGLE, lerp, mergeBufferGeometries, quaternionFromUp } from './utils';
import { sampleReceptacleDomeNormal, sampleReceptacleDomeY } from './bracts';

export interface DiskFloretPrototypes {
  bud: THREE.BufferGeometry;
  opening: THREE.BufferGeometry;
  open: THREE.BufferGeometry;
  stigma: THREE.BufferGeometry;
  dispose: () => void;
}

/**
 * Builds a single 5-merous tubular Asteraceae disk floret geometry in unit scale
 * (height ~1.0 along +Y, base at y=0).
 *
 * `flareAmount`: 0 = closed tight central bud, 0.45 = half-opening star, 1.0 = mature 5-lobed open corolla.
 */
function createTubularDiskFloretPrototype(flareAmount: number): THREE.BufferGeometry {
  const petals = 5;
  const radialSegs = 15; // 3 segments per lobe -> crisp 5-pointed star!
  const heightSegs = 6;

  const cols = radialSegs + 1;
  const rows = heightSegs + 1;

  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const indices: number[] = [];

  for (let row = 0; row <= heightSegs; row++) {
    const v = row / heightSegs; // 0 = base on receptacle, 1 = corolla lobe tips

    for (let col = 0; col <= radialSegs; col++) {
      const u = col / radialSegs;
      const theta = u * Math.PI * 2;
      const idx = row * cols + col;

      // 5-pointed corolla lobe modulation
      const lobeCos = Math.cos(theta * petals); // +1 at lobe tip, -1 at sinus
      const lobeTip = lobeCos * 0.5 + 0.5; // 0 .. 1

      let radius: number;
      let y: number;

      if (flareAmount < 0.1) {
        // Tight unopened central bud: plump 5-ribbed dome
        const profile =
          v < 0.72
            ? lerp(0.24, 0.42, Math.sin((v / 0.72) * Math.PI * 0.5))
            : lerp(0.42, 0.04, (v - 0.72) / 0.28);
        const rib = 1 + lobeCos * 0.09 * Math.sin(v * Math.PI);
        radius = profile * rib;
        y = v * 0.78;
      } else {
        // Tubular throat (v < 0.58) opening into 5 flared pointed star lobes (v >= 0.58)
        if (v < 0.58) {
          const t = v / 0.58;
          radius = lerp(0.18, 0.34, Math.pow(t, 0.75)) * (1 + lobeCos * 0.05 * t);
          y = v * 0.92;
        } else {
          const t = (v - 0.58) / 0.42;
          // At sinuses (lobeTip ~ 0), rim stays low; at lobe tips (lobeTip ~ 1), petals flare outward!
          const flareR = lerp(0.34, 0.34 + 0.48 * flareAmount * (0.3 + 0.7 * lobeTip), Math.pow(t, 0.85));
          const lobeDrop = flareAmount * 0.18 * t * t * lobeTip;
          const sinusCut = (1 - lobeTip) * 0.26 * flareAmount * t;
          radius = flareR;
          y = 0.53 + t * 0.46 - sinusCut - lobeDrop;
        }
      }

      positions[idx * 3] = Math.cos(theta) * radius;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(theta) * radius;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let row = 0; row < heightSegs; row++) {
    for (let col = 0; col < radialSegs; col++) {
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
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an exerted Asteraceae anther cylinder + recurved bifid (Y-forked) stigma
 * protruding from mature disk florets.
 */
function createDiskStigmaPrototype(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Central pollen-coated anther tube
  const column = new THREE.CylinderGeometry(0.085, 0.11, 0.72, 6, 1);
  column.translate(0, 0.62, 0);
  parts.push(column);

  // Two tiny curved bifid stigma arms (iconic Asteraceae style fork!)
  for (const side of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.94, 0),
      new THREE.Vector3(side * 0.14, 1.12, 0),
      new THREE.Vector3(side * 0.30, 1.07, 0),
    ]);
    const arm = new THREE.TubeGeometry(armCurve, 5, 0.045, 5, false);
    parts.push(arm);
  }

  const merged = mergeBufferGeometries(parts);
  for (const p of parts) {
    p.dispose();
  }
  return merged;
}

/** Creates shared reusable unit prototypes for instancing across all flower heads. */
export function createDiskFloretPrototypes(): DiskFloretPrototypes {
  const bud = createTubularDiskFloretPrototype(0.0);
  const opening = createTubularDiskFloretPrototype(0.48);
  const open = createTubularDiskFloretPrototype(1.0);
  const stigma = createDiskStigmaPrototype();

  return {
    bud,
    opening,
    open,
    stigma,
    dispose: () => {
      bud.dispose();
      opening.dispose();
      open.dispose();
      stigma.dispose();
    },
  };
}

export interface DiskInstanceTransform {
  matrix: THREE.Matrix4;
  color: THREE.Color;
}

export interface DiskFloretPlacements {
  buds: DiskInstanceTransform[];
  opening: DiskInstanceTransform[];
  open: DiskInstanceTransform[];
  stigmas: DiskInstanceTransform[];
  totalCount: number;
}

export interface DiskPlacementParams {
  flowerColor: FlowerColor;
  receptacleRadius: number;
  cupHeight: number;
  domeHeight: number;
  floretCount: number;
  /** When true (for developing flower buds), all central florets remain tight closed buds. */
  budsOnly?: boolean;
  /** World-space transform matrix of the capitulum so all heads can share batched InstancedMeshes. */
  headWorldMatrix: THREE.Matrix4;
  rng: SeededRandom;
}

/**
 * Generates golden-angle Fibonacci phyllotaxis disk floret placements over the
 * domed receptacle, modeling authentic centripetal maturation (tight buds in the
 * center, opening florets in the mid-ring, fully flared star corollas + pollen stigmas outside).
 */
export function generateDiskFloretPlacements(params: DiskPlacementParams): DiskFloretPlacements {
  const {
    flowerColor,
    receptacleRadius,
    cupHeight,
    domeHeight,
    floretCount,
    budsOnly = false,
    headWorldMatrix,
    rng,
  } = params;

  const isPurple = flowerColor === 'purple';

  // Rich botanical disk color ramps (centripetal bud -> opening -> open -> pollen stigma)
  const budCenterCol = new THREE.Color(isPurple ? '#73641c' : '#583814');
  const budOuterCol = new THREE.Color(isPurple ? '#a88016' : '#854e16');
  const openingCol = new THREE.Color(isPurple ? '#dfa118' : '#b86814');
  const openCol = new THREE.Color(isPurple ? '#c77a12' : '#9c4c10');
  const stigmaInnerCol = new THREE.Color(isPurple ? '#ffd94a' : '#ffcf38');
  const stigmaOuterCol = new THREE.Color(isPurple ? '#f0a81e' : '#e8961c');

  const buds: DiskInstanceTransform[] = [];
  const opening: DiskInstanceTransform[] = [];
  const open: DiskInstanceTransform[] = [];
  const stigmas: DiskInstanceTransform[] = [];

  // Scale florets naturally so they pack densely without ugly gaps or heavy intersection
  const diskUsableRadius = receptacleRadius * 0.90;
  const avgSpacing = diskUsableRadius / Math.sqrt(floretCount / Math.PI);
  const baseScale = avgSpacing * 0.78;

  const localPos = new THREE.Vector3();
  const localScale = new THREE.Vector3();
  const localMat = new THREE.Matrix4();
  const phaseOffset = rng.range(0, Math.PI * 2);

  for (let i = 0; i < floretCount; i++) {
    const rNorm = Math.sqrt((i + 0.45) / floretCount); // 0 = center, ~1 = outer disk rim
    const theta = phaseOffset + i * GOLDEN_ANGLE;
    const radius = rNorm * diskUsableRadius;

    const domeY = sampleReceptacleDomeY(rNorm * 0.92, cupHeight, domeHeight);
    localPos.set(Math.cos(theta) * radius, domeY - baseScale * 0.08, Math.sin(theta) * radius);

    // Orient along receptacle dome normal with gentle organic jitter
    const normal = sampleReceptacleDomeNormal(rNorm * 0.92, theta, receptacleRadius, domeHeight);
    normal.x += rng.signed(0.06);
    normal.z += rng.signed(0.06);
    normal.normalize();

    const twist = rng.range(0, Math.PI * 2);
    const quat = quaternionFromUp(normal, twist);

    // Slightly taller florets in mid-outer maturing ring create that plush velvety Asteraceae cushion!
    const heightScale = baseScale * lerp(1.05, 1.48, Math.sin(rNorm * Math.PI * 0.85)) * rng.range(0.92, 1.08);
    const widthScale = baseScale * lerp(0.94, 1.18, rNorm) * rng.range(0.92, 1.08);
    localScale.set(widthScale, heightScale, widthScale);

    localMat.compose(localPos, quat, localScale);
    const worldMat = new THREE.Matrix4().multiplyMatrices(headWorldMatrix, localMat);

    // Subtle organic hue/value variation per floret
    const jitter = rng.range(0.91, 1.09);

    if (budsOnly || rNorm < 0.37) {
      const t = budsOnly ? rNorm * 0.65 : rNorm / 0.37;
      const col = budCenterCol.clone().lerp(budOuterCol, t).multiplyScalar(jitter);
      buds.push({ matrix: worldMat, color: col });
    } else if (rNorm < 0.66) {
      const t = (rNorm - 0.37) / 0.29;
      const col = budOuterCol.clone().lerp(openingCol, t).multiplyScalar(jitter);
      opening.push({ matrix: worldMat, color: col });

      // Emerging bright pollen-dusted stigmas on the outer half of the opening ring!
      if (rNorm > 0.47) {
        const sCol = stigmaInnerCol.clone().multiplyScalar(rng.range(0.94, 1.08));
        stigmas.push({ matrix: worldMat.clone(), color: sCol });
      }
    } else {
      const t = (rNorm - 0.66) / 0.34;
      const col = openingCol.clone().lerp(openCol, t).multiplyScalar(jitter);
      open.push({ matrix: worldMat, color: col });

      const sCol = stigmaInnerCol.clone().lerp(stigmaOuterCol, t).multiplyScalar(rng.range(0.92, 1.08));
      stigmas.push({ matrix: worldMat.clone(), color: sCol });
    }
  }

  return {
    buds,
    opening,
    open,
    stigmas,
    totalCount: floretCount,
  };
}

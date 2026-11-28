import * as THREE from 'three';

export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~2.399963 rad (137.507764 deg)

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface CurveFrame {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  normal: THREE.Vector3;
  binormal: THREE.Vector3;
}

/**
 * Computes twist-free parallel transport (Bishop) frames along a sampled 3D curve.
 * Prevents abrupt Frenet flips on gently curving stems and arched botanical blades.
 */
export function computeParallelTransportFrames(points: THREE.Vector3[]): CurveFrame[] {
  const count = points.length;
  if (count < 2) {
    throw new Error('computeParallelTransportFrames requires at least 2 points.');
  }

  const tangents: THREE.Vector3[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(count - 1, i + 1)];
    tangents[i] = new THREE.Vector3().subVectors(next, prev).normalize();
  }

  // Pick initial normal perpendicular to tangents[0]
  const ref =
    Math.abs(tangents[0].y) < 0.92
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(1, 0, 0);
  const firstBinormal = new THREE.Vector3().crossVectors(tangents[0], ref).normalize();
  const firstNormal = new THREE.Vector3().crossVectors(firstBinormal, tangents[0]).normalize();

  const frames: CurveFrame[] = new Array(count);
  frames[0] = {
    position: points[0].clone(),
    tangent: tangents[0],
    normal: firstNormal,
    binormal: firstBinormal,
  };

  const axis = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  for (let i = 1; i < count; i++) {
    const prevT = tangents[i - 1];
    const currT = tangents[i];
    const prevN = frames[i - 1].normal.clone();

    axis.crossVectors(prevT, currT);
    const sinLen = axis.length();
    if (sinLen > 1e-6) {
      axis.divideScalar(sinLen);
      const cosAngle = clamp(prevT.dot(currT), -1, 1);
      const angle = Math.acos(cosAngle);
      quat.setFromAxisAngle(axis, angle);
      prevN.applyQuaternion(quat);
    }
    // Re-orthonormalize
    const binormal = new THREE.Vector3().crossVectors(currT, prevN).normalize();
    const normal = new THREE.Vector3().crossVectors(binormal, currT).normalize();

    frames[i] = {
      position: points[i].clone(),
      tangent: currT,
      normal,
      binormal,
    };
  }

  return frames;
}

/**
 * Merges an array of indexed or non-indexed BufferGeometries into a single indexed BufferGeometry.
 * Preserves position, normal, uv, and optional vertex color attributes.
 */
export function mergeBufferGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geometries.length === 0) {
    return new THREE.BufferGeometry();
  }

  const hasColor = geometries.every((g) => g.getAttribute('color') !== undefined);
  const hasUv = geometries.every((g) => g.getAttribute('uv') !== undefined);

  let totalVerts = 0;
  let totalIndices = 0;

  for (const g of geometries) {
    const pos = g.getAttribute('position');
    if (!pos) continue;
    totalVerts += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;
  const indices = new Uint32Array(totalIndices);

  let vertOffset = 0;
  let indexOffset = 0;

  for (const g of geometries) {
    const pos = g.getAttribute('position');
    if (!pos) continue;
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    const norm = g.getAttribute('normal');
    const uv = hasUv ? g.getAttribute('uv') : null;
    const col = hasColor ? g.getAttribute('color') : null;

    for (let i = 0; i < pos.count; i++) {
      const v3 = (vertOffset + i) * 3;
      positions[v3] = pos.getX(i);
      positions[v3 + 1] = pos.getY(i);
      positions[v3 + 2] = pos.getZ(i);

      normals[v3] = norm.getX(i);
      normals[v3 + 1] = norm.getY(i);
      normals[v3 + 2] = norm.getZ(i);

      if (uvs && uv) {
        const v2 = (vertOffset + i) * 2;
        uvs[v2] = uv.getX(i);
        uvs[v2 + 1] = uv.getY(i);
      }

      if (colors && col) {
        colors[v3] = col.getX(i);
        colors[v3 + 1] = col.getY(i);
        colors[v3 + 2] = col.getZ(i);
      }
    }

    if (g.index) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i++) {
        indices[indexOffset + i] = idx.getX(i) + vertOffset;
      }
      indexOffset += idx.count;
    } else {
      for (let i = 0; i < pos.count; i++) {
        indices[indexOffset + i] = vertOffset + i;
      }
      indexOffset += pos.count;
    }

    vertOffset += pos.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) {
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  if (colors) {
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Helper to create a Quaternion rotating local +Y to align with `direction`,
 * with optional twist angle around that axis.
 */
export function quaternionFromUp(direction: THREE.Vector3, twistRad = 0): THREE.Quaternion {
  const dir = direction.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  if (Math.abs(twistRad) > 1e-6) {
    const twist = new THREE.Quaternion().setFromAxisAngle(dir, twistRad);
    q.premultiply(twist);
  }
  return q;
}

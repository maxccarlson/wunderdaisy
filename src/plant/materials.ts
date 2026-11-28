import * as THREE from 'three';
import { WunderdaisyPhenotype } from './phenotype';
import {
  createBractTextures,
  createLeafTextures,
  createRayFloretTextures,
  createStemTextures,
  TextureTriplet,
} from './textures';

export interface BotanicalMaterialSet {
  stem: THREE.MeshStandardMaterial;
  leaf: THREE.MeshPhysicalMaterial;
  bract: THREE.MeshStandardMaterial;
  receptacle: THREE.MeshStandardMaterial;
  rayFloret: THREE.MeshPhysicalMaterial;
  diskFloret: THREE.MeshStandardMaterial;
  diskStigma: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Builds calibrated PBR botanical materials for the given Wunderdaisy phenotype.
 * Every material and generated canvas texture is tracked for clean disposal.
 */
export function createBotanicalMaterials(phenotype: WunderdaisyPhenotype): BotanicalMaterialSet {
  const rayTex: TextureTriplet = createRayFloretTextures(phenotype.flowerColor);
  const leafTex: TextureTriplet = createLeafTextures(phenotype.leafShape);
  const stemTex: TextureTriplet = createStemTextures();
  const bractTex: TextureTriplet = createBractTextures(phenotype.flowerColor);

  const isPurple = phenotype.flowerColor === 'purple';

  const stem = new THREE.MeshStandardMaterial({
    map: stemTex.map,
    bumpMap: stemTex.bumpMap,
    bumpScale: 0.011,
    roughnessMap: stemTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.0,
    vertexColors: true,
  });

  const leaf = new THREE.MeshPhysicalMaterial({
    map: leafTex.map,
    bumpMap: leafTex.bumpMap,
    bumpScale: 0.018,
    roughnessMap: leafTex.roughnessMap,
    roughness: 0.74,
    metalness: 0.0,
    clearcoat: 0.02,
    clearcoatRoughness: 0.72,
    sheen: 0.12,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#5a7d3e'),
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const bract = new THREE.MeshStandardMaterial({
    map: bractTex.map,
    bumpMap: bractTex.bumpMap,
    bumpScale: 0.011,
    roughnessMap: bractTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const receptacle = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isPurple ? '#4d5d28' : '#565e26'),
    roughness: 0.78,
    metalness: 0.0,
    vertexColors: true,
  });

  const rayFloret = new THREE.MeshPhysicalMaterial({
    map: rayTex.map,
    bumpMap: rayTex.bumpMap,
    bumpScale: 0.009,
    roughnessMap: rayTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.0,
    sheen: 0.28,
    sheenRoughness: 0.66,
    sheenColor: new THREE.Color(isPurple ? '#b978f2' : '#ffcf38'),
    clearcoat: 0.0,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  // Note: diskFloret & diskStigma use per-instance colors on InstancedMesh (instanceColor),
  // so `vertexColors` is left false (except if baked on geometry—we keep base white and tint via instanceColor).
  const diskFloret = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.54,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const diskStigma = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.42,
    metalness: 0.0,
  });

  return {
    stem,
    leaf,
    bract,
    receptacle,
    rayFloret,
    diskFloret,
    diskStigma,
    dispose: () => {
      rayTex.dispose();
      leafTex.dispose();
      stemTex.dispose();
      bractTex.dispose();
      stem.dispose();
      leaf.dispose();
      bract.dispose();
      receptacle.dispose();
      rayFloret.dispose();
      diskFloret.dispose();
      diskStigma.dispose();
    },
  };
}

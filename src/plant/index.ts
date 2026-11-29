/**
 * Public entry point for the Wunderdaisy procedural 3D plant renderer.
 *
 * Pure Three.js + TypeScript with zero React or UI dependencies, designed
 * to be imported directly into a larger React/TypeScript breeding and
 * genetics application.
 */

export {
  DEFAULT_PHENOTYPE,
  DEFAULT_SPECIMEN_SEED,
  TRAIT_DEFINITIONS,
  formatSpecimenCode,
  isDefaultPhenotype,
} from './phenotype';

export type {
  FlowerColor,
  FlowerHeadSize,
  LeafShape,
  PlantForm,
  RayFloretShape,
  SpecimenMetrics,
  TraitDefinition,
  TraitKey,
  TraitOptionMeta,
  WunderdaisyBuildOptions,
  WunderdaisyPhenotype,
} from './phenotype';

export { buildWunderdaisy } from './buildWunderdaisy';
export type { BuiltWunderdaisy } from './buildWunderdaisy';

export { SeededRandom } from './random';
export { createBotanicalMaterials } from './materials';
export { clearProceduralTextureCache } from './textures';
export { buildPlantArchitecture } from './geometry/stems';
export { createLeafGeometry } from './geometry/leaves';
export { createReceptacleGeometry, createInvolucreGeometry, createSingleBractGeometry } from './geometry/bracts';
export { createSingleRayFloretGeometry, createRayFloretRingGeometry } from './geometry/rayFlorets';
export { createDiskFloretPrototypes, generateDiskFloretPlacements } from './geometry/diskFlorets';
export { buildCapitulum, computeCapitulumDimensions } from './geometry/capitulum';

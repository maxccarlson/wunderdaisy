/**
 * Core Mendelian genetics types for Wunderdaisy (W. mirabellia).
 *
 * Five unlinked autosomal loci with complete dominance map cleanly onto
 * `WunderdaisyPhenotype` from `src/plant/phenotype.ts` while keeping the
 * 3D renderer completely decoupled from genetics and gameplay.
 */

import type {
  FlowerColor,
  FlowerHeadSize,
  LeafShape,
  PlantForm,
  RayFloretShape,
  TraitKey,
  WunderdaisyPhenotype,
} from '../plant/phenotype.ts';

export type LocusSymbol = 'C' | 'S' | 'R' | 'L' | 'F';

export type FlowerColorAllele = 'C' | 'c';
export type FlowerHeadSizeAllele = 'S' | 's';
export type RayFloretShapeAllele = 'R' | 'r';
export type LeafShapeAllele = 'L' | 'l';
export type PlantFormAllele = 'F' | 'f';

export type AnyAllele =
  | FlowerColorAllele
  | FlowerHeadSizeAllele
  | RayFloretShapeAllele
  | LeafShapeAllele
  | PlantFormAllele;

/**
 * Canonical diploid allele pair at a single locus.
 * Heterozygotes are always normalized dominant-first: `[D, R]`.
 */
export type AllelePair<D extends string, R extends string> =
  | readonly [D, D]
  | readonly [D, R]
  | readonly [R, R];

export type Zygosity =
  | 'homozygous-dominant'
  | 'heterozygous'
  | 'homozygous-recessive';

export interface LocusAlleleMap {
  flowerColor: { dominant: 'C'; recessive: 'c'; allele: FlowerColorAllele };
  flowerHeadSize: { dominant: 'S'; recessive: 's'; allele: FlowerHeadSizeAllele };
  rayFloretShape: { dominant: 'R'; recessive: 'r'; allele: RayFloretShapeAllele };
  leafShape: { dominant: 'L'; recessive: 'l'; allele: LeafShapeAllele };
  plantForm: { dominant: 'F'; recessive: 'f'; allele: PlantFormAllele };
}

export type DominantAlleleFor<K extends TraitKey> = LocusAlleleMap[K]['dominant'];
export type RecessiveAlleleFor<K extends TraitKey> = LocusAlleleMap[K]['recessive'];
export type AlleleFor<K extends TraitKey> = LocusAlleleMap[K]['allele'];

export interface WunderdaisyGenotype {
  flowerColor: AllelePair<'C', 'c'>;
  flowerHeadSize: AllelePair<'S', 's'>;
  rayFloretShape: AllelePair<'R', 'r'>;
  leafShape: AllelePair<'L', 'l'>;
  plantForm: AllelePair<'F', 'f'>;
}

export interface WunderdaisyGamete {
  flowerColor: FlowerColorAllele;
  flowerHeadSize: FlowerHeadSizeAllele;
  rayFloretShape: RayFloretShapeAllele;
  leafShape: LeafShapeAllele;
  plantForm: PlantFormAllele;
}

export interface LocusDefinition<K extends TraitKey = TraitKey> {
  key: K;
  symbol: LocusSymbol;
  label: string;
  botanicalTerm: string;
  dominantAllele: DominantAlleleFor<K>;
  recessiveAllele: RecessiveAlleleFor<K>;
  dominantPhenotype: WunderdaisyPhenotype[K];
  recessivePhenotype: WunderdaisyPhenotype[K];
  dominantLabel: string;
  recessiveLabel: string;
}

export type SpecimenOrigin = 'wild-stock' | 'cross' | 'self' | 'clone' | 'cultivar';

export interface Specimen {
  id: string;
  label: string;
  seed: number;
  genotype: WunderdaisyGenotype;
  phenotype: WunderdaisyPhenotype;
  generation: number;
  origin: SpecimenOrigin;
  /** Sexual parent IDs (`[A, B]` for cross, `[P, P]` for self); `null` for wild stock and vegetative clones. */
  parentIds: [string, string] | null;
  /** Optional catalog variety ID for permanently banked delivered campaign cultivars. */
  varietyId?: string;
}

export type TargetTraits = Partial<WunderdaisyPhenotype>;

export type PhenotypeValueByTrait = {
  flowerColor: FlowerColor;
  flowerHeadSize: FlowerHeadSize;
  rayFloretShape: RayFloretShape;
  leafShape: LeafShape;
  plantForm: PlantForm;
};

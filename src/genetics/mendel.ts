/**
 * Mendelian inheritance engine for Wunderdaisy (W. mirabellia).
 *
 * Implements canonical 5-locus complete dominance, independent assortment
 * during gametogenesis, cross-pollination, self-pollination, and vegetative
 * cloning using the deterministic `SeededRandom` PRNG.
 */

import type { TraitKey, WunderdaisyPhenotype } from '../plant/phenotype.ts';
import type { SeededRandom } from '../plant/random.ts';
import type {
  AlleleFor,
  DominantAlleleFor,
  LocusDefinition,
  RecessiveAlleleFor,
  Specimen,
  SpecimenOrigin,
  TargetTraits,
  WunderdaisyGamete,
  WunderdaisyGenotype,
  Zygosity,
} from './types.ts';

export const TRAIT_KEYS: readonly TraitKey[] = [
  'flowerColor',
  'flowerHeadSize',
  'rayFloretShape',
  'leafShape',
  'plantForm',
] as const;

export const LOCUS_DEFINITION_MAP: { [K in TraitKey]: LocusDefinition<K> } = {
  flowerColor: {
    key: 'flowerColor',
    symbol: 'C',
    label: 'Flower Color',
    botanicalTerm: 'Ligule Pigmentation',
    dominantAllele: 'C',
    recessiveAllele: 'c',
    dominantPhenotype: 'purple',
    recessivePhenotype: 'golden-yellow',
    dominantLabel: 'Purple',
    recessiveLabel: 'Golden Yellow',
  },
  flowerHeadSize: {
    key: 'flowerHeadSize',
    symbol: 'S',
    label: 'Flower-Head Size',
    botanicalTerm: 'Capitulum Diameter',
    dominantAllele: 'S',
    recessiveAllele: 's',
    dominantPhenotype: 'large',
    recessivePhenotype: 'small',
    dominantLabel: 'Large',
    recessiveLabel: 'Small',
  },
  rayFloretShape: {
    key: 'rayFloretShape',
    symbol: 'R',
    label: 'Ray-Floret Shape',
    botanicalTerm: 'Ligule Morphology',
    dominantAllele: 'R',
    recessiveAllele: 'r',
    dominantPhenotype: 'broad-rounded',
    recessivePhenotype: 'narrow-elongated',
    dominantLabel: 'Broad & Rounded',
    recessiveLabel: 'Narrow & Elongated',
  },
  leafShape: {
    key: 'leafShape',
    symbol: 'L',
    label: 'Leaf Shape',
    botanicalTerm: 'Foliar Lamina',
    dominantAllele: 'L',
    recessiveAllele: 'l',
    dominantPhenotype: 'broad-ovate',
    recessivePhenotype: 'narrow-lance',
    dominantLabel: 'Broad & Ovate',
    recessiveLabel: 'Narrow & Lance-Shaped',
  },
  plantForm: {
    key: 'plantForm',
    symbol: 'F',
    label: 'Plant Form',
    botanicalTerm: 'Growth Habit',
    dominantAllele: 'F',
    recessiveAllele: 'f',
    dominantPhenotype: 'tall-upright',
    recessivePhenotype: 'compact-bushy',
    dominantLabel: 'Tall & Upright',
    recessiveLabel: 'Compact & Bushy',
  },
};

export const LOCUS_DEFINITIONS: readonly LocusDefinition[] = [
  LOCUS_DEFINITION_MAP.flowerColor,
  LOCUS_DEFINITION_MAP.flowerHeadSize,
  LOCUS_DEFINITION_MAP.rayFloretShape,
  LOCUS_DEFINITION_MAP.leafShape,
  LOCUS_DEFINITION_MAP.plantForm,
] as const;

export function getLocusDefinition<K extends TraitKey>(traitKey: K): LocusDefinition<K> {
  return LOCUS_DEFINITION_MAP[traitKey];
}

/**
 * Normalizes a pair of alleles at a locus so heterozygous pairs are always
 * ordered dominant-first (e.g., `['c', 'C']` -> `['C', 'c']`).
 */
export function normalizeAllelePair<K extends TraitKey>(
  traitKey: K,
  a: AlleleFor<K>,
  b: AlleleFor<K>
): WunderdaisyGenotype[K] {
  const locus = LOCUS_DEFINITION_MAP[traitKey];
  const dom = locus.dominantAllele as DominantAlleleFor<K>;
  const rec = locus.recessiveAllele as RecessiveAlleleFor<K>;

  if (a === dom && b === dom) {
    return [dom, dom] as unknown as WunderdaisyGenotype[K];
  }
  if (a === rec && b === rec) {
    return [rec, rec] as unknown as WunderdaisyGenotype[K];
  }
  return [dom, rec] as unknown as WunderdaisyGenotype[K];
}

export function normalizeGenotype(genotype: WunderdaisyGenotype): WunderdaisyGenotype {
  return {
    flowerColor: normalizeAllelePair('flowerColor', genotype.flowerColor[0], genotype.flowerColor[1]),
    flowerHeadSize: normalizeAllelePair(
      'flowerHeadSize',
      genotype.flowerHeadSize[0],
      genotype.flowerHeadSize[1]
    ),
    rayFloretShape: normalizeAllelePair(
      'rayFloretShape',
      genotype.rayFloretShape[0],
      genotype.rayFloretShape[1]
    ),
    leafShape: normalizeAllelePair('leafShape', genotype.leafShape[0], genotype.leafShape[1]),
    plantForm: normalizeAllelePair('plantForm', genotype.plantForm[0], genotype.plantForm[1]),
  };
}

export function cloneGenotype(genotype: WunderdaisyGenotype): WunderdaisyGenotype {
  return normalizeGenotype(genotype);
}

/**
 * Resolves the expressed phenotype at a single locus under complete dominance.
 */
export function resolveLocusPhenotype<K extends TraitKey>(
  traitKey: K,
  pair: WunderdaisyGenotype[K]
): WunderdaisyPhenotype[K] {
  const locus = LOCUS_DEFINITION_MAP[traitKey];
  const hasDominant = pair[0] === locus.dominantAllele || pair[1] === locus.dominantAllele;
  return hasDominant ? locus.dominantPhenotype : locus.recessivePhenotype;
}

/**
 * Pure genotype -> phenotype resolver across all 5 Wunderdaisy loci.
 */
export function resolvePhenotype(genotype: WunderdaisyGenotype): WunderdaisyPhenotype {
  return {
    flowerColor: resolveLocusPhenotype('flowerColor', genotype.flowerColor),
    flowerHeadSize: resolveLocusPhenotype('flowerHeadSize', genotype.flowerHeadSize),
    rayFloretShape: resolveLocusPhenotype('rayFloretShape', genotype.rayFloretShape),
    leafShape: resolveLocusPhenotype('leafShape', genotype.leafShape),
    plantForm: resolveLocusPhenotype('plantForm', genotype.plantForm),
  };
}

export function isDominantAllele(allele: string): boolean {
  return allele === allele.toUpperCase() && allele !== allele.toLowerCase();
}

export function getLocusZygosity(pair: readonly [string, string]): Zygosity {
  const firstDom = isDominantAllele(pair[0]);
  const secondDom = isDominantAllele(pair[1]);
  if (firstDom && secondDom) {
    return 'homozygous-dominant';
  }
  if (!firstDom && !secondDom) {
    return 'homozygous-recessive';
  }
  return 'heterozygous';
}

export function formatAllelePair(pair: readonly [string, string]): string {
  const firstDom = isDominantAllele(pair[0]);
  const secondDom = isDominantAllele(pair[1]);
  if (!firstDom && secondDom) {
    return `${pair[1]}${pair[0]}`;
  }
  return `${pair[0]}${pair[1]}`;
}

export function formatGenotypeString(genotype: WunderdaisyGenotype, separator = ' '): string {
  return [
    formatAllelePair(genotype.flowerColor),
    formatAllelePair(genotype.flowerHeadSize),
    formatAllelePair(genotype.rayFloretShape),
    formatAllelePair(genotype.leafShape),
    formatAllelePair(genotype.plantForm),
  ].join(separator);
}

export function isDominantPhenotypeValue<K extends TraitKey>(
  traitKey: K,
  value: WunderdaisyPhenotype[K]
): boolean {
  return LOCUS_DEFINITION_MAP[traitKey].dominantPhenotype === value;
}

export function getPhenotypeLabel<K extends TraitKey>(
  traitKey: K,
  value: WunderdaisyPhenotype[K]
): string {
  const locus = LOCUS_DEFINITION_MAP[traitKey];
  return value === locus.dominantPhenotype ? locus.dominantLabel : locus.recessiveLabel;
}

export function genotypesEqual(a: WunderdaisyGenotype, b: WunderdaisyGenotype): boolean {
  return (
    formatGenotypeString(a) === formatGenotypeString(b)
  );
}

export function phenotypesEqual(a: WunderdaisyPhenotype, b: WunderdaisyPhenotype): boolean {
  return (
    a.flowerColor === b.flowerColor &&
    a.flowerHeadSize === b.flowerHeadSize &&
    a.rayFloretShape === b.rayFloretShape &&
    a.leafShape === b.leafShape &&
    a.plantForm === b.plantForm
  );
}

export function matchesTargetTraits(
  phenotype: WunderdaisyPhenotype,
  targetTraits: TargetTraits
): boolean {
  for (const key of TRAIT_KEYS) {
    const desired = targetTraits[key];
    if (desired !== undefined && phenotype[key] !== desired) {
      return false;
    }
  }
  return true;
}

export function countMatchingTargets(
  phenotype: WunderdaisyPhenotype,
  targetTraits: TargetTraits
): {
  matched: number;
  total: number;
  perTrait: Partial<Record<TraitKey, boolean>>;
} {
  let matched = 0;
  let total = 0;
  const perTrait: Partial<Record<TraitKey, boolean>> = {};

  for (const key of TRAIT_KEYS) {
    const desired = targetTraits[key];
    if (desired !== undefined) {
      total += 1;
      const isMatch = phenotype[key] === desired;
      perTrait[key] = isMatch;
      if (isMatch) {
        matched += 1;
      }
    }
  }

  return { matched, total, perTrait };
}

/**
 * Samples a single haploid gamete via independent 50/50 Mendelian segregation
 * at each of the five loci.
 */
export function sampleGamete(
  genotype: WunderdaisyGenotype,
  rng: SeededRandom
): WunderdaisyGamete {
  return {
    flowerColor: rng.chance(0.5) ? genotype.flowerColor[0] : genotype.flowerColor[1],
    flowerHeadSize: rng.chance(0.5) ? genotype.flowerHeadSize[0] : genotype.flowerHeadSize[1],
    rayFloretShape: rng.chance(0.5) ? genotype.rayFloretShape[0] : genotype.rayFloretShape[1],
    leafShape: rng.chance(0.5) ? genotype.leafShape[0] : genotype.leafShape[1],
    plantForm: rng.chance(0.5) ? genotype.plantForm[0] : genotype.plantForm[1],
  };
}

/**
 * Combines two haploid gametes into a canonically normalized diploid genotype.
 */
export function combineGametes(
  gameteA: WunderdaisyGamete,
  gameteB: WunderdaisyGamete
): WunderdaisyGenotype {
  return {
    flowerColor: normalizeAllelePair('flowerColor', gameteA.flowerColor, gameteB.flowerColor),
    flowerHeadSize: normalizeAllelePair(
      'flowerHeadSize',
      gameteA.flowerHeadSize,
      gameteB.flowerHeadSize
    ),
    rayFloretShape: normalizeAllelePair(
      'rayFloretShape',
      gameteA.rayFloretShape,
      gameteB.rayFloretShape
    ),
    leafShape: normalizeAllelePair('leafShape', gameteA.leafShape, gameteB.leafShape),
    plantForm: normalizeAllelePair('plantForm', gameteA.plantForm, gameteB.plantForm),
  };
}

export function createSpecimen(params: {
  id: string;
  label: string;
  seed: number;
  genotype: WunderdaisyGenotype;
  generation: number;
  origin: SpecimenOrigin;
  parentIds: [string, string] | null;
  varietyId?: string;
}): Specimen {
  const normalized = normalizeGenotype(params.genotype);
  const specimen: Specimen = {
    id: params.id,
    label: params.label,
    seed: params.seed >>> 0 || 1,
    genotype: normalized,
    phenotype: resolvePhenotype(normalized),
    generation: params.generation,
    origin: params.origin,
    parentIds: params.parentIds ? [params.parentIds[0], params.parentIds[1]] : null,
  };
  if (params.varietyId !== undefined) {
    specimen.varietyId = params.varietyId;
  }
  return specimen;
}

/**
 * Produces a fresh visual specimen seed from `rng` in `[1, 2^31 - 1]`.
 */
export function nextVisualSeed(rng: SeededRandom): number {
  return rng.int(1000, 2147483646);
}

/**
 * Cross-pollinates `parentA` and `parentB`, producing a new F(n+1) specimen
 * with a fresh deterministic visual seed.
 */
export function crossPollinate(
  parentA: Specimen,
  parentB: Specimen,
  rng: SeededRandom,
  nextId: string,
  label?: string
): Specimen {
  const gameteA = sampleGamete(parentA.genotype, rng);
  const gameteB = sampleGamete(parentB.genotype, rng);
  const genotype = combineGametes(gameteA, gameteB);
  const generation = Math.max(parentA.generation, parentB.generation) + 1;

  return createSpecimen({
    id: nextId,
    label: label ?? `F${generation}-${nextId.toUpperCase()}`,
    seed: nextVisualSeed(rng),
    genotype,
    generation,
    origin: 'cross',
    parentIds: [parentA.id, parentB.id],
  });
}

/**
 * Self-pollinates a single parent (`parent × parent`), drawing two independent
 * gametes from the same parent genotype.
 */
export function selfPollinate(
  parent: Specimen,
  rng: SeededRandom,
  nextId: string,
  label?: string
): Specimen {
  const gameteA = sampleGamete(parent.genotype, rng);
  const gameteB = sampleGamete(parent.genotype, rng);
  const genotype = combineGametes(gameteA, gameteB);
  const generation = parent.generation + 1;

  return createSpecimen({
    id: nextId,
    label: label ?? `F${generation}-${nextId.toUpperCase()}`,
    seed: nextVisualSeed(rng),
    genotype,
    generation,
    origin: 'self',
    parentIds: [parent.id, parent.id],
  });
}

/**
 * Produces an exact vegetative cutting clone of `source` with identical
 * `genotype`, `phenotype`, and visual `seed`.
 */
export function cloneSpecimen(
  source: Specimen,
  nextCloneNumber: number,
  nextId?: string
): Specimen {
  const padded = String(nextCloneNumber).padStart(2, '0');
  const label = `CLN-${padded}`;
  const id = nextId ?? `clone-${padded}-${source.id}`;

  return createSpecimen({
    id,
    label,
    seed: source.seed,
    genotype: cloneGenotype(source.genotype),
    generation: source.generation,
    origin: 'clone',
    parentIds: null,
  });
}

/**
 * Returns all 3 canonical diploid allele pairs for a given locus:
 * `[TT, Tt, tt]`.
 */
export function getAllLocusGenotypes<K extends TraitKey>(
  traitKey: K
): readonly [WunderdaisyGenotype[K], WunderdaisyGenotype[K], WunderdaisyGenotype[K]] {
  const locus = LOCUS_DEFINITION_MAP[traitKey];
  const d = locus.dominantAllele;
  const r = locus.recessiveAllele;
  return [
    [d, d] as unknown as WunderdaisyGenotype[K],
    [d, r] as unknown as WunderdaisyGenotype[K],
    [r, r] as unknown as WunderdaisyGenotype[K],
  ] as const;
}

/**
 * Enumerates all 3^5 = 243 canonical Wunderdaisy genotypes.
 */
export function enumerateAllGenotypes(): WunderdaisyGenotype[] {
  const colors = getAllLocusGenotypes('flowerColor');
  const sizes = getAllLocusGenotypes('flowerHeadSize');
  const rays = getAllLocusGenotypes('rayFloretShape');
  const leaves = getAllLocusGenotypes('leafShape');
  const forms = getAllLocusGenotypes('plantForm');

  const all: WunderdaisyGenotype[] = [];
  for (const flowerColor of colors) {
    for (const flowerHeadSize of sizes) {
      for (const rayFloretShape of rays) {
        for (const leafShape of leaves) {
          for (const plantForm of forms) {
            all.push({
              flowerColor,
              flowerHeadSize,
              rayFloretShape,
              leafShape,
              plantForm,
            });
          }
        }
      }
    }
  }
  return all;
}

/**
 * Constrained Solvable Starting Specimen Generator & Mendelian Validator.
 *
 * Guarantees two strict invariants for every contract's starting pair (Slot A, Slot B):
 * 1. Negative Constraint: Neither Slot A nor Slot B already satisfies `contract.targetTraits`.
 * 2. Positive Solvability Invariant: Across the combined diploid allele pool of
 *    Slot A and Slot B, every dominant allele (`T`) required by a dominant target
 *    and every recessive allele (`t`) required by a recessive target appears at least
 *    once, making the target phenotype 100% reachable via cross-pollination,
 *    self-pollination, and intermediate cloning.
 */

import type { TraitKey } from '../plant/phenotype.ts';
import { isDefaultPhenotype } from '../plant/phenotype.ts';
import type { SeededRandom } from '../plant/random.ts';
import type {
  AllelePair,
  Specimen,
  TargetTraits,
  WunderdaisyGenotype,
} from '../genetics/types.ts';
import {
  cloneGenotype,
  createSpecimen,
  genotypesEqual,
  getAllLocusGenotypes,
  getLocusDefinition,
  getLocusZygosity,
  getPhenotypeLabel,
  isDominantPhenotypeValue,
  matchesTargetTraits,
  nextVisualSeed,
  TRAIT_KEYS,
} from '../genetics/mendel.ts';
import { getVarietyById } from '../varieties/catalog.ts';
import type {
  ContractDefinition,
  ContractPoolSolvabilityReport,
  ContractSolvabilityReport,
  MissingAlleleIssue,
} from './types.ts';

function pairContainsAllele(pair: readonly [string, string], allele: string): boolean {
  return pair[0] === allele || pair[1] === allele;
}

/**
 * Validates that a contract's `targetTraits` specification can mathematically
 * admit a solvable starting pair without violating the negative constraint.
 */
export function validateContractTargets(targetTraits: TargetTraits): {
  valid: boolean;
  reason?: string;
} {
  const keys = TRAIT_KEYS.filter((k) => targetTraits[k] !== undefined);
  if (keys.length === 0) {
    return { valid: false, reason: 'Contract must specify at least 1 target trait.' };
  }
  if (keys.length === 1) {
    const key = keys[0];
    const value = targetTraits[key]!;
    if (isDominantPhenotypeValue(key, value)) {
      return {
        valid: false,
        reason: `1-trait contract on '${key}' cannot target dominant phenotype '${value}' without either pre-solving a parent or omitting the dominant allele.`,
      };
    }
  }
  return { valid: true };
}

/**
 * Runtime and test validator checking both the negative constraint and
 * positive allele-pool solvability invariant for a `(parentA, parentB)` pair.
 */
export function verifyContractPairSolvable(
  contract: Pick<ContractDefinition, 'targetTraits'>,
  parentA: Specimen,
  parentB: Specimen
): ContractSolvabilityReport {
  const reasons: string[] = [];
  const missingAlleles: MissingAlleleIssue[] = [];

  const targetCheck = validateContractTargets(contract.targetTraits);
  if (!targetCheck.valid && targetCheck.reason) {
    reasons.push(targetCheck.reason);
  }

  const parentAMatchesTarget = matchesTargetTraits(parentA.phenotype, contract.targetTraits);
  const parentBMatchesTarget = matchesTargetTraits(parentB.phenotype, contract.targetTraits);

  if (parentAMatchesTarget) {
    reasons.push('Starting specimen Slot A already satisfies all target traits.');
  }
  if (parentBMatchesTarget) {
    reasons.push('Starting specimen Slot B already satisfies all target traits.');
  }

  for (const key of TRAIT_KEYS) {
    const desired = contract.targetTraits[key];
    if (desired === undefined) continue;

    const locus = getLocusDefinition(key);
    const wantsDominant = isDominantPhenotypeValue(key, desired);
    const requiredAllele = wantsDominant ? locus.dominantAllele : locus.recessiveAllele;

    const hasInA = pairContainsAllele(parentA.genotype[key], requiredAllele);
    const hasInB = pairContainsAllele(parentB.genotype[key], requiredAllele);

    if (!hasInA && !hasInB) {
      missingAlleles.push({
        traitKey: key,
        requiredAllele,
        requiredPhenotype: desired,
      });
      reasons.push(
        `Combined allele pool lacks required allele '${requiredAllele}' for ${key} (${desired}).`
      );
    }
  }

  return {
    valid: reasons.length === 0,
    parentAMatchesTarget,
    parentBMatchesTarget,
    missingAlleles,
    reasons,
  };
}

function pickRandom<T>(items: readonly T[], rng: SeededRandom): T {
  return items[rng.int(0, items.length - 1)];
}

/**
 * Natural Hardy-Weinberg-like sampling for non-target loci:
 * 25% homozygous dominant, 50% heterozygous, 25% homozygous recessive.
 */
function sampleNaturalLocusPair<K extends TraitKey>(
  traitKey: K,
  rng: SeededRandom
): WunderdaisyGenotype[K] {
  const [dom, het, rec] = getAllLocusGenotypes(traitKey);
  const roll = rng.next();
  if (roll < 0.25) return dom;
  if (roll < 0.75) return het;
  return rec;
}

/**
 * Generates a pair of diploid allele pairs `(pairA, pairB)` for a single target
 * locus satisfying allele sufficiency and optional forced-failure constraints.
 */
function sampleTargetLocusPairs<K extends TraitKey>(
  traitKey: K,
  wantsDominant: boolean,
  failA: boolean,
  failB: boolean,
  rng: SeededRandom
): [WunderdaisyGenotype[K], WunderdaisyGenotype[K]] {
  const [dom, het, rec] = getAllLocusGenotypes(traitKey);

  if (wantsDominant) {
    if (failA && failB) {
      throw new Error(
        `Cannot force both parents to fail dominant target on locus '${traitKey}'.`
      );
    }
    if (failA) {
      // A must express recessive (tt); B must provide dominant (TT or Tt)
      const pairB = rng.chance(0.45) ? dom : het;
      return [rec, pairB];
    }
    if (failB) {
      // B must express recessive (tt); A must provide dominant (TT or Tt)
      const pairA = rng.chance(0.45) ? dom : het;
      return [pairA, rec];
    }
    // Neither forced to fail: any pair where at least one parent has T (not [rec, rec])
    const candidates: Array<[WunderdaisyGenotype[K], WunderdaisyGenotype[K]]> = [
      [dom, dom],
      [dom, het],
      [het, dom],
      [het, het],
      [dom, rec],
      [rec, dom],
      [het, rec],
      [rec, het],
    ];
    return pickRandom(candidates, rng);
  }

  // Target wants recessive (tt): need at least one 't' across (A, B)
  if (failA && failB) {
    // Both express dominant (TT or Tt), at least one is carrier Tt
    const candidates: Array<[WunderdaisyGenotype[K], WunderdaisyGenotype[K]]> = [
      [het, dom],
      [dom, het],
      [het, het],
    ];
    return pickRandom(candidates, rng);
  }
  if (failA) {
    // A expresses dominant (TT or Tt); combined pool must contain 't'
    const candidates: Array<[WunderdaisyGenotype[K], WunderdaisyGenotype[K]]> = [
      [dom, het],
      [dom, rec],
      [het, dom],
      [het, het],
      [het, rec],
    ];
    return pickRandom(candidates, rng);
  }
  if (failB) {
    // B expresses dominant (TT or Tt); combined pool must contain 't'
    const candidates: Array<[WunderdaisyGenotype[K], WunderdaisyGenotype[K]]> = [
      [het, dom],
      [rec, dom],
      [dom, het],
      [het, het],
      [rec, het],
    ];
    return pickRandom(candidates, rng);
  }

  // Neither forced to fail: any pair except [dom, dom]
  const candidates: Array<[WunderdaisyGenotype[K], WunderdaisyGenotype[K]]> = [
    [dom, het],
    [het, dom],
    [dom, rec],
    [rec, dom],
    [het, het],
    [het, rec],
    [rec, het],
    [rec, rec],
  ];
  return pickRandom(candidates, rng);
}

export interface GenerateStartingPairOptions {
  idPrefix?: string;
}

/**
 * Generates two randomized starting specimens (`[Slot A, Slot B]`) guaranteed
 * to satisfy both the negative constraint (neither pre-solved) and the positive
 * Mendelian allele-sufficiency invariant.
 */
export function generateStartingPair(
  contract: ContractDefinition,
  rng: SeededRandom,
  options?: GenerateStartingPairOptions
): [Specimen, Specimen] {
  const targetCheck = validateContractTargets(contract.targetTraits);
  if (!targetCheck.valid) {
    throw new Error(targetCheck.reason ?? 'Invalid contract target specification.');
  }

  const targetKeys = TRAIT_KEYS.filter((k) => contract.targetTraits[k] !== undefined);
  const recessiveTargetKeys = targetKeys.filter(
    (k) => !isDominantPhenotypeValue(k, contract.targetTraits[k]!)
  );

  // Pick a guaranteed failing target locus for Slot A (`failKeyA`) and Slot B (`failKeyB`).
  // On 1-trait contracts (always recessive), failKeyA === failKeyB.
  // On 2+ trait contracts, we prefer distinct failing loci so Slot A and Slot B complement
  // each other naturally, while still allowing shared recessive failure when both are carriers.
  let failKeyA: TraitKey;
  let failKeyB: TraitKey;

  if (targetKeys.length === 1) {
    failKeyA = targetKeys[0];
    failKeyB = targetKeys[0];
  } else {
    failKeyA = pickRandom(targetKeys, rng);
    const otherKeys = targetKeys.filter((k) => k !== failKeyA);
    const canShareFailKey = recessiveTargetKeys.includes(failKeyA);
    if (canShareFailKey && rng.chance(0.25)) {
      failKeyB = failKeyA;
    } else {
      failKeyB = pickRandom(otherKeys, rng);
    }
  }

  const genotypeA: Partial<Record<TraitKey, AllelePair<string, string>>> = {};
  const genotypeB: Partial<Record<TraitKey, AllelePair<string, string>>> = {};

  for (const key of TRAIT_KEYS) {
    const desired = contract.targetTraits[key];
    if (desired !== undefined) {
      const wantsDominant = isDominantPhenotypeValue(key, desired);
      const [pairA, pairB] = sampleTargetLocusPairs(
        key,
        wantsDominant,
        key === failKeyA,
        key === failKeyB,
        rng
      );
      genotypeA[key] = pairA;
      genotypeB[key] = pairB;
    } else {
      genotypeA[key] = sampleNaturalLocusPair(key, rng);
      genotypeB[key] = sampleNaturalLocusPair(key, rng);
    }
  }

  const builtGenotypeA = genotypeA as unknown as WunderdaisyGenotype;
  const builtGenotypeB = genotypeB as unknown as WunderdaisyGenotype;

  // Avoid genetically identical starting clones if non-target loci exist to vary
  const nonTargetKeys = TRAIT_KEYS.filter((k) => contract.targetTraits[k] === undefined);
  if (nonTargetKeys.length > 0 && genotypesEqual(builtGenotypeA, builtGenotypeB)) {
    const tweakKey = pickRandom(nonTargetKeys, rng);
    const allPairs = getAllLocusGenotypes(tweakKey);
    const current = builtGenotypeB[tweakKey];
    const alternatives = allPairs.filter(
      (p) => p[0] !== current[0] || p[1] !== current[1]
    );
    (builtGenotypeB as unknown as Record<TraitKey, AllelePair<string, string>>)[tweakKey] =
      pickRandom(alternatives, rng);
  }

  const prefix = options?.idPrefix ?? contract.id;
  const seedA = nextVisualSeed(rng);
  let seedB = nextVisualSeed(rng);
  if (seedB === seedA) {
    seedB = ((seedB + 7919) >>> 0) || 1001;
  }

  const parentA = createSpecimen({
    id: `${prefix}-stock-a`,
    label: 'STOCK-A',
    seed: seedA,
    genotype: builtGenotypeA,
    generation: 0,
    origin: 'wild-stock',
    parentIds: null,
  });

  const parentB = createSpecimen({
    id: `${prefix}-stock-b`,
    label: 'STOCK-B',
    seed: seedB,
    genotype: builtGenotypeB,
    generation: 0,
    origin: 'wild-stock',
    parentIds: null,
  });

  const verification = verifyContractPairSolvable(contract, parentA, parentB);
  if (!verification.valid) {
    throw new Error(
      `Internal invariant violation in generateStartingPair for '${contract.id}': ${verification.reasons.join('; ')}`
    );
  }

  return [parentA, parentB];
}

/**
 * Validates that a set of `targetTraits` is mathematically solvable from the
 * combined allele pool of `pool` AND is NOT already satisfied by any specimen
 * currently in `pool`.
 */
export function verifyContractPoolSolvable(
  targetTraits: TargetTraits,
  pool: readonly Specimen[]
): ContractPoolSolvabilityReport {
  const reasons: string[] = [];
  const missingAlleles: MissingAlleleIssue[] = [];
  const matchingSpecimenIds: string[] = [];

  const targetCheck = validateContractTargets(targetTraits);
  if (!targetCheck.valid && targetCheck.reason) {
    reasons.push(targetCheck.reason);
  }

  if (pool.length === 0) {
    reasons.push('Permanent specimen pool is empty.');
  }

  for (const specimen of pool) {
    if (matchesTargetTraits(specimen.phenotype, targetTraits)) {
      matchingSpecimenIds.push(specimen.id);
    }
  }

  if (matchingSpecimenIds.length > 0) {
    reasons.push(
      `Permanent stock already contains ${matchingSpecimenIds.length} specimen(s) matching all target traits.`
    );
  }

  for (const key of TRAIT_KEYS) {
    const desired = targetTraits[key];
    if (desired === undefined) continue;

    const locus = getLocusDefinition(key);
    const wantsDominant = isDominantPhenotypeValue(key, desired);
    const requiredAllele = wantsDominant ? locus.dominantAllele : locus.recessiveAllele;

    const foundInPool = pool.some((specimen) =>
      pairContainsAllele(specimen.genotype[key], requiredAllele)
    );

    if (!foundInPool) {
      missingAlleles.push({
        traitKey: key,
        requiredAllele,
        requiredPhenotype: desired,
      });
      reasons.push(
        `Permanent stock allele pool lacks required allele '${requiredAllele}' for ${key} (${desired}).`
      );
    }
  }

  return {
    valid: reasons.length === 0,
    matchingSpecimenIds,
    missingAlleles,
    reasons,
  };
}

/**
 * Generates the Campaign Contract 1 starting pair: two wild-stock specimens both
 * expressing the wild-type default phenotype (`WD-PU-LG-BR-OV-TU`, all dominant
 * traits), each with varying homozygous-dominant (`TT`) vs. heterozygous (`Tt`)
 * loci, while guaranteeing that all 5 recessive alleles (`c, s, r, l, f`) appear
 * at least once across the pair so every campaign cultivar remains breedable.
 */
export function generateCampaignWildStockPair(
  rng: SeededRandom,
  options?: GenerateStartingPairOptions
): [Specimen, Specimen] {
  const genotypeA: Partial<Record<TraitKey, AllelePair<string, string>>> = {};
  const genotypeB: Partial<Record<TraitKey, AllelePair<string, string>>> = {};

  for (const key of TRAIT_KEYS) {
    const [dom, het] = getAllLocusGenotypes(key);
    const choices: Array<[AllelePair<string, string>, AllelePair<string, string>]> = [
      [het, dom],
      [dom, het],
      [het, het],
    ];
    const [pairA, pairB] = pickRandom(choices, rng);
    genotypeA[key] = pairA;
    genotypeB[key] = pairB;
  }

  const getHetKeys = (g: Partial<Record<TraitKey, AllelePair<string, string>>>): TraitKey[] =>
    TRAIT_KEYS.filter((k) => getLocusZygosity(g[k]!) === 'heterozygous');

  // Ensure each parent has at least 1 heterozygous locus (not all TT)
  if (getHetKeys(genotypeA).length === 0) {
    const k = pickRandom(TRAIT_KEYS, rng);
    const [dom, het] = getAllLocusGenotypes(k);
    genotypeA[k] = het;
    genotypeB[k] = dom;
  }
  if (getHetKeys(genotypeB).length === 0) {
    const k = pickRandom(TRAIT_KEYS, rng);
    const [dom, het] = getAllLocusGenotypes(k);
    genotypeA[k] = dom;
    genotypeB[k] = het;
  }

  // Ensure each parent also has at least 1 homozygous dominant locus (varying TT vs Tt)
  if (getHetKeys(genotypeA).length === TRAIT_KEYS.length) {
    const bHetKeys = getHetKeys(genotypeB);
    const k = pickRandom(bHetKeys, rng);
    const [dom] = getAllLocusGenotypes(k);
    genotypeA[k] = dom;
  }
  if (getHetKeys(genotypeB).length === TRAIT_KEYS.length) {
    const aHetKeys = getHetKeys(genotypeA);
    const k = pickRandom(aHetKeys, rng);
    const [dom] = getAllLocusGenotypes(k);
    genotypeB[k] = dom;
  }

  const builtGenotypeA = genotypeA as unknown as WunderdaisyGenotype;
  const builtGenotypeB = genotypeB as unknown as WunderdaisyGenotype;

  const prefix = options?.idPrefix ?? 'campaign-wild';
  const seedA = nextVisualSeed(rng);
  let seedB = nextVisualSeed(rng);
  if (seedB === seedA) {
    seedB = ((seedB + 7919) >>> 0) || 1001;
  }

  const stockA = createSpecimen({
    id: `${prefix}-stock-a`,
    label: 'STOCK-A',
    seed: seedA,
    genotype: builtGenotypeA,
    generation: 0,
    origin: 'wild-stock',
    parentIds: null,
  });

  const stockB = createSpecimen({
    id: `${prefix}-stock-b`,
    label: 'STOCK-B',
    seed: seedB,
    genotype: builtGenotypeB,
    generation: 0,
    origin: 'wild-stock',
    parentIds: null,
  });

  // Assert strict wild-type and full-campaign allele-pool invariants
  if (!isDefaultPhenotype(stockA.phenotype) || !isDefaultPhenotype(stockB.phenotype)) {
    throw new Error('Campaign wild stock must express the default phenotype WD-PU-LG-BR-OV-TU.');
  }
  if (genotypesEqual(stockA.genotype, stockB.genotype)) {
    throw new Error('Campaign wild stock parents must not be genetically identical.');
  }
  for (const key of TRAIT_KEYS) {
    const locus = getLocusDefinition(key);
    const hasRec =
      pairContainsAllele(stockA.genotype[key], locus.recessiveAllele) ||
      pairContainsAllele(stockB.genotype[key], locus.recessiveAllele);
    if (!hasRec) {
      throw new Error(
        `Campaign wild stock pair missing required recessive allele '${locus.recessiveAllele}' at '${key}'.`
      );
    }
  }

  return [stockA, stockB];
}

function cloneSpecimenData(specimen: Specimen): Specimen {
  const copy: Specimen = {
    ...specimen,
    genotype: cloneGenotype(specimen.genotype),
    phenotype: { ...specimen.phenotype },
    parentIds: specimen.parentIds ? [specimen.parentIds[0], specimen.parentIds[1]] : null,
  };
  return copy;
}

/**
 * Deterministically selects two distinct varieties from the permanent campaign
 * clone pool to populate Parent Slot A and Parent Slot B on subsequent contracts.
 */
export function selectRandomParentPair(
  permanentPool: readonly Specimen[],
  rng: SeededRandom
): [Specimen, Specimen] {
  if (permanentPool.length < 2) {
    throw new Error(
      `Cannot select a parent pair from permanent pool of size ${permanentPool.length}.`
    );
  }
  const indexA = rng.int(0, permanentPool.length - 1);
  let indexB = rng.int(0, permanentPool.length - 2);
  if (indexB >= indexA) {
    indexB += 1;
  }
  return [cloneSpecimenData(permanentPool[indexA]), cloneSpecimenData(permanentPool[indexB])];
}

function enumerateKeyCombinations(keys: readonly TraitKey[], size: number): TraitKey[][] {
  if (size === 0) return [[]];
  if (size > keys.length) return [];
  const results: TraitKey[][] = [];
  const current: TraitKey[] = [];

  const backtrack = (start: number) => {
    if (current.length === size) {
      results.push([...current]);
      return;
    }
    for (let i = start; i <= keys.length - (size - current.length); i++) {
      current.push(keys[i]);
      backtrack(i + 1);
      current.pop();
    }
  };
  backtrack(0);
  return results;
}

function enumerateTraitAssignments(keys: readonly TraitKey[]): TargetTraits[] {
  let results: TargetTraits[] = [{}];
  for (const key of keys) {
    const locus = getLocusDefinition(key);
    const next: TargetTraits[] = [];
    for (const partial of results) {
      next.push({
        ...partial,
        [key]: locus.dominantPhenotype,
      });
      next.push({
        ...partial,
        [key]: locus.recessivePhenotype,
      });
    }
    results = next;
  }
  return results;
}

function hasAtLeastOneRecessiveTarget(targetTraits: TargetTraits): boolean {
  return TRAIT_KEYS.some((key) => {
    const val = targetTraits[key];
    return val !== undefined && !isDominantPhenotypeValue(key, val);
  });
}

function formatTraitList(targetTraits: TargetTraits): string {
  const parts: string[] = [];
  for (const key of TRAIT_KEYS) {
    const val = targetTraits[key];
    if (val !== undefined) {
      parts.push(getPhenotypeLabel(key, val));
    }
  }
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

/**
 * Resolves a curated campaign contract against the player's current permanent
 * clone tray (`permanentPool`).
 *
 * - If the curated `targetTraits` are solvable from `permanentPool` AND no
 *   specimen in `permanentPool` already satisfies them, returns `baseContract`
 *   unchanged.
 * - Otherwise, keeps the curated client/variety identity and calculates adapted
 *   sought traits (first by adding the minimum number of extra traits while
 *   preserving all curated signature traits; falling back to minimal trait
 *   adjustment only if every extension is already present in `permanentPool`).
 */
export function resolveCampaignContractForPool(
  baseContract: ContractDefinition,
  permanentPool: readonly Specimen[],
  rng: SeededRandom
): ContractDefinition {
  const initialReport = verifyContractPoolSolvable(baseContract.targetTraits, permanentPool);
  if (initialReport.valid) {
    return baseContract;
  }

  const variety = getVarietyById(baseContract.varietyId);
  const archetype = variety?.archetypePhenotype;

  // Phase 1: Preserve all curated base traits and add the fewest extra traits needed
  if (initialReport.missingAlleles.length === 0) {
    const unusedKeys = TRAIT_KEYS.filter((k) => baseContract.targetTraits[k] === undefined);

    for (let extraCount = 1; extraCount <= unusedKeys.length; extraCount++) {
      const keyCombos = enumerateKeyCombinations(unusedKeys, extraCount);
      let bestScore = -1;
      let bestCandidates: TargetTraits[] = [];

      for (const extraKeys of keyCombos) {
        const assignments = enumerateTraitAssignments(extraKeys);
        for (const extraTraits of assignments) {
          const candidate: TargetTraits = { ...baseContract.targetTraits, ...extraTraits };
          if (!hasAtLeastOneRecessiveTarget(candidate)) continue;
          if (!verifyContractPoolSolvable(candidate, permanentPool).valid) continue;

          let score = 0;
          if (archetype) {
            for (const k of extraKeys) {
              if (candidate[k] === archetype[k]) score += 1;
            }
          }

          if (score > bestScore) {
            bestScore = score;
            bestCandidates = [candidate];
          } else if (score === bestScore) {
            bestCandidates.push(candidate);
          }
        }
      }

      if (bestCandidates.length > 0) {
        const chosen = pickRandom(bestCandidates, rng);
        const addedLabels = TRAIT_KEYS.filter(
          (k) => baseContract.targetTraits[k] === undefined && chosen[k] !== undefined
        ).map((k) => `${getLocusDefinition(k).label}: ${getPhenotypeLabel(k, chosen[k]!)}`);

        const adaptedTargetNote = `Your permanent stock already matched the base traits — specification expanded with ${addedLabels.join(' and ')}.`;
        return {
          ...baseContract,
          targetTraits: chosen,
          adaptedTargetNote,
        };
      }
    }
  }

  // Phase 2: Minimal adjustment (e.g., all 5 traits of Contract 10 already exist in permanent stock)
  const baseKeys = TRAIT_KEYS.filter((k) => baseContract.targetTraits[k] !== undefined);
  const minSize = Math.max(1, baseKeys.length);

  for (let size = minSize; size <= TRAIT_KEYS.length; size++) {
    const keyCombos = enumerateKeyCombinations(TRAIT_KEYS, size);
    let bestScore = -1;
    let bestCandidates: TargetTraits[] = [];

    for (const keys of keyCombos) {
      const assignments = enumerateTraitAssignments(keys);
      for (const candidate of assignments) {
        if (!hasAtLeastOneRecessiveTarget(candidate)) continue;
        if (!verifyContractPoolSolvable(candidate, permanentPool).valid) continue;

        let score = 0;
        for (const k of keys) {
          if (baseContract.targetTraits[k] !== undefined) {
            score += baseContract.targetTraits[k] === candidate[k] ? 10 : 2;
          } else if (archetype && archetype[k] === candidate[k]) {
            score += 1;
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestCandidates = [candidate];
        } else if (score === bestScore) {
          bestCandidates.push(candidate);
        }
      }
    }

    if (bestCandidates.length > 0) {
      const chosen = pickRandom(bestCandidates, rng);
      const summary = formatTraitList(chosen);
      const adaptedTargetNote = `Your permanent stock already held the base phenotype — client revised sought traits to ${summary}.`;
      return {
        ...baseContract,
        targetTraits: chosen,
        adaptedTargetNote,
      };
    }
  }

  throw new Error(
    `Unable to resolve a valid non-pre-solved contract target for '${baseContract.id}' from permanent pool of size ${permanentPool.length}.`
  );
}

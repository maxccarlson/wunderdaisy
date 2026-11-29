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
import type { SeededRandom } from '../plant/random.ts';
import type {
  AllelePair,
  Specimen,
  TargetTraits,
  WunderdaisyGenotype,
} from '../genetics/types.ts';
import {
  createSpecimen,
  genotypesEqual,
  getAllLocusGenotypes,
  getLocusDefinition,
  isDominantPhenotypeValue,
  matchesTargetTraits,
  nextVisualSeed,
  TRAIT_KEYS,
} from '../genetics/mendel.ts';
import type {
  ContractDefinition,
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

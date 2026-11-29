/**
 * Analytical Mendelian Punnett Square & multi-locus probability engine.
 *
 * Computes exact 2x2 gamete grids per locus, exact genotype/phenotype
 * distributions, multi-trait joint match probabilities (product rule for
 * unlinked loci), expected pollination counts, and contextual breeding hints.
 */

import type { TraitKey, WunderdaisyPhenotype } from '../plant/phenotype.ts';
import type {
  AlleleFor,
  LocusDefinition,
  Specimen,
  TargetTraits,
  WunderdaisyGenotype,
  Zygosity,
} from './types.ts';
import {
  formatAllelePair,
  getLocusDefinition,
  getLocusZygosity,
  getPhenotypeLabel,
  isDominantPhenotypeValue,
  normalizeAllelePair,
  resolveLocusPhenotype,
  TRAIT_KEYS,
} from './mendel.ts';

export type CrossMode = 'cross' | 'self-a' | 'self-b';

export interface PunnettCell<K extends TraitKey = TraitKey> {
  row: 0 | 1;
  col: 0 | 1;
  gameteA: AlleleFor<K>;
  gameteB: AlleleFor<K>;
  genotype: WunderdaisyGenotype[K];
  genotypeCode: string;
  zygosity: Zygosity;
  phenotype: WunderdaisyPhenotype[K];
  phenotypeLabel: string;
  /** `true` if cell expresses the target trait, `false` if not, `null` if trait is not a contract target. */
  matchesTarget: boolean | null;
}

export interface LocusPunnettResult<K extends TraitKey = TraitKey> {
  traitKey: K;
  locus: LocusDefinition<K>;
  parentAPair: WunderdaisyGenotype[K];
  parentBPair: WunderdaisyGenotype[K];
  gametesA: readonly [AlleleFor<K>, AlleleFor<K>];
  gametesB: readonly [AlleleFor<K>, AlleleFor<K>];
  /** 2x2 grid indexed by `[row (parent A gamete)][col (parent B gamete)]`. */
  cells: readonly [
    readonly [PunnettCell<K>, PunnettCell<K>],
    readonly [PunnettCell<K>, PunnettCell<K>],
  ];
  genotypeCounts: {
    homozygousDominant: number;
    heterozygous: number;
    homozygousRecessive: number;
  };
  genotypeProbabilities: {
    homozygousDominant: number;
    heterozygous: number;
    homozygousRecessive: number;
  };
  genotypeRatioLabel: string;
  phenotypeCounts: {
    dominant: number;
    recessive: number;
  };
  phenotypeProbabilities: {
    dominant: number;
    recessive: number;
  };
  phenotypeRatioLabel: string;
  targetValue: WunderdaisyPhenotype[K] | null;
  targetProbability: number | null;
  carrierProbability: number;
  explanation: string;
}

export interface TargetProbabilityFactor {
  traitKey: TraitKey;
  traitLabel: string;
  locusSymbol: string;
  targetValue: string;
  targetLabel: string;
  isRecessiveTarget: boolean;
  probability: number;
  carrierProbability: number;
}

export interface BreedingStrategyHint {
  severity: 'optimal' | 'intermediate' | 'warning' | 'info';
  title: string;
  detail: string;
  recommendedAction?: 'cross' | 'self-a' | 'self-b' | 'clone-carrier';
}

export interface CrossAnalysis {
  mode: CrossMode;
  parentAId: string;
  parentBId: string;
  parentALabel: string;
  parentBLabel: string;
  loci: { [K in TraitKey]: LocusPunnettResult<K> };
  locusList: readonly LocusPunnettResult[];
  targetTraits: TargetTraits;
  targetFactors: readonly TargetProbabilityFactor[];
  /** Product-rule probability that a single offspring satisfies all contract targets. */
  jointMatchProbability: number;
  /** `1 / jointMatchProbability` when `jointMatchProbability > 0`, otherwise `null`. */
  expectedPollinations: number | null;
  hints: readonly BreedingStrategyHint[];
  summary: string;
}

function formatGenotypeRatioLabel(
  domCount: number,
  hetCount: number,
  recCount: number,
  domAllele: string,
  recAllele: string
): string {
  const domCode = `${domAllele}${domAllele}`;
  const hetCode = `${domAllele}${recAllele}`;
  const recCode = `${recAllele}${recAllele}`;

  if (domCount === 4) return `100% ${domCode}`;
  if (hetCount === 4) return `100% ${hetCode}`;
  if (recCount === 4) return `100% ${recCode}`;
  if (domCount === 1 && hetCount === 2 && recCount === 1) {
    return `1 ${domCode} : 2 ${hetCode} : 1 ${recCode}`;
  }
  if (domCount === 2 && hetCount === 2) {
    return `1 ${domCode} : 1 ${hetCode}`;
  }
  if (hetCount === 2 && recCount === 2) {
    return `1 ${hetCode} : 1 ${recCode}`;
  }
  return `${domCount}:${hetCount}:${recCount}`;
}

function formatPhenotypeRatioLabel(
  domCount: number,
  recCount: number,
  domLabel: string,
  recLabel: string
): string {
  if (domCount === 4) return `100% ${domLabel}`;
  if (recCount === 4) return `100% ${recLabel}`;
  if (domCount === 3 && recCount === 1) return `3 ${domLabel} : 1 ${recLabel}`;
  if (domCount === 2 && recCount === 2) return `1 ${domLabel} : 1 ${recLabel}`;
  return `${domCount}:${recCount}`;
}

function buildLocusExplanation<K extends TraitKey>(
  locus: LocusDefinition<K>,
  pairA: WunderdaisyGenotype[K],
  pairB: WunderdaisyGenotype[K],
  domCount: number,
  hetCount: number,
  recCount: number
): string {
  const codeA = formatAllelePair(pairA);
  const codeB = formatAllelePair(pairB);
  const domCode = `${locus.dominantAllele}${locus.dominantAllele}`;
  const hetCode = `${locus.dominantAllele}${locus.recessiveAllele}`;
  const recCode = `${locus.recessiveAllele}${locus.recessiveAllele}`;

  if (domCount === 4) {
    return `${codeA} × ${codeB}: Both parents contribute only dominant ${locus.dominantAllele}; 100% of offspring are ${domCode} (${locus.dominantLabel}).`;
  }
  if (recCount === 4) {
    return `${codeA} × ${codeB}: Both parents are homozygous recessive; 100% of offspring breed true as ${recCode} (${locus.recessiveLabel}).`;
  }
  if (hetCount === 4) {
    return `${codeA} × ${codeB}: Classic P1 hybrid cross; 100% of offspring are ${hetCode} carriers expressing ${locus.dominantLabel} while hiding ${locus.recessiveAllele}.`;
  }
  if (domCount === 2 && hetCount === 2) {
    return `${codeA} × ${codeB}: 100% express ${locus.dominantLabel}, but 50% are hidden ${hetCode} carriers that can unlock ${locus.recessiveLabel} when self-pollinated.`;
  }
  if (hetCount === 2 && recCount === 2) {
    return `${codeA} × ${codeB}: Mendelian testcross yielding a 1:1 split — 50% ${hetCode} (${locus.dominantLabel}) and 50% ${recCode} (${locus.recessiveLabel}).`;
  }
  return `${codeA} × ${codeB}: Monohybrid heterozygote cross yielding 25% ${domCode}, 50% ${hetCode}, and 25% ${recCode} (75% ${locus.dominantLabel} : 25% ${locus.recessiveLabel}).`;
}

/**
 * Computes the exact 2x2 Punnett square and analytical distributions for a
 * single locus given parent allele pairs `pairA` and `pairB`.
 */
export function computeLocusPunnett<K extends TraitKey>(
  pairA: WunderdaisyGenotype[K],
  pairB: WunderdaisyGenotype[K],
  traitKey: K,
  targetValue?: WunderdaisyPhenotype[K]
): LocusPunnettResult<K> {
  const locus = getLocusDefinition(traitKey);
  const normA = normalizeAllelePair(traitKey, pairA[0], pairA[1]);
  const normB = normalizeAllelePair(traitKey, pairB[0], pairB[1]);

  const gametesA: readonly [AlleleFor<K>, AlleleFor<K>] = [normA[0], normA[1]];
  const gametesB: readonly [AlleleFor<K>, AlleleFor<K>] = [normB[0], normB[1]];

  let homozygousDominant = 0;
  let heterozygous = 0;
  let homozygousRecessive = 0;
  let dominantPheno = 0;
  let recessivePheno = 0;

  const makeCell = (row: 0 | 1, col: 0 | 1): PunnettCell<K> => {
    const gA = gametesA[row];
    const gB = gametesB[col];
    const genotype = normalizeAllelePair(traitKey, gA, gB);
    const zygosity = getLocusZygosity(genotype);
    const phenotype = resolveLocusPhenotype(traitKey, genotype);
    const phenotypeLabel = getPhenotypeLabel(traitKey, phenotype);

    if (zygosity === 'homozygous-dominant') homozygousDominant += 1;
    else if (zygosity === 'heterozygous') heterozygous += 1;
    else homozygousRecessive += 1;

    if (phenotype === locus.dominantPhenotype) dominantPheno += 1;
    else recessivePheno += 1;

    return {
      row,
      col,
      gameteA: gA,
      gameteB: gB,
      genotype,
      genotypeCode: formatAllelePair(genotype),
      zygosity,
      phenotype,
      phenotypeLabel,
      matchesTarget: targetValue !== undefined ? phenotype === targetValue : null,
    };
  };

  const cells: readonly [
    readonly [PunnettCell<K>, PunnettCell<K>],
    readonly [PunnettCell<K>, PunnettCell<K>],
  ] = [
    [makeCell(0, 0), makeCell(0, 1)],
    [makeCell(1, 0), makeCell(1, 1)],
  ];

  const genotypeProbabilities = {
    homozygousDominant: homozygousDominant / 4,
    heterozygous: heterozygous / 4,
    homozygousRecessive: homozygousRecessive / 4,
  };

  const phenotypeProbabilities = {
    dominant: dominantPheno / 4,
    recessive: recessivePheno / 4,
  };

  const resolvedTarget = targetValue ?? null;
  let targetProbability: number | null = null;
  if (resolvedTarget !== null) {
    targetProbability =
      resolvedTarget === locus.dominantPhenotype
        ? phenotypeProbabilities.dominant
        : phenotypeProbabilities.recessive;
  }

  return {
    traitKey,
    locus,
    parentAPair: normA,
    parentBPair: normB,
    gametesA,
    gametesB,
    cells,
    genotypeCounts: {
      homozygousDominant,
      heterozygous,
      homozygousRecessive,
    },
    genotypeProbabilities,
    genotypeRatioLabel: formatGenotypeRatioLabel(
      homozygousDominant,
      heterozygous,
      homozygousRecessive,
      locus.dominantAllele,
      locus.recessiveAllele
    ),
    phenotypeCounts: {
      dominant: dominantPheno,
      recessive: recessivePheno,
    },
    phenotypeProbabilities,
    phenotypeRatioLabel: formatPhenotypeRatioLabel(
      dominantPheno,
      recessivePheno,
      locus.dominantLabel,
      locus.recessiveLabel
    ),
    targetValue: resolvedTarget,
    targetProbability,
    carrierProbability: genotypeProbabilities.heterozygous,
    explanation: buildLocusExplanation(
      locus,
      normA,
      normB,
      homozygousDominant,
      heterozygous,
      homozygousRecessive
    ),
  };
}

function formatPct(p: number): string {
  const pct = p * 100;
  if (Number.isInteger(pct)) return `${pct}%`;
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  return `${pct.toFixed(2)}%`;
}

/**
 * Computes full 5-locus Punnett analysis, joint contract-match probability,
 * expected pollination count, and Mendelian strategy guidance for a cross
 * between `parentA` and `parentB` (pass the same specimen twice for selfing).
 */
export function computeCrossAnalysis(
  parentA: Specimen,
  parentB: Specimen,
  targetTraits: TargetTraits,
  mode?: CrossMode
): CrossAnalysis {
  const resolvedMode: CrossMode = mode ?? (parentA.id === parentB.id ? 'self-a' : 'cross');
  const isSelf = resolvedMode === 'self-a' || resolvedMode === 'self-b';

  const loci = {
    flowerColor: computeLocusPunnett(
      parentA.genotype.flowerColor,
      parentB.genotype.flowerColor,
      'flowerColor',
      targetTraits.flowerColor
    ),
    flowerHeadSize: computeLocusPunnett(
      parentA.genotype.flowerHeadSize,
      parentB.genotype.flowerHeadSize,
      'flowerHeadSize',
      targetTraits.flowerHeadSize
    ),
    rayFloretShape: computeLocusPunnett(
      parentA.genotype.rayFloretShape,
      parentB.genotype.rayFloretShape,
      'rayFloretShape',
      targetTraits.rayFloretShape
    ),
    leafShape: computeLocusPunnett(
      parentA.genotype.leafShape,
      parentB.genotype.leafShape,
      'leafShape',
      targetTraits.leafShape
    ),
    plantForm: computeLocusPunnett(
      parentA.genotype.plantForm,
      parentB.genotype.plantForm,
      'plantForm',
      targetTraits.plantForm
    ),
  };

  const locusList: LocusPunnettResult[] = [
    loci.flowerColor,
    loci.flowerHeadSize,
    loci.rayFloretShape,
    loci.leafShape,
    loci.plantForm,
  ];

  const targetFactors: TargetProbabilityFactor[] = [];
  let jointMatchProbability = 1;

  for (const key of TRAIT_KEYS) {
    const desired = targetTraits[key];
    if (desired === undefined) continue;
    const locusResult = loci[key];
    const probability = locusResult.targetProbability ?? 0;
    jointMatchProbability *= probability;

    targetFactors.push({
      traitKey: key,
      traitLabel: locusResult.locus.label,
      locusSymbol: locusResult.locus.symbol,
      targetValue: desired,
      targetLabel: getPhenotypeLabel(key, desired),
      isRecessiveTarget: !isDominantPhenotypeValue(key, desired),
      probability,
      carrierProbability: locusResult.carrierProbability,
    });
  }

  const expectedPollinations =
    jointMatchProbability > 0 ? 1 / jointMatchProbability : null;

  const hints: BreedingStrategyHint[] = [];

  if (targetFactors.length === 0) {
    hints.push({
      severity: 'info',
      title: 'No Target Traits Configured',
      detail: 'Select or load a contract to calculate target match probabilities.',
    });
  } else if (jointMatchProbability > 0) {
    const expectedRounded =
      expectedPollinations !== null
        ? expectedPollinations < 10
          ? expectedPollinations.toFixed(1)
          : Math.round(expectedPollinations).toString()
        : '∞';

    if (jointMatchProbability >= 0.25) {
      hints.push({
        severity: 'optimal',
        title: `Direct Match Possible (${formatPct(jointMatchProbability)})`,
        detail: `Each pollination has a ${formatPct(jointMatchProbability)} chance (about 1 in ${expectedRounded}) of producing a contract-ready specimen directly.`,
        recommendedAction: resolvedMode,
      });
    } else if (jointMatchProbability >= 0.05) {
      hints.push({
        severity: 'optimal',
        title: `Direct Match Achievable (${formatPct(jointMatchProbability)})`,
        detail: `Expect roughly ${expectedRounded} pollinations on average. To improve odds further, clone any offspring that locks in homozygous recessive targets (e.g., tt) and replace a heterozygous parent.`,
        recommendedAction: resolvedMode,
      });
    } else {
      hints.push({
        severity: 'intermediate',
        title: `Low Direct Odds (${formatPct(jointMatchProbability)}) — Consider Stepping-Stone Cloning`,
        detail: `Direct match takes ~${expectedRounded} pollinations on average. Clone an intermediate offspring that fixes 1–2 recessive targets (tt) into the Clone Tray and load it into a parent slot to multiply your odds.`,
        recommendedAction: 'clone-carrier',
      });
    }
  } else {
    // jointMatchProbability === 0: diagnose exact Mendelian bottleneck(s)
    const zeroFactors = targetFactors.filter((f) => f.probability === 0);
    const carrierProducible = zeroFactors.filter(
      (f) => f.isRecessiveTarget && f.carrierProbability > 0
    );
    const missingAlleleFactors = zeroFactors.filter(
      (f) => !(f.isRecessiveTarget && f.carrierProbability > 0)
    );

    if (carrierProducible.length > 0 && missingAlleleFactors.length === 0) {
      const names = carrierProducible
        .map((f) => {
          const locus = getLocusDefinition(f.traitKey);
          const hetCode = `${locus.dominantAllele}${locus.recessiveAllele}`;
          return `${f.targetLabel} (${formatPct(f.carrierProbability)} ${hetCode} carriers)`;
        })
        .join(', ');

      hints.push({
        severity: 'intermediate',
        title: '0% Direct Match — Produces Valuable Recessive Carriers',
        detail: `One parent is homozygous dominant so recessive target(s) cannot appear immediately, but this cross generates heterozygous carriers: ${names}. Clone a carrier offspring, load it into a slot, and self-pollinate it for a 25% chance per recessive locus.`,
        recommendedAction: 'clone-carrier',
      });
    }

    if (missingAlleleFactors.length > 0) {
      const missingDescriptions = missingAlleleFactors.map((f) => {
        const locus = getLocusDefinition(f.traitKey);
        const neededAllele = f.isRecessiveTarget ? locus.recessiveAllele : locus.dominantAllele;
        return `${f.traitLabel} (needs '${neededAllele}')`;
      });

      hints.push({
        severity: 'warning',
        title: isSelf
          ? 'Self-Pollination Lacks Required Allele(s)'
          : 'This Pairing Lacks Required Allele(s)',
        detail: isSelf
          ? `This parent does not carry the necessary allele(s) for ${missingDescriptions.join(', ')}. Switch to Cross-Pollination (A × B) or self the other parent slot to introduce the missing allele(s).`
          : `Neither selected parent carries the required allele(s) for ${missingDescriptions.join(', ')}. Load a clone from the Clone Tray that preserves the missing allele.`,
        recommendedAction: isSelf ? 'cross' : undefined,
      });
    }
  }

  // Highlight any locked homozygous-recessive target loci as positive progress
  const lockedRecessives = targetFactors.filter((f) => f.isRecessiveTarget && f.probability === 1);
  if (lockedRecessives.length > 0 && jointMatchProbability < 1) {
    const names = lockedRecessives.map((f) => f.targetLabel).join(', ');
    hints.push({
      severity: 'info',
      title: `True-Breeding Recessive Locked (${lockedRecessives.length})`,
      detail: `${names} will appear in 100% of offspring from this pairing because both parents are homozygous recessive.`,
    });
  }

  const summary =
    targetFactors.length === 0
      ? 'No target traits specified.'
      : jointMatchProbability > 0
        ? `Joint contract match probability: ${formatPct(jointMatchProbability)} (~1 in ${
            expectedPollinations !== null && expectedPollinations < 10
              ? expectedPollinations.toFixed(1)
              : Math.round(expectedPollinations ?? 0)
          } pollinations).`
        : 'Joint contract match probability: 0% in one generation — intermediate carrier breeding or a different pairing is required.';

  return {
    mode: resolvedMode,
    parentAId: parentA.id,
    parentBId: parentB.id,
    parentALabel: parentA.label,
    parentBLabel: parentB.label,
    loci,
    locusList,
    targetTraits,
    targetFactors,
    jointMatchProbability,
    expectedPollinations,
    hints,
    summary,
  };
}

/**
 * Convenience helper evaluating all three workbench actions (`A × B`, `A × A`, `B × B`)
 * simultaneously so UI panels can compare odds and recommend the best immediate move.
 */
export function computeAllCrossModes(
  slotA: Specimen,
  slotB: Specimen,
  targetTraits: TargetTraits
): {
  cross: CrossAnalysis;
  selfA: CrossAnalysis;
  selfB: CrossAnalysis;
  bestDirectMode: CrossMode | null;
} {
  const cross = computeCrossAnalysis(slotA, slotB, targetTraits, 'cross');
  const selfA = computeCrossAnalysis(slotA, slotA, targetTraits, 'self-a');
  const selfB = computeCrossAnalysis(slotB, slotB, targetTraits, 'self-b');

  const candidates: CrossAnalysis[] = [cross, selfA, selfB].sort(
    (a, b) => b.jointMatchProbability - a.jointMatchProbability
  );
  const bestDirectMode =
    candidates[0].jointMatchProbability > 0 ? candidates[0].mode : null;

  return { cross, selfA, selfB, bestDirectMode };
}

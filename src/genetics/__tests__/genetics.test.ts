import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { SeededRandom } from '../../plant/random.ts';
import {
  cloneSpecimen,
  createSpecimen,
  crossPollinate,
  enumerateAllGenotypes,
  formatAllelePair,
  formatGenotypeString,
  getLocusZygosity,
  LOCUS_DEFINITIONS,
  matchesTargetTraits,
  normalizeAllelePair,
  resolvePhenotype,
  selfPollinate,
  TRAIT_KEYS,
} from '../mendel.ts';
import {
  computeAllCrossModes,
  computeCrossAnalysis,
  computeLocusPunnett,
} from '../punnett.ts';
import type { WunderdaisyGenotype } from '../types.ts';

describe('Mendelian Genetics Engine (src/genetics/mendel.ts)', () => {
  it('resolves phenotype accurately for all 3^5 = 243 canonical genotypes', () => {
    const allGenotypes = enumerateAllGenotypes();
    assert.equal(allGenotypes.length, 243);

    const uniqueGenotypeCodes = new Set<string>();
    const uniquePhenotypeKeys = new Set<string>();

    for (const genotype of allGenotypes) {
      const code = formatGenotypeString(genotype);
      uniqueGenotypeCodes.add(code);

      const phenotype = resolvePhenotype(genotype);
      uniquePhenotypeKeys.add(JSON.stringify(phenotype));

      for (const locus of LOCUS_DEFINITIONS) {
        const pair = genotype[locus.key];
        const hasDominant =
          pair[0] === locus.dominantAllele || pair[1] === locus.dominantAllele;
        const expected = hasDominant ? locus.dominantPhenotype : locus.recessivePhenotype;

        assert.equal(
          phenotype[locus.key],
          expected,
          `Mismatch at ${locus.key} for genotype ${code}`
        );

        const zygosity = getLocusZygosity(pair);
        if (pair[0] === locus.dominantAllele && pair[1] === locus.dominantAllele) {
          assert.equal(zygosity, 'homozygous-dominant');
        } else if (pair[0] === locus.recessiveAllele && pair[1] === locus.recessiveAllele) {
          assert.equal(zygosity, 'homozygous-recessive');
        } else {
          assert.equal(zygosity, 'heterozygous');
          // Canonical dominant-first invariant
          assert.equal(pair[0], locus.dominantAllele);
          assert.equal(pair[1], locus.recessiveAllele);
        }
      }
    }

    assert.equal(uniqueGenotypeCodes.size, 243);
    // 2^5 = 32 distinct expressed phenotypes
    assert.equal(uniquePhenotypeKeys.size, 32);
  });

  it('normalizes heterozygous allele pairs dominant-first', () => {
    assert.deepEqual(normalizeAllelePair('flowerColor', 'c', 'C'), ['C', 'c']);
    assert.deepEqual(normalizeAllelePair('flowerHeadSize', 's', 'S'), ['S', 's']);
    assert.deepEqual(normalizeAllelePair('rayFloretShape', 'r', 'R'), ['R', 'r']);
    assert.deepEqual(normalizeAllelePair('leafShape', 'l', 'L'), ['L', 'l']);
    assert.deepEqual(normalizeAllelePair('plantForm', 'f', 'F'), ['F', 'f']);
    assert.equal(formatAllelePair(['c', 'C']), 'Cc');
  });

  it('follows 1:2:1 Mendelian segregation (chi-square verified) on Tt × Tt across all 5 loci', () => {
    const hetGenotype: WunderdaisyGenotype = {
      flowerColor: ['C', 'c'],
      flowerHeadSize: ['S', 's'],
      rayFloretShape: ['R', 'r'],
      leafShape: ['L', 'l'],
      plantForm: ['F', 'f'],
    };

    const parent = createSpecimen({
      id: 'het-p0',
      label: 'HET-P0',
      seed: 12345,
      genotype: hetGenotype,
      generation: 0,
      origin: 'wild-stock',
      parentIds: null,
    });

    const rng = new SeededRandom(987654321);
    const trials = 16000;

    const counts = Object.fromEntries(
      TRAIT_KEYS.map((k) => [k, { dom: 0, het: 0, rec: 0 }])
    ) as Record<(typeof TRAIT_KEYS)[number], { dom: number; het: number; rec: number }>;

    let dihybridMatchCount = 0;

    for (let i = 0; i < trials; i++) {
      const child = selfPollinate(parent, rng, `f1-${i}`);
      for (const key of TRAIT_KEYS) {
        const z = getLocusZygosity(child.genotype[key]);
        if (z === 'homozygous-dominant') counts[key].dom += 1;
        else if (z === 'heterozygous') counts[key].het += 1;
        else counts[key].rec += 1;
      }
      if (
        matchesTargetTraits(child.phenotype, {
          flowerColor: 'golden-yellow',
          flowerHeadSize: 'small',
        })
      ) {
        dihybridMatchCount += 1;
      }
    }

    // Chi-square critical value for df=2, p=0.001 is 13.816
    for (const key of TRAIT_KEYS) {
      const { dom, het, rec } = counts[key];
      const expectedDom = trials * 0.25;
      const expectedHet = trials * 0.5;
      const expectedRec = trials * 0.25;
      const chiSq =
        (dom - expectedDom) ** 2 / expectedDom +
        (het - expectedHet) ** 2 / expectedHet +
        (rec - expectedRec) ** 2 / expectedRec;

      assert.ok(
        chiSq < 13.816,
        `Locus ${key} failed chi-square 1:2:1 test: chiSq=${chiSq.toFixed(3)} (dom=${dom}, het=${het}, rec=${rec})`
      );
      assert.ok(Math.abs(dom / trials - 0.25) < 0.015);
      assert.ok(Math.abs(het / trials - 0.5) < 0.015);
      assert.ok(Math.abs(rec / trials - 0.25) < 0.015);
    }

    // Verify independent assortment product rule against Punnett analysis:
    // P(golden-yellow AND small) = 0.25 * 0.25 = 0.0625 (1/16)
    const analysis = computeCrossAnalysis(parent, parent, {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'small',
    });
    assert.equal(analysis.jointMatchProbability, 0.0625);
    assert.equal(analysis.expectedPollinations, 16);
    assert.ok(
      Math.abs(dihybridMatchCount / trials - analysis.jointMatchProbability) < 0.008,
      `Observed dihybrid frequency ${dihybridMatchCount / trials} deviated from analytical ${analysis.jointMatchProbability}`
    );
  });

  it('follows 1:1 Mendelian testcross segregation on Tt × tt', () => {
    const parentA = createSpecimen({
      id: 'het',
      label: 'HET',
      seed: 101,
      genotype: {
        flowerColor: ['C', 'c'],
        flowerHeadSize: ['S', 's'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['L', 'l'],
        plantForm: ['F', 'f'],
      },
      generation: 1,
      origin: 'cross',
      parentIds: ['a', 'b'],
    });

    const parentB = createSpecimen({
      id: 'rec',
      label: 'REC',
      seed: 202,
      genotype: {
        flowerColor: ['c', 'c'],
        flowerHeadSize: ['s', 's'],
        rayFloretShape: ['r', 'r'],
        leafShape: ['l', 'l'],
        plantForm: ['f', 'f'],
      },
      generation: 2,
      origin: 'self',
      parentIds: ['c', 'c'],
    });

    const rng = new SeededRandom(424242);
    const trials = 10000;
    let yellowCount = 0;
    let broadRayCount = 0;

    for (let i = 0; i < trials; i++) {
      const child = crossPollinate(parentA, parentB, rng, `tc-${i}`);
      assert.equal(child.generation, 3);
      assert.equal(child.origin, 'cross');
      assert.deepEqual(child.parentIds, ['het', 'rec']);
      if (child.phenotype.flowerColor === 'golden-yellow') yellowCount += 1;
      if (child.phenotype.rayFloretShape === 'broad-rounded') broadRayCount += 1;
    }

    assert.ok(Math.abs(yellowCount / trials - 0.5) < 0.02);
    // RR × rr yields 100% Rr (broad-rounded)
    assert.equal(broadRayCount, trials);
  });

  it('clones a specimen with identical genotype, phenotype, and seed', () => {
    const source = createSpecimen({
      id: 'f2-spec',
      label: 'F2-09',
      seed: 778899,
      genotype: {
        flowerColor: ['C', 'c'],
        flowerHeadSize: ['s', 's'],
        rayFloretShape: ['R', 'r'],
        leafShape: ['l', 'l'],
        plantForm: ['F', 'F'],
      },
      generation: 2,
      origin: 'cross',
      parentIds: ['p1', 'p2'],
    });

    const cloned = cloneSpecimen(source, 3);
    assert.equal(cloned.label, 'CLN-03');
    assert.equal(cloned.origin, 'clone');
    assert.equal(cloned.seed, source.seed);
    assert.equal(cloned.generation, source.generation);
    assert.deepEqual(cloned.genotype, source.genotype);
    assert.deepEqual(cloned.phenotype, source.phenotype);
    assert.notEqual(cloned.genotype, source.genotype);
  });
});

describe('Punnett Square & Strategy Analyzer (src/genetics/punnett.ts)', () => {
  it('computes exact 2x2 grids, ratios, and probabilities across all 6 mating combinations', () => {
    // CC × CC -> 100% CC
    const p1 = computeLocusPunnett(['C', 'C'], ['C', 'C'], 'flowerColor', 'purple');
    assert.equal(p1.genotypeProbabilities.homozygousDominant, 1);
    assert.equal(p1.phenotypeProbabilities.dominant, 1);
    assert.equal(p1.targetProbability, 1);

    // CC × Cc -> 50% CC, 50% Cc, 100% purple, 0% golden-yellow
    const p2 = computeLocusPunnett(['C', 'C'], ['C', 'c'], 'flowerColor', 'golden-yellow');
    assert.equal(p2.genotypeProbabilities.homozygousDominant, 0.5);
    assert.equal(p2.genotypeProbabilities.heterozygous, 0.5);
    assert.equal(p2.carrierProbability, 0.5);
    assert.equal(p2.targetProbability, 0);

    // CC × cc -> 100% Cc carriers
    const p3 = computeLocusPunnett(['C', 'C'], ['c', 'c'], 'flowerColor', 'golden-yellow');
    assert.equal(p3.genotypeProbabilities.heterozygous, 1);
    assert.equal(p3.carrierProbability, 1);
    assert.equal(p3.targetProbability, 0);

    // Cc × Cc -> 1:2:1 genotype, 3:1 phenotype
    const p4 = computeLocusPunnett(['C', 'c'], ['C', 'c'], 'flowerColor', 'golden-yellow');
    assert.deepEqual(p4.genotypeCounts, {
      homozygousDominant: 1,
      heterozygous: 2,
      homozygousRecessive: 1,
    });
    assert.equal(p4.phenotypeProbabilities.dominant, 0.75);
    assert.equal(p4.phenotypeProbabilities.recessive, 0.25);
    assert.equal(p4.targetProbability, 0.25);
    assert.equal(p4.cells[1][1].genotypeCode, 'cc');
    assert.equal(p4.cells[1][1].matchesTarget, true);

    // Cc × cc -> 1:1 testcross
    const p5 = computeLocusPunnett(['C', 'c'], ['c', 'c'], 'flowerColor', 'golden-yellow');
    assert.equal(p5.genotypeProbabilities.heterozygous, 0.5);
    assert.equal(p5.genotypeProbabilities.homozygousRecessive, 0.5);
    assert.equal(p5.targetProbability, 0.5);

    // cc × cc -> 100% cc
    const p6 = computeLocusPunnett(['c', 'c'], ['c', 'c'], 'flowerColor', 'golden-yellow');
    assert.equal(p6.genotypeProbabilities.homozygousRecessive, 1);
    assert.equal(p6.targetProbability, 1);
  });

  it('produces actionable carrier strategy hints when A×B has 0% direct recessive match', () => {
    const slotA = createSpecimen({
      id: 'slot-a',
      label: 'STOCK-A',
      seed: 11,
      genotype: {
        flowerColor: ['C', 'C'], // homozygous dominant blocks immediate cc in A×B
        flowerHeadSize: ['S', 's'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['L', 'L'],
        plantForm: ['F', 'F'],
      },
      generation: 0,
      origin: 'wild-stock',
      parentIds: null,
    });

    const slotB = createSpecimen({
      id: 'slot-b',
      label: 'STOCK-B',
      seed: 22,
      genotype: {
        flowerColor: ['C', 'c'], // carrier
        flowerHeadSize: ['S', 'S'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['L', 'L'],
        plantForm: ['F', 'F'],
      },
      generation: 0,
      origin: 'wild-stock',
      parentIds: null,
    });

    const modes = computeAllCrossModes(slotA, slotB, {
      flowerColor: 'golden-yellow',
    });

    assert.equal(modes.cross.jointMatchProbability, 0);
    assert.equal(modes.cross.expectedPollinations, null);
    assert.ok(
      modes.cross.hints.some((h) => h.recommendedAction === 'clone-carrier'),
      'Expected carrier-production hint on CC × Cc cross'
    );

    assert.equal(modes.selfA.jointMatchProbability, 0);
    assert.ok(
      modes.selfA.hints.some((h) => h.severity === 'warning'),
      'Expected missing-allele warning when selfing CC parent'
    );

    assert.equal(modes.selfB.jointMatchProbability, 0.25);
    assert.equal(modes.selfB.expectedPollinations, 4);
    assert.equal(modes.bestDirectMode, 'self-b');
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { mixSeed, SeededRandom } from '../../plant/random.ts';
import {
  createSpecimen,
  isDominantPhenotypeValue,
  matchesTargetTraits,
  TRAIT_KEYS,
} from '../../genetics/mendel.ts';
import {
  getVarietyById,
  VARIETY_CATALOG,
  type VarietyUseCategory,
} from '../../varieties/catalog.ts';
import { CAMPAIGN_CONTRACTS, generateEndlessContract } from '../campaign.ts';
import {
  generateStartingPair,
  validateContractTargets,
  verifyContractPairSolvable,
} from '../generator.ts';
import type { ContractDefinition } from '../types.ts';

describe('Variety Catalog (src/varieties/catalog.ts)', () => {
  it('defines 14 unique cultivars covering all 6 use categories with valid archetypes', () => {
    assert.equal(VARIETY_CATALOG.length, 14);

    const ids = new Set<string>();
    const codes = new Set<string>();
    const categories = new Set<VarietyUseCategory>();

    for (const variety of VARIETY_CATALOG) {
      assert.ok(!ids.has(variety.id), `Duplicate variety id '${variety.id}'`);
      assert.ok(!codes.has(variety.botanicalCode), `Duplicate code '${variety.botanicalCode}'`);
      ids.add(variety.id);
      codes.add(variety.botanicalCode);
      categories.add(variety.useCategory);

      assert.ok(
        matchesTargetTraits(variety.archetypePhenotype, variety.signatureTraits),
        `Archetype phenotype for '${variety.id}' must satisfy its own signatureTraits`
      );
      assert.ok(variety.practicalApplications.length >= 2);
      assert.ok(variety.correlationExplanation.length >= 40);
    }

    const expectedCategories: VarietyUseCategory[] = [
      'medicine',
      'culinary',
      'decoration',
      'textiles',
      'grazing',
      'soil-improvement',
    ];
    for (const category of expectedCategories) {
      assert.ok(categories.has(category), `Catalog missing use category '${category}'`);
    }
  });
});

describe('Campaign & Endless Contracts + Solvability Property Tests', () => {
  it('defines a 10-contract campaign ramping from 1 trait (recessive) to 5 traits', () => {
    assert.equal(CAMPAIGN_CONTRACTS.length, 10);

    const traitCounts = CAMPAIGN_CONTRACTS.map(
      (c) => TRAIT_KEYS.filter((k) => c.targetTraits[k] !== undefined).length
    );

    assert.equal(traitCounts[0], 1, 'Contract 1 must target 1 recessive trait');
    assert.equal(traitCounts[9], 5, 'Contract 10 must be a 5-trait master cultivar');

    // Verify monotonic non-decreasing difficulty ramp across the 10 contracts
    for (let i = 1; i < traitCounts.length; i++) {
      assert.ok(
        traitCounts[i] >= traitCounts[i - 1],
        `Campaign contract ${i + 1} dropped trait count (${traitCounts[i]} < ${traitCounts[i - 1]})`
      );
    }

    for (let i = 0; i < CAMPAIGN_CONTRACTS.length; i++) {
      const contract = CAMPAIGN_CONTRACTS[i];
      assert.equal(contract.contractNumber, i + 1);
      assert.equal(contract.isEndless, false);
      assert.ok(getVarietyById(contract.varietyId), `Unknown varietyId '${contract.varietyId}'`);
      assert.equal(validateContractTargets(contract.targetTraits).valid, true);
    }
  });

  it('guarantees 0% pre-solved parents and 100% allele solvability across 1,200 campaign seeds', () => {
    const seedsPerContract = 120;
    let totalPairsTested = 0;

    for (const contract of CAMPAIGN_CONTRACTS) {
      for (let s = 1; s <= seedsPerContract; s++) {
        const seed = mixSeed(s * 2654435761, contract.id);
        const rng = new SeededRandom(seed);
        const [parentA, parentB] = generateStartingPair(contract, rng);

        const report = verifyContractPairSolvable(contract, parentA, parentB);
        assert.equal(
          report.valid,
          true,
          `Campaign contract ${contract.id} seed ${seed} failed: ${report.reasons.join('; ')}`
        );
        assert.equal(report.parentAMatchesTarget, false);
        assert.equal(report.parentBMatchesTarget, false);
        assert.equal(report.missingAlleles.length, 0);

        totalPairsTested += 1;
      }
    }

    assert.equal(totalPairsTested, 1200);
  });

  it('guarantees 0% pre-solved parents and 100% allele solvability across 200 endless contracts (1,000 pairs)', () => {
    const endlessCount = 200;
    const seedsPerEndless = 5;
    let totalPairsTested = 0;
    const discoveredVarieties = new Set<string>();

    for (let idx = 1; idx <= endlessCount; idx++) {
      const contract = generateEndlessContract(idx, 1337000 + idx);
      discoveredVarieties.add(contract.varietyId);

      assert.equal(contract.isEndless, true);
      assert.equal(contract.contractNumber, 10 + idx);
      assert.ok(getVarietyById(contract.varietyId));

      const targetKeys = TRAIT_KEYS.filter((k) => contract.targetTraits[k] !== undefined);
      assert.ok(
        targetKeys.length >= 3 && targetKeys.length <= 5,
        `Endless contract #${idx} expected 3-5 traits, got ${targetKeys.length}`
      );
      const hasRecessive = targetKeys.some(
        (k) => !isDominantPhenotypeValue(k, contract.targetTraits[k]!)
      );
      assert.equal(hasRecessive, true, `Endless contract #${idx} should include >= 1 recessive`);

      for (let s = 1; s <= seedsPerEndless; s++) {
        const rng = new SeededRandom(mixSeed(idx * 99991, s * 7919));
        const [parentA, parentB] = generateStartingPair(contract, rng);
        const report = verifyContractPairSolvable(contract, parentA, parentB);

        assert.equal(
          report.valid,
          true,
          `Endless contract ${contract.id} failed solvability: ${report.reasons.join('; ')}`
        );
        assert.equal(report.parentAMatchesTarget, false);
        assert.equal(report.parentBMatchesTarget, false);
        assert.equal(report.missingAlleles.length, 0);

        totalPairsTested += 1;
      }
    }

    assert.equal(totalPairsTested, 1000);
    // All 14 catalog varieties should be reachable over 200 endless contracts
    assert.equal(discoveredVarieties.size, VARIETY_CATALOG.length);
  });

  it('rejects impossible 1-trait dominant contracts and detects invalid pairs in validator', () => {
    const impossibleContract: ContractDefinition = {
      ...CAMPAIGN_CONTRACTS[0],
      id: 'invalid-1-dom',
      targetTraits: { flowerColor: 'purple' },
    };

    assert.equal(validateContractTargets(impossibleContract.targetTraits).valid, false);
    assert.throws(() => generateStartingPair(impossibleContract, new SeededRandom(123)));

    // Validator catches missing recessive allele (CC × CC for golden-yellow)
    const allDomA = createSpecimen({
      id: 'dom-a',
      label: 'A',
      seed: 1,
      genotype: {
        flowerColor: ['C', 'C'],
        flowerHeadSize: ['S', 'S'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['L', 'L'],
        plantForm: ['F', 'F'],
      },
      generation: 0,
      origin: 'wild-stock',
      parentIds: null,
    });
    const allDomB = createSpecimen({
      id: 'dom-b',
      label: 'B',
      seed: 2,
      genotype: {
        flowerColor: ['C', 'C'],
        flowerHeadSize: ['S', 'S'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['L', 'L'],
        plantForm: ['F', 'F'],
      },
      generation: 0,
      origin: 'wild-stock',
      parentIds: null,
    });

    const missingReport = verifyContractPairSolvable(CAMPAIGN_CONTRACTS[0], allDomA, allDomB);
    assert.equal(missingReport.valid, false);
    assert.equal(missingReport.missingAlleles.length, 1);
    assert.equal(missingReport.missingAlleles[0].requiredAllele, 'c');

    // Validator catches pre-solved starting parent (cc for golden-yellow)
    const preSolved = createSpecimen({
      id: 'rec-a',
      label: 'A',
      seed: 3,
      genotype: {
        flowerColor: ['c', 'c'],
        flowerHeadSize: ['S', 'S'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['L', 'L'],
        plantForm: ['F', 'F'],
      },
      generation: 0,
      origin: 'wild-stock',
      parentIds: null,
    });

    const preSolvedReport = verifyContractPairSolvable(CAMPAIGN_CONTRACTS[0], preSolved, allDomB);
    assert.equal(preSolvedReport.valid, false);
    assert.equal(preSolvedReport.parentAMatchesTarget, true);
  });
});

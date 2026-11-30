import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { formatSpecimenCode } from '../../plant/phenotype.ts';
import {
  createSpecimen,
  getLocusDefinition,
  matchesTargetTraits,
  TRAIT_KEYS,
} from '../../genetics/mendel.ts';
import type { WunderdaisyGenotype } from '../../genetics/types.ts';
import { CAMPAIGN_CONTRACTS } from '../../contracts/campaign.ts';
import {
  verifyContractPairSolvable,
  verifyContractPoolSolvable,
} from '../../contracts/generator.ts';
import {
  createInitialGameState,
  gameStateReducer,
  getUnlockedVarietyIds,
  type GameState,
} from '../gameState.ts';
import {
  clearSavedGameState,
  clearWelcomeModalSeen,
  hasSeenWelcomeModal,
  loadFontSizePreference,
  loadGameState,
  loadOrCreateGameState,
  markWelcomeModalSeen,
  saveFontSizePreference,
  saveGameState,
  STORAGE_KEY,
  type StorageLike,
} from '../storage.ts';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe('Game State Reducer (src/state/gameState.ts)', () => {
  it('initializes at Contract 1 with two WD-PU-LG-BR-OV-TU wild stocks banked in campaign permanent stock', () => {
    const state = createInitialGameState(20261128);
    assert.equal(state.activeMode, 'breeding');
    assert.equal(state.campaignIndex, 0);
    assert.equal(state.activeContract.id, CAMPAIGN_CONTRACTS[0].id);
    assert.equal(state.offspring, null);
    assert.equal(state.cloneTray.length, 0);
    assert.equal(state.campaignPermanentStock.length, 2);
    assert.equal(state.completedRecords.length, 0);

    assert.equal(formatSpecimenCode(state.slotA.phenotype), 'WD-PU-LG-BR-OV-TU');
    assert.equal(formatSpecimenCode(state.slotB.phenotype), 'WD-PU-LG-BR-OV-TU');
    assert.equal(state.campaignPermanentStock[0].id, state.slotA.id);
    assert.equal(state.campaignPermanentStock[1].id, state.slotB.id);

    const solvability = verifyContractPairSolvable(
      state.activeContract,
      state.slotA,
      state.slotB
    );
    assert.equal(solvability.valid, true);
  });

  it('supports pollination, cloning Slot A / Slot B / Offspring, replacing slots, and discarding clones', () => {
    let state = createInitialGameState(55501);

    // Cloning offspring before pollinating sets an error and does not add to tray
    const beforePollClone = gameStateReducer(state, {
      type: 'CLONE_SPECIMEN',
      source: 'offspring',
    });
    assert.equal(beforePollClone.cloneTray.length, 0);
    assert.ok(beforePollClone.lastError !== null);

    // Pollinate A × B
    state = gameStateReducer(state, { type: 'POLLINATE', mode: 'cross' });
    assert.ok(state.offspring !== null);
    assert.equal(state.offspring.origin, 'cross');
    assert.equal(state.pollinationCount, 1);

    // Clone Slot A, Slot B, and Offspring
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'slotA' });
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'slotB' });
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'offspring' });

    assert.equal(state.cloneTray.length, 3);
    assert.equal(state.cloneTray[0].label, 'CLN-01');
    assert.equal(state.cloneTray[1].label, 'CLN-02');
    assert.equal(state.cloneTray[2].label, 'CLN-03');
    assert.equal(state.cloneTray[0].seed, state.slotA.seed);
    assert.equal(state.cloneTray[2].seed, state.offspring!.seed);

    // Replace Slot A with the offspring clone — clone stays reusable in Clone Tray
    const offspringClone = state.cloneTray[2];
    state = gameStateReducer(state, {
      type: 'LOAD_CLONE_TO_SLOT',
      cloneId: offspringClone.id,
      targetSlot: 'slotA',
    });
    assert.deepEqual(state.slotA.genotype, offspringClone.genotype);
    assert.equal(state.slotA.seed, offspringClone.seed);
    assert.equal(state.cloneTray.length, 3);

    // Replace Slot B with clone 0
    const firstClone = state.cloneTray[0];
    state = gameStateReducer(state, {
      type: 'LOAD_CLONE_TO_SLOT',
      cloneId: firstClone.id,
      targetSlot: 'slotB',
    });
    assert.deepEqual(state.slotB.genotype, firstClone.genotype);

    // Discard one clone
    state = gameStateReducer(state, { type: 'DISCARD_CLONE', cloneId: firstClone.id });
    assert.equal(state.cloneTray.length, 2);

    // Switching portal modes preserves active workbench slots and clone tray
    state = gameStateReducer(state, { type: 'SET_MODE', mode: 'explorer' });
    assert.equal(state.activeMode, 'explorer');
    assert.equal(state.cloneTray.length, 2);
    state = gameStateReducer(state, { type: 'SET_MODE', mode: 'breeding' });
    assert.equal(state.cloneTray.length, 2);
  });

  it('rejects non-matching deliveries, accepts matching deliveries, archives to Codex, and wipes Clone Tray', () => {
    let state = createInitialGameState(77707);

    // Add clones to Clone Tray so we can assert they are wiped upon completion
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'slotA' });
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'slotB' });
    assert.equal(state.cloneTray.length, 2);

    // Slot A is guaranteed not to satisfy Contract 1 — delivery must be rejected
    const rejected = gameStateReducer(state, {
      type: 'COMPLETE_CONTRACT',
      source: 'slotA',
    });
    assert.equal(rejected.completedRecords.length, 0);
    assert.equal(rejected.pendingCompletion, null);
    assert.equal(rejected.cloneTray.length, 2, 'Failed delivery must NOT wipe clone tray');
    assert.ok(rejected.lastError !== null);

    // Self-pollinate whichever starting parent carries recessive 'c' until golden-yellow appears
    const carrierMode =
      state.slotA.genotype.flowerColor[1] === 'c' ? 'self-a' : 'self-b';

    let foundMatch = false;
    for (let i = 0; i < 60; i++) {
      state = gameStateReducer(state, { type: 'POLLINATE', mode: carrierMode });
      if (
        state.offspring &&
        matchesTargetTraits(state.offspring.phenotype, state.activeContract.targetTraits)
      ) {
        foundMatch = true;
        break;
      }
    }
    assert.equal(foundMatch, true, 'Expected to breed golden-yellow offspring within 60 selfings');

    // Clone the winning offspring too so we verify even 3 clones are wiped on completion
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'offspring' });
    assert.equal(state.cloneTray.length, 3);

    // Deliver the matching offspring
    const winningCloneId = state.cloneTray[2].id;
    state = gameStateReducer(state, {
      type: 'COMPLETE_CONTRACT',
      source: { cloneId: winningCloneId },
      completedAt: '2026-11-28T22:00:00.000Z',
    });

    assert.equal(state.lastError, null);
    assert.equal(state.completedRecords.length, 1);
    assert.ok(state.pendingCompletion !== null);
    assert.equal(state.pendingCompletion.varietyId, 'saffron-balm');
    assert.equal(state.pendingCompletion.completedAt, '2026-11-28T22:00:00.000Z');
    assert.equal(state.cloneTray.length, 0, 'Clone tray MUST be wiped to [] on contract completion');

    const unlocked = getUnlockedVarietyIds(state);
    assert.equal(unlocked.has('saffron-balm'), true);

    // Advance to Contract 2
    state = gameStateReducer(state, { type: 'ADVANCE_CONTRACT' });
    assert.equal(state.campaignIndex, 1);
    assert.equal(state.activeContract.id, CAMPAIGN_CONTRACTS[1].id);
    assert.equal(state.pendingCompletion, null);
    assert.equal(state.offspring, null);
    assert.equal(state.cloneTray.length, 0);
    assert.equal(state.campaignPermanentStock.length, 3, 'Permanent stock holds 2 wild stocks + delivered cultivar');
    assert.equal(state.pollinationCount, 0);
    assert.equal(state.completedRecords.length, 1, 'Codex archive persists across contracts');

    // Parents for Contract 2 are randomly selected from permanent stock
    assert.notEqual(state.slotA.id, state.slotB.id);
    assert.ok(state.campaignPermanentStock.some((s) => s.id === state.slotA.id));
    assert.ok(state.campaignPermanentStock.some((s) => s.id === state.slotB.id));

    // Permanent stock entries cannot be discarded, and can be loaded into parent slots
    const permId = state.campaignPermanentStock[2].id;
    const afterDiscardAttempt = gameStateReducer(state, {
      type: 'DISCARD_CLONE',
      cloneId: permId,
    });
    assert.equal(afterDiscardAttempt.campaignPermanentStock.length, 3);

    const afterLoadPerm = gameStateReducer(state, {
      type: 'LOAD_CLONE_TO_SLOT',
      cloneId: permId,
      targetSlot: 'slotA',
    });
    assert.equal(afterLoadPerm.slotA.id, permId);

    const nextPoolSolvability = verifyContractPoolSolvable(
      state.activeContract.targetTraits,
      state.campaignPermanentStock
    );
    assert.equal(nextPoolSolvability.valid, true);
  });

  it('transitions smoothly from Campaign Contract 10 into Endless Mode', () => {
    const base = createInitialGameState(9001);
    const contract10 = CAMPAIGN_CONTRACTS[9];

    // Synthesize a specimen matching Contract 10's 5-trait Sovereign Crown target
    const masterSpecimen = createSpecimen({
      id: 'master-f4',
      label: 'F4-99',
      seed: 314159,
      genotype: {
        flowerColor: ['c', 'c'],
        flowerHeadSize: ['S', 's'],
        rayFloretShape: ['R', 'R'],
        leafShape: ['l', 'l'],
        plantForm: ['F', 'f'],
      },
      generation: 4,
      origin: 'cross',
      parentIds: ['pA', 'pB'],
    });

    let state: GameState = {
      ...base,
      campaignIndex: 9,
      activeContract: contract10,
      offspring: masterSpecimen,
      cloneTray: [masterSpecimen],
      pollinationCount: 14,
    };

    state = gameStateReducer(state, { type: 'COMPLETE_CONTRACT', source: 'offspring' });
    assert.equal(state.campaignCompleted, true);
    assert.equal(state.cloneTray.length, 0);
    assert.equal(state.completedRecords[0].varietyId, 'sovereign-crown');

    state = gameStateReducer(state, { type: 'ADVANCE_CONTRACT' });
    assert.equal(state.isEndlessMode, true);
    assert.equal(state.activeContract.isEndless, true);
    assert.equal(state.activeContract.contractNumber, 11);
    assert.equal(
      verifyContractPairSolvable(state.activeContract, state.slotA, state.slotB).valid,
      true
    );
  });

  it('wipes ephemeral clones when toggling Endless Mode early', () => {
    let state = createInitialGameState(12345);
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'slotA' });
    assert.equal(state.cloneTray.length, 1);

    state = gameStateReducer(state, { type: 'TOGGLE_ENDLESS_MODE', enabled: true });
    assert.equal(state.isEndlessMode, true);
    assert.equal(state.activeContract.isEndless, true);
    assert.equal(state.cloneTray.length, 0);
    assert.equal(state.endlessContractStock.length, 2);
    assert.equal(state.endlessContractStock[0].id, state.slotA.id);
    assert.equal(state.endlessContractStock[1].id, state.slotB.id);
    assert.equal(
      verifyContractPairSolvable(state.activeContract, state.slotA, state.slotB).valid,
      true
    );

    // Pollinate, clone offspring, overwrite Slot A, then verify wild stock A is still pinned & reloadable
    const wildAId = state.endlessContractStock[0].id;
    state = gameStateReducer(state, { type: 'POLLINATE', mode: 'cross' });
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'offspring' });
    const offspringCloneId = state.cloneTray[0].id;
    state = gameStateReducer(state, {
      type: 'LOAD_CLONE_TO_SLOT',
      cloneId: offspringCloneId,
      targetSlot: 'slotA',
    });
    assert.equal(state.slotA.id, offspringCloneId);

    // Cannot discard pinned endless wild stock
    state = gameStateReducer(state, { type: 'DISCARD_CLONE', cloneId: wildAId });
    assert.equal(state.endlessContractStock.length, 2);

    // Can reload original wild stock A back into Slot A
    state = gameStateReducer(state, {
      type: 'LOAD_CLONE_TO_SLOT',
      cloneId: wildAId,
      targetSlot: 'slotA',
    });
    assert.equal(state.slotA.id, wildAId);

    // Return to unfinished Campaign Contract 1 — original wild stocks and permanent stock are preserved
    state = gameStateReducer(state, { type: 'TOGGLE_ENDLESS_MODE', enabled: false });
    assert.equal(state.isEndlessMode, false);
    assert.equal(state.activeContract.id, CAMPAIGN_CONTRACTS[0].id);
    assert.equal(state.endlessContractStock.length, 0);
    assert.equal(state.campaignPermanentStock.length, 2);
    assert.equal(state.slotA.id, state.campaignPermanentStock[0].id);
    assert.equal(state.slotB.id, state.campaignPermanentStock[1].id);
  });

  it('banks every campaign delivery across all 10 contracts, adapts overlapping targets, and keeps Endless Freeplay isolated', () => {
    let state = createInitialGameState(424242);
    const originalWildIds = state.campaignPermanentStock.map((s) => s.id);
    assert.equal(originalWildIds.length, 2);

    const synthesizeMatchingSpecimen = (contract: GameState['activeContract'], idx: number) => {
      const genotype = {} as Record<string, readonly [string, string]>;
      for (const key of TRAIT_KEYS) {
        const locus = getLocusDefinition(key);
        const desired = contract.targetTraits[key];
        if (desired === undefined) {
          // Deliberately introduce recessive combos on Contract 1 to exercise overlap adaptation
          genotype[key] = idx === 0 && key === 'flowerHeadSize'
            ? [locus.recessiveAllele, locus.recessiveAllele]
            : [locus.dominantAllele, locus.recessiveAllele];
        } else if (desired === locus.dominantPhenotype) {
          genotype[key] = [locus.dominantAllele, locus.recessiveAllele];
        } else {
          genotype[key] = [locus.recessiveAllele, locus.recessiveAllele];
        }
      }
      return createSpecimen({
        id: `synth-${idx}`,
        label: `F2-${idx}`,
        seed: 10000 + idx,
        genotype: genotype as unknown as WunderdaisyGenotype,
        generation: 2,
        origin: 'cross',
        parentIds: [state.slotA.id, state.slotB.id],
      });
    };

    for (let i = 0; i < CAMPAIGN_CONTRACTS.length; i++) {
      assert.equal(state.isEndlessMode, false);
      assert.equal(state.campaignIndex, i);
      assert.equal(state.campaignPermanentStock.length, 2 + i);
      assert.equal(
        verifyContractPoolSolvable(
          state.activeContract.targetTraits,
          state.campaignPermanentStock
        ).valid,
        true,
        `Campaign contract ${i + 1} must be solvable and not pre-solved by permanent stock`
      );

      if (i > 0) {
        assert.notEqual(state.slotA.id, state.slotB.id);
        assert.ok(state.campaignPermanentStock.some((s) => s.id === state.slotA.id));
        assert.ok(state.campaignPermanentStock.some((s) => s.id === state.slotB.id));
      }

      // On Contract 2, our Contract 1 delivery was Small + Tall & Upright, so Contract 2 must adapt
      if (i === 1) {
        assert.ok(
          state.activeContract.adaptedTargetNote,
          'Expected Contract 2 to adapt when Contract 1 delivery already matched Small + Tall'
        );
      }

      // Add a temporary cutting and deliver a matching offspring
      state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'slotA' });
      assert.equal(state.cloneTray.length, 1);

      state = {
        ...state,
        offspring: synthesizeMatchingSpecimen(state.activeContract, i),
      };
      state = gameStateReducer(state, { type: 'COMPLETE_CONTRACT', source: 'offspring' });
      assert.equal(state.cloneTray.length, 0, 'Temporary working cuttings must clear on delivery');
      assert.equal(state.campaignPermanentStock.length, 3 + i);
      assert.equal(state.campaignPermanentStock[0].id, originalWildIds[0]);
      assert.equal(state.campaignPermanentStock[1].id, originalWildIds[1]);

      state = gameStateReducer(state, { type: 'ADVANCE_CONTRACT' });
    }

    // Now in Endless Mode after Contract 10: permanent stock is untouched and not loadable in Endless
    assert.equal(state.isEndlessMode, true);
    assert.equal(state.campaignCompleted, true);
    const permanentCountAfterCampaign = state.campaignPermanentStock.length;
    assert.equal(permanentCountAfterCampaign, 12);

    // Loading a campaign permanent stock ID while in Endless Mode must be rejected
    const blockedLoad = gameStateReducer(state, {
      type: 'LOAD_CLONE_TO_SLOT',
      cloneId: state.campaignPermanentStock[0].id,
      targetSlot: 'slotA',
    });
    assert.ok(blockedLoad.lastError !== null);

    // Completing an Endless contract must NOT modify campaignPermanentStock, and replaces endlessContractStock on advance
    const prevEndlessWildIds = state.endlessContractStock.map((s) => s.id);
    assert.equal(prevEndlessWildIds.length, 2);
    const endlessWinner = synthesizeMatchingSpecimen(state.activeContract, 99);
    state = { ...state, offspring: endlessWinner };
    state = gameStateReducer(state, { type: 'COMPLETE_CONTRACT', source: 'offspring' });
    assert.equal(state.campaignPermanentStock.length, permanentCountAfterCampaign);
    assert.equal(state.cloneTray.length, 0);
    assert.equal(state.endlessContractStock.length, 0);

    state = gameStateReducer(state, { type: 'ADVANCE_CONTRACT' });
    assert.equal(state.endlessContractStock.length, 2);
    assert.notEqual(state.endlessContractStock[0].id, prevEndlessWildIds[0]);
    assert.equal(state.endlessContractStock[0].id, state.slotA.id);
    assert.equal(state.endlessContractStock[1].id, state.slotB.id);
  });
});

describe('LocalStorage Persistence (src/state/storage.ts)', () => {
  it('saves, loads, and clears versioned game state cleanly', () => {
    const storage = createMemoryStorage();
    let state = createInitialGameState(8888);
    state = gameStateReducer(state, { type: 'POLLINATE', mode: 'cross' });
    state = gameStateReducer(state, { type: 'CLONE_SPECIMEN', source: 'offspring' });

    assert.equal(saveGameState(state, storage), true);
    assert.ok(storage.store.has(STORAGE_KEY));

    const restored = loadGameState(storage);
    assert.ok(restored !== null);
    assert.deepEqual(restored, state);

    assert.equal(clearSavedGameState(storage), true);
    assert.equal(loadGameState(storage), null);
  });

  it('degrades gracefully on corrupted JSON, wrong schema version, or unavailable storage', () => {
    const storage = createMemoryStorage();

    // Corrupted JSON
    storage.setItem(STORAGE_KEY, '{not-valid-json');
    assert.equal(loadGameState(storage), null);

    // Incompatible schema version
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 999, savedAt: '2026-01-01', state: {} })
    );
    assert.equal(loadGameState(storage), null);

    // Fallback helper creates a clean fresh state
    const fallback = loadOrCreateGameState(storage, 4242);
    assert.equal(fallback.activeContract.id, CAMPAIGN_CONTRACTS[0].id);

    // Storage throwing QuotaExceeded / SecurityError
    const brokenStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    assert.equal(loadGameState(brokenStorage), null);
    assert.equal(saveGameState(fallback, brokenStorage), false);
    assert.equal(clearSavedGameState(brokenStorage), false);

    // Null storage
    assert.equal(loadGameState(null), null);
    assert.equal(saveGameState(fallback, null), false);

    // RESET_SAVE action produces fresh Campaign Contract 1
    const reset = gameStateReducer(fallback, { type: 'RESET_SAVE', seed: 10101 });
    assert.equal(reset.campaignIndex, 0);
    assert.equal(reset.completedRecords.length, 0);
    assert.equal(reset.cloneTray.length, 0);
    assert.equal(reset.campaignPermanentStock.length, 2);

    // Welcome modal seen flag persists and clears cleanly
    const welcomeStorage = createMemoryStorage();
    assert.equal(hasSeenWelcomeModal(welcomeStorage), false);
    assert.equal(markWelcomeModalSeen(welcomeStorage), true);
    assert.equal(hasSeenWelcomeModal(welcomeStorage), true);
    assert.equal(clearWelcomeModalSeen(welcomeStorage), true);
    assert.equal(hasSeenWelcomeModal(welcomeStorage), false);

    // Font size preference defaults to 'sm' (smallest) and persists 'md' / 'lg'
    const fontStorage = createMemoryStorage();
    assert.equal(loadFontSizePreference(fontStorage), 'sm');
    assert.equal(saveFontSizePreference('md', fontStorage), true);
    assert.equal(loadFontSizePreference(fontStorage), 'md');
    assert.equal(saveFontSizePreference('lg', fontStorage), true);
    assert.equal(loadFontSizePreference(fontStorage), 'lg');
    assert.equal(loadFontSizePreference(null), 'sm');
  });
});

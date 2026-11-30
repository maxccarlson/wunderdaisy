/**
 * Pure Redux-style Game State & Reducer for Wunderdaisy.
 *
 * Manages:
 * - Top-level portal navigation (`breeding` | `explorer` | `codex`)
 * - 10-contract Campaign + Endless procedural progression
 * - Active breeding workbench (`slotA`, `slotB`, `offspring`, ephemeral `cloneTray`)
 * - Contract verification, automatic Clone Tray wipe on completion, and
 *   permanent Herbarium Codex archiving (`completedRecords`)
 */

import { mixSeed, SeededRandom } from '../plant/random.ts';
import type { Specimen, TargetTraits } from '../genetics/types.ts';
import {
  cloneGenotype,
  cloneSpecimen,
  createSpecimen,
  crossPollinate,
  getLocusDefinition,
  getPhenotypeLabel,
  matchesTargetTraits,
  selfPollinate,
  TRAIT_KEYS,
} from '../genetics/mendel.ts';
import type { CrossMode } from '../genetics/punnett.ts';
import { getVarietyById, type VarietyUseCategory } from '../varieties/catalog.ts';
import type { ContractDefinition } from '../contracts/types.ts';
import { CAMPAIGN_CONTRACTS, generateEndlessContract } from '../contracts/campaign.ts';
import {
  generateCampaignWildStockPair,
  generateStartingPair,
  resolveCampaignContractForPool,
  selectRandomParentPair,
} from '../contracts/generator.ts';

export type AppMode = 'breeding' | 'explorer' | 'codex';

export type CloneSource = 'slotA' | 'slotB' | 'offspring';

export type DeliverySource = CloneSource | { cloneId: string };

export interface CompletedContractRecord {
  recordId: string;
  contractId: string;
  contractNumber: number;
  contractTitle: string;
  clientName: string;
  clientRole: string;
  varietyId: string;
  useCategory: VarietyUseCategory;
  isEndless: boolean;
  targetTraits: TargetTraits;
  deliveredSpecimen: Specimen;
  pollinationsUsed: number;
  completedAt: string;
}

export interface GameState {
  activeMode: AppMode;
  campaignIndex: number;
  campaignCompleted: boolean;
  isEndlessMode: boolean;
  endlessCompletedCount: number;
  activeContract: ContractDefinition;
  slotA: Specimen;
  slotB: Specimen;
  offspring: Specimen | null;
  /** Ephemeral vegetative working cuttings — wiped to `[]` upon contract completion. */
  cloneTray: Specimen[];
  /**
   * Permanent Campaign stock pool: always contains the 2 original wild stocks
   * from Contract 1 plus every cultivar delivered in completed campaign contracts.
   * Unused in Endless Freeplay.
   */
  campaignPermanentStock: Specimen[];
  /**
   * Pinned starting wild stocks for the active Endless contract (2 specimens).
   * Remains available in the Clone Tray for the duration of the current contract
   * so loading clones into parent slots never loses starting alleles; wiped on
   * contract completion.
   */
  endlessContractStock: Specimen[];
  pollinationCount: number;
  nextSpecimenSeq: number;
  nextCloneNumber: number;
  /** Deterministic PRNG state seed stepped across pollinations and contract rolls. */
  rngSeed: number;
  /** Permanently archived completed contracts & vouchers for the Herbarium Codex. */
  completedRecords: CompletedContractRecord[];
  /** Non-null immediately after delivery until the player advances to the next contract. */
  pendingCompletion: CompletedContractRecord | null;
  lastError: string | null;
}

export type GameAction =
  | { type: 'SET_MODE'; mode: AppMode }
  | { type: 'POLLINATE'; mode: CrossMode }
  | { type: 'CLONE_SPECIMEN'; source: CloneSource }
  | { type: 'LOAD_CLONE_TO_SLOT'; cloneId: string; targetSlot: 'slotA' | 'slotB' }
  | { type: 'DISCARD_CLONE'; cloneId: string }
  | { type: 'COMPLETE_CONTRACT'; source: DeliverySource; completedAt?: string }
  | { type: 'ADVANCE_CONTRACT' }
  | { type: 'TOGGLE_ENDLESS_MODE'; enabled: boolean }
  | { type: 'CLEAR_ERROR' }
  | { type: 'RESET_SAVE'; seed?: number };

export const DEFAULT_GAME_SEED = 20000101;

function copySpecimen(specimen: Specimen): Specimen {
  return {
    ...specimen,
    genotype: cloneGenotype(specimen.genotype),
    phenotype: { ...specimen.phenotype },
    parentIds: specimen.parentIds ? [specimen.parentIds[0], specimen.parentIds[1]] : null,
  };
}

function stepSeed(currentSeed: number, salt: string | number): number {
  return mixSeed(currentSeed >>> 0, salt) || 1;
}

function buildEndlessContractSession(
  contract: ContractDefinition,
  seed: number,
  salt: string
): { slotA: Specimen; slotB: Specimen; nextSeed: number } {
  const pairSeed = stepSeed(seed, `${contract.id}:${salt}`);
  const rng = new SeededRandom(pairSeed);
  const [slotA, slotB] = generateStartingPair(contract, rng, {
    idPrefix: `${contract.id}-${pairSeed.toString(36).slice(0, 5)}`,
  });
  return {
    slotA,
    slotB,
    nextSeed: stepSeed(pairSeed, 'post-pair'),
  };
}

function buildSubsequentCampaignSession(
  baseContract: ContractDefinition,
  permanentStock: readonly Specimen[],
  seed: number,
  salt: string
): { contract: ContractDefinition; slotA: Specimen; slotB: Specimen; nextSeed: number } {
  const sessionSeed = stepSeed(seed, `${baseContract.id}:${salt}`);
  const rng = new SeededRandom(sessionSeed);
  const contract = resolveCampaignContractForPool(baseContract, permanentStock, rng);
  const [slotA, slotB] = selectRandomParentPair(permanentStock, rng);
  return {
    contract,
    slotA,
    slotB,
    nextSeed: stepSeed(sessionSeed, 'post-campaign-pair'),
  };
}

/**
 * Creates a fresh initial GameState starting at Campaign Contract 1 with two
 * wild-stock specimens of the default phenotype (`WD-PU-LG-BR-OV-TU`) carrying
 * varying homozygous-dominant vs. heterozygous pairs across all 5 loci.
 */
export function createInitialGameState(
  seed: number = DEFAULT_GAME_SEED,
  initialMode: AppMode = 'breeding'
): GameState {
  const normalizedSeed = (seed >>> 0) || DEFAULT_GAME_SEED;
  const firstContract = CAMPAIGN_CONTRACTS[0];
  const pairSeed = stepSeed(normalizedSeed, `${firstContract.id}:init`);
  const rng = new SeededRandom(pairSeed);
  const [wildStockA, wildStockB] = generateCampaignWildStockPair(rng, {
    idPrefix: `campaign-wild-${pairSeed.toString(36).slice(0, 5)}`,
  });
  const nextSeed = stepSeed(pairSeed, 'post-wild-init');

  return {
    activeMode: initialMode,
    campaignIndex: 0,
    campaignCompleted: false,
    isEndlessMode: false,
    endlessCompletedCount: 0,
    activeContract: firstContract,
    slotA: copySpecimen(wildStockA),
    slotB: copySpecimen(wildStockB),
    offspring: null,
    cloneTray: [],
    campaignPermanentStock: [copySpecimen(wildStockA), copySpecimen(wildStockB)],
    endlessContractStock: [],
    pollinationCount: 0,
    nextSpecimenSeq: 1,
    nextCloneNumber: 1,
    rngSeed: nextSeed,
    completedRecords: [],
    pendingCompletion: null,
    lastError: null,
  };
}

function resolveDeliveryCandidate(
  state: GameState,
  source: DeliverySource
): Specimen | null {
  if (source === 'slotA') return state.slotA;
  if (source === 'slotB') return state.slotB;
  if (source === 'offspring') return state.offspring;
  const fromEphemeral = state.cloneTray.find((clone) => clone.id === source.cloneId);
  if (fromEphemeral) return fromEphemeral;
  if (!state.isEndlessMode) {
    return state.campaignPermanentStock.find((clone) => clone.id === source.cloneId) ?? null;
  }
  return state.endlessContractStock.find((clone) => clone.id === source.cloneId) ?? null;
}

function describeUnmatchedTraits(
  specimen: Specimen,
  targetTraits: TargetTraits
): string {
  const missing: string[] = [];
  for (const key of TRAIT_KEYS) {
    const desired = targetTraits[key];
    if (desired !== undefined && specimen.phenotype[key] !== desired) {
      const locus = getLocusDefinition(key);
      missing.push(`${locus.label}: needs ${getPhenotypeLabel(key, desired)}`);
    }
  }
  return missing.join('; ');
}

export function getUnlockedVarietyIds(
  state: Pick<GameState, 'completedRecords'>
): Set<string> {
  return new Set(state.completedRecords.map((record) => record.varietyId));
}

export function gameStateReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_MODE': {
      if (state.activeMode === action.mode) return state;
      return {
        ...state,
        activeMode: action.mode,
      };
    }

    case 'CLEAR_ERROR': {
      if (state.lastError === null) return state;
      return {
        ...state,
        lastError: null,
      };
    }

    case 'POLLINATE': {
      if (state.pendingCompletion !== null) {
        return state;
      }

      const nextSeq = state.nextSpecimenSeq;
      const pollSeed = stepSeed(state.rngSeed, `poll-${nextSeq}-${action.mode}`);
      const rng = new SeededRandom(pollSeed);
      const id = `offspring-${state.activeContract.id}-${nextSeq}`;

      let offspring: Specimen;
      if (action.mode === 'cross') {
        offspring = crossPollinate(
          state.slotA,
          state.slotB,
          rng,
          id,
          `F${Math.max(state.slotA.generation, state.slotB.generation) + 1}-${String(nextSeq).padStart(2, '0')}`
        );
      } else if (action.mode === 'self-a') {
        offspring = selfPollinate(
          state.slotA,
          rng,
          id,
          `F${state.slotA.generation + 1}-${String(nextSeq).padStart(2, '0')}`
        );
      } else {
        offspring = selfPollinate(
          state.slotB,
          rng,
          id,
          `F${state.slotB.generation + 1}-${String(nextSeq).padStart(2, '0')}`
        );
      }

      return {
        ...state,
        offspring,
        pollinationCount: state.pollinationCount + 1,
        nextSpecimenSeq: nextSeq + 1,
        rngSeed: stepSeed(pollSeed, 'after-poll'),
        lastError: null,
      };
    }

    case 'CLONE_SPECIMEN': {
      if (state.pendingCompletion !== null) {
        return state;
      }

      const sourceSpecimen =
        action.source === 'slotA'
          ? state.slotA
          : action.source === 'slotB'
            ? state.slotB
            : state.offspring;

      if (!sourceSpecimen) {
        return {
          ...state,
          lastError: 'No offspring available to clone yet. Pollinate first.',
        };
      }

      const cloneNumber = state.nextCloneNumber;
      const cloneId = `cln-${state.activeContract.id}-${cloneNumber}-${state.nextSpecimenSeq}`;
      const cloned = cloneSpecimen(sourceSpecimen, cloneNumber, cloneId);

      return {
        ...state,
        cloneTray: [...state.cloneTray, cloned],
        nextCloneNumber: cloneNumber + 1,
        nextSpecimenSeq: state.nextSpecimenSeq + 1,
        lastError: null,
      };
    }

    case 'LOAD_CLONE_TO_SLOT': {
      if (state.pendingCompletion !== null) {
        return state;
      }

      const found =
        state.cloneTray.find((clone) => clone.id === action.cloneId) ??
        (!state.isEndlessMode
          ? state.campaignPermanentStock.find((clone) => clone.id === action.cloneId)
          : state.endlessContractStock.find((clone) => clone.id === action.cloneId));
      if (!found) {
        return {
          ...state,
          lastError: `Clone '${action.cloneId}' was not found in the active Clone Tray.`,
        };
      }

      const loadedCopy = copySpecimen(found);
      if (action.targetSlot === 'slotA') {
        return {
          ...state,
          slotA: loadedCopy,
          lastError: null,
        };
      }
      return {
        ...state,
        slotB: loadedCopy,
        lastError: null,
      };
    }

    case 'DISCARD_CLONE': {
      if (state.pendingCompletion !== null) {
        return state;
      }

      const nextTray = state.cloneTray.filter((clone) => clone.id !== action.cloneId);
      if (nextTray.length === state.cloneTray.length) {
        return state;
      }
      return {
        ...state,
        cloneTray: nextTray,
        lastError: null,
      };
    }

    case 'COMPLETE_CONTRACT': {
      if (state.pendingCompletion !== null) {
        return state;
      }

      const candidate = resolveDeliveryCandidate(state, action.source);
      if (!candidate) {
        return {
          ...state,
          lastError: 'Selected specimen does not exist and cannot be delivered.',
        };
      }

      if (!matchesTargetTraits(candidate.phenotype, state.activeContract.targetTraits)) {
        const detail = describeUnmatchedTraits(candidate, state.activeContract.targetTraits);
        return {
          ...state,
          lastError: `Delivery rejected — specimen does not satisfy all contract traits (${detail}).`,
        };
      }

      const record: CompletedContractRecord = {
        recordId: `rec-${state.activeContract.id}-${state.completedRecords.length + 1}`,
        contractId: state.activeContract.id,
        contractNumber: state.activeContract.contractNumber,
        contractTitle: state.activeContract.title,
        clientName: state.activeContract.clientName,
        clientRole: state.activeContract.clientRole,
        varietyId: state.activeContract.varietyId,
        useCategory: state.activeContract.useCategory,
        isEndless: state.activeContract.isEndless,
        targetTraits: { ...state.activeContract.targetTraits },
        deliveredSpecimen: copySpecimen(candidate),
        pollinationsUsed: state.pollinationCount,
        completedAt: action.completedAt ?? new Date().toISOString(),
      };

      const finishedFinalCampaign =
        !state.isEndlessMode && state.campaignIndex >= CAMPAIGN_CONTRACTS.length - 1;

      let nextCampaignPermanentStock = state.campaignPermanentStock;
      if (!state.isEndlessMode) {
        const variety = getVarietyById(state.activeContract.varietyId);
        const bankedCultivar = createSpecimen({
          id: `perm-cultivar-${state.activeContract.id}-${state.campaignPermanentStock.length + 1}`,
          label: variety
            ? variety.botanicalCode
            : `CV-${String(state.activeContract.contractNumber).padStart(2, '0')}`,
          seed: candidate.seed,
          genotype: cloneGenotype(candidate.genotype),
          generation: candidate.generation,
          origin: 'cultivar',
          parentIds: null,
          varietyId: state.activeContract.varietyId,
        });
        nextCampaignPermanentStock = [...state.campaignPermanentStock, bankedCultivar];
      }

      return {
        ...state,
        campaignCompleted: state.campaignCompleted || finishedFinalCampaign,
        // Working cuttings are wiped upon contract completion; campaign permanent stock persists
        cloneTray: [],
        campaignPermanentStock: nextCampaignPermanentStock,
        endlessContractStock: state.isEndlessMode ? [] : state.endlessContractStock,
        nextCloneNumber: 1,
        completedRecords: [...state.completedRecords, record],
        pendingCompletion: record,
        lastError: null,
      };
    }

    case 'ADVANCE_CONTRACT': {
      if (state.pendingCompletion === null) {
        return state;
      }

      let nextCampaignIndex = state.campaignIndex;
      let nextCampaignCompleted = state.campaignCompleted;
      let nextIsEndless = state.isEndlessMode;
      let nextEndlessCompleted = state.endlessCompletedCount;
      let nextContract: ContractDefinition;
      let slotA: Specimen;
      let slotB: Specimen;
      let nextEndlessContractStock: Specimen[] = [];
      let nextSeed: number;

      if (state.isEndlessMode) {
        nextEndlessCompleted += 1;
        nextContract = generateEndlessContract(nextEndlessCompleted + 1, state.rngSeed);
        const session = buildEndlessContractSession(
          nextContract,
          state.rngSeed,
          `advance-${state.completedRecords.length}`
        );
        slotA = copySpecimen(session.slotA);
        slotB = copySpecimen(session.slotB);
        nextEndlessContractStock = [copySpecimen(session.slotA), copySpecimen(session.slotB)];
        nextSeed = session.nextSeed;
      } else if (state.campaignIndex + 1 < CAMPAIGN_CONTRACTS.length) {
        nextCampaignIndex += 1;
        const baseContract = CAMPAIGN_CONTRACTS[nextCampaignIndex];
        const session = buildSubsequentCampaignSession(
          baseContract,
          state.campaignPermanentStock,
          state.rngSeed,
          `advance-${state.completedRecords.length}`
        );
        nextContract = session.contract;
        slotA = session.slotA;
        slotB = session.slotB;
        nextSeed = session.nextSeed;
      } else {
        nextCampaignCompleted = true;
        nextCampaignIndex = CAMPAIGN_CONTRACTS.length;
        nextIsEndless = true;
        nextContract = generateEndlessContract(nextEndlessCompleted + 1, state.rngSeed);
        const session = buildEndlessContractSession(
          nextContract,
          state.rngSeed,
          `advance-${state.completedRecords.length}`
        );
        slotA = copySpecimen(session.slotA);
        slotB = copySpecimen(session.slotB);
        nextEndlessContractStock = [copySpecimen(session.slotA), copySpecimen(session.slotB)];
        nextSeed = session.nextSeed;
      }

      return {
        ...state,
        campaignIndex: nextCampaignIndex,
        campaignCompleted: nextCampaignCompleted,
        isEndlessMode: nextIsEndless,
        endlessCompletedCount: nextEndlessCompleted,
        activeContract: nextContract,
        slotA,
        slotB,
        offspring: null,
        cloneTray: [],
        endlessContractStock: nextEndlessContractStock,
        pollinationCount: 0,
        nextCloneNumber: 1,
        rngSeed: nextSeed,
        pendingCompletion: null,
        lastError: null,
      };
    }

    case 'TOGGLE_ENDLESS_MODE': {
      if (action.enabled === state.isEndlessMode) {
        return state;
      }
      // Once all 10 campaign contracts are finished, stay in Endless Mode
      if (!action.enabled && state.campaignCompleted) {
        return state;
      }

      let nextContract: ContractDefinition;
      let slotA: Specimen;
      let slotB: Specimen;
      let nextEndlessContractStock: Specimen[] = [];
      let nextSeed: number;

      if (action.enabled) {
        nextContract = generateEndlessContract(state.endlessCompletedCount + 1, state.rngSeed);
        const session = buildEndlessContractSession(
          nextContract,
          state.rngSeed,
          'toggle-endless-on'
        );
        slotA = copySpecimen(session.slotA);
        slotB = copySpecimen(session.slotB);
        nextEndlessContractStock = [copySpecimen(session.slotA), copySpecimen(session.slotB)];
        nextSeed = session.nextSeed;
      } else if (state.campaignIndex === 0 && state.campaignPermanentStock.length >= 2) {
        nextContract = CAMPAIGN_CONTRACTS[0];
        slotA = copySpecimen(state.campaignPermanentStock[0]);
        slotB = copySpecimen(state.campaignPermanentStock[1]);
        nextSeed = stepSeed(state.rngSeed, 'toggle-endless-off-c1');
      } else {
        const baseContract =
          CAMPAIGN_CONTRACTS[Math.min(state.campaignIndex, CAMPAIGN_CONTRACTS.length - 1)];
        const session = buildSubsequentCampaignSession(
          baseContract,
          state.campaignPermanentStock,
          state.rngSeed,
          'toggle-endless-off'
        );
        nextContract = session.contract;
        slotA = session.slotA;
        slotB = session.slotB;
        nextSeed = session.nextSeed;
      }

      return {
        ...state,
        isEndlessMode: action.enabled,
        activeContract: nextContract,
        slotA,
        slotB,
        offspring: null,
        cloneTray: [],
        endlessContractStock: nextEndlessContractStock,
        pollinationCount: 0,
        nextCloneNumber: 1,
        rngSeed: nextSeed,
        pendingCompletion: null,
        lastError: null,
      };
    }

    case 'RESET_SAVE': {
      const resetSeed =
        action.seed !== undefined
          ? action.seed
          : stepSeed(state.rngSeed, 'reset-save');
      return createInitialGameState(resetSeed, 'breeding');
    }

    default:
      return state;
  }
}

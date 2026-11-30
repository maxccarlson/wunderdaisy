/**
 * Versioned `localStorage` persistence helpers for Wunderdaisy (`wunderdaisy.save.v2`).
 *
 * Designed to degrade gracefully when `localStorage` is unavailable, restricted,
 * full, or contains corrupted / incompatible JSON payloads.
 */

import {
  createInitialGameState,
  DEFAULT_GAME_SEED,
  type AppMode,
  type GameState,
} from './gameState.ts';

export const STORAGE_KEY = 'wunderdaisy.save.v2';
export const STORAGE_VERSION = 2;
export const WELCOME_STORAGE_KEY = 'wunderdaisy.welcome.seen.v1';
export const FONT_SIZE_STORAGE_KEY = 'wunderdaisy.fontsize.v1';

export type FontSizePreset = 'sm' | 'md' | 'lg';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface PersistedSaveEnvelope {
  version: typeof STORAGE_VERSION;
  savedAt: string;
  state: GameState;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidAllelePair(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === 'string' &&
    typeof value[1] === 'string'
  );
}

function isValidSpecimen(value: unknown): boolean {
  if (!isObject(value)) return false;
  if (
    typeof value.id !== 'string' ||
    typeof value.label !== 'string' ||
    typeof value.seed !== 'number' ||
    typeof value.generation !== 'number' ||
    typeof value.origin !== 'string'
  ) {
    return false;
  }
  if (!isObject(value.genotype) || !isObject(value.phenotype)) {
    return false;
  }
  const g = value.genotype;
  return (
    isValidAllelePair(g.flowerColor) &&
    isValidAllelePair(g.flowerHeadSize) &&
    isValidAllelePair(g.rayFloretShape) &&
    isValidAllelePair(g.leafShape) &&
    isValidAllelePair(g.plantForm)
  );
}

function isValidGameState(value: unknown): value is GameState {
  if (!isObject(value)) return false;
  const validModes: AppMode[] = ['breeding', 'explorer', 'codex'];
  if (!validModes.includes(value.activeMode as AppMode)) return false;
  if (
    typeof value.campaignIndex !== 'number' ||
    typeof value.campaignCompleted !== 'boolean' ||
    typeof value.isEndlessMode !== 'boolean' ||
    typeof value.endlessCompletedCount !== 'number' ||
    typeof value.pollinationCount !== 'number' ||
    typeof value.nextSpecimenSeq !== 'number' ||
    typeof value.nextCloneNumber !== 'number' ||
    typeof value.rngSeed !== 'number'
  ) {
    return false;
  }
  if (!isObject(value.activeContract) || typeof value.activeContract.id !== 'string') {
    return false;
  }
  if (!isValidSpecimen(value.slotA) || !isValidSpecimen(value.slotB)) {
    return false;
  }
  if (value.offspring !== null && !isValidSpecimen(value.offspring)) {
    return false;
  }
  if (!Array.isArray(value.cloneTray) || !value.cloneTray.every(isValidSpecimen)) {
    return false;
  }
  if (
    !Array.isArray(value.campaignPermanentStock) ||
    !value.campaignPermanentStock.every(isValidSpecimen)
  ) {
    return false;
  }
  if (
    value.endlessContractStock !== undefined &&
    (!Array.isArray(value.endlessContractStock) ||
      !value.endlessContractStock.every(isValidSpecimen))
  ) {
    return false;
  }
  if (!Array.isArray(value.completedRecords)) {
    return false;
  }
  return true;
}

/**
 * Loads and validates a saved `GameState` from storage, returning `null` if
 * missing, unavailable, corrupted, or from an unsupported schema version.
 */
export function loadGameState(storage?: StorageLike | null): GameState | null {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return null;

  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return null;
    if (parsed.version !== STORAGE_VERSION) return null;
    if (!isValidGameState(parsed.state)) return null;

    const state = parsed.state;
    if (state.endlessContractStock === undefined) {
      return {
        ...state,
        endlessContractStock: state.isEndlessMode ? [state.slotA, state.slotB] : [],
      };
    }

    return state;
  } catch {
    return null;
  }
}

/**
 * Persists `GameState` inside a versioned envelope. Returns `true` if written,
 * or `false` if storage is unavailable or throws (e.g., quota exceeded).
 */
export function saveGameState(
  state: GameState,
  storage?: StorageLike | null
): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return false;

  try {
    const envelope: PersistedSaveEnvelope = {
      version: STORAGE_VERSION,
      savedAt: new Date().toISOString(),
      state,
    };
    target.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/**
 * Deletes any saved game state under `STORAGE_KEY`.
 */
export function clearSavedGameState(storage?: StorageLike | null): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return false;

  try {
    target.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads persisted state if valid; otherwise initializes a fresh campaign save.
 */
export function loadOrCreateGameState(
  storage?: StorageLike | null,
  fallbackSeed: number = DEFAULT_GAME_SEED,
  initialMode: AppMode = 'breeding'
): GameState {
  const loaded = loadGameState(storage);
  if (loaded) {
    return loaded;
  }
  return createInitialGameState(fallbackSeed, initialMode);
}

/**
 * Returns `true` if the player has already dismissed the first-visit welcome modal.
 */
export function hasSeenWelcomeModal(storage?: StorageLike | null): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return false;

  try {
    return target.getItem(WELCOME_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Marks the first-visit welcome modal as dismissed in localStorage.
 */
export function markWelcomeModalSeen(storage?: StorageLike | null): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return false;

  try {
    target.setItem(WELCOME_STORAGE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/**
 * Clears the welcome modal dismissed flag (e.g., when resetting save data).
 */
export function clearWelcomeModalSeen(storage?: StorageLike | null): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return false;

  try {
    target.removeItem(WELCOME_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads the persisted UI font-size preset (`'sm'` default, `'md'`, or `'lg'`).
 */
export function loadFontSizePreference(storage?: StorageLike | null): FontSizePreset {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return 'sm';

  try {
    const raw = target.getItem(FONT_SIZE_STORAGE_KEY);
    if (raw === 'sm' || raw === 'md' || raw === 'lg') {
      return raw;
    }
    return 'sm';
  } catch {
    return 'sm';
  }
}

/**
 * Persists the UI font-size preset in localStorage.
 */
export function saveFontSizePreference(
  preset: FontSizePreset,
  storage?: StorageLike | null
): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return false;

  try {
    target.setItem(FONT_SIZE_STORAGE_KEY, preset);
    return true;
  } catch {
    return false;
  }
}

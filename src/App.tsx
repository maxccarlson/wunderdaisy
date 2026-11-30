import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { HerbariumCodexView } from './components/codex/HerbariumCodexView';
import { TraitExplorerView } from './components/explorer/TraitExplorerView';
import { PortalHeader } from './components/layout/PortalHeader';
import { WelcomeModal } from './components/layout/WelcomeModal';
import { BreedingWorkbenchView } from './components/workbench/BreedingWorkbenchView';
import { CAMPAIGN_CONTRACTS } from './contracts/campaign';
import {
  DEFAULT_PHENOTYPE,
  TraitKey,
  WunderdaisyPhenotype,
} from './plant';
import {
  AppMode,
  DEFAULT_GAME_SEED,
  gameStateReducer,
  GameState,
  getUnlockedVarietyIds,
} from './state/gameState';
import {
  clearSavedGameState,
  clearWelcomeModalSeen,
  FontSizePreset,
  hasSeenWelcomeModal,
  loadFontSizePreference,
  loadOrCreateGameState,
  markWelcomeModalSeen,
  saveFontSizePreference,
  saveGameState,
} from './state/storage';
import { VARIETY_CATALOG } from './varieties/catalog';
import { CameraPreset } from './viewer/BotanicalStudioScene';

interface InitialUrlConfig {
  phenotype: WunderdaisyPhenotype;
  camera: CameraPreset;
  requestedMode: AppMode | null;
}

function parseInitialUrlConfig(): InitialUrlConfig {
  const params = new URLSearchParams(window.location.search);
  const color = params.get('color');
  const size = params.get('size');
  const ray = params.get('ray');
  const leaf = params.get('leaf');
  const form = params.get('form');
  const cam = params.get('cam');
  const mode = params.get('mode');

  const hasTraitParam =
    color !== null ||
    size !== null ||
    ray !== null ||
    leaf !== null ||
    form !== null ||
    cam !== null;

  const phenotype: WunderdaisyPhenotype = {
    flowerColor:
      color === 'purple' || color === 'golden-yellow' ? color : DEFAULT_PHENOTYPE.flowerColor,
    flowerHeadSize:
      size === 'small' || size === 'large' ? size : DEFAULT_PHENOTYPE.flowerHeadSize,
    rayFloretShape:
      ray === 'broad-rounded' || ray === 'narrow-elongated'
        ? ray
        : DEFAULT_PHENOTYPE.rayFloretShape,
    leafShape:
      leaf === 'broad-ovate' || leaf === 'narrow-lance' ? leaf : DEFAULT_PHENOTYPE.leafShape,
    plantForm:
      form === 'compact-bushy' || form === 'tall-upright' ? form : DEFAULT_PHENOTYPE.plantForm,
  };

  const validCams: CameraPreset[] = ['studio-34', 'capitulum', 'involucre', 'top-down', 'profile'];
  const camera: CameraPreset = validCams.includes(cam as CameraPreset)
    ? (cam as CameraPreset)
    : 'studio-34';

  let requestedMode: AppMode | null = null;
  if (mode === 'breeding' || mode === 'explorer' || mode === 'codex') {
    requestedMode = mode;
  } else if (hasTraitParam) {
    requestedMode = 'explorer';
  }

  return { phenotype, camera, requestedMode };
}

function createRuntimeSeed(): number {
  const entropy = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  return entropy || DEFAULT_GAME_SEED;
}

function initializeGameState(requestedMode: AppMode | null): GameState {
  const state = loadOrCreateGameState(undefined, createRuntimeSeed(), requestedMode ?? 'breeding');
  if (requestedMode && state.activeMode !== requestedMode) {
    return { ...state, activeMode: requestedMode };
  }
  return state;
}

export function App() {
  const [initialUrl] = useState<InitialUrlConfig>(() => parseInitialUrlConfig());

  const [gameState, dispatch] = useReducer(
    gameStateReducer,
    initialUrl.requestedMode,
    initializeGameState
  );

  // Preserve Trait Explorer configuration independently across mode switches
  const [explorerPhenotype, setExplorerPhenotype] = useState<WunderdaisyPhenotype>(
    initialUrl.phenotype
  );
  const [explorerCamera, setExplorerCamera] = useState<CameraPreset>(initialUrl.camera);
  const [fontSize, setFontSize] = useState<FontSizePreset>(() => loadFontSizePreference());
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(
    () =>
      !hasSeenWelcomeModal() &&
      initialUrl.requestedMode !== 'explorer' &&
      initialUrl.requestedMode !== 'codex'
  );

  // Persist game state changes to versioned localStorage
  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    saveFontSizePreference(fontSize);
  }, [fontSize]);

  const handleCloseWelcome = useCallback(() => {
    markWelcomeModalSeen();
    setWelcomeOpen(false);
  }, []);

  const handleOpenWelcome = useCallback(() => {
    setWelcomeOpen(true);
  }, []);

  const handleTraitChange = useCallback(
    <K extends TraitKey>(trait: K, value: WunderdaisyPhenotype[K]) => {
      setExplorerPhenotype((prev) => {
        if (prev[trait] === value) return prev;
        return { ...prev, [trait]: value };
      });
    },
    []
  );

  const handleExplorerReset = useCallback(() => {
    setExplorerPhenotype({ ...DEFAULT_PHENOTYPE });
    setExplorerCamera('studio-34');
  }, []);

  const handleModeSelect = useCallback((mode: AppMode) => {
    dispatch({ type: 'SET_MODE', mode });
  }, []);

  const handleResetSave = useCallback(() => {
    clearSavedGameState();
    clearWelcomeModalSeen();
    dispatch({ type: 'RESET_SAVE', seed: createRuntimeSeed() });
  }, []);

  const unlockedVarietyIds = useMemo(
    () => getUnlockedVarietyIds(gameState),
    [gameState.completedRecords]
  );

  return (
    <div className="retro-shell" data-font-size={fontSize}>
      <PortalHeader
        activeMode={gameState.activeMode}
        onSelectMode={handleModeSelect}
        onOpenWelcome={handleOpenWelcome}
        fontSize={fontSize}
        onSelectFontSize={setFontSize}
        contractNumber={gameState.activeContract.contractNumber}
        totalCampaignContracts={CAMPAIGN_CONTRACTS.length}
        isEndlessMode={gameState.isEndlessMode}
        endlessNumber={gameState.endlessCompletedCount + 1}
        unlockedVarietyCount={unlockedVarietyIds.size}
        totalVarietyCount={VARIETY_CATALOG.length}
      />

      {gameState.activeMode === 'breeding' ? (
        <BreedingWorkbenchView
          state={gameState}
          dispatch={dispatch}
          totalCampaignContracts={CAMPAIGN_CONTRACTS.length}
        />
      ) : null}

      {gameState.activeMode === 'explorer' ? (
        <TraitExplorerView
          phenotype={explorerPhenotype}
          activeCamera={explorerCamera}
          onTraitChange={handleTraitChange}
          onCameraChange={setExplorerCamera}
          onReset={handleExplorerReset}
        />
      ) : null}

      {gameState.activeMode === 'codex' ? (
        <HerbariumCodexView
          completedRecords={gameState.completedRecords}
          onReturn={() => handleModeSelect('breeding')}
          onResetArchive={handleResetSave}
        />
      ) : null}

      <footer className="retro-footer">
        <a href="https://github.com/maxccarlson/wunderdaisy" target="_blank" rel="noreferrer">
          maxccarlson/wunderdaisy
        </a>
      </footer>

      {welcomeOpen ? <WelcomeModal onClose={handleCloseWelcome} /> : null}
    </div>
  );
}

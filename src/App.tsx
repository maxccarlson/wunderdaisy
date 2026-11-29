import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { TraitExplorerView } from './components/explorer/TraitExplorerView';
import { PortalHeader } from './components/layout/PortalHeader';
import { BreedingWorkbenchView } from './components/workbench/BreedingWorkbenchView';
import { CAMPAIGN_CONTRACTS } from './contracts/campaign';
import { formatGenotypeString } from './genetics/mendel';
import {
  DEFAULT_PHENOTYPE,
  formatSpecimenCode,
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
import { clearSavedGameState, loadOrCreateGameState, saveGameState } from './state/storage';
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
  const [confirmResetSave, setConfirmResetSave] = useState(false);

  // Persist game state changes to versioned localStorage
  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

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
    setConfirmResetSave(false);
    dispatch({ type: 'SET_MODE', mode });
  }, []);

  const handleResetSave = useCallback(() => {
    clearSavedGameState();
    setConfirmResetSave(false);
    dispatch({ type: 'RESET_SAVE', seed: createRuntimeSeed() });
  }, []);

  const unlockedVarietyIds = useMemo(
    () => getUnlockedVarietyIds(gameState),
    [gameState.completedRecords]
  );

  const latestRecordByVariety = useMemo(() => {
    const map = new Map<string, GameState['completedRecords'][number]>();
    for (const rec of gameState.completedRecords) {
      map.set(rec.varietyId, rec);
    }
    return map;
  }, [gameState.completedRecords]);

  return (
    <div className="retro-shell">
      <PortalHeader
        activeMode={gameState.activeMode}
        onSelectMode={handleModeSelect}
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
        <main className="bevel-panel codex-preview-panel" aria-label="Herbarium Codex Archive">
          <div className="panel-subbar">
            <span>HERBARIUM CODEX // PERMANENT CULTIVAR VOUCHER ARCHIVE</span>
            <span className="panel-subbar-tag">
              UNLOCKED: {String(unlockedVarietyIds.size).padStart(2, '0')}/
              {String(VARIETY_CATALOG.length).padStart(2, '0')} CULTIVARS &middot; VOUCHERS:{' '}
              {gameState.completedRecords.length}
            </span>
          </div>

          <div className="codex-preview-toolbar">
            <div className="codex-archive-note">
              <strong>READ-ONLY HERBARIUM ARCHIVE:</strong> Completed cultivars and delivered
              specimen vouchers are permanently recorded in <code>localStorage</code>. Preserved
              vouchers cannot be loaded into active contract breeding slots.
            </div>
            <button
              type="button"
              className="retro-btn"
              onClick={() => handleModeSelect('breeding')}
            >
              [ &larr; RETURN TO BREEDING LAB ]
            </button>
          </div>

          <div className="codex-preview-grid">
            {VARIETY_CATALOG.map((variety) => {
              const unlocked = unlockedVarietyIds.has(variety.id);
              const voucher = latestRecordByVariety.get(variety.id);

              return (
                <article
                  key={variety.id}
                  className={`codex-preview-card${unlocked ? ' is-unlocked' : ' is-locked'}`}
                >
                  <div className="codex-card-header">
                    <span className="variety-code-tag">{variety.botanicalCode}</span>
                    <span className={`use-category-pill cat-${variety.useCategory}`}>
                      {variety.useCategoryLabel}
                    </span>
                  </div>

                  {unlocked ? (
                    <>
                      <h3 className="codex-card-title">{variety.cultivarName}</h3>
                      <div className="codex-card-common">{variety.commonName}</div>
                      <p className="codex-card-summary">{variety.summary}</p>
                      <p className="codex-card-correlation">
                        <strong>Correlation Note:</strong> {variety.correlationExplanation}
                      </p>
                      {voucher ? (
                        <div className="codex-voucher-stamp">
                          <span>
                            VOUCHER: <strong>{voucher.deliveredSpecimen.label}</strong> (
                            {formatSpecimenCode(voucher.deliveredSpecimen.phenotype)})
                          </span>
                          <span>
                            GENOTYPE:{' '}
                            <strong>
                              {formatGenotypeString(voucher.deliveredSpecimen.genotype, ' ')}
                            </strong>{' '}
                            &middot; POLLS: <strong>{voucher.pollinationsUsed}</strong>
                          </span>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <h3 className="codex-card-title is-classified">[ UNCATALOGED CULTIVAR ]</h3>
                      <p className="codex-card-summary">
                        {variety.isCampaignVariety
                          ? 'Fulfill the corresponding Campaign Breeding Contract to catalog this cultivar and unlock its agronomic correlation profile.'
                          : 'Fulfill Endless Commissioning contracts to discover this heritage cultivar.'}
                      </p>
                    </>
                  )}
                </article>
              );
            })}
          </div>

          <div className="codex-preview-footer">
            {confirmResetSave ? (
              <div className="inline-confirm-group" role="alert">
                <span className="inline-confirm-label">
                  ERASE ALL SAVED PROGRESS &amp; CODEX ARCHIVE?
                </span>
                <button
                  type="button"
                  className="retro-btn confirm-yes-btn"
                  onClick={handleResetSave}
                >
                  CONFIRM RESET
                </button>
                <button
                  type="button"
                  className="retro-btn"
                  onClick={() => setConfirmResetSave(false)}
                >
                  CANCEL
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="retro-btn"
                onClick={() => setConfirmResetSave(true)}
              >
                [ RESET LAB ARCHIVE ]
              </button>
            )}
          </div>
        </main>
      ) : null}
    </div>
  );
}

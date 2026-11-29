import { useCallback, useMemo, useState } from 'react';
import { formatGenotypeString } from '../../genetics/mendel';
import { formatSpecimenCode } from '../../plant';
import type { CompletedContractRecord } from '../../state/gameState';
import { VARIETY_CATALOG } from '../../varieties/catalog';
import { CameraPreset } from '../../viewer/BotanicalStudioScene';
import { SpecimenViewport } from '../../viewer/SpecimenViewport';

const CODEX_CAMERA_PRESETS: ReadonlyArray<{ id: CameraPreset; label: string }> = [
  { id: 'studio-34', label: '3/4 Studio' },
  { id: 'capitulum', label: 'Capitulum' },
  { id: 'involucre', label: 'Bracts' },
  { id: 'top-down', label: 'Top' },
  { id: 'profile', label: 'Profile' },
];

export interface HerbariumCodexViewProps {
  completedRecords: readonly CompletedContractRecord[];
  onReturn: () => void;
  onResetArchive: () => void;
}

export function HerbariumCodexView({
  completedRecords,
  onReturn,
  onResetArchive,
}: HerbariumCodexViewProps) {
  const latestRecordByVariety = useMemo(() => {
    const map = new Map<string, CompletedContractRecord>();
    for (const rec of completedRecords) map.set(rec.varietyId, rec);
    return map;
  }, [completedRecords]);

  const firstUnlocked = VARIETY_CATALOG.find((v) => latestRecordByVariety.has(v.id));
  const [selectedId, setSelectedId] = useState<string | null>(firstUnlocked?.id ?? null);
  const [viewSource, setViewSource] = useState<'voucher' | 'archetype'>('voucher');
  const [activeCam, setActiveCam] = useState<CameraPreset>('studio-34');
  const [cameraCommand, setCameraCommand] = useState<{ preset: CameraPreset; seq: number } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const handleCam = useCallback((preset: CameraPreset) => {
    setActiveCam(preset);
    setCameraCommand((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const selected = VARIETY_CATALOG.find((v) => v.id === selectedId) ?? null;
  const selectedUnlocked = selected !== null && latestRecordByVariety.has(selected.id);
  const voucher = selected ? latestRecordByVariety.get(selected.id) : undefined;
  const showVoucher = Boolean(voucher) && viewSource === 'voucher';
  const phenotype = selected
    ? showVoucher && voucher
      ? voucher.deliveredSpecimen.phenotype
      : selected.archetypePhenotype
    : null;
  const seed = showVoucher && voucher ? voucher.deliveredSpecimen.seed : undefined;

  return (
    <main className="bevel-panel codex-layout" aria-label="Herbarium Codex Archive">
      <div className="panel-subbar">
        <span>HERBARIUM CODEX // PERMANENT CULTIVAR VOUCHER ARCHIVE</span>
        <span className="panel-subbar-tag">
          UNLOCKED: {String(latestRecordByVariety.size).padStart(2, '0')}/
          {String(VARIETY_CATALOG.length).padStart(2, '0')} CULTIVARS &middot; VOUCHERS:{' '}
          {completedRecords.length}
        </span>
      </div>

      <div className="codex-note-bar">
        <div className="codex-archive-note">
          <strong>READ-ONLY HERBARIUM ARCHIVE:</strong> Codex specimens are preserved herbarium
          vouchers and cannot be loaded into active contract slots.
        </div>
        <button type="button" className="retro-btn" onClick={onReturn}>
          [ &larr; RETURN TO BREEDING LAB ]
        </button>
      </div>

      <div className="codex-split">
        <section className="codex-inspector" aria-label="Specimen inspector">
          <div className="viewport-toolbar compact-toolbar">
            <div className="lcd-readout compact-lcd">
              <span className="lcd-label">ID:</span>
              <span>{phenotype ? formatSpecimenCode(phenotype) : '--'}</span>
            </div>
            <div className="camera-bar compact-cam-bar" role="toolbar" aria-label="Codex camera presets">
              {CODEX_CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!phenotype}
                  className={`retro-btn compact-cam-btn${activeCam === p.id ? ' is-active' : ''}`}
                  onClick={() => handleCam(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="viewport-frame codex-viewport-frame">
            {phenotype && selectedUnlocked ? (
              <>
                <SpecimenViewport
                  phenotype={phenotype}
                  seed={seed}
                  shadowMapSize={2048}
                  initialCameraPreset={activeCam}
                  cameraCommand={cameraCommand}
                  ariaLabel={`Herbarium specimen ${selected?.cultivarName}`}
                />
                <div className="studio-plate-tag">
                  {showVoucher ? 'VOUCHER' : 'ARCHETYPE'} // {selected?.botanicalCode}
                </div>
              </>
            ) : (
              <div className="offspring-standby-plate" role="status">
                <div className="standby-title">
                  {selected ? '[ UNCATALOGED CULTIVAR ]' : 'SELECT A CATALOGED CULTIVAR'}
                </div>
                <p className="standby-sub">
                  Complete the matching breeding contract to catalog this cultivar.
                </p>
              </div>
            )}
          </div>

          {voucher && selectedUnlocked ? (
            <div className="codex-metrics">
              <div className="codex-source-toggle">
                <button
                  type="button"
                  className={`retro-btn compact-cam-btn${showVoucher ? ' is-active' : ''}`}
                  onClick={() => setViewSource('voucher')}
                >
                  YOUR VOUCHER
                </button>
                <button
                  type="button"
                  className={`retro-btn compact-cam-btn${!showVoucher ? ' is-active' : ''}`}
                  onClick={() => setViewSource('archetype')}
                >
                  CULTIVAR ARCHETYPE
                </button>
              </div>
              <div className="codex-voucher-stamp">
                <span>
                  VOUCHER: <strong>{voucher.deliveredSpecimen.label}</strong> &middot; GEN F
                  {voucher.deliveredSpecimen.generation}
                </span>
                <span>
                  GENOTYPE: <strong>{formatGenotypeString(voucher.deliveredSpecimen.genotype, ' ')}</strong>
                </span>
                <span>
                  POLLINATIONS: <strong>{voucher.pollinationsUsed}</strong> &middot; CONTRACT #
                  {voucher.contractNumber} &middot; {voucher.completedAt.slice(0, 10)}
                </span>
              </div>
            </div>
          ) : null}
        </section>

        <section className="codex-index" aria-label="Variety index and profile">
          <div className="codex-index-list">
            {VARIETY_CATALOG.map((variety) => {
              const unlocked = latestRecordByVariety.has(variety.id);
              return (
                <button
                  key={variety.id}
                  type="button"
                  className={`codex-index-item${unlocked ? ' is-unlocked' : ' is-locked'}${
                    selectedId === variety.id ? ' is-selected' : ''
                  }`}
                  onClick={() => setSelectedId(variety.id)}
                >
                  <span className="variety-code-tag">{variety.botanicalCode}</span>
                  <span className="codex-index-name">
                    {unlocked ? variety.commonName : '[ UNCATALOGED CULTIVAR ]'}
                  </span>
                  <span className={`use-category-pill cat-${variety.useCategory}`}>
                    {variety.useCategoryLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="codex-profile-card">
            {selected ? (
              selectedUnlocked ? (
                <>
                  <div className="codex-card-header">
                    <span className="variety-code-tag">{selected.botanicalCode}</span>
                    <span className={`use-category-pill cat-${selected.useCategory}`}>
                      {selected.useCategoryLabel}
                    </span>
                  </div>
                  <h3 className="codex-card-title">{selected.cultivarName}</h3>
                  <div className="codex-card-common">{selected.commonName}</div>
                  <p className="codex-card-summary">{selected.summary}</p>
                  <strong className="codex-section-label">PRACTICAL APPLICATIONS</strong>
                  <ul className="codex-applications">
                    {selected.practicalApplications.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                  <p className="codex-card-correlation">
                    <strong>Trait–Use Correlation Analysis:</strong> {selected.correlationExplanation}
                  </p>
                </>
              ) : (
                <>
                  <div className="codex-card-header">
                    <span className="variety-code-tag">{selected.botanicalCode}</span>
                    <span className={`use-category-pill cat-${selected.useCategory}`}>
                      {selected.useCategoryLabel}
                    </span>
                  </div>
                  <h3 className="codex-card-title is-classified">[ UNCATALOGED CULTIVAR ]</h3>
                  <p className="codex-card-summary">
                    {selected.isCampaignVariety
                      ? 'Fulfill the corresponding Campaign Breeding Contract to catalog this cultivar and unlock its agronomic correlation profile.'
                      : 'Fulfill Endless Commissioning contracts to discover this heritage cultivar.'}
                  </p>
                </>
              )
            ) : (
              <p className="codex-card-summary">Select a cultivar from the index.</p>
            )}
          </div>
        </section>
      </div>

      <div className="codex-preview-footer">
        {confirmReset ? (
          <div className="inline-confirm-group" role="alert">
            <span className="inline-confirm-label">ERASE ALL SAVED PROGRESS &amp; CODEX ARCHIVE?</span>
            <button
              type="button"
              className="retro-btn confirm-yes-btn"
              onClick={() => {
                setConfirmReset(false);
                onResetArchive();
              }}
            >
              CONFIRM RESET
            </button>
            <button type="button" className="retro-btn" onClick={() => setConfirmReset(false)}>
              CANCEL
            </button>
          </div>
        ) : (
          <button type="button" className="retro-btn" onClick={() => setConfirmReset(true)}>
            [ RESET LAB ARCHIVE ]
          </button>
        )}
      </div>
    </main>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { countMatchingTargets, matchesTargetTraits } from '../../genetics/mendel';
import type { CrossMode } from '../../genetics/punnett';
import type { Specimen, TargetTraits } from '../../genetics/types';
import { formatSpecimenCode } from '../../plant';
import { CameraPreset } from '../../viewer/BotanicalStudioScene';
import { SpecimenViewport } from '../../viewer/SpecimenViewport';
import {
  formatOriginBadge,
  GenotypeMatrixStrip,
  WORKBENCH_CAMERA_PRESETS,
} from './SpecimenSlotCard';

export interface PollinationDeckProps {
  slotA: Specimen;
  slotB: Specimen;
  offspring: Specimen | null;
  pollinationCount: number;
  targetTraits: TargetTraits;
  onPollinate: (mode: CrossMode) => void;
  onCloneOffspring: () => void;
  onDeliverOffspring: () => void;
}

export function PollinationDeck({
  slotA,
  slotB,
  offspring,
  pollinationCount,
  targetTraits,
  onPollinate,
  onCloneOffspring,
  onDeliverOffspring,
}: PollinationDeckProps) {
  const [activeCam, setActiveCam] = useState<CameraPreset>('studio-34');
  const [cameraCommand, setCameraCommand] = useState<{
    preset: CameraPreset;
    seq: number;
    immediate?: boolean;
  } | null>(null);
  const lastOffspringIdRef = useRef<string | null>(offspring?.id ?? null);

  useEffect(() => {
    const nextId = offspring?.id ?? null;
    if (nextId && nextId !== lastOffspringIdRef.current) {
      lastOffspringIdRef.current = nextId;
      setCameraCommand((prev) => ({
        preset: activeCam,
        seq: (prev?.seq ?? 0) + 1,
        immediate: false,
      }));
    } else if (!nextId) {
      lastOffspringIdRef.current = null;
    }
  }, [offspring?.id, activeCam]);

  const handleCamSelect = useCallback((preset: CameraPreset) => {
    setActiveCam(preset);
    setCameraCommand((prev) => ({
      preset,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const isContractMatch =
    offspring !== null && matchesTargetTraits(offspring.phenotype, targetTraits);
  const targetStats = offspring
    ? countMatchingTargets(offspring.phenotype, targetTraits)
    : { matched: 0, total: Object.keys(targetTraits).length };
  const offspringCode = offspring ? formatSpecimenCode(offspring.phenotype) : null;

  return (
    <section
      className={`bevel-panel workbench-card offspring-chamber-card${
        isContractMatch ? ' has-contract-match' : ''
      }`}
      aria-label="Pollination and Offspring Chamber"
    >
      <div className="panel-subbar chamber-subbar">
        <span>POLLINATION &amp; OFFSPRING CHAMBER</span>
        <span className="panel-subbar-tag">
          POLLINATIONS: {String(pollinationCount).padStart(2, '0')}
        </span>
      </div>

      {/* Tactile Pollination Controls */}
      <div className="pollination-controls" role="group" aria-label="Pollination actions">
        <button
          type="button"
          className="retro-btn pollinate-btn self-pollinate-btn"
          onClick={() => onPollinate('self-a')}
          title={`Self-pollinate Parent Slot A (${slotA.label} × ${slotA.label})`}
        >
          <span className="poll-btn-main">[ SELF SLOT A ]</span>
          <span className="poll-btn-sub">A &times; A ({slotA.label})</span>
        </button>

        <button
          type="button"
          className="retro-btn pollinate-btn cross-pollinate-btn"
          onClick={() => onPollinate('cross')}
          title={`Cross-pollinate Parent Slot A and Parent Slot B (${slotA.label} × ${slotB.label})`}
        >
          <span className="poll-btn-main">[ CROSS-POLLINATE (A &times; B) ]</span>
          <span className="poll-btn-sub">
            {slotA.label} &times; {slotB.label}
          </span>
        </button>

        <button
          type="button"
          className="retro-btn pollinate-btn self-pollinate-btn"
          onClick={() => onPollinate('self-b')}
          title={`Self-pollinate Parent Slot B (${slotB.label} × ${slotB.label})`}
        >
          <span className="poll-btn-main">[ SELF SLOT B ]</span>
          <span className="poll-btn-sub">B &times; B ({slotB.label})</span>
        </button>
      </div>

      {/* Lineage & Camera Bar */}
      <div className="viewport-toolbar compact-toolbar">
        <div className="lcd-readout compact-lcd lineage-lcd">
          <span className="lcd-label">OFFSPRING:</span>
          {offspring ? (
            <span>
              {offspring.label} &middot; {formatOriginBadge(offspring.origin, offspring.generation)}
            </span>
          ) : (
            <span className="lcd-standby-text">CHAMBER STANDBY</span>
          )}
        </div>

        <div className="camera-bar compact-cam-bar" role="toolbar" aria-label="Offspring camera presets">
          {WORKBENCH_CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={!offspring}
              className={`retro-btn compact-cam-btn${
                offspring && activeCam === preset.id ? ' is-active' : ''
              }`}
              onClick={() => handleCamSelect(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Offspring 3D Viewport (lazy WebGL initialization after first pollination) */}
      <div className="viewport-frame workbench-viewport-frame offspring-viewport-frame">
        {offspring && offspringCode ? (
          <>
            <SpecimenViewport
              phenotype={offspring.phenotype}
              seed={offspring.seed}
              shadowMapSize={1024}
              initialCameraPreset="studio-34"
              cameraCommand={cameraCommand}
              ariaLabel={`Offspring 3D specimen (${offspring.label})`}
            />
            <div className="studio-plate-tag">
              OFFSPRING // {offspring.label} // {offspringCode}
            </div>
            {isContractMatch ? (
              <div className="offspring-match-banner" role="status">
                <span className="deliver-led" aria-hidden="true" />
                <span>★ CONTRACT CULTIVAR MATCHED ({targetStats.matched}/{targetStats.total})</span>
              </div>
            ) : (
              <div className="offspring-score-tag">
                {targetStats.matched}/{targetStats.total} TARGETS
              </div>
            )}
          </>
        ) : (
          <div className="offspring-standby-plate" role="status">
            <div className="standby-reticle" aria-hidden="true">
              <span>+</span>
            </div>
            <div className="standby-title">
              AWAITING POLLINATION — SELECT SELF OR CROSS ABOVE
            </div>
            <p className="standby-sub">
              Cross-pollinate (<strong>A &times; B</strong>) to combine traits across slots, or
              self-pollinate (<strong>A &times; A</strong> / <strong>B &times; B</strong>) to
              uncover hidden recessive alleles from heterozygous carriers.
            </p>
          </div>
        )}
      </div>

      <GenotypeMatrixStrip specimen={offspring} targetTraits={targetTraits} />

      <div className="slot-action-bar offspring-action-bar">
        <button
          type="button"
          className="retro-btn slot-action-btn"
          disabled={!offspring}
          onClick={onCloneOffspring}
          title={
            offspring
              ? `Save a vegetative cutting of ${offspring.label} to the Clone Tray`
              : 'Pollinate first to produce an offspring specimen'
          }
        >
          [ + CLONE OFFSPRING ]
        </button>

        <button
          type="button"
          className={`retro-btn deliver-cta-btn${isContractMatch ? ' is-ready' : ''}`}
          disabled={!isContractMatch}
          onClick={onDeliverOffspring}
          title={
            isContractMatch
              ? 'Offspring satisfies all sought contract traits — deliver to client!'
              : offspring
                ? `Matches ${targetStats.matched} of ${targetStats.total} required contract traits`
                : 'Pollinate and match all contract traits to deliver'
          }
        >
          {isContractMatch ? <span className="deliver-led" aria-hidden="true" /> : null}
          <span>
            {isContractMatch
              ? '[ ★ DELIVER TO CLIENT ]'
              : `[ DELIVER (${targetStats.matched}/${targetStats.total}) ]`}
          </span>
        </button>
      </div>
    </section>
  );
}

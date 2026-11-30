import { useState } from 'react';
import type { ContractDefinition } from '../../contracts/types';
import {
  getLocusDefinition,
  getPhenotypeLabel,
  isDominantPhenotypeValue,
  matchesTargetTraits,
  TRAIT_KEYS,
} from '../../genetics/mendel';
import type { Specimen } from '../../genetics/types';
import { getVarietyById, USE_CATEGORY_LABELS } from '../../varieties/catalog';

export interface ContractBriefBarProps {
  contract: ContractDefinition;
  totalCampaignContracts: number;
  campaignCompleted: boolean;
  isEndlessMode: boolean;
  slotA: Specimen;
  slotB: Specimen;
  offspring: Specimen | null;
  cloneTray: readonly Specimen[];
  pollinationCount: number;
  onToggleEndless: (enabled: boolean) => void;
}

export function ContractBriefBar({
  contract,
  totalCampaignContracts,
  campaignCompleted,
  isEndlessMode,
  slotA,
  slotB,
  offspring,
  cloneTray,
  pollinationCount,
  onToggleEndless,
}: ContractBriefBarProps) {
  const [confirmingSwitch, setConfirmingSwitch] = useState(false);

  const variety = getVarietyById(contract.varietyId);
  const categoryLabel = USE_CATEGORY_LABELS[contract.useCategory];

  const targetKeys = TRAIT_KEYS.filter((k) => contract.targetTraits[k] !== undefined);

  const anyReadyForDelivery =
    matchesTargetTraits(slotA.phenotype, contract.targetTraits) ||
    matchesTargetTraits(slotB.phenotype, contract.targetTraits) ||
    (offspring !== null && matchesTargetTraits(offspring.phenotype, contract.targetTraits)) ||
    cloneTray.some((c) => matchesTargetTraits(c.phenotype, contract.targetTraits));

  const hasActiveProgress = pollinationCount > 0 || cloneTray.length > 0;

  const handleEndlessClick = () => {
    if (campaignCompleted) return;
    if (hasActiveProgress) {
      setConfirmingSwitch(true);
    } else {
      onToggleEndless(!isEndlessMode);
    }
  };

  const confirmModeSwitch = () => {
    setConfirmingSwitch(false);
    onToggleEndless(!isEndlessMode);
  };

  const contractHeaderCode = contract.isEndless
    ? `ENDLESS COMMISSION #${String(contract.contractNumber - totalCampaignContracts).padStart(2, '0')}`
    : `CONTRACT ${String(contract.contractNumber).padStart(2, '0')}/${String(totalCampaignContracts).padStart(2, '0')}`;

  return (
    <section className="bevel-panel contract-brief-bar" aria-label="Active Breeding Contract">
      {/* Top Mission Strip */}
      <div className="contract-top-row">
        <div className="contract-title-cluster">
          <span className="contract-num-badge">{contractHeaderCode}</span>
          <span className="contract-tier-badge">{contract.tierLabel}</span>
          <span className={`use-category-pill cat-${contract.useCategory}`}>{categoryLabel}</span>
          <h2 className="contract-heading">
            {contract.title}
            {variety ? (
              <span className="contract-cultivar-sub">
                {' '}
                // {variety.botanicalCode} {variety.cultivarName}
              </span>
            ) : null}
          </h2>
        </div>

        <div className="contract-client-cluster">
          <div className="client-readout">
            <span className="client-k">CLIENT:</span>
            <strong>{contract.clientName}</strong>
            <span className="client-org">
              // {contract.clientRole} &middot; {contract.clientOrganization}
            </span>
          </div>

          {campaignCompleted ? (
            <span
              className="endless-locked-pill"
              title="All 10 campaign contracts completed — Endless Commissioning unlocked permanently"
            >
              ★ ENDLESS MODE UNLOCKED
            </span>
          ) : confirmingSwitch ? (
            <div className="inline-confirm-group" role="alert">
              <span className="inline-confirm-label">
                {isEndlessMode ? 'WIPE ACTIVE TRAY & SWITCH?' : 'WIPE WORKING CUTTINGS & SWITCH?'}
              </span>
              <button
                type="button"
                className="retro-btn confirm-yes-btn"
                onClick={confirmModeSwitch}
              >
                YES
              </button>
              <button
                type="button"
                className="retro-btn"
                onClick={() => setConfirmingSwitch(false)}
              >
                CANCEL
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`retro-btn endless-toggle-btn${isEndlessMode ? ' is-active' : ''}`}
              onClick={handleEndlessClick}
              title={
                isEndlessMode
                  ? 'Return to Campaign progression'
                  : 'Switch to procedural Endless Freeplay contracts'
              }
            >
              {isEndlessMode ? '[ ← CAMPAIGN MODE ]' : '[ ENDLESS FREEPLAY ]'}
            </button>
          )}
        </div>
      </div>

      {/* Middle Dual-Column Brief & Trait-Use Correlation Note */}
      <div className="contract-notes-grid">
        <div className="contract-note-box">
          <span className="note-box-tag">COMMISSION BRIEF:</span>{' '}
          <span className="note-box-text">{contract.brief}</span>
          {contract.adaptedTargetNote ? (
            <div className="adapted-spec-note" role="status">
              <strong>ADAPTED SPEC:</strong> {contract.adaptedTargetNote}
            </div>
          ) : null}
        </div>
        <div className="contract-note-box correlation-box">
          <span className="note-box-tag correlation-tag">TRAIT–USE CORRELATION:</span>{' '}
          <span className="note-box-text">{contract.correlationNote}</span>
        </div>
      </div>

      {/* Bottom Live Target Trait Checklist */}
      <div className="target-checklist-bar" aria-label="Target trait checklist">
        <span className="checklist-label">
          SOUGHT TRAITS ({targetKeys.length}):
        </span>

        <div className="checklist-pills">
          {targetKeys.map((key) => {
            const desired = contract.targetTraits[key]!;
            const locus = getLocusDefinition(key);
            const isDom = isDominantPhenotypeValue(key, desired);
            const desiredLabel = getPhenotypeLabel(key, desired);
            const alleleHint = isDom
              ? `${locus.dominantAllele}_`
              : `${locus.recessiveAllele}${locus.recessiveAllele}`;

            const matchA = slotA.phenotype[key] === desired;
            const matchOff = offspring !== null && offspring.phenotype[key] === desired;
            const matchB = slotB.phenotype[key] === desired;
            const anyPresent = matchA || matchOff || matchB;

            return (
              <div
                key={key}
                className={`target-trait-pill${anyPresent ? ' is-expressed' : ''}`}
                title={`${locus.label}: Contract requires ${desiredLabel} (${
                  isDom ? 'Dominant' : 'Recessive'
                } phenotype, genotype ${alleleHint})`}
              >
                <span className={`target-lamp${anyPresent ? ' is-on' : ''}`} aria-hidden="true" />
                {key === 'flowerColor' ? (
                  <span className={`color-swatch ${desired}`} aria-hidden="true" />
                ) : null}
                <span className="target-trait-name">{locus.label}:</span>
                <strong className="target-trait-val">{desiredLabel}</strong>
                <span className={`target-dom-tag ${isDom ? 'is-dom' : 'is-rec'}`}>
                  {alleleHint}
                </span>
                <span className="target-slot-flags" aria-label="Expressed in workbench slots">
                  <span className={`slot-flag${matchA ? ' is-lit' : ''}`} title="Parent Slot A">
                    A
                  </span>
                  <span
                    className={`slot-flag${matchOff ? ' is-lit' : ''}`}
                    title="Current Offspring"
                  >
                    OFF
                  </span>
                  <span className={`slot-flag${matchB ? ' is-lit' : ''}`} title="Parent Slot B">
                    B
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div className={`contract-ready-status${anyReadyForDelivery ? ' is-ready' : ''}`}>
          <span className="status-pip" aria-hidden="true" />
          <span>{anyReadyForDelivery ? 'SPECIMEN READY TO DELIVER' : 'BREEDING ACTIVE'}</span>
        </div>
      </div>
    </section>
  );
}

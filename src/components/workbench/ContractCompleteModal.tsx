import type { ContractDefinition } from '../../contracts/types';
import { formatGenotypeString } from '../../genetics/mendel';
import { formatSpecimenCode } from '../../plant';
import type { CompletedContractRecord } from '../../state/gameState';
import { getVarietyById } from '../../varieties/catalog';

export interface ContractCompleteModalProps {
  record: CompletedContractRecord;
  contract: ContractDefinition;
  campaignCompleted: boolean;
  onAdvance: () => void;
}

export function ContractCompleteModal({
  record,
  contract,
  campaignCompleted,
  onAdvance,
}: ContractCompleteModalProps) {
  const variety = getVarietyById(record.varietyId);
  const specimenCode = formatSpecimenCode(record.deliveredSpecimen.phenotype);
  const genotypeStr = formatGenotypeString(record.deliveredSpecimen.genotype, ' · ');
  const genLabel =
    record.deliveredSpecimen.generation === 0
      ? 'P0 (Stock)'
      : `F${record.deliveredSpecimen.generation}`;

  const justFinishedFinalCampaign = !record.isEndless && campaignCompleted && contract.contractNumber === 10;

  return (
    <div
      className="retro-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-complete-title"
    >
      <div className="bevel-panel retro-modal-window">
        <div className="panel-subbar modal-titlebar">
          <div className="modal-title-cluster">
            <span className="banner-led" aria-hidden="true" />
            <span id="contract-complete-title">
              ★ CONTRACT FULFILLED // BOTANICAL VOUCHER ACCEPTED
            </span>
          </div>
          <span className="panel-subbar-tag">
            RECORD #{String(record.contractNumber).padStart(2, '0')}
          </span>
        </div>

        <div className="modal-body">
          {/* Client Commendation */}
          <div className="modal-commendation-box">
            <div className="commendation-meta">
              <strong>{contract.clientName}</strong> — {contract.clientRole},{' '}
              <em>{contract.clientOrganization}</em>
            </div>
            <blockquote className="commendation-quote">
              &ldquo;{contract.completionMessage}&rdquo;
            </blockquote>
          </div>

          {/* Fulfillment Telemetry Ledger */}
          <div className="modal-telemetry-grid">
            <div className="modal-stat-cell">
              <span className="k">DELIVERED SPECIMEN</span>
              <span className="v">
                {record.deliveredSpecimen.label} ({specimenCode})
              </span>
            </div>
            <div className="modal-stat-cell">
              <span className="k">DIPLOID GENOTYPE</span>
              <span className="v mono">{genotypeStr}</span>
            </div>
            <div className="modal-stat-cell">
              <span className="k">LINEAGE GENERATION</span>
              <span className="v">{genLabel}</span>
            </div>
            <div className="modal-stat-cell">
              <span className="k">POLLINATIONS USED</span>
              <span className="v">{record.pollinationsUsed}</span>
            </div>
          </div>

          {/* Unlocked Variety Profile */}
          {variety ? (
            <div className="modal-variety-card">
              <div className="modal-variety-header">
                <div>
                  <span className="variety-code-tag">{variety.botanicalCode}</span>
                  <strong className="variety-cultivar-title">{variety.cultivarName}</strong>
                  <span className="variety-common-sub"> — {variety.commonName}</span>
                </div>
                <div className="modal-variety-badges">
                  <span className={`use-category-pill cat-${variety.useCategory}`}>
                    {variety.useCategoryLabel}
                  </span>
                  <span className="codex-archived-pill">✓ ARCHIVED IN CODEX</span>
                </div>
              </div>
              <p className="modal-variety-summary">{variety.summary}</p>
              <div className="modal-correlation-callout">
                <strong>TRAIT–USE CORRELATION:</strong> {variety.correlationExplanation}
              </div>
            </div>
          ) : null}

          {/* Clone Tray / Campaign Stock Archival Notice */}
          <div
            className={`modal-sterilize-notice${
              !record.isEndless && !justFinishedFinalCampaign ? ' is-campaign-bank' : ''
            }`}
            role="status"
          >
            <span className="sterilize-icon" aria-hidden="true">
              {!record.isEndless && !justFinishedFinalCampaign ? '[★]' : '[!]'}
            </span>
            {record.isEndless ? (
              <span>
                <strong>STERILIZATION PROTOCOL COMPLETE:</strong> Workbench Clone Tray wiped for next
                contract (<code>0</code> ephemeral cuttings carried over). Your completed cultivar
                voucher remains permanently preserved in the <strong>Herbarium Codex</strong>.
              </span>
            ) : justFinishedFinalCampaign ? (
              <span>
                <strong>CAMPAIGN COMPLETE:</strong> All 10 campaign cultivars are permanently
                archived in the <strong>Herbarium Codex</strong>. Launching Endless Commissioning
                switches to standalone procedural contracts with fresh randomized stock and an
                ephemeral Clone Tray.
              </span>
            ) : (
              <span>
                <strong>CAMPAIGN STOCK UPDATED:</strong> Temporary working cuttings were cleared,
                and{' '}
                <strong>
                  {variety ? `${variety.botanicalCode} (${variety.commonName})` : record.contractTitle}
                </strong>{' '}
                has been permanently added to your <strong>Campaign Clone Tray</strong> alongside
                your original wild stock for future contracts.
              </span>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="retro-btn modal-proceed-btn"
            onClick={onAdvance}
          >
            {justFinishedFinalCampaign
              ? '[ ★ LAUNCH ENDLESS COMMISSIONING → ]'
              : '[ PROCEED TO NEXT CONTRACT → ]'}
          </button>
        </div>
      </div>
    </div>
  );
}

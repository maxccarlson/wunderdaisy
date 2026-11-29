import {
  countMatchingTargets,
  formatAllelePair,
  getLocusZygosity,
  getPhenotypeLabel,
  LOCUS_DEFINITIONS,
  matchesTargetTraits,
} from '../../genetics/mendel';
import type { Specimen, TargetTraits } from '../../genetics/types';
import { formatSpecimenCode } from '../../plant';

export interface CloneTrayPanelProps {
  clones: readonly Specimen[];
  targetTraits: TargetTraits;
  activeSlotAId: string;
  activeSlotBId: string;
  onLoadToSlot: (cloneId: string, targetSlot: 'slotA' | 'slotB') => void;
  onDeliverClone: (cloneId: string) => void;
  onDiscardClone: (cloneId: string) => void;
}

export function CloneTrayPanel({
  clones,
  targetTraits,
  activeSlotAId,
  activeSlotBId,
  onLoadToSlot,
  onDeliverClone,
  onDiscardClone,
}: CloneTrayPanelProps) {
  return (
    <section className="bevel-panel clone-tray-panel" aria-label="Ephemeral Clone Tray">
      <div className="panel-subbar clone-tray-subbar">
        <div className="clone-tray-title-group">
          <span>CLONE TRAY // EPHEMERAL STOCK</span>
          <span className="clone-wipe-notice">[WIPED ON CONTRACT COMPLETION]</span>
        </div>
        <span className="panel-subbar-tag">
          CUTTINGS: {String(clones.length).padStart(2, '0')}
        </span>
      </div>

      {clones.length === 0 ? (
        <div className="clone-tray-empty">
          <span className="empty-tray-lamp" aria-hidden="true" />
          <span>
            NO CUTTINGS SAVED — Clone <strong>Slot A</strong>, <strong>Slot B</strong>, or{' '}
            <strong>Offspring</strong> to store reusable vegetative stock (e.g., heterozygous{' '}
            <code>Tt</code> carriers or partial recessive matches) and swap them into Parent Slot A
            or B during this contract.
          </span>
        </div>
      ) : (
        <div className="clone-tray-list" role="list">
          {clones.map((clone) => {
            const { matched, total } = countMatchingTargets(clone.phenotype, targetTraits);
            const isFullMatch = matchesTargetTraits(clone.phenotype, targetTraits);
            const specimenCode = formatSpecimenCode(clone.phenotype);
            const inSlotA = clone.id === activeSlotAId;
            const inSlotB = clone.id === activeSlotBId;
            const genLabel = clone.generation === 0 ? 'P0' : `F${clone.generation}`;

            return (
              <div
                key={clone.id}
                role="listitem"
                className={`clone-card${isFullMatch ? ' is-full-match' : ''}`}
              >
                <div className="clone-card-top">
                  <div className="clone-id-group">
                    <span className={`color-swatch ${clone.phenotype.flowerColor}`} aria-hidden="true" />
                    <strong className="clone-label">{clone.label}</strong>
                    <span className="clone-gen-tag">{genLabel}</span>
                  </div>

                  <div className="clone-top-right">
                    <span className={`target-score-badge${isFullMatch ? ' is-full' : ''}`}>
                      {isFullMatch ? '★ MATCH' : `${matched}/${total} TARGETS`}
                    </span>
                    <button
                      type="button"
                      className="retro-btn clone-discard-btn"
                      onClick={() => onDiscardClone(clone.id)}
                      title={`Discard ${clone.label} from Clone Tray`}
                      aria-label={`Discard ${clone.label}`}
                    >
                      &times;
                    </button>
                  </div>
                </div>

                <div className="clone-card-alleles" title={`${specimenCode}`}>
                  {LOCUS_DEFINITIONS.map((locus) => {
                    const pair = clone.genotype[locus.key];
                    const code = formatAllelePair(pair);
                    const zygosity = getLocusZygosity(pair);
                    const desired = targetTraits[locus.key];
                    const isTarget = desired !== undefined;
                    const matches = isTarget && clone.phenotype[locus.key] === desired;

                    return (
                      <span
                        key={locus.key}
                        className={`mini-allele-pill zyg-${zygosity}${
                          matches ? ' is-target-hit' : isTarget ? ' is-target-miss' : ''
                        }`}
                        title={`${locus.label}: ${getPhenotypeLabel(
                          locus.key,
                          clone.phenotype[locus.key]
                        )} (${code})`}
                      >
                        {code}
                      </span>
                    );
                  })}
                  <span className="clone-pheno-code">{specimenCode}</span>
                </div>

                <div className="clone-card-actions">
                  <button
                    type="button"
                    className={`retro-btn clone-load-btn${inSlotA ? ' is-active' : ''}`}
                    onClick={() => onLoadToSlot(clone.id, 'slotA')}
                    title={`Load ${clone.label} into Parent Slot A`}
                  >
                    &rarr; SLOT A
                  </button>
                  <button
                    type="button"
                    className={`retro-btn clone-load-btn${inSlotB ? ' is-active' : ''}`}
                    onClick={() => onLoadToSlot(clone.id, 'slotB')}
                    title={`Load ${clone.label} into Parent Slot B`}
                  >
                    &rarr; SLOT B
                  </button>
                  {isFullMatch ? (
                    <button
                      type="button"
                      className="retro-btn deliver-cta-btn clone-deliver-btn is-ready"
                      onClick={() => onDeliverClone(clone.id)}
                      title={`Deliver ${clone.label} to fulfill the active contract`}
                    >
                      ★ DELIVER
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

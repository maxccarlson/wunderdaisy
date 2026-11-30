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
import { getVarietyById } from '../../varieties/catalog';

export interface CloneTrayPanelProps {
  clones: readonly Specimen[];
  permanentStock: readonly Specimen[];
  endlessContractStock: readonly Specimen[];
  isEndlessMode: boolean;
  targetTraits: TargetTraits;
  activeSlotAId: string;
  activeSlotBId: string;
  onLoadToSlot: (cloneId: string, targetSlot: 'slotA' | 'slotB') => void;
  onDeliverClone: (cloneId: string) => void;
  onDiscardClone: (cloneId: string) => void;
}

interface CloneSpecimenCardProps {
  specimen: Specimen;
  isPermanent: boolean;
  targetTraits: TargetTraits;
  activeSlotAId: string;
  activeSlotBId: string;
  onLoadToSlot: (cloneId: string, targetSlot: 'slotA' | 'slotB') => void;
  onDeliverClone: (cloneId: string) => void;
  onDiscardClone: (cloneId: string) => void;
}

function CloneSpecimenCard({
  specimen,
  isPermanent,
  targetTraits,
  activeSlotAId,
  activeSlotBId,
  onLoadToSlot,
  onDeliverClone,
  onDiscardClone,
}: CloneSpecimenCardProps) {
  const { matched, total } = countMatchingTargets(specimen.phenotype, targetTraits);
  const isFullMatch = matchesTargetTraits(specimen.phenotype, targetTraits);
  const specimenCode = formatSpecimenCode(specimen.phenotype);
  const inSlotA = specimen.id === activeSlotAId;
  const inSlotB = specimen.id === activeSlotBId;
  const genLabel = specimen.generation === 0 ? 'P0' : `F${specimen.generation}`;
  const variety = specimen.varietyId ? getVarietyById(specimen.varietyId) : undefined;
  const shortVarietyName = variety
    ? variety.commonName.replace(/\s+Wunderdaisy$/i, '')
    : null;

  return (
    <div
      role="listitem"
      className={`clone-card${isPermanent ? ' is-permanent' : ''}${
        isFullMatch ? ' is-full-match' : ''
      }`}
    >
      <div className="clone-card-top">
        <div className="clone-id-group">
          <span
            className={`color-swatch ${specimen.phenotype.flowerColor}`}
            aria-hidden="true"
          />
          <strong className="clone-label">{specimen.label}</strong>
          <span className="clone-gen-tag">{genLabel}</span>
          {isPermanent ? (
            <span
              className={`clone-perm-tag${
                specimen.origin === 'wild-stock' ? ' is-wild' : ' is-cultivar'
              }`}
              title={
                specimen.origin === 'wild-stock'
                  ? 'Original Campaign Wild Stock — permanently available'
                  : variety
                    ? `Delivered Cultivar: ${variety.commonName} (${variety.cultivarName})`
                    : 'Delivered Campaign Cultivar — permanently available'
              }
            >
              {specimen.origin === 'wild-stock' ? 'WILD' : shortVarietyName ?? 'CULTIVAR'}
            </span>
          ) : null}
        </div>

        <div className="clone-top-right">
          <span className={`target-score-badge${isFullMatch ? ' is-full' : ''}`}>
            {isFullMatch ? '★ MATCH' : `${matched}/${total} TARGETS`}
          </span>
          {!isPermanent ? (
            <button
              type="button"
              className="retro-btn clone-discard-btn"
              onClick={() => onDiscardClone(specimen.id)}
              title={`Discard ${specimen.label} from Clone Tray`}
              aria-label={`Discard ${specimen.label}`}
            >
              &times;
            </button>
          ) : null}
        </div>
      </div>

      <div className="clone-card-alleles" title={`${specimenCode}`}>
        {LOCUS_DEFINITIONS.map((locus) => {
          const pair = specimen.genotype[locus.key];
          const code = formatAllelePair(pair);
          const zygosity = getLocusZygosity(pair);
          const desired = targetTraits[locus.key];
          const isTarget = desired !== undefined;
          const matches = isTarget && specimen.phenotype[locus.key] === desired;

          return (
            <span
              key={locus.key}
              className={`mini-allele-pill zyg-${zygosity}${
                matches ? ' is-target-hit' : isTarget ? ' is-target-miss' : ''
              }`}
              title={`${locus.label}: ${getPhenotypeLabel(
                locus.key,
                specimen.phenotype[locus.key]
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
          onClick={() => onLoadToSlot(specimen.id, 'slotA')}
          title={`Load ${specimen.label} into Parent Slot A`}
        >
          &rarr; SLOT A
        </button>
        <button
          type="button"
          className={`retro-btn clone-load-btn${inSlotB ? ' is-active' : ''}`}
          onClick={() => onLoadToSlot(specimen.id, 'slotB')}
          title={`Load ${specimen.label} into Parent Slot B`}
        >
          &rarr; SLOT B
        </button>
        {isFullMatch ? (
          <button
            type="button"
            className="retro-btn deliver-cta-btn clone-deliver-btn is-ready"
            onClick={() => onDeliverClone(specimen.id)}
            title={`Deliver ${specimen.label} to fulfill the active contract`}
          >
            ★ DELIVER
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CloneTrayPanel({
  clones,
  permanentStock,
  endlessContractStock,
  isEndlessMode,
  targetTraits,
  activeSlotAId,
  activeSlotBId,
  onLoadToSlot,
  onDeliverClone,
  onDiscardClone,
}: CloneTrayPanelProps) {
  if (isEndlessMode) {
    return (
      <section
        className="bevel-panel clone-tray-panel"
        aria-label="Endless Contract Wild Stock and Working Cuttings"
      >
        <div className="panel-subbar clone-tray-subbar">
          <div className="clone-tray-title-group">
            <span>CLONE TRAY // CONTRACT STOCK &amp; WORKING CUTTINGS</span>
            <span className="clone-wipe-notice">[WIPED ON CONTRACT COMPLETION]</span>
          </div>
          <span className="panel-subbar-tag">
            WILD STOCK: {String(endlessContractStock.length).padStart(2, '0')} &middot; CUTTINGS:{' '}
            {String(clones.length).padStart(2, '0')}
          </span>
        </div>

        {/* Pinned Starting Wild Stock for the Active Endless Contract */}
        {endlessContractStock.length > 0 ? (
          <div className="clone-tray-section">
            <div className="clone-section-header">
              <span className="clone-section-title">
                CONTRACT WILD STOCK (STARTING SPECIMENS FOR THIS CONTRACT)
              </span>
              <span className="clone-section-hint">
                PINNED FOR THIS CONTRACT &mdash; LOAD INTO SLOT A OR B ANYTIME
              </span>
            </div>
            <div className="clone-tray-list" role="list" aria-label="Contract wild stock">
              {endlessContractStock.map((specimen) => (
                <CloneSpecimenCard
                  key={specimen.id}
                  specimen={specimen}
                  isPermanent={true}
                  targetTraits={targetTraits}
                  activeSlotAId={activeSlotAId}
                  activeSlotBId={activeSlotBId}
                  onLoadToSlot={onLoadToSlot}
                  onDeliverClone={onDeliverClone}
                  onDiscardClone={onDiscardClone}
                />
              ))}
            </div>
          </div>
        ) : null}

        {/* Ephemeral Mid-Contract Working Cuttings */}
        <div className="clone-tray-section">
          <div className="clone-section-header">
            <span className="clone-section-title">WORKING CUTTINGS</span>
            <span className="clone-section-hint is-ephemeral">
              [TEMPORARY &mdash; CLEARED ON CONTRACT DELIVERY]
            </span>
          </div>
          {clones.length === 0 ? (
            <div className="clone-tray-empty">
              <span className="empty-tray-lamp" aria-hidden="true" />
              <span>
                NO WORKING CUTTINGS SAVED — Clone promising <strong>Offspring</strong> (e.g.,
                heterozygous <code>Tt</code> carriers or partial recessive matches) to swap into
                Parent Slot A or B during this contract.
              </span>
            </div>
          ) : (
            <div className="clone-tray-list" role="list" aria-label="Working cuttings">
              {clones.map((clone) => (
                <CloneSpecimenCard
                  key={clone.id}
                  specimen={clone}
                  isPermanent={false}
                  targetTraits={targetTraits}
                  activeSlotAId={activeSlotAId}
                  activeSlotBId={activeSlotBId}
                  onLoadToSlot={onLoadToSlot}
                  onDeliverClone={onDeliverClone}
                  onDiscardClone={onDiscardClone}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      className="bevel-panel clone-tray-panel"
      aria-label="Campaign Permanent Clone Tray and Working Cuttings"
    >
      <div className="panel-subbar clone-tray-subbar">
        <div className="clone-tray-title-group">
          <span>CLONE TRAY // PERMANENT CULTIVAR BANK &amp; WORKING CUTTINGS</span>
          <span className="clone-persist-notice">[WILD STOCK + DELIVERIES PERSIST]</span>
        </div>
        <span className="panel-subbar-tag">
          PERMANENT: {String(permanentStock.length).padStart(2, '0')} &middot; CUTTINGS:{' '}
          {String(clones.length).padStart(2, '0')}
        </span>
      </div>

      {/* Permanent Campaign Stock: Original Wild Stock + Previously Delivered Cultivars */}
      <div className="clone-tray-section">
        <div className="clone-section-header">
          <span className="clone-section-title">
            PERMANENT CAMPAIGN STOCK (ORIGINAL WILD STOCK &amp; DELIVERED CULTIVARS)
          </span>
          <span className="clone-section-hint">LOAD ANY VARIETY INTO SLOT A OR B AT ANY TIME</span>
        </div>
        <div className="clone-tray-list" role="list" aria-label="Permanent campaign stock">
          {permanentStock.map((specimen) => (
            <CloneSpecimenCard
              key={specimen.id}
              specimen={specimen}
              isPermanent={true}
              targetTraits={targetTraits}
              activeSlotAId={activeSlotAId}
              activeSlotBId={activeSlotBId}
              onLoadToSlot={onLoadToSlot}
              onDeliverClone={onDeliverClone}
              onDiscardClone={onDiscardClone}
            />
          ))}
        </div>
      </div>

      {/* Ephemeral Mid-Contract Working Cuttings */}
      <div className="clone-tray-section">
        <div className="clone-section-header">
          <span className="clone-section-title">WORKING CUTTINGS</span>
          <span className="clone-section-hint is-ephemeral">
            [TEMPORARY — CLEARED ON CONTRACT DELIVERY]
          </span>
        </div>
        {clones.length === 0 ? (
          <div className="clone-tray-empty">
            <span className="empty-tray-lamp" aria-hidden="true" />
            <span>
              NO WORKING CUTTINGS SAVED — Clone promising <strong>Offspring</strong> (e.g.,
              heterozygous <code>Tt</code> carriers or partial recessive matches) to build stepping
              stones during this contract.
            </span>
          </div>
        ) : (
          <div className="clone-tray-list" role="list" aria-label="Working cuttings">
            {clones.map((clone) => (
              <CloneSpecimenCard
                key={clone.id}
                specimen={clone}
                isPermanent={false}
                targetTraits={targetTraits}
                activeSlotAId={activeSlotAId}
                activeSlotBId={activeSlotBId}
                onLoadToSlot={onLoadToSlot}
                onDeliverClone={onDeliverClone}
                onDiscardClone={onDiscardClone}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

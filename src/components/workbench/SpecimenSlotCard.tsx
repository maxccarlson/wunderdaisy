import { useCallback, useEffect, useRef, useState } from 'react';
import {
  countMatchingTargets,
  formatAllelePair,
  getLocusZygosity,
  getPhenotypeLabel,
  LOCUS_DEFINITIONS,
  matchesTargetTraits,
} from '../../genetics/mendel';
import type { Specimen, SpecimenOrigin, TargetTraits, Zygosity } from '../../genetics/types';
import { formatSpecimenCode, TraitKey } from '../../plant';
import { CameraPreset } from '../../viewer/BotanicalStudioScene';
import { SpecimenViewport } from '../../viewer/SpecimenViewport';

export const WORKBENCH_CAMERA_PRESETS: ReadonlyArray<{ id: CameraPreset; label: string }> = [
  { id: 'studio-34', label: '3/4' },
  { id: 'capitulum', label: 'Head' },
  { id: 'profile', label: 'Profile' },
];

const SHORT_TRAIT_NAMES: Readonly<Record<TraitKey, string>> = {
  flowerColor: 'COLOR',
  flowerHeadSize: 'HEAD Ø',
  rayFloretShape: 'RAY',
  leafShape: 'LEAF',
  plantForm: 'FORM',
};

const ZYGOSITY_SHORT: Readonly<Record<Zygosity, string>> = {
  'homozygous-dominant': 'DOM',
  heterozygous: 'HET',
  'homozygous-recessive': 'REC',
};

const ZYGOSITY_DESC: Readonly<Record<Zygosity, string>> = {
  'homozygous-dominant': 'Homozygous Dominant (two dominant alleles)',
  heterozygous: 'Heterozygous Carrier (expresses dominant, carries recessive allele)',
  'homozygous-recessive': 'Homozygous Recessive (two recessive alleles, breeds true)',
};

export function formatOriginBadge(origin: SpecimenOrigin, generation: number): string {
  const genLabel = generation === 0 ? 'P0' : `F${generation}`;
  switch (origin) {
    case 'wild-stock':
      return `WILD STOCK · ${genLabel}`;
    case 'cross':
      return `CROSS A×B · ${genLabel}`;
    case 'self':
      return `SELFED · ${genLabel}`;
    case 'clone':
      return `CLONE · ${genLabel}`;
    case 'cultivar':
      return `CULTIVAR · ${genLabel}`;
  }
}

export interface GenotypeMatrixStripProps {
  specimen: Specimen | null;
  targetTraits: TargetTraits;
}

/**
 * Always-visible 5-locus Genotype + Phenotype Matrix Strip shared across
 * Parent Slot A, Offspring Chamber, and Parent Slot B.
 */
export function GenotypeMatrixStrip({ specimen, targetTraits }: GenotypeMatrixStripProps) {
  return (
    <div className="genotype-matrix-strip" aria-label="5-locus genotype and phenotype readout">
      {LOCUS_DEFINITIONS.map((locus) => {
        const desired = targetTraits[locus.key];
        const isTarget = desired !== undefined;

        if (!specimen) {
          return (
            <div
              key={locus.key}
              className={`locus-row is-empty${isTarget ? ' is-target-locus' : ''}`}
            >
              <span
                className={`locus-led${isTarget ? ' is-target-pending' : ''}`}
                aria-hidden="true"
              />
              <span className="locus-short-name">{SHORT_TRAIT_NAMES[locus.key]}</span>
              <span className="locus-pheno-label is-muted">
                {isTarget
                  ? `Target: ${getPhenotypeLabel(locus.key, desired)}`
                  : 'Awaiting pollination'}
              </span>
              <span className="allele-chip is-standby">{locus.symbol}--</span>
            </div>
          );
        }

        const pair = specimen.genotype[locus.key];
        const alleleCode = formatAllelePair(pair);
        const zygosity = getLocusZygosity(pair);
        const expressedVal = specimen.phenotype[locus.key];
        const expressedLabel = getPhenotypeLabel(locus.key, expressedVal);
        const matchesTarget = isTarget && expressedVal === desired;

        const ledClass = isTarget
          ? matchesTarget
            ? 'is-target-match'
            : 'is-target-miss'
          : 'is-neutral';

        const tooltip = `${locus.label}: ${expressedLabel} — Genotype ${alleleCode} (${ZYGOSITY_DESC[zygosity]})${
          isTarget
            ? matchesTarget
              ? ' [CONTRACT TARGET MATCHED]'
              : ` [CONTRACT NEEDS: ${getPhenotypeLabel(locus.key, desired)}]`
            : ''
        }`;

        return (
          <div
            key={locus.key}
            className={`locus-row${isTarget ? ' is-target-locus' : ''}${
              matchesTarget ? ' is-matched-row' : ''
            }`}
            title={tooltip}
          >
            <span className={`locus-led ${ledClass}`} aria-hidden="true" />
            <span className="locus-short-name">{SHORT_TRAIT_NAMES[locus.key]}</span>

            <span className="locus-pheno-label">
              {locus.key === 'flowerColor' ? (
                <span className={`color-swatch ${expressedVal}`} aria-hidden="true" />
              ) : null}
              <span className="locus-pheno-text">{expressedLabel}</span>
            </span>

            <span className={`allele-chip zyg-${zygosity}`}>
              <strong>{alleleCode}</strong>
              <span className="zyg-tag">{ZYGOSITY_SHORT[zygosity]}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export interface SpecimenSlotCardProps {
  slotKey: 'slotA' | 'slotB';
  slotTitle: string;
  specimen: Specimen;
  targetTraits: TargetTraits;
  onClone: () => void;
  onDeliver: () => void;
}

export function SpecimenSlotCard({
  slotKey,
  slotTitle,
  specimen,
  targetTraits,
  onClone,
  onDeliver,
}: SpecimenSlotCardProps) {
  const [activeCam, setActiveCam] = useState<CameraPreset>('studio-34');
  const [cameraCommand, setCameraCommand] = useState<{
    preset: CameraPreset;
    seq: number;
    immediate?: boolean;
  } | null>(null);
  const lastSpecimenIdRef = useRef<string>(specimen.id);

  // Re-frame cleanly when a new specimen (clone replacement or new contract stock) enters the slot
  useEffect(() => {
    if (lastSpecimenIdRef.current !== specimen.id) {
      lastSpecimenIdRef.current = specimen.id;
      setCameraCommand((prev) => ({
        preset: activeCam,
        seq: (prev?.seq ?? 0) + 1,
        immediate: false,
      }));
    }
  }, [specimen.id, activeCam]);

  const handleCamSelect = useCallback((preset: CameraPreset) => {
    setActiveCam(preset);
    setCameraCommand((prev) => ({
      preset,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const specimenCode = formatSpecimenCode(specimen.phenotype);
  const { matched, total } = countMatchingTargets(specimen.phenotype, targetTraits);
  const isFullMatch = matchesTargetTraits(specimen.phenotype, targetTraits);
  const slotShort = slotKey === 'slotA' ? 'SLOT A' : 'SLOT B';

  return (
    <section
      className={`bevel-panel workbench-card parent-slot-card${isFullMatch ? ' has-contract-match' : ''}`}
      aria-label={slotTitle}
    >
      <div className="panel-subbar slot-subbar">
        <div className="slot-subbar-left">
          <span>{slotTitle}</span>
          <span className="slot-specimen-badge">{specimen.label}</span>
        </div>
        <div className="slot-subbar-right">
          <span className="slot-origin-tag">
            {formatOriginBadge(specimen.origin, specimen.generation)}
          </span>
          <span className={`target-score-badge${isFullMatch ? ' is-full' : ''}`}>
            {isFullMatch ? '★ MATCH' : `${matched}/${total} TARGETS`}
          </span>
        </div>
      </div>

      <div className="viewport-toolbar compact-toolbar">
        <div className="lcd-readout compact-lcd" title="Deterministic phenotype specimen code">
          <span className="lcd-label">ID:</span>
          <span>{specimenCode}</span>
        </div>

        <div className="camera-bar compact-cam-bar" role="toolbar" aria-label={`${slotTitle} camera presets`}>
          {WORKBENCH_CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`retro-btn compact-cam-btn${activeCam === preset.id ? ' is-active' : ''}`}
              onClick={() => handleCamSelect(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="viewport-frame workbench-viewport-frame">
        <SpecimenViewport
          phenotype={specimen.phenotype}
          seed={specimen.seed}
          shadowMapSize={1024}
          initialCameraPreset="studio-34"
          cameraCommand={cameraCommand}
          ariaLabel={`${slotTitle} 3D specimen (${specimen.label})`}
        />
        <div className="studio-plate-tag">
          {slotShort} // {specimen.label} // {specimenCode}
        </div>
      </div>

      <GenotypeMatrixStrip specimen={specimen} targetTraits={targetTraits} />

      <div className="slot-action-bar">
        <button
          type="button"
          className="retro-btn slot-action-btn"
          onClick={onClone}
          title={`Save an exact vegetative cutting of ${specimen.label} into the Clone Tray`}
        >
          [ + CLONE TO TRAY ]
        </button>

        {isFullMatch ? (
          <button
            type="button"
            className="retro-btn deliver-cta-btn is-ready"
            onClick={onDeliver}
            title={`Deliver ${specimen.label} to fulfill the active contract`}
          >
            <span className="deliver-led" aria-hidden="true" />
            <span>[ ★ DELIVER SPECIMEN ]</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}

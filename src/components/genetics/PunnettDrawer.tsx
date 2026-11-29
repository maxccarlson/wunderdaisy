import { useMemo, useState } from 'react';
import { formatAllelePair } from '../../genetics/mendel';
import {
  computeAllCrossModes,
  CrossAnalysis,
  CrossMode,
  LocusPunnettResult,
} from '../../genetics/punnett';
import type { Specimen, TargetTraits } from '../../genetics/types';
import type { TraitKey } from '../../plant';

export function formatPercent(p: number): string {
  const pct = p * 100;
  if (Number.isInteger(pct)) return `${pct}%`;
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  return `${pct.toFixed(2)}%`;
}

function formatOdds(analysis: CrossAnalysis): string {
  if (analysis.expectedPollinations === null) return 'not reachable in one generation';
  const n = analysis.expectedPollinations;
  return `1 in ${n < 10 && !Number.isInteger(n) ? n.toFixed(1) : Math.round(n)} pollinations`;
}

const MODE_OPTIONS: ReadonlyArray<{ id: CrossMode; label: string }> = [
  { id: 'cross', label: 'A × B (Cross)' },
  { id: 'self-a', label: 'A × A (Self Slot A)' },
  { id: 'self-b', label: 'B × B (Self Slot B)' },
];

export interface PunnettDrawerProps {
  slotA: Specimen;
  slotB: Specimen;
  targetTraits: TargetTraits;
  onOpenGuide: () => void;
}

interface LocusGridProps {
  result: LocusPunnettResult;
  parent1Label: string;
  parent2Label: string;
}

function LocusGrid({ result, parent1Label, parent2Label }: LocusGridProps) {
  return (
    <div className="punnett-grid-block">
      <table className="punnett-table" aria-label={`${result.locus.label} Punnett square`}>
        <thead>
          <tr>
            <th className="punnett-corner" scope="col">
              <span className="punnett-axis-note">{parent1Label} ↓ / {parent2Label} →</span>
            </th>
            {result.gametesB.map((g, i) => (
              <th key={i} scope="col" className="punnett-gamete">
                {g}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.cells.map((row, r) => (
            <tr key={r}>
              <th scope="row" className="punnett-gamete">
                {result.gametesA[r]}
              </th>
              {row.map((cell) => (
                <td
                  key={cell.col}
                  className={`punnett-cell zyg-${cell.zygosity}${
                    cell.matchesTarget === true ? ' is-target-hit' : ''
                  }${cell.matchesTarget === false ? ' is-target-miss' : ''}`}
                  title={`${cell.genotypeCode} → ${cell.phenotypeLabel}`}
                >
                  <strong>{cell.genotypeCode}</strong>
                  <span>{cell.phenotypeLabel}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="punnett-ratios">
        <div>
          <span className="k">GENOTYPE</span> {result.genotypeRatioLabel}
        </div>
        <div>
          <span className="k">PHENOTYPE</span> {result.phenotypeRatioLabel}
        </div>
      </div>
      <p className="punnett-explanation">{result.explanation}</p>
    </div>
  );
}

export function PunnettDrawer({ slotA, slotB, targetTraits, onOpenGuide }: PunnettDrawerProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<CrossMode>('cross');
  const [selectedLocus, setSelectedLocus] = useState<TraitKey | null>(null);

  const all = useMemo(
    () => computeAllCrossModes(slotA, slotB, targetTraits),
    [slotA, slotB, targetTraits]
  );
  const analysis = mode === 'cross' ? all.cross : mode === 'self-a' ? all.selfA : all.selfB;
  const hasTargets = analysis.targetFactors.length > 0;

  const parent1Label = mode === 'self-b' ? slotB.label : slotA.label;
  const parent2Label = mode === 'cross' ? slotB.label : mode === 'self-a' ? slotA.label : slotB.label;

  // Default to first target locus (or first locus) when nothing selected
  const firstTargetKey = analysis.locusList.find(
    (l) => targetTraits[l.traitKey] !== undefined
  )?.traitKey;
  const activeKey: TraitKey = selectedLocus ?? firstTargetKey ?? analysis.locusList[0].traitKey;
  const activeLocus = analysis.loci[activeKey];

  const headline = hasTargets
    ? `P(CONTRACT MATCH: ${(analysis.jointMatchProbability * 100).toFixed(1)}%)`
    : 'P(CONTRACT MATCH: --)';

  return (
    <section className="bevel-panel punnett-drawer" aria-label="Genetics and Punnett Analyzer">
      <div className="panel-subbar punnett-subbar">
        <button
          type="button"
          className={`retro-btn punnett-toggle-btn${open ? ' is-active' : ''}`}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '[ ▼ PUNNETT & ODDS ]' : '[ ▶ PUNNETT & ODDS ]'}
        </button>
        <span
          className={`lcd-readout compact-lcd punnett-live-odds${
            analysis.jointMatchProbability > 0 ? ' has-odds' : ''
          }`}
          role="status"
        >
          {headline} · {MODE_OPTIONS.find((m) => m.id === mode)?.label}
        </span>
        <button type="button" className="retro-btn compact-cam-btn" onClick={onOpenGuide}>
          [ ? MENDEL MANUAL ]
        </button>
      </div>

      {open ? (
        <div className="punnett-body">
          <div className="punnett-mode-bar" role="tablist" aria-label="Pollination mode">
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={mode === opt.id}
                className={`retro-btn compact-cam-btn${mode === opt.id ? ' is-active' : ''}`}
                onClick={() => setMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
            <span className="punnett-parents-note">
              {parent1Label} × {parent2Label}
            </span>
          </div>

          <div className="punnett-overview" role="tablist" aria-label="Locus overview">
            {analysis.locusList.map((locus) => {
              const isTarget = targetTraits[locus.traitKey] !== undefined;
              const selected = locus.traitKey === activeKey;
              return (
                <button
                  key={locus.traitKey}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`punnett-locus-card${selected ? ' is-selected' : ''}${
                    isTarget ? ' is-target' : ''
                  }`}
                  onClick={() => setSelectedLocus(locus.traitKey)}
                >
                  <span className="punnett-locus-head">
                    <strong>{locus.locus.symbol}</strong>
                    <span>{locus.locus.label}</span>
                    {isTarget ? <em className="target-badge">TARGET</em> : null}
                  </span>
                  <span className="punnett-locus-cross">
                    {formatAllelePair(locus.parentAPair)} × {formatAllelePair(locus.parentBPair)}
                  </span>
                  <span className="punnett-locus-prob">
                    {isTarget && locus.targetProbability !== null
                      ? `P(target) ${formatPercent(locus.targetProbability)}`
                      : `${formatPercent(locus.phenotypeProbabilities.recessive)} recessive`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="punnett-detail">
            <LocusGrid result={activeLocus} parent1Label={parent1Label} parent2Label={parent2Label} />

            <div className="punnett-strategy">
              <div className="punnett-product-box">
                <div className="k">PRODUCT RULE (UNLINKED LOCI)</div>
                {hasTargets ? (
                  <div className="punnett-product-line">
                    {analysis.targetFactors
                      .map((f) => `P(${f.targetLabel}) ${formatPercent(f.probability)}`)
                      .join(' × ')}{' '}
                    = <strong>{formatPercent(analysis.jointMatchProbability)}</strong> [
                    {formatOdds(analysis)}]
                  </div>
                ) : (
                  <div className="punnett-product-line">No contract targets.</div>
                )}
              </div>

              <ul className="punnett-hints">
                {analysis.hints.map((hint, i) => (
                  <li key={i} className={`punnett-hint sev-${hint.severity}`}>
                    <strong>{hint.title}</strong>
                    <span>{hint.detail}</span>
                  </li>
                ))}
              </ul>
              <div className="punnett-summary">{analysis.summary}</div>
              {all.bestDirectMode ? (
                <div className="punnett-best-note">
                  Best immediate move:{' '}
                  <strong>
                    {MODE_OPTIONS.find((m) => m.id === all.bestDirectMode)?.label}
                  </strong>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

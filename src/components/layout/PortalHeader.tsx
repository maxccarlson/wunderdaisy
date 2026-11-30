import type { AppMode } from '../../state/gameState';
import type { FontSizePreset } from '../../state/storage';

const FONT_SIZE_OPTIONS: ReadonlyArray<{
  id: FontSizePreset;
  ariaLabel: string;
  title: string;
}> = [
  { id: 'sm', ariaLabel: 'Default small text size', title: 'Text size: Default (Smallest)' },
  { id: 'md', ariaLabel: 'Medium text size', title: 'Text size: Medium' },
  { id: 'lg', ariaLabel: 'Large text size', title: 'Text size: Large' },
];

export interface PortalHeaderProps {
  activeMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onOpenWelcome: () => void;
  fontSize: FontSizePreset;
  onSelectFontSize: (size: FontSizePreset) => void;
  contractNumber: number;
  totalCampaignContracts: number;
  isEndlessMode: boolean;
  endlessNumber: number;
  unlockedVarietyCount: number;
  totalVarietyCount: number;
}

export function PortalHeader({
  activeMode,
  onSelectMode,
  onOpenWelcome,
  fontSize,
  onSelectFontSize,
  contractNumber,
  totalCampaignContracts,
  isEndlessMode,
  endlessNumber,
  unlockedVarietyCount,
  totalVarietyCount,
}: PortalHeaderProps) {
  const contractBadge = isEndlessMode
    ? `ENDLESS #${String(endlessNumber).padStart(2, '0')}`
    : `CONTRACT ${String(contractNumber).padStart(2, '0')}/${String(totalCampaignContracts).padStart(2, '0')}`;

  const codexBadge = `${String(unlockedVarietyCount).padStart(2, '0')}/${String(totalVarietyCount).padStart(2, '0')}`;

  return (
    <header className="retro-banner">
      <div className="banner-brand">
        <span className="banner-led" aria-hidden="true" />
        <div className="banner-title-group">
          <h1 className="banner-title">WUNDERDAISY // MENDELIAN BREEDING TERMINAL</h1>
          <span className="banner-subtitle">
            PROCEDURAL ASTERACEAE GENETICS &amp; SPECIMEN IMAGING LAB — REV 2.0
          </span>
        </div>
      </div>

      <nav className="portal-nav" aria-label="Terminal workspace modes">
        <button
          type="button"
          className={`portal-tab-btn${activeMode === 'breeding' ? ' is-active' : ''}`}
          aria-current={activeMode === 'breeding' ? 'page' : undefined}
          onClick={() => onSelectMode('breeding')}
        >
          <span className="portal-tab-lamp" aria-hidden="true" />
          <span className="portal-tab-label">[ BREEDING LAB ]</span>
          <span className="portal-tab-badge">{contractBadge}</span>
        </button>

        <button
          type="button"
          className={`portal-tab-btn${activeMode === 'explorer' ? ' is-active' : ''}`}
          aria-current={activeMode === 'explorer' ? 'page' : undefined}
          onClick={() => onSelectMode('explorer')}
        >
          <span className="portal-tab-lamp" aria-hidden="true" />
          <span className="portal-tab-label">[ TRAIT EXPLORER ]</span>
          <span className="portal-tab-badge">STUDIO-3D</span>
        </button>

        <button
          type="button"
          className={`portal-tab-btn${activeMode === 'codex' ? ' is-active' : ''}`}
          aria-current={activeMode === 'codex' ? 'page' : undefined}
          onClick={() => onSelectMode('codex')}
        >
          <span className="portal-tab-lamp" aria-hidden="true" />
          <span className="portal-tab-label">[ HERBARIUM CODEX ]</span>
          <span className="portal-tab-badge">{codexBadge}</span>
        </button>
      </nav>

      <div className="banner-right-cluster">
        <div className="font-size-selector" role="group" aria-label="Text size">
          {FONT_SIZE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`retro-btn font-size-btn size-${opt.id}${
                fontSize === opt.id ? ' is-active' : ''
              }`}
              aria-pressed={fontSize === opt.id}
              aria-label={opt.ariaLabel}
              title={opt.title}
              onClick={() => onSelectFontSize(opt.id)}
            >
              A
            </button>
          ))}
        </div>

        <button
          type="button"
          className="retro-btn banner-intro-btn"
          onClick={onOpenWelcome}
          title="Open Lab Orientation & How to Play"
        >
          [ ? INTRO ]
        </button>

        <div className="banner-badges">
          <span className="banner-pill">
            SPECIES: <strong>W. MIRABELLIA</strong>
          </span>
          <span className="banner-pill">
            GENOME: <strong>5 LOCI (2n)</strong>
          </span>
        </div>
      </div>
    </header>
  );
}

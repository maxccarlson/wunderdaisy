import { useCallback, useState } from 'react';
import {
  DEFAULT_PHENOTYPE,
  formatSpecimenCode,
  isDefaultPhenotype,
  SpecimenMetrics,
  TRAIT_DEFINITIONS,
  TraitKey,
  WunderdaisyPhenotype,
} from './plant';
import { CameraPreset } from './viewer/BotanicalStudioScene';
import { SpecimenViewport } from './viewer/SpecimenViewport';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'studio-34', label: '3/4 Studio' },
  { id: 'capitulum', label: 'Capitulum' },
  { id: 'involucre', label: 'Bracts' },
  { id: 'top-down', label: 'Top' },
  { id: 'profile', label: 'Profile' },
];

function parseInitialParams(): {
  phenotype: WunderdaisyPhenotype;
  camera: CameraPreset;
} {
  const params = new URLSearchParams(window.location.search);
  const color = params.get('color');
  const size = params.get('size');
  const ray = params.get('ray');
  const leaf = params.get('leaf');
  const form = params.get('form');
  const cam = params.get('cam');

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

  return { phenotype, camera };
}

export function App() {
  const [initial] = useState(() => parseInitialParams());
  const [phenotype, setPhenotype] = useState<WunderdaisyPhenotype>(initial.phenotype);
  const [metrics, setMetrics] = useState<SpecimenMetrics | null>(null);
  const [cameraCommand, setCameraCommand] = useState<{
    preset: CameraPreset;
    seq: number;
  } | null>(null);

  const handleTraitChange = useCallback(
    <K extends TraitKey>(trait: K, value: WunderdaisyPhenotype[K]) => {
      setPhenotype((prev) => {
        if (prev[trait] === value) return prev;
        return { ...prev, [trait]: value };
      });
    },
    []
  );

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraCommand((prev) => ({
      preset,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleReset = useCallback(() => {
    setPhenotype({ ...DEFAULT_PHENOTYPE });
    setCameraCommand((prev) => ({
      preset: 'studio-34',
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const specimenCode = metrics?.specimenCode ?? formatSpecimenCode(phenotype);
  const isDefault = isDefaultPhenotype(phenotype);

  return (
    <div className="retro-shell">
      {/* Dotcom-Era Retro-Futurist Portal Banner */}
      <header className="retro-banner">
        <div className="banner-brand">
          <span className="banner-led" aria-hidden="true" />
          <div className="banner-title-group">
            <h1 className="banner-title">WUNDERDAISY // SPECIMEN VIEWPORT</h1>
            <span className="banner-subtitle">
              PROCEDURAL BOTANICAL IMAGING TERMINAL — REV 1.0 // ASTERACEAE CAPITULUM ENGINE
            </span>
          </div>
        </div>
        <div className="banner-badges">
          <span className="banner-pill">
            FAMILY: <strong>ASTERACEAE</strong>
          </span>
          <span className="banner-pill">
            SPECIES: <strong>W. MIRABELLIA</strong>
          </span>
          <span className="banner-pill">
            MODE: <strong>STUDIO-3D</strong>
          </span>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="retro-workspace">
        {/* Left: Neutral Botanical-Studio 3D Viewport */}
        <section className="bevel-panel viewport-column" aria-label="3D Specimen Viewport">
          <div className="viewport-toolbar">
            <div className="lcd-readout" title="Deterministic phenotype specimen identifier">
              <span className="lcd-label">SPECIMEN-ID:</span>
              <span>{specimenCode}</span>
            </div>

            <div className="camera-bar" role="toolbar" aria-label="Camera inspection presets">
              <span className="camera-bar-label">CAM:</span>
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="retro-btn"
                  onClick={() => handleCameraPreset(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="viewport-frame">
            <SpecimenViewport
              phenotype={phenotype}
              initialCameraPreset={initial.camera}
              cameraCommand={cameraCommand}
              onMetricsChange={setMetrics}
            />
            <div className="studio-plate-tag">
              PLATE 01 // BOTANICAL STUDIO RENDER // {specimenCode}
            </div>
          </div>

          <div className="telemetry-bar" aria-label="Specimen measurements">
            <div className="telemetry-cell">
              <span className="k">HEIGHT:</span>
              <span className="v">{metrics ? `${metrics.heightCm.toFixed(1)} cm` : '--'}</span>
            </div>
            <div className="telemetry-cell">
              <span className="k">SPREAD:</span>
              <span className="v">{metrics ? `${metrics.spreadCm.toFixed(1)} cm` : '--'}</span>
            </div>
            <div className="telemetry-cell">
              <span className="k">HEAD Ø:</span>
              <span className="v">
                {metrics ? `${metrics.capitulumDiameterCm.toFixed(1)} cm` : '--'}
              </span>
            </div>
            <div className="telemetry-cell">
              <span className="k">CAPITULA:</span>
              <span className="v">
                {metrics ? `${metrics.matureHeadCount} (+${metrics.budCount} buds)` : '--'}
              </span>
            </div>
            <div className="telemetry-cell telemetry-hint">
              DRAG: ORBIT &middot; WHEEL: ZOOM &middot; RIGHT-DRAG: PAN
            </div>
          </div>
        </section>

        {/* Right: Five-Trait Phenotype Control Panel */}
        <aside className="bevel-panel control-column" aria-label="Phenotype controls">
          <div className="panel-subbar">
            <span>PHENOTYPE MATRIX</span>
            <span className="panel-subbar-tag">5 TRAITS // LIVE</span>
          </div>

          <div className="traits-scroll">
            {TRAIT_DEFINITIONS.map((trait) => {
              const currentValue = phenotype[trait.key];
              const activeMeta =
                trait.options.find((opt) => opt.value === currentValue) ?? trait.options[0];

              return (
                <fieldset key={trait.key} className="trait-box">
                  <div className="trait-header">
                    <span className="trait-name">{trait.label}</span>
                    <span className="trait-botanical">{trait.botanicalTerm}</span>
                  </div>

                  <div className="trait-options" role="radiogroup" aria-label={trait.label}>
                    {trait.options.map((opt) => {
                      const selected = currentValue === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`trait-option-btn${selected ? ' is-selected' : ''}`}
                          onClick={() =>
                            handleTraitChange(
                              trait.key,
                              opt.value as WunderdaisyPhenotype[typeof trait.key]
                            )
                          }
                        >
                          {trait.key === 'flowerColor' ? (
                            <span className={`color-swatch ${opt.value}`} aria-hidden="true" />
                          ) : (
                            <span className="option-lamp" aria-hidden="true" />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="trait-note">{activeMeta.botanicalNote}</p>
                </fieldset>
              );
            })}
          </div>

          <div className="control-footer">
            <button
              type="button"
              className="retro-btn reset-btn"
              onClick={handleReset}
              title="Reset all five phenotype traits and camera angle to default specimen"
            >
              {isDefault ? 'RESET VIEW TO DEFAULT' : 'RESET SPECIMEN TO DEFAULT'}
            </button>

            <div className="anatomy-ledger" aria-label="Asteraceae structure counts">
              <div className="anatomy-ledger-title">ASTERACEAE STRUCTURE CENSUS</div>
              <div className="anatomy-ledger-grid">
                <span>
                  RAY FLORETS: <strong>{metrics?.rayFloretCount ?? '--'}</strong>
                </span>
                <span>
                  DISK FLORETS: <strong>{metrics?.diskFloretCount ?? '--'}</strong>
                </span>
                <span>
                  PHYLLARIES: <strong>{metrics?.bractCount ?? '--'}</strong>
                </span>
                <span>
                  LEAVES / STEMS:{' '}
                  <strong>
                    {metrics ? `${metrics.leafCount} / ${metrics.stemCount}` : '--'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

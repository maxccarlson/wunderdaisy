import { useEffect, useRef } from 'react';
import { SpecimenMetrics, WunderdaisyPhenotype } from '../plant';
import { BotanicalStudioScene, CameraPreset } from './BotanicalStudioScene';

export interface SpecimenViewportProps {
  phenotype: WunderdaisyPhenotype;
  seed?: number;
  shadowMapSize?: 1024 | 2048;
  initialCameraPreset?: CameraPreset;
  cameraCommand?: { preset: CameraPreset; seq: number; immediate?: boolean } | null;
  onMetricsChange?: (metrics: SpecimenMetrics) => void;
  ariaLabel?: string;
}

/**
 * React wrapper for `BotanicalStudioScene`.
 * Keeps Three.js lifecycle cleanly isolated and reusable for single-specimen
 * viewing or multi-specimen breeding viewports.
 */
export function SpecimenViewport({
  phenotype,
  seed,
  shadowMapSize = 2048,
  initialCameraPreset = 'studio-34',
  cameraCommand,
  onMetricsChange,
  ariaLabel = 'Interactive 3D Wunderdaisy botanical specimen viewport',
}: SpecimenViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<BotanicalStudioScene | null>(null);
  const initialFramedRef = useRef(false);

  // Initialize studio scene once on mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const studio = new BotanicalStudioScene(el, { shadowMapSize });
    studioRef.current = studio;
    initialFramedRef.current = false;

    return () => {
      studio.dispose();
      studioRef.current = null;
    };
  }, [shadowMapSize]);

  // Rebuild specimen deterministically whenever any phenotype parameter changes
  useEffect(() => {
    const studio = studioRef.current;
    if (!studio) return;

    const metrics = studio.setPhenotype(phenotype, seed);
    if (!initialFramedRef.current) {
      studio.setCameraPreset(initialCameraPreset, true);
      initialFramedRef.current = true;
    }
    onMetricsChange?.(metrics);
  }, [
    phenotype.flowerColor,
    phenotype.flowerHeadSize,
    phenotype.rayFloretShape,
    phenotype.leafShape,
    phenotype.plantForm,
    seed,
    initialCameraPreset,
    onMetricsChange,
  ]);

  // Trigger camera preset glides when requested by toolbar
  useEffect(() => {
    const studio = studioRef.current;
    if (!studio || !cameraCommand) return;
    studio.setCameraPreset(cameraCommand.preset, Boolean(cameraCommand.immediate));
  }, [cameraCommand]);

  return (
    <div
      ref={containerRef}
      className="specimen-canvas-host"
      aria-label={ariaLabel}
    />
  );
}

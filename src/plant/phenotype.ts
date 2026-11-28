/**
 * Centralized visual phenotype model for the Wunderdaisy (Asteraceae) renderer.
 *
 * Intentionally contains only visual phenotype parameters—no genetics,
 * inheritance, or gameplay logic—so a future Mendelian genetics engine can map
 * genotypes into a `WunderdaisyPhenotype` cleanly.
 */

export type FlowerColor = 'purple' | 'golden-yellow';
export type FlowerHeadSize = 'small' | 'large';
export type RayFloretShape = 'broad-rounded' | 'narrow-elongated';
export type LeafShape = 'broad-ovate' | 'narrow-lance';
export type PlantForm = 'compact-bushy' | 'tall-upright';

export interface WunderdaisyPhenotype {
  flowerColor: FlowerColor;
  flowerHeadSize: FlowerHeadSize;
  rayFloretShape: RayFloretShape;
  leafShape: LeafShape;
  plantForm: PlantForm;
}

export type TraitKey = keyof WunderdaisyPhenotype;

export interface TraitOptionMeta<T extends string = string> {
  value: T;
  label: string;
  shortCode: string;
  botanicalNote: string;
}

export interface TraitDefinition<K extends TraitKey = TraitKey> {
  key: K;
  label: string;
  botanicalTerm: string;
  options: [TraitOptionMeta<WunderdaisyPhenotype[K]>, TraitOptionMeta<WunderdaisyPhenotype[K]>];
}

export const DEFAULT_SPECIMEN_SEED = 104729;

export const DEFAULT_PHENOTYPE: WunderdaisyPhenotype = {
  flowerColor: 'purple',
  flowerHeadSize: 'large',
  rayFloretShape: 'broad-rounded',
  leafShape: 'broad-ovate',
  plantForm: 'tall-upright',
};

export const TRAIT_DEFINITIONS: readonly TraitDefinition[] = [
  {
    key: 'flowerColor',
    label: 'Flower Color',
    botanicalTerm: 'Ligule Pigmentation',
    options: [
      {
        value: 'purple',
        label: 'Purple',
        shortCode: 'PU',
        botanicalNote: 'Anthocyanin royal-violet rays with amber-gold disk',
      },
      {
        value: 'golden-yellow',
        label: 'Golden Yellow',
        shortCode: 'GY',
        botanicalNote: 'Carotenoid saffron-gold rays with warm bronze disk',
      },
    ],
  },
  {
    key: 'flowerHeadSize',
    label: 'Flower-Head Size',
    botanicalTerm: 'Capitulum Diameter',
    options: [
      {
        value: 'small',
        label: 'Small',
        shortCode: 'SM',
        botanicalNote: 'Delicate compact capitula on slender peduncles',
      },
      {
        value: 'large',
        label: 'Large',
        shortCode: 'LG',
        botanicalNote: 'Bold showpiece capitula with broad floral disks',
      },
    ],
  },
  {
    key: 'rayFloretShape',
    label: 'Ray-Floret Shape',
    botanicalTerm: 'Ligule Morphology',
    options: [
      {
        value: 'broad-rounded',
        label: 'Broad & Rounded',
        shortCode: 'BR',
        botanicalNote: 'Overlapping obovate ligules with notched rounded apices',
      },
      {
        value: 'narrow-elongated',
        label: 'Narrow & Elongated',
        shortCode: 'NE',
        botanicalNote: 'Slender radiant linear ligules with tapered tips',
      },
    ],
  },
  {
    key: 'leafShape',
    label: 'Leaf Shape',
    botanicalTerm: 'Foliar Lamina',
    options: [
      {
        value: 'broad-ovate',
        label: 'Broad & Ovate',
        shortCode: 'OV',
        botanicalNote: 'Wide ovate blades with crenate margins & pinnate veins',
      },
      {
        value: 'narrow-lance',
        label: 'Narrow & Lance-Shaped',
        shortCode: 'LN',
        botanicalNote: 'Elongated lanceolate blades with acute arched tips',
      },
    ],
  },
  {
    key: 'plantForm',
    label: 'Plant Form',
    botanicalTerm: 'Growth Habit',
    options: [
      {
        value: 'compact-bushy',
        label: 'Compact & Bushy',
        shortCode: 'CB',
        botanicalNote: 'Low mounding cushion with dense basal branching',
      },
      {
        value: 'tall-upright',
        label: 'Tall & Upright',
        shortCode: 'TU',
        botanicalNote: 'Erect architectural stems with elevated corymbs',
      },
    ],
  },
] as const;

export interface WunderdaisyBuildOptions {
  /**
   * Optional deterministic specimen seed for subtle individual variation.
   * Defaults to `DEFAULT_SPECIMEN_SEED` so identical phenotypes produce
   * identical plants unless a caller supplies a per-individual seed.
   */
  seed?: number;
}

export interface SpecimenMetrics {
  specimenCode: string;
  matureHeadCount: number;
  budCount: number;
  rayFloretCount: number;
  diskFloretCount: number;
  bractCount: number;
  leafCount: number;
  stemCount: number;
  heightCm: number;
  spreadCm: number;
  capitulumDiameterCm: number;
}

export function formatSpecimenCode(phenotype: WunderdaisyPhenotype): string {
  const color = phenotype.flowerColor === 'purple' ? 'PU' : 'GY';
  const size = phenotype.flowerHeadSize === 'small' ? 'SM' : 'LG';
  const ray = phenotype.rayFloretShape === 'broad-rounded' ? 'BR' : 'NE';
  const leaf = phenotype.leafShape === 'broad-ovate' ? 'OV' : 'LN';
  const form = phenotype.plantForm === 'compact-bushy' ? 'CB' : 'TU';
  return `WD-${color}-${size}-${ray}-${leaf}-${form}`;
}

export function isDefaultPhenotype(phenotype: WunderdaisyPhenotype): boolean {
  return (
    phenotype.flowerColor === DEFAULT_PHENOTYPE.flowerColor &&
    phenotype.flowerHeadSize === DEFAULT_PHENOTYPE.flowerHeadSize &&
    phenotype.rayFloretShape === DEFAULT_PHENOTYPE.rayFloretShape &&
    phenotype.leafShape === DEFAULT_PHENOTYPE.leafShape &&
    phenotype.plantForm === DEFAULT_PHENOTYPE.plantForm
  );
}

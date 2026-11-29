/**
 * Curated 10-Contract Campaign and Deterministic Endless Procedural Contract Generator.
 *
 * Campaign progression:
 * - Contracts 1–2 (Tier 1): 1–2 traits — recessive carrier discovery & simple crosses
 * - Contracts 3–6 (Tier 2): 2–3 traits — multi-trait recombination & F1 cloning
 * - Contracts 7–9 (Tier 3): 4 traits — multi-generation agronomic/biochemical stacking
 * - Contract 10 (Tier 4): 5 traits — Master Cultivar Synthesis
 */

import type { TraitKey, WunderdaisyPhenotype } from '../plant/phenotype.ts';
import { mixSeed, SeededRandom } from '../plant/random.ts';
import {
  getLocusDefinition,
  getPhenotypeLabel,
  isDominantPhenotypeValue,
  TRAIT_KEYS,
} from '../genetics/mendel.ts';
import type { TargetTraits } from '../genetics/types.ts';
import {
  getVarietyById,
  USE_CATEGORY_LABELS,
  VARIETY_CATALOG,
  type VarietyProfile,
  type VarietyUseCategory,
} from '../varieties/catalog.ts';
import { CONTRACT_TIER_LABELS, type ContractDefinition, type ContractTier } from './types.ts';

function requireVariety(id: string): VarietyProfile {
  const variety = getVarietyById(id);
  if (!variety) {
    throw new Error(`Missing catalog variety '${id}' referenced by campaign contract.`);
  }
  return variety;
}

export const CAMPAIGN_CONTRACTS: readonly ContractDefinition[] = [
  // Contract 1 — Tier 1 (1 trait, recessive)
  {
    id: 'campaign-01',
    contractNumber: 1,
    isEndless: false,
    tier: 1,
    tierLabel: CONTRACT_TIER_LABELS[1],
    title: 'Golden Apothecary Salve',
    clientName: 'Maren Vos',
    clientRole: 'Highland Apothecary',
    clientOrganization: 'Kestrel Ridge Dispensary',
    varietyId: 'saffron-balm',
    useCategory: 'medicine',
    targetTraits: { ...requireVariety('saffron-balm').signatureTraits },
    brief:
      'Winter clinics need our soothing Saffron Balm line. Both wild cuttings look purple, so inspect their genotypes carefully—self-pollinating a heterozygous carrier (Cc) can uncover the hidden golden-yellow (cc) bloom.',
    correlationNote: requireVariety('saffron-balm').correlationExplanation,
    completionMessage:
      'Pure saffron-gold blooms! Our clinic salve vats will stay stocked all winter—thank you for isolating the recessive line.',
    pedagogicalFocus: 'Recessive carrier discovery via self-pollination (Cc × Cc → 25% cc)',
  },

  // Contract 2 — Tier 1 (2 traits: 1 dom + 1 rec)
  {
    id: 'campaign-02',
    contractNumber: 2,
    isEndless: false,
    tier: 1,
    tierLabel: CONTRACT_TIER_LABELS[1],
    title: 'Bistro Flower-Caper Harvest',
    clientName: 'Chef Tomaž Kovač',
    clientRole: 'Head Chef & Forager',
    clientOrganization: 'Bistro Verbena',
    varietyId: 'spire-capers',
    useCategory: 'culinary',
    targetTraits: { ...requireVariety('spire-capers').signatureTraits },
    brief:
      'I pickle unopened Wunderdaisy buds like capers, and I need Small flower heads borne on Tall & Upright stems so rain never splashes mud onto the harvest. Combine the right alleles across your starting stock.',
    correlationNote: requireVariety('spire-capers').correlationExplanation,
    completionMessage:
      'Crisp, clean-stemmed buds with that unmistakable peppery snap! Bistro Verbena’s spring menu is saved.',
    pedagogicalFocus: 'Combining one dominant (F_) and one recessive (ss) target across two parents',
  },

  // Contract 3 — Tier 2 (2 traits: 2 recessives)
  {
    id: 'campaign-03',
    contractNumber: 3,
    isEndless: false,
    tier: 2,
    tierLabel: CONTRACT_TIER_LABELS[2],
    title: 'Washfast Ochre Dye Vat',
    clientName: 'Linnea Söderberg',
    clientRole: 'Master Textile Dyer',
    clientOrganization: 'Loom & Madder Dye Works',
    varietyId: 'spindle-ochre',
    useCategory: 'textiles',
    targetTraits: { ...requireVariety('spindle-ochre').signatureTraits },
    brief:
      'Our guild weavers require Golden Yellow blooms with Narrow & Elongated rays—both recessive traits! Clone useful intermediate carriers or partial matches into your Clone Tray to build up to the double recessive (cc rr).',
    correlationNote: requireVariety('spindle-ochre').correlationExplanation,
    completionMessage:
      'Look at those slender golden ligules—our alum-mordanted wool will hold this burnished ochre for decades.',
    pedagogicalFocus: 'Stacking two recessive loci (cc rr) using intermediate cloning and selfing',
  },

  // Contract 4 — Tier 2 (3 traits: 1 dom + 2 rec)
  {
    id: 'campaign-04',
    contractNumber: 4,
    isEndless: false,
    tier: 2,
    tierLabel: CONTRACT_TIER_LABELS[2],
    title: 'High-Meadow Forage Sward',
    clientName: 'Idris Okafor',
    clientRole: 'Flock Steward',
    clientOrganization: 'Meadowcroft Pastoral Co-op',
    varietyId: 'cushion-cloverdaisy',
    useCategory: 'grazing',
    targetTraits: { ...requireVariety('cushion-cloverdaisy').signatureTraits },
    brief:
      'Our hillside flocks overgraze tall stems, so we need a Compact & Bushy Wunderdaisy with Small heads and Broad & Ovate sweet leaves. Lock in one recessive trait at a time with your Clone Tray.',
    correlationNote: requireVariety('cushion-cloverdaisy').correlationExplanation,
    completionMessage:
      'Dense, leafy, and hoof-proof—the ewes went straight for this cushion cultivar on first trial!',
    pedagogicalFocus: 'Three-trait synthesis mixing dominant foliage (L_) with two recessives (ss ff)',
  },

  // Contract 5 — Tier 2 (3 traits: 2 dom + 1 rec)
  {
    id: 'campaign-05',
    contractNumber: 5,
    isEndless: false,
    tier: 2,
    tierLabel: CONTRACT_TIER_LABELS[2],
    title: 'Exhibition Starburst Cut-Stems',
    clientName: 'Camille Laurent',
    clientRole: 'Floral Architect',
    clientOrganization: 'Maison Florale',
    varietyId: 'starburst-violet',
    useCategory: 'decoration',
    targetTraits: { ...requireVariety('starburst-violet').signatureTraits },
    brief:
      'For the Autumn Pavilion I need dramatic Large Purple capitula crowned with Narrow & Elongated starburst rays. Preserve the dominant purple and size alleles while breeding out the recessive ray shape.',
    correlationNote: requireVariety('starburst-violet').correlationExplanation,
    completionMessage:
      'Magnificent starburst symmetry—and every cut stem stayed crisp in crystal vases for nearly three weeks.',
    pedagogicalFocus: 'Isolating a single recessive trait (rr) while preserving two dominant traits (C_ S_)',
  },

  // Contract 6 — Tier 2 (3 traits: 1 dom + 2 rec)
  {
    id: 'campaign-06',
    contractNumber: 6,
    isEndless: false,
    tier: 2,
    tierLabel: CONTRACT_TIER_LABELS[2],
    title: 'Quarry-Slope Mycorrhizal Binder',
    clientName: 'Dr. Kenji Takahashi',
    clientRole: 'Restoration Ecologist',
    clientOrganization: 'Loam & Root Conservation Trust',
    varietyId: 'ironroot-mat',
    useCategory: 'soil-improvement',
    targetTraits: { ...requireVariety('ironroot-mat').signatureTraits },
    brief:
      'We are stabilizing bare quarry scree and need a Compact & Bushy Purple-flowered cultivar with Narrow & Lance-Shaped leaves. Even if your direct cross reads 0%, breed F1 carriers first, clone them, and self!',
    correlationNote: requireVariety('ironroot-mat').correlationExplanation,
    completionMessage:
      'Root colonization assays are already off the charts. This Ironroot Mat will anchor the entire embankment.',
    pedagogicalFocus: 'Two-generation F1 carrier production followed by self-pollination',
  },

  // Contract 7 — Tier 3 (4 traits: 2 dom + 2 rec)
  {
    id: 'campaign-07',
    contractNumber: 7,
    isEndless: false,
    tier: 3,
    tierLabel: CONTRACT_TIER_LABELS[3],
    title: 'Abbey Evening Calmative Line',
    clientName: 'Sister Beatrix Halvorsen',
    clientRole: 'Chief Herbalist',
    clientOrganization: 'St. Hildegard Abbey Physic Garden',
    varietyId: 'vesper-tonic',
    useCategory: 'medicine',
    targetTraits: { ...requireVariety('vesper-tonic').signatureTraits },
    brief:
      'Our infirmary needs the four-trait Vesper Tonic cultivar: Purple Small heads with Broad & Rounded rays above Narrow & Lance-Shaped leaves. Watch the Punnett probabilities closely to avoid losing dominant C or R alleles.',
    correlationNote: requireVariety('vesper-tonic').correlationExplanation,
    completionMessage:
      'Balanced, gentle, and true to every morphological marker. The abbey’s evening tisane harvest is assured.',
    pedagogicalFocus: 'Four-trait balancing across two dominant (C_ R_) and two recessive (ss ll) loci',
  },

  // Contract 8 — Tier 3 (4 traits: 1 dom + 3 rec)
  {
    id: 'campaign-08',
    contractNumber: 8,
    isEndless: false,
    tier: 3,
    tierLabel: CONTRACT_TIER_LABELS[3],
    title: 'Patisserie Saffron-Thread Harvest',
    clientName: 'Priya Nair',
    clientRole: 'Executive Pastry Chef',
    clientOrganization: 'Saffron & Stem Patisserie',
    varietyId: 'sunburst-custard',
    useCategory: 'culinary',
    targetTraits: { ...requireVariety('sunburst-custard').signatureTraits },
    brief:
      'Three recessives at once! We need Golden Yellow, Narrow & Elongated rays on a Compact & Bushy rooftop plant—yet still boasting Large heads. Use your Clone Tray as a genetic ratchet to lock in homozygous recessives step by step.',
    correlationNote: requireVariety('sunburst-custard').correlationExplanation,
    completionMessage:
      'That apricot-vanilla fragrance hits the moment you snip a golden ray! Our custard tarts will be unforgettable.',
    pedagogicalFocus: 'Triple-recessive ratchet breeding (cc rr ff) while preserving large capitulum (S_)',
  },

  // Contract 9 — Tier 3 (4 traits: 2 dom + 2 rec)
  {
    id: 'campaign-09',
    contractNumber: 9,
    isEndless: false,
    tier: 3,
    tierLabel: CONTRACT_TIER_LABELS[3],
    title: 'Dual-Purpose Bast Linen & Dye',
    clientName: 'Bram Van Der Berg',
    clientRole: 'Fiber Guild Factor',
    clientOrganization: 'Flemish Bast & Linen Guild',
    varietyId: 'indigo-flaxstem',
    useCategory: 'textiles',
    targetTraits: { ...requireVariety('indigo-flaxstem').signatureTraits },
    brief:
      'Our looms need Tall & Upright Purple-blooming plants bearing both Narrow & Elongated rays and Narrow & Lance-Shaped leaves. Fixing the `rr ll` recessives while keeping dominant `C_` and `F_` takes disciplined lineage tracking.',
    correlationNote: requireVariety('indigo-flaxstem').correlationExplanation,
    completionMessage:
      'Silky retted fibers and luminous plum dye from a single harvest—the guild factors are thrilled.',
    pedagogicalFocus: 'Four-trait industrial cultivar synthesis across floral and vegetative loci',
  },

  // Contract 10 — Tier 4 (5 traits: Master Cultivar)
  {
    id: 'campaign-10',
    contractNumber: 10,
    isEndless: false,
    tier: 4,
    tierLabel: CONTRACT_TIER_LABELS[4],
    title: 'Master Synthesis: Sovereign Crown',
    clientName: 'Director Elena Rostova',
    clientRole: 'Chief Curator',
    clientOrganization: 'Royal Conservatory & Seed Archive',
    varietyId: 'sovereign-crown',
    useCategory: 'decoration',
    targetTraits: { ...requireVariety('sovereign-crown').signatureTraits },
    brief:
      'Your master examination demands all five loci simultaneously: Golden Yellow, Large, Broad & Rounded capitula crowning Narrow & Lance-Shaped leaves on a Tall & Upright architectural frame. Synthesize the Sovereign Crown!',
    correlationNote: requireVariety('sovereign-crown').correlationExplanation,
    completionMessage:
      'An extraordinary five-locus triumph! Sovereign Crown enters the permanent Royal Herbarium—and Endless Commissioning is now open to your laboratory.',
    pedagogicalFocus: 'Full 5-locus master cultivar synthesis combining all Mendelian techniques',
  },
] as const;

interface EndlessClientTemplate {
  clientName: string;
  clientRole: string;
  clientOrganization: string;
  categories: readonly VarietyUseCategory[];
  briefTemplate: (variety: VarietyProfile, traitSummary: string) => string;
  completionTemplate: (variety: VarietyProfile) => string;
}

const ENDLESS_CLIENT_POOL: readonly EndlessClientTemplate[] = [
  {
    clientName: 'Dr. Amara Mensah',
    clientRole: 'Ethnobotanist',
    clientOrganization: 'Verdant Institute of Pharmacognosy',
    categories: ['medicine'],
    briefTemplate: (v, traits) =>
      `Our clinical extraction lab commissioned a fresh batch of ${v.commonName} (${v.cultivarName}). Deliver a specimen expressing ${traits} so our chromatographic markers align cleanly.`,
    completionTemplate: (v) =>
      `Spectroscopy confirms the exact secondary-metabolite signature of ${v.commonName}. Outstanding laboratory precision!`,
  },
  {
    clientName: 'Henrik Lindqvist',
    clientRole: 'Botanical Apothecary',
    clientOrganization: 'Northfjord Herbal Collective',
    categories: ['medicine', 'culinary'],
    briefTemplate: (v, traits) =>
      `Coastal winters demand reliable ${v.commonName} stock. Breed a specimen displaying ${traits} from the randomized cuttings supplied below.`,
    completionTemplate: (v) =>
      `${v.commonName} arrived in peak vigor—our winter infusions and pantry preserves are set.`,
  },
  {
    clientName: 'Chef Sofia Morales',
    clientRole: 'Test Kitchen Director',
    clientOrganization: 'Taller Botánico',
    categories: ['culinary'],
    briefTemplate: (v, traits) =>
      `Our tasting menu highlights heirloom Asteraceae flavors. Please breed ${v.commonName} exhibiting ${traits} for our seasonal culinary trials.`,
    completionTemplate: (v) =>
      `Pure culinary magic—${v.commonName} has the exact aroma and crisp texture our kitchen was chasing.`,
  },
  {
    clientName: 'Mateo Álvarez',
    clientRole: 'Artisan Conservator',
    clientOrganization: 'Museo de Flora Viva',
    categories: ['decoration'],
    briefTemplate: (v, traits) =>
      `We are curating a living architectural showcase featuring ${v.commonName}. Synthesize a specimen expressing ${traits} for our sunlit conservatory plinth.`,
    completionTemplate: (v) =>
      `Museum-grade form and radiance! ${v.commonName} will anchor the entire conservatory gallery.`,
  },
  {
    clientName: 'Nadia Benali',
    clientRole: 'Master Weaver & Colorist',
    clientOrganization: 'Atlas Natural Dye Studio',
    categories: ['textiles'],
    briefTemplate: (v, traits) =>
      `Our seasonal tapestry commission calls for ${v.commonName} pigment and fiber stock. Produce a cultivar showing ${traits}.`,
    completionTemplate: (v) =>
      `Every skein took the botanical bath with extraordinary clarity—thank you for delivering true ${v.commonName} stock!`,
  },
  {
    clientName: 'Callum MacLeod',
    clientRole: 'Upland Grazier',
    clientOrganization: 'Cairnview Mixed Pasture Syndicate',
    categories: ['grazing', 'soil-improvement'],
    briefTemplate: (v, traits) =>
      `Our upland rotation needs resilient ${v.commonName} parent stock. Breed a specimen expressing ${traits} for next season’s seed-increase plots.`,
    completionTemplate: (v) =>
      `Sturdy, palatable, and vigorous—${v.commonName} is going straight into our upland seed increase!`,
  },
  {
    clientName: 'Prof. Mei-Ling Zhou',
    clientRole: 'Soil Microbiologist',
    clientOrganization: 'Terranova Reclamation Station',
    categories: ['soil-improvement', 'grazing'],
    briefTemplate: (v, traits) =>
      `Field trials on degraded loam require ${v.commonName} carrying visible markers ${traits}. Stabilize the combination from the starting stock provided.`,
    completionTemplate: (v) =>
      `Field plots are ready for immediate propagation—${v.commonName} matched every agronomic marker.`,
  },
  {
    clientName: 'Jules Beaumont',
    clientRole: 'Seed Exchange Broker',
    clientOrganization: 'Continental Horticultural Bourse',
    categories: ['medicine', 'culinary', 'decoration', 'textiles', 'grazing', 'soil-improvement'],
    briefTemplate: (v, traits) =>
      `An international consortium requested verified ${v.commonName} voucher stock exhibiting ${traits}. Complete the cross and deliver a qualifying specimen.`,
    completionTemplate: (v) =>
      `Voucher for ${v.commonName} verified and stamped for the Bourse—your breeding lab’s reputation keeps climbing!`,
  },
];

const BONUS_VARIETIES: readonly VarietyProfile[] = VARIETY_CATALOG.filter(
  (v) => !v.isCampaignVariety
);

function formatTargetTraitSummary(targetTraits: TargetTraits): string {
  const parts: string[] = [];
  for (const key of TRAIT_KEYS) {
    const val = targetTraits[key];
    if (val !== undefined) {
      parts.push(getPhenotypeLabel(key, val));
    }
  }
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

/**
 * Generates a deterministic procedural Endless Mode contract (3 to 5 target traits).
 *
 * The first 4 endless indices (`index = 1..4`) prioritize the 4 bonus non-campaign
 * varieties so players can unlock every cultivar in the 14-entry Herbarium Codex.
 */
export function generateEndlessContract(index: number, seed: number): ContractDefinition {
  const endlessIndex = Math.max(1, Math.floor(index));
  const contractSeed = mixSeed(seed >>> 0, `endless-contract-${endlessIndex}`);
  const rng = new SeededRandom(contractSeed);

  // Pick variety: first 4 endless contracts surface the 4 heritage non-campaign varieties
  const variety: VarietyProfile =
    endlessIndex <= BONUS_VARIETIES.length
      ? BONUS_VARIETIES[endlessIndex - 1]
      : VARIETY_CATALOG[rng.int(0, VARIETY_CATALOG.length - 1)];

  // Choose target trait count between 3 and 5 (ramping gently with endlessIndex)
  const signatureKeys = TRAIT_KEYS.filter((k) => variety.signatureTraits[k] !== undefined);
  const desiredCount = Math.max(
    signatureKeys.length,
    Math.min(5, 3 + ((endlessIndex - 1) % 3))
  );

  // Start from the variety's signature traits so delivered specimens genuinely match the variety
  const targetTraits: TargetTraits = { ...variety.signatureTraits };

  // Add additional traits up to desiredCount if needed
  const remainingKeys = TRAIT_KEYS.filter((k) => targetTraits[k] === undefined);
  // Fisher-Yates shuffle remainingKeys deterministically
  for (let i = remainingKeys.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const tmp = remainingKeys[i];
    remainingKeys[i] = remainingKeys[j];
    remainingKeys[j] = tmp;
  }

  let currentCount = signatureKeys.length;
  for (const key of remainingKeys) {
    if (currentCount >= desiredCount) break;
    // Prefer archetype value 70% of the time, or flip for procedural variety on repeats
    const useArchetype = endlessIndex <= BONUS_VARIETIES.length || rng.chance(0.7);
    const locus = getLocusDefinition(key);
    const archetypeVal = variety.archetypePhenotype[key];
    const value = useArchetype
      ? archetypeVal
      : archetypeVal === locus.dominantPhenotype
        ? locus.recessivePhenotype
        : locus.dominantPhenotype;
    (targetTraits as Record<TraitKey, WunderdaisyPhenotype[TraitKey]>)[key] = value;
    currentCount += 1;
  }

  // Ensure at least one recessive target trait is present so every endless contract
  // tests real Mendelian breeding (never a trivial all-dominant target)
  const hasRecessive = TRAIT_KEYS.some((key) => {
    const val = targetTraits[key];
    return val !== undefined && !isDominantPhenotypeValue(key, val);
  });
  if (!hasRecessive) {
    const pickKey = TRAIT_KEYS.find((k) => targetTraits[k] !== undefined) ?? 'flowerColor';
    const locus = getLocusDefinition(pickKey);
    (targetTraits as Record<TraitKey, WunderdaisyPhenotype[TraitKey]>)[pickKey] =
      locus.recessivePhenotype;
  }

  // Pick a matching client persona
  const eligibleClients = ENDLESS_CLIENT_POOL.filter((c) =>
    c.categories.includes(variety.useCategory)
  );
  const clientPool = eligibleClients.length > 0 ? eligibleClients : ENDLESS_CLIENT_POOL;
  const client = clientPool[rng.int(0, clientPool.length - 1)];

  const traitCount = TRAIT_KEYS.filter((k) => targetTraits[k] !== undefined).length;
  const tier: ContractTier = traitCount >= 5 ? 4 : traitCount === 4 ? 3 : 2;
  const traitSummary = formatTargetTraitSummary(targetTraits);

  return {
    id: `endless-${String(endlessIndex).padStart(3, '0')}`,
    contractNumber: CAMPAIGN_CONTRACTS.length + endlessIndex,
    isEndless: true,
    tier,
    tierLabel: `${CONTRACT_TIER_LABELS[tier]} (Endless #${endlessIndex})`,
    title: `${USE_CATEGORY_LABELS[variety.useCategory]}: ${variety.commonName}`,
    clientName: client.clientName,
    clientRole: client.clientRole,
    clientOrganization: client.clientOrganization,
    varietyId: variety.id,
    useCategory: variety.useCategory,
    targetTraits,
    brief: client.briefTemplate(variety, traitSummary),
    correlationNote: variety.correlationExplanation,
    completionMessage: client.completionTemplate(variety),
    pedagogicalFocus: `${traitCount}-trait endless commission (${variety.botanicalCode})`,
  };
}

/**
 * Canonical Wunderdaisy (W. mirabellia) Cultivar & Variety Catalog.
 *
 * Defines 14 distinct cultivars spanning Medicine, Culinary, Decoration,
 * Textiles, Grazing, and Soil Improvement. Each entry explicitly documents
 * how visible Mendelian traits correlate with desirable biochemical or
 * agronomic properties without necessarily being their direct physical cause.
 */

import type { WunderdaisyPhenotype } from '../plant/phenotype.ts';
import { matchesTargetTraits } from '../genetics/mendel.ts';
import type { TargetTraits } from '../genetics/types.ts';

export type VarietyUseCategory =
  | 'medicine'
  | 'culinary'
  | 'decoration'
  | 'textiles'
  | 'grazing'
  | 'soil-improvement';

export const USE_CATEGORY_LABELS: Readonly<Record<VarietyUseCategory, string>> = {
  medicine: 'Medicine',
  culinary: 'Culinary',
  decoration: 'Decoration',
  textiles: 'Textiles & Dyes',
  grazing: 'Grazing & Forage',
  'soil-improvement': 'Soil Improvement',
};

export interface VarietyProfile {
  id: string;
  botanicalCode: string;
  cultivarName: string;
  commonName: string;
  useCategory: VarietyUseCategory;
  useCategoryLabel: string;
  /** Visible Mendelian traits that define this cultivar's breeding target. */
  signatureTraits: TargetTraits;
  /** Complete 5-trait archetype phenotype used when inspecting the cultivar in 3D. */
  archetypePhenotype: WunderdaisyPhenotype;
  summary: string;
  practicalApplications: readonly string[];
  /**
   * Scientific note distinguishing genetic/biochemical correlation from
   * direct morphological causation.
   */
  correlationExplanation: string;
  /** True for the 10 cultivars featured directly in the main campaign. */
  isCampaignVariety: boolean;
}

export const VARIETY_CATALOG: readonly VarietyProfile[] = [
  // 1. Campaign Contract 1 — Medicine (1 trait: cc)
  {
    id: 'saffron-balm',
    botanicalCode: 'WM-01',
    cultivarName: "W. mirabellia 'Aurelia'",
    commonName: 'Saffron Balm Wunderdaisy',
    useCategory: 'medicine',
    useCategoryLabel: USE_CATEGORY_LABELS.medicine,
    signatureTraits: {
      flowerColor: 'golden-yellow',
    },
    archetypePhenotype: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'broad-rounded',
      leafShape: 'broad-ovate',
      plantForm: 'tall-upright',
    },
    summary:
      'Highland apothecary cultivar prized for soothing anti-inflammatory salves and mild fever infusions steeped from its dried central disks.',
    practicalApplications: [
      'Topical botanical poultices for minor abrasions and windburn',
      'Standardized soothing herbal tinctures for rural clinics',
      'Gentle aromatic steam inhalants during winter colds',
    ],
    correlationExplanation:
      'Golden-yellow ligules do not themselves heal skin. Instead, homozygous recessive loss of anthocyanin synthesis at locus C redirects shared phenylpropanoid precursor flux into luteolin and soothing sesquiterpene lactones—making yellow petals a reliable visual marker for high-salve chemistry.',
    isCampaignVariety: true,
  },

  // 2. Campaign Contract 2 — Culinary (2 traits: ss + F_)
  {
    id: 'spire-capers',
    botanicalCode: 'WM-02',
    cultivarName: "W. mirabellia 'Caperina'",
    commonName: 'Spire Caper Wunderdaisy',
    useCategory: 'culinary',
    useCategoryLabel: USE_CATEGORY_LABELS.culinary,
    signatureTraits: {
      flowerHeadSize: 'small',
      plantForm: 'tall-upright',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'broad-rounded',
      leafShape: 'broad-ovate',
      plantForm: 'tall-upright',
    },
    summary:
      'Delicate culinary bud cultivar harvested just before capitulum opening, brined into crisp peppery flower-capers with zero stem grit.',
    practicalApplications: [
      'Vinegar-brined unopened capitulum buds served with roasted fish',
      'Quick-pickled garnish buds for seasonal bistro menus',
      'High-canopy clean harvesting above soil splash',
    ],
    correlationExplanation:
      'While tall upright stems genuinely keep buds clean for harvest, small flower heads correlate with—rather than cause—the prized mustard-pepper bite: the recessive `s` allele sits tightly linked to a terpene-esterase cluster that concentrates aromatic oils in compact receptacles.',
    isCampaignVariety: true,
  },

  // 3. Campaign Contract 3 — Textiles & Dyes (2 traits: cc + rr)
  {
    id: 'spindle-ochre',
    botanicalCode: 'WM-03',
    cultivarName: "W. mirabellia 'Fusa'",
    commonName: 'Spindle Ochre Wunderdaisy',
    useCategory: 'textiles',
    useCategoryLabel: USE_CATEGORY_LABELS.textiles,
    signatureTraits: {
      flowerColor: 'golden-yellow',
      rayFloretShape: 'narrow-elongated',
    },
    archetypePhenotype: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'broad-ovate',
      plantForm: 'tall-upright',
    },
    summary:
      'Artisanal vat-dyeing cultivar yielding washfast burnished-gold and deep ochre pigments on unbleached wool and raw silk.',
    practicalApplications: [
      'Lightfast alum-mordanted golden dye baths for worsted wool',
      'Over-dyeing woad blue yarn to achieve heritage forest greens',
      'Natural ink pigment extraction for archival bookbinding',
    ],
    correlationExplanation:
      'Narrow elongated ray florets do not physically hold more dye by shape; rather, the recessive `r` morphological locus co-segregates with elevated flavonol-glycoside stabilization enzymes. Combined with carotenoid-rich `cc` blooms, dyers use narrow golden rays to spot batches that resist UV fading.',
    isCampaignVariety: true,
  },

  // 4. Campaign Contract 4 — Grazing & Forage (3 traits: L_ + ff + ss)
  {
    id: 'cushion-cloverdaisy',
    botanicalCode: 'WM-04',
    cultivarName: "W. mirabellia 'Pabulum'",
    commonName: 'Cushion Cloverdaisy',
    useCategory: 'grazing',
    useCategoryLabel: USE_CATEGORY_LABELS.grazing,
    signatureTraits: {
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
      flowerHeadSize: 'small',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'broad-rounded',
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
    },
    summary:
      'Trample-tolerant, nutrient-dense upland pasture cultivar prized by shepherds for sweet foliage and low bloat risk in grazing flocks.',
    practicalApplications: [
      'Rotational sheep and goat meadow overseeding on rocky hillsides',
      'High-digestibility summer forage supplement during clover gaps',
      'Self-regenerating low sward that rebounds cleanly after close grazing',
    ],
    correlationExplanation:
      'Compact bushy growth resists hoof damage mechanically, but small flower heads (`ss`) and broad ovate leaves (`L_`) merely correlate with palatability: together they flag a regulatory pathway that suppresses bitter leaf sesquiterpenes, making the foliage unexpectedly sweet to livestock.',
    isCampaignVariety: true,
  },

  // 5. Campaign Contract 5 — Decoration (3 traits: C_ + S_ + rr)
  {
    id: 'starburst-violet',
    botanicalCode: 'WM-05',
    cultivarName: "W. mirabellia 'Stellata'",
    commonName: 'Starburst Violet Wunderdaisy',
    useCategory: 'decoration',
    useCategoryLabel: USE_CATEGORY_LABELS.decoration,
    signatureTraits: {
      flowerColor: 'purple',
      flowerHeadSize: 'large',
      rayFloretShape: 'narrow-elongated',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'large',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'broad-ovate',
      plantForm: 'tall-upright',
    },
    summary:
      'High-drama cut-flower cultivar celebrated by florists for radiating imperial-violet starburst capitula and remarkable 18-day vase longevity.',
    practicalApplications: [
      'Architectural centerpiece bouquets for botanical exhibitions',
      'Long-shipping cut-stem trade requiring zero chemical preservatives',
      'Pressed-flower herbarium artistry with non-browning pigments',
    ],
    correlationExplanation:
      'While large purple starburst blooms create obvious visual appeal, their celebrated 18-day vase life is not caused by ray shape or color: the `rr` narrow-ligule allele is pleiotropically linked to slower ethylene senescence in receptacle vascular bundles.',
    isCampaignVariety: true,
  },

  // 6. Campaign Contract 6 — Soil Improvement (3 traits: ll + ff + C_)
  {
    id: 'ironroot-mat',
    botanicalCode: 'WM-06',
    cultivarName: "W. mirabellia 'Rhizoma'",
    commonName: 'Ironroot Mat Wunderdaisy',
    useCategory: 'soil-improvement',
    useCategoryLabel: USE_CATEGORY_LABELS['soil-improvement'],
    signatureTraits: {
      leafShape: 'narrow-lance',
      plantForm: 'compact-bushy',
      flowerColor: 'purple',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'broad-rounded',
      leafShape: 'narrow-lance',
      plantForm: 'compact-bushy',
    },
    summary:
      'Erosion-arresting conservation cultivar forming dense living mulch over exhausted quarry slopes while boosting mycorrhizal soil recovery.',
    practicalApplications: [
      'Slope stabilization on compacted mine tailings and road embankments',
      'Fungal-network restoration prior to orchard replanting',
      'Chelating excess heavy metals into harvestable root biomass',
    ],
    correlationExplanation:
      'Purple flower color has zero direct effect on dirt, yet purple-flowered (`C_`) narrow-leaved (`ll`) mats reliably out-remediate yellow cousins: the anthocyanin regulator shares promoter activity with root exudates that recruit arbuscular mycorrhizal fungi.',
    isCampaignVariety: true,
  },

  // 7. Campaign Contract 7 — Medicine (4 traits: C_ + ss + R_ + ll)
  {
    id: 'vesper-tonic',
    botanicalCode: 'WM-07',
    cultivarName: "W. mirabellia 'Vespera'",
    commonName: 'Vesper Tonic Wunderdaisy',
    useCategory: 'medicine',
    useCategoryLabel: USE_CATEGORY_LABELS.medicine,
    signatureTraits: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'broad-rounded',
      leafShape: 'narrow-lance',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'broad-rounded',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    summary:
      'Monastic sleep-aid and nerve-calmative cultivar whose evening-harvested leaves and tiny violet blossoms yield gentle apigenin-rich infusions.',
    practicalApplications: [
      'Evening tisanes formulated for restorative sleep without grogginess',
      'Standardized glycerite drops for monastic and community apothecaries',
      'Calming bitter digestive tonics blended with lemon balm',
    ],
    correlationExplanation:
      'Rounded purple mini-blooms do not induce sleep on sight. In `W. mirabellia`, narrow lance leaves (`ll`) and small capitula (`ss`) co-occur with elevated nocturnal apigenin accumulation, while dominant `C_` and `R_` markers confirm absence of a linked stimulant alkaloid present in narrow-rayed lines.',
    isCampaignVariety: true,
  },

  // 8. Campaign Contract 8 — Culinary (4 traits: cc + S_ + rr + ff)
  {
    id: 'sunburst-custard',
    botanicalCode: 'WM-08',
    cultivarName: "W. mirabellia 'Solis'",
    commonName: 'Sunburst Custard Wunderdaisy',
    useCategory: 'culinary',
    useCategoryLabel: USE_CATEGORY_LABELS.culinary,
    signatureTraits: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'narrow-elongated',
      plantForm: 'compact-bushy',
    },
    archetypePhenotype: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
    },
    summary:
      'Pastry chef’s prized saffron-honey cultivar producing abundant golden thread-petals with a warm vanilla-apricot aroma ideal for custards and syrups.',
    practicalApplications: [
      'Infusing pastry creams, brioche glazes, and poached-pear syrups',
      'Edible golden confetti strands replacing costly crocus saffron in broths',
      'Container-grown rooftop kitchen-garden production',
    ],
    correlationExplanation:
      'Thread-like yellow rays resemble saffron visually, yet the sought-after vanilla-apricot fragrance comes from an unrelated carotenoid-cleavage dioxygenase tightly linked to the `ff` compact-bushy and `cc` golden loci—showing how culinary chemists use visible breeding markers to track invisible aroma genes.',
    isCampaignVariety: true,
  },

  // 9. Campaign Contract 9 — Textiles & Dyes (4 traits: C_ + rr + ll + F_)
  {
    id: 'indigo-flaxstem',
    botanicalCode: 'WM-09',
    cultivarName: "W. mirabellia 'Textilis'",
    commonName: 'Indigo Flaxstem Wunderdaisy',
    useCategory: 'textiles',
    useCategoryLabel: USE_CATEGORY_LABELS.textiles,
    signatureTraits: {
      flowerColor: 'purple',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    summary:
      'Dual-purpose guild fiber and dye cultivar harvested for long, silky retted bast fibers alongside deep plum-indigo floral vat extracts.',
    practicalApplications: [
      'Spinning lustrous botanical linen-blend yarn from tall retted stalks',
      'Deep plum-violet dye extraction from harvested ray florets',
      'Fine handmade rag paper from unbleached stem cortex',
    ],
    correlationExplanation:
      'Tall upright stalks (`F_`) physically lengthen the harvestable bast fiber, whereas narrow lance leaves (`ll`) and narrow rays (`rr`) correlate with reduced lignin cross-linking in the stem wall—allowing fibers to ret smoothly without snapping, even though leaf and petal shape do not spin yarn themselves.',
    isCampaignVariety: true,
  },

  // 10. Campaign Contract 10 — Master Cultivar / Decoration (5 traits: cc + S_ + R_ + ll + F_)
  {
    id: 'sovereign-crown',
    botanicalCode: 'WM-10',
    cultivarName: "W. mirabellia 'Imperialis'",
    commonName: 'Sovereign Crown Wunderdaisy',
    useCategory: 'decoration',
    useCategoryLabel: USE_CATEGORY_LABELS.decoration,
    signatureTraits: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'broad-rounded',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    archetypePhenotype: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'broad-rounded',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    summary:
      'The flagship five-trait conservatory cultivar: towering golden medallions hovering above graceful lance-shaped foliage, renowned for cold-glasshouse resilience and radiant display.',
    practicalApplications: [
      'Signature architectural specimen for royal glasshouses and civic plazas',
      'Foundation seed stock for international botanical exchanges',
      'Pollinator-beacon border plantings supporting late-season solitary bees',
    ],
    correlationExplanation:
      'Beyond its regal proportion of broad golden heads over slender lance leaves, this exact 5-locus signature correlates with high nectar sugar stability and chill tolerance during autumn transport—traits governed by linked physiological genes rather than petal geometry itself.',
    isCampaignVariety: true,
  },

  // 11. Endless Heritage Variety — Soil Improvement (4 traits: cc + ss + ll + F_)
  {
    id: 'chalksteppe-binder',
    botanicalCode: 'WM-11',
    cultivarName: "W. mirabellia 'Calcarea'",
    commonName: 'Chalksteppe Binder Wunderdaisy',
    useCategory: 'soil-improvement',
    useCategoryLabel: USE_CATEGORY_LABELS['soil-improvement'],
    signatureTraits: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'small',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    archetypePhenotype: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'small',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'narrow-lance',
      plantForm: 'tall-upright',
    },
    summary:
      'Deep-taproot dryland reclamation cultivar capable of fracturing sun-baked calcareous hardpan and pulling trace phosphorus upward for cover rotations.',
    practicalApplications: [
      'Biological subsoiling of compacted chalk and clay agricultural fields',
      'Green-manure nitrogen-scavenging strips between cereal harvests',
      'Windbreak nurse strips protecting young drought-sensitive saplings',
    ],
    correlationExplanation:
      'Small golden heads do not drill through clay; however, the `cc ss ll` combination reliably marks high organic-acid root exudation that dissolves bound soil phosphates in alkaline steppes.',
    isCampaignVariety: false,
  },

  // 12. Endless Heritage Variety — Grazing & Forage (4 traits: cc + S_ + L_ + F_)
  {
    id: 'sweetleaf-haycrown',
    botanicalCode: 'WM-12',
    cultivarName: "W. mirabellia 'Faenum'",
    commonName: 'Sweetleaf Haycrown Wunderdaisy',
    useCategory: 'grazing',
    useCategoryLabel: USE_CATEGORY_LABELS.grazing,
    signatureTraits: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      leafShape: 'broad-ovate',
      plantForm: 'tall-upright',
    },
    archetypePhenotype: {
      flowerColor: 'golden-yellow',
      flowerHeadSize: 'large',
      rayFloretShape: 'broad-rounded',
      leafShape: 'broad-ovate',
      plantForm: 'tall-upright',
    },
    summary:
      'High-biomass scythe-cut hay cultivar delivering fragrant golden winter silage rich in beta-carotene and digestible leaf protein for dairy herds.',
    practicalApplications: [
      'Mechanized or hand-scythed winter hay curing with minimal leaf shatter',
      'Beta-carotene-enriched forage improving winter butter coloration',
      'High-tonnage mixed meadow strips alongside timothy grass',
    ],
    correlationExplanation:
      'Broad leaves and upright stems assist mowing yield directly, while golden flowers (`cc`) and large heads (`S_`) correlate with low stem silica and elevated leaf carotenoid storage—markers agronomists screen visually before laboratory feed assays.',
    isCampaignVariety: false,
  },

  // 13. Endless Heritage Variety — Medicine (5 traits: C_ + S_ + R_ + L_ + ff)
  {
    id: 'midnight-velvet',
    botanicalCode: 'WM-13',
    cultivarName: "W. mirabellia 'Nocturna'",
    commonName: 'Midnight Velvet Wunderdaisy',
    useCategory: 'medicine',
    useCategoryLabel: USE_CATEGORY_LABELS.medicine,
    signatureTraits: {
      flowerColor: 'purple',
      flowerHeadSize: 'large',
      rayFloretShape: 'broad-rounded',
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'large',
      rayFloretShape: 'broad-rounded',
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
    },
    summary:
      'Low-growing cold-frame medicinal cultivar producing thick anthocyanin-dense bracts and resinous central disks valued for winter respiratory syrups.',
    practicalApplications: [
      'Concentrated expectorant lozenges and winter respiratory oxymels',
      'Antioxidant-rich anthocyanin extracts for clinical research trials',
      'Compact greenhouse bench cultivation under low winter light',
    ],
    correlationExplanation:
      'Compact bushy form (`ff`) merely makes greenhouse benching practical; the respiratory-resin potency correlates with carrying all four dominant aerial markers (`C_ S_ R_ L_`) alongside `ff`, which preserves an ancestral glandular-trichome cluster on the involucral bracts.',
    isCampaignVariety: false,
  },

  // 14. Endless Heritage Variety — Culinary (5 traits: C_ + ss + rr + L_ + ff)
  {
    id: 'bitterpetal-saladette',
    botanicalCode: 'WM-14',
    cultivarName: "W. mirabellia 'Chicoria'",
    commonName: 'Bitterpetal Saladette Wunderdaisy',
    useCategory: 'culinary',
    useCategoryLabel: USE_CATEGORY_LABELS.culinary,
    signatureTraits: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
    },
    archetypePhenotype: {
      flowerColor: 'purple',
      flowerHeadSize: 'small',
      rayFloretShape: 'narrow-elongated',
      leafShape: 'broad-ovate',
      plantForm: 'compact-bushy',
    },
    summary:
      'Gourmet kitchen-garden rosette cultivar grown for tender chicory-like basal leaves and crisp violet micro-florets tossed raw into autumn salads.',
    practicalApplications: [
      'Cut-and-come-again baby salad leaves with clean radicchio-like snap',
      'Fresh violet floret garnishes for goat-cheese tarts and citrus salads',
      'Fast-maturing market-garden succession plantings',
    ],
    correlationExplanation:
      'Narrow violet rays (`C_ rr`) do not flavor the basal leaves; instead, they serve as an unmistakable flowering-stage marker confirming the plant carries the mild chicoric-acid gene cluster without the harsh tannins found in tall wild-type ecotypes.',
    isCampaignVariety: false,
  },
] as const;

export const VARIETY_BY_ID: ReadonlyMap<string, VarietyProfile> = new Map(
  VARIETY_CATALOG.map((variety) => [variety.id, variety])
);

export function getVarietyById(id: string): VarietyProfile | undefined {
  return VARIETY_BY_ID.get(id);
}

export function getVarietiesByCategory(category: VarietyUseCategory): VarietyProfile[] {
  return VARIETY_CATALOG.filter((variety) => variety.useCategory === category);
}

export function findMatchingVarieties(phenotype: WunderdaisyPhenotype): VarietyProfile[] {
  return VARIETY_CATALOG.filter((variety) =>
    matchesTargetTraits(phenotype, variety.signatureTraits)
  );
}

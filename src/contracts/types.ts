/**
 * Contract definitions and solvability verification types for Wunderdaisy.
 */

import type { TraitKey } from '../plant/phenotype.ts';
import type { TargetTraits } from '../genetics/types.ts';
import type { VarietyUseCategory } from '../varieties/catalog.ts';

export type ContractTier = 1 | 2 | 3 | 4;

export const CONTRACT_TIER_LABELS: Readonly<Record<ContractTier, string>> = {
  1: 'Tier 1 — Novice Breeder',
  2: 'Tier 2 — Guild Botanist',
  3: 'Tier 3 — Senior Agronomist',
  4: 'Tier 4 — Master Cultivar Synthesis',
};

export interface ContractDefinition {
  id: string;
  contractNumber: number;
  isEndless: boolean;
  tier: ContractTier;
  tierLabel: string;
  title: string;
  clientName: string;
  clientRole: string;
  clientOrganization: string;
  varietyId: string;
  useCategory: VarietyUseCategory;
  targetTraits: TargetTraits;
  brief: string;
  correlationNote: string;
  completionMessage: string;
  pedagogicalFocus: string;
  /** Optional lab note when sought traits were recalculated from the permanent campaign stock. */
  adaptedTargetNote?: string;
}

export interface MissingAlleleIssue {
  traitKey: TraitKey;
  requiredAllele: string;
  requiredPhenotype: string;
}

export interface ContractSolvabilityReport {
  valid: boolean;
  parentAMatchesTarget: boolean;
  parentBMatchesTarget: boolean;
  missingAlleles: readonly MissingAlleleIssue[];
  reasons: readonly string[];
}

export interface ContractPoolSolvabilityReport {
  valid: boolean;
  matchingSpecimenIds: readonly string[];
  missingAlleles: readonly MissingAlleleIssue[];
  reasons: readonly string[];
}

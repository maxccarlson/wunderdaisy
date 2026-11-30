import { useState, type Dispatch } from 'react';
import { InheritanceGuideModal } from '../genetics/InheritanceGuideModal';
import { PunnettDrawer } from '../genetics/PunnettDrawer';
import type { GameAction, GameState } from '../../state/gameState';
import { CloneTrayPanel } from './CloneTrayPanel';
import { ContractBriefBar } from './ContractBriefBar';
import { ContractCompleteModal } from './ContractCompleteModal';
import { PollinationDeck } from './PollinationDeck';
import { SpecimenSlotCard } from './SpecimenSlotCard';

export interface BreedingWorkbenchViewProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  totalCampaignContracts: number;
}

export function BreedingWorkbenchView({
  state,
  dispatch,
  totalCampaignContracts,
}: BreedingWorkbenchViewProps) {
  const { activeContract, slotA, slotB, offspring, cloneTray, pollinationCount } = state;
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <main className="workbench-layout" aria-label="3D Mendelian Breeding Workbench">
      <ContractBriefBar
        contract={activeContract}
        totalCampaignContracts={totalCampaignContracts}
        campaignCompleted={state.campaignCompleted}
        isEndlessMode={state.isEndlessMode}
        slotA={slotA}
        slotB={slotB}
        offspring={offspring}
        cloneTray={cloneTray}
        pollinationCount={pollinationCount}
        onToggleEndless={(enabled) => dispatch({ type: 'TOGGLE_ENDLESS_MODE', enabled })}
      />

      {state.lastError ? (
        <div className="workbench-error-banner" role="alert">
          <span>
            <strong>LAB NOTICE:</strong> {state.lastError}
          </span>
          <button
            type="button"
            className="retro-btn"
            onClick={() => dispatch({ type: 'CLEAR_ERROR' })}
          >
            DISMISS
          </button>
        </div>
      ) : null}

      {/* Three-Column 3D Studio Breeding Stage */}
      <div className="breeding-stage-grid">
        <SpecimenSlotCard
          slotKey="slotA"
          slotTitle="PARENT SLOT A"
          specimen={slotA}
          targetTraits={activeContract.targetTraits}
          onClone={() => dispatch({ type: 'CLONE_SPECIMEN', source: 'slotA' })}
          onDeliver={() => dispatch({ type: 'COMPLETE_CONTRACT', source: 'slotA' })}
        />

        <PollinationDeck
          slotA={slotA}
          slotB={slotB}
          offspring={offspring}
          pollinationCount={pollinationCount}
          targetTraits={activeContract.targetTraits}
          onPollinate={(mode) => dispatch({ type: 'POLLINATE', mode })}
          onCloneOffspring={() => dispatch({ type: 'CLONE_SPECIMEN', source: 'offspring' })}
          onDeliverOffspring={() => dispatch({ type: 'COMPLETE_CONTRACT', source: 'offspring' })}
        />

        <SpecimenSlotCard
          slotKey="slotB"
          slotTitle="PARENT SLOT B"
          specimen={slotB}
          targetTraits={activeContract.targetTraits}
          onClone={() => dispatch({ type: 'CLONE_SPECIMEN', source: 'slotB' })}
          onDeliver={() => dispatch({ type: 'COMPLETE_CONTRACT', source: 'slotB' })}
        />
      </div>

      {/* Live Punnett Square & Odds Analyzer */}
      <PunnettDrawer
        slotA={slotA}
        slotB={slotB}
        targetTraits={activeContract.targetTraits}
        onOpenGuide={() => setGuideOpen(true)}
      />

      {/* Vegetative Clone Tray (Permanent Campaign Stock / Endless Wild Stock + Working Cuttings) */}
      <CloneTrayPanel
        clones={cloneTray}
        permanentStock={state.campaignPermanentStock}
        endlessContractStock={state.endlessContractStock}
        isEndlessMode={state.isEndlessMode}
        targetTraits={activeContract.targetTraits}
        activeSlotAId={slotA.id}
        activeSlotBId={slotB.id}
        onLoadToSlot={(cloneId, targetSlot) =>
          dispatch({ type: 'LOAD_CLONE_TO_SLOT', cloneId, targetSlot })
        }
        onDeliverClone={(cloneId) =>
          dispatch({ type: 'COMPLETE_CONTRACT', source: { cloneId } })
        }
        onDiscardClone={(cloneId) => dispatch({ type: 'DISCARD_CLONE', cloneId })}
      />

      {guideOpen ? <InheritanceGuideModal onClose={() => setGuideOpen(false)} /> : null}

      {state.pendingCompletion ? (
        <ContractCompleteModal
          record={state.pendingCompletion}
          contract={activeContract}
          campaignCompleted={state.campaignCompleted}
          onAdvance={() => dispatch({ type: 'ADVANCE_CONTRACT' })}
        />
      ) : null}
    </main>
  );
}

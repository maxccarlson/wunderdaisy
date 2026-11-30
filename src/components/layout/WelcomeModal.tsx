import { useEffect } from 'react';

export interface WelcomeModalProps {
  onClose: () => void;
}

export function WelcomeModal({ onClose }: WelcomeModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="retro-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bevel-panel retro-modal-window welcome-modal-window">
        <div className="panel-subbar modal-titlebar">
          <div className="modal-title-cluster">
            <span className="banner-led" aria-hidden="true" />
            <span id="welcome-modal-title">
              WELCOME TO WUNDERDAISY // LAB ORIENTATION BRIEFING
            </span>
          </div>
          <span className="panel-subbar-tag">W. MIRABELLIA</span>
        </div>

        <div className="modal-body welcome-body">
          {/* Goal */}
          <section className="welcome-goal-box">
            <div className="welcome-section-k">OUR MISSION</div>
            <p>
              You will join in conducting plant breeding operations at <strong>Wunderdaisy Genetics Lab</strong>.
              Clients of all backgrounds commission
              specialized cultivars of <em>Wunderdaisy (W. mirabellia)</em>—each identified by five
              independently inherited traits: <br /> <br /><strong>Flower Color (C)</strong>,{' '}
              <strong>Head Size (S)</strong>, <strong>Ray Shape (R)</strong>,{' '}
              <strong>Leaf Shape (L)</strong>, and <strong>Plant Form (F)</strong>. <br /> <br />
              Complete all <strong>10 Campaign Contracts</strong> to catalog every variety in your{' '}
              <strong>Herbarium Codex</strong>.
              You begin with two wild-type cuttings (<code>WD-PU-LG-BR-OV-TU</code>) hiding
              recessive alleles; every cultivar you deliver joins your{' '}
              <strong>Permanent Clone Tray</strong> alongside those wild stocks to power future
              contracts.
            </p>
          </section>

          {/* How to Play */}
          <section className="welcome-howto-box">
            <div className="welcome-section-k">HOW TO PLAY</div>
            <ol className="welcome-steps-list">
              <li>
                <strong>Inspect Sought Traits &amp; Genotypes:</strong> Check the active contract
                checklist and each parent&apos;s five allele pairs. Uppercase alleles (
                <code>C</code>) are dominant and lowercase (<code>c</code>) are recessive—so{' '}
                <code>Cc</code> looks Purple while carrying hidden Golden Yellow.
              </li>
              <li>
                <strong>Cross or Self-Pollinate:</strong> Use{' '}
                <strong>Cross-Pollinate (A &times; B)</strong> to combine alleles between parents,
                or <strong>Self-Pollinate (A &times; A / B &times; B)</strong> a heterozygous
                carrier (<code>Tt</code>) to reveal hidden recessive traits (<code>tt</code>). Open{' '}
                <strong>Punnett &amp; Odds</strong> anytime for exact ratios and strategy hints.
              </li>
              <li>
                <strong>Clone &amp; Swap Parents:</strong> Click <strong>+ CLONE</strong> on useful
                offspring (carriers or partial matches) to store temporary working cuttings in the{' '}
                <strong>Clone Tray</strong>, then load any cutting or permanent campaign cultivar
                into Parent Slot A or B to stack traits across generations.
              </li>
              <li>
                <strong>Deliver to Client:</strong> When any specimen matches every sought trait,
                click <strong>★ DELIVER</strong> to complete the contract, archive the voucher in
                your Herbarium Codex, and bank the cultivar permanently for upcoming contracts.
              </li>
            </ol>
          </section>

          {/* Terminal Modes */}
          <div className="welcome-modes-strip" aria-label="Available terminal workspaces">
            <div className="welcome-mode-pill">
              <strong>BREEDING LAB</strong>
              <span>10-Contract Campaign &amp; standalone Endless Freeplay</span>
            </div>
            <div className="welcome-mode-pill">
              <strong>TRAIT EXPLORER</strong>
              <span>Interactive 3D phenotype viewer for all 32 forms</span>
            </div>
            <div className="welcome-mode-pill">
              <strong>HERBARIUM CODEX</strong>
              <span>Permanent archive of delivered cultivar vouchers</span>
            </div>
          </div>
        </div>

        <div className="modal-footer welcome-footer">
          <span className="welcome-footer-hint">
            Re-open anytime via <strong>[ ? INTRO ]</strong> in the top terminal bar.
          </span>
          <button
            type="button"
            className="retro-btn modal-proceed-btn"
            onClick={onClose}
            autoFocus
          >
            [ ENTER BREEDING LAB &rarr; ]
          </button>
        </div>
      </div>
    </div>
  );
}

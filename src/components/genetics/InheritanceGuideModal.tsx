import { useEffect } from 'react';

export interface InheritanceGuideModalProps {
  onClose: () => void;
}

export function InheritanceGuideModal({ onClose }: InheritanceGuideModalProps) {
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
      aria-label="Mendelian Botany Manual"
    >
      <div className="bevel-panel retro-modal-window guide-modal-window">
        <div className="panel-subbar modal-titlebar">
          <div className="modal-title-cluster">
            <span className="banner-led" aria-hidden="true" />
            <span>MENDELIAN BOTANY MANUAL</span>
          </div>
          <span className="panel-subbar-tag">REV. 2000.1</span>
        </div>

        <div className="modal-body guide-body">
          <section>
            <h3>1. Genotype vs. Phenotype</h3>
            <p>
              Each trait is controlled by a pair of alleles. A capital letter (<code>C</code>) is
              dominant; a lowercase letter (<code>c</code>) is recessive. <code>CC</code> and{' '}
              <code>Cc</code> both <em>look</em> Purple; only <code>cc</code> shows Golden Yellow. The
              hidden allele pair is the <strong>genotype</strong>; the visible result is the{' '}
              <strong>phenotype</strong>. All five loci (C, S, R, L, F) assort independently.
            </p>
          </section>
          <section>
            <h3>2. Self, Cross &amp; Clone</h3>
            <ul>
              <li>
                <strong>Self-pollination</strong> (A × A): a plant fertilizes itself. A{' '}
                <code>Cc</code> parent yields 25% <code>CC</code>, 50% <code>Cc</code>, 25%{' '}
                <code>cc</code>.
              </li>
              <li>
                <strong>Cross-pollination</strong> (A × B): combines alleles from two parents.
              </li>
              <li>
                <strong>Vegetative cloning</strong>: an exact copy of genotype and appearance.
                Temporary working cuttings are cleared on delivery, while in Campaign mode your
                original wild stocks and delivered cultivars remain permanently banked in the Clone
                Tray.
              </li>
            </ul>
          </section>
          <section>
            <h3>3. Breeding Recessives from Carriers</h3>
            <p>
              Recessive targets can hide in heterozygous carriers. Cross to produce <code>Cc</code>{' '}
              offspring, clone the carrier, and self it: each seed has a 25% chance of{' '}
              <code>cc</code>. For several targets, multiply the per-locus odds (product rule), or
              stack traits step by step using clones as stepping stones.
            </p>
          </section>
          <section>
            <h3>4. Correlation vs. Causation</h3>
            <p>
              A purple or golden flower does not itself heal, flavor, or dye anything. Visible traits
              often <em>correlate</em> with useful chemistry because they share biosynthetic
              pathways or sit near related genes. They are reliable markers, not direct causes.
            </p>
          </section>
        </div>

        <div className="modal-footer">
          <button type="button" className="retro-btn modal-proceed-btn" onClick={onClose}>
            [ CLOSE MANUAL ]
          </button>
        </div>
      </div>
    </div>
  );
}

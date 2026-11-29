# Wunderdaisy — Full Project Implementation Plan

This document specifies the complete roadmap to evolve **Wunderdaisy** from its completed standalone 3D specimen viewer (`v0.1.0`) into the full Mendelian plant-breeding game described in `prompt.md` and project requirements, structured in **3 cohesive vertical slices** with **zero open questions**.

---

## 1. Locked Product & Architectural Decisions

1. **Strict Renderer / Genetics Separation (`src/plant/`)**
   - `src/plant/` remains a pure Three.js procedural botanical renderer driven solely by `WunderdaisyPhenotype` and deterministic `seed` (`buildWunderdaisy(phenotype, { seed })`).
   - Zero genetics, breeding, variety, or contract logic may be imported into `src/plant/`.
2. **Trait Explorer Always Accessible**
   - The current standalone specimen viewer is preserved intact as the **Trait Explorer** mode, accessible at any time from the top portal navigation bar without losing active contract or breeding workbench state.
   - Existing URL query parameters (`?color=...&size=...&ray=...&leaf=...&form=...&cam=...`) continue to initialize the Trait Explorer (and optionally switch directly into Trait Explorer when trait params are present in the URL).
3. **Starting Specimens & Mendelian Solvability Guarantee**
   - At the start of every contract, the player receives **two randomized specimens** (`Slot A` and `Slot B`).
   - **Negative Constraint:** Neither starting specimen may satisfy the complete set of sought-after traits for the active contract.
   - **Positive Solvability Invariant:** Contracts can seek **1 to 5 traits** (mixing dominant and recessive targets on 2–5 trait contracts; 1-trait contracts always target a recessive phenotype so neither parent displays it while at least one heterozygous `Aa` parent carries the allele). Across the combined allele pool of `Slot A` and `Slot B`, every required dominant allele (`T`) and recessive allele (`t`) is guaranteed to be present so the target phenotype is 100% reachable via cross-pollination, self-pollination, and intermediate cloning.
4. **Breeding Loop & Ephemeral Clone Tray**
   - During a contract, the player can:
     - **Clone** `Slot A`, `Slot B`, or the current `Offspring` into the **Clone Tray**.
     - **Replace** either `Slot A` or `Slot B` with any clone from the Clone Tray (clones act as reusable vegetative stock cuttings for the duration of the active contract).
     - **Self-Pollinate** (`A × A` or `B × B`) or **Cross-Pollinate** (`A × B`) repeatedly until obtaining an offspring they want to clone or deliver.
   - **Contract Completion Wipe:** Delivering any qualifying specimen (`Offspring`, `Slot A`, `Slot B`, or a `Clone`) that matches all required contract traits completes the contract and **deletes all collected clones in the Clone Tray** before starting the next contract.
5. **Always-Visible Genotypes & Live Punnett Square Analyzer**
   - Specimens always display both their expressed **Phenotype** and exact **Allele Genotype** (e.g., `Cc · SS · rr · Ll · Ff` with Homozygous/Heterozygous indicators).
   - An interactive **Punnett Square & Inheritance Analyzer** dynamically shows $2 \times 2$ gamete grids per trait, exact offspring genotype/phenotype ratios, multi-trait joint target probability (`P(Contract Match)`), and plain-English Mendelian inheritance explanations for `A × B`, `A × A`, and `B × B`.
6. **Permanent Herbarium Codex & Variety Profiles**
   - While working clones are wiped after every contract, completed contracts and bred varieties are permanently recorded in `localStorage` in a read-only **Herbarium Codex** (fulfilling the seed bank / collection archive role without carrying breeding shortcuts across contracts).
   - Each variety entry features interactive 3D inspection and a **Variety Profile** spanning medicine, culinary arts, decoration, textiles/dyes, grazing/forage, and soil improvement—explicitly illustrating how visible traits **correlate** with desirable agronomic/biochemical uses without necessarily causing them.
7. **Ramping Campaign + Endless Mode**
   - A curated **10-Contract Campaign** ramps smoothly from 1-trait recessive carrier discovery and 2-trait recombination up to 3–4 trait multi-generation synthesis and 5-trait master cultivars, unlocking **Endless Procedural Contracts** upon completion (with early toggle access if desired).
   - Every contract presents a client persona (herbalist, chef, shepherd, textile dyer, florist, soil conservationist, etc.), variety lore + trait–use correlation notes, and an explicit live target-trait checklist.
8. **Dotcom-Era Retro-Futurist Aesthetic**
   - All new screens, modals, tabs, tables, and Punnett grids extend the existing 1999–2001 scientific web-terminal aesthetic in `src/styles/retro-specimen.css` (beveled outset chrome panels, recessed 3D studio wells, dark phosphor LCD readouts, indicator LEDs, and `Verdana` / `Lucida Console` typography).

---

## 2. Slice Summary & Model + Thinking Effort Assignments

Candidate pool evaluated: **Gemini 4 Carbon**, **Gemini 4 Neon**, **Gemini 4 Argon**, **Gemini 4 Hydrogen**, **Claude Sonnet 5.5**, **Claude Opus 5.5**.

| Slice | Title | Primary Model + Thinking Effort | Runner-Up Alternative | Selection Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **Slice 1** | **Mendelian Genetics Engine, Variety Catalog, Solvable Contract Generator & Game State** | **Gemini 4 Neon — High** | Claude Opus 5.5 — Medium | Combines rigorous combinatorial/probability reasoning (5-locus Mendelian math, Punnett distributions, constrained starting-pair solvability invariants, property tests) with fast, clean TypeScript module & botanical lore authoring without overspending Carbon/Opus tokens on pure TS logic. |
| **Slice 2** | **Retro Portal Shell, Trait Explorer Preservation & 3D Breeding Workbench** | **Gemini 4 Carbon — High** | Claude Opus 5.5 — High | Highest architectural & integration complexity: multi-viewport Three.js WebGL lifecycle management (shared procedural texture caching without premature GPU disposal), preserving existing Trait Explorer behavior, and wiring the full interactive breeding/cloning/delivery loop inside dense responsive retro UI. |
| **Slice 3** | **Live Punnett Square Analyzer, Permanent Herbarium Codex & Final Polish** | **Claude Sonnet 5.5 — Medium** | Gemini 4 Hydrogen — High | Consumes the pure math/catalog APIs from Slice 1 and shell/CSS tokens from Slice 2 to build well-scoped, UI-rich educational and archival views ($2 \times 2$ Punnett grids, inheritance explainers, Codex 3D archive, end-to-end polish) with crisp front-end craftsmanship and high speed/cost efficiency. |

> **Notes on Remaining Candidate Models:**
> - **Gemini 4 Hydrogen (`Medium` / `High`):** Strong cost-effective substitute for **Slice 3** if keeping the entire build within the Gemini 4 family.
> - **Gemini 4 Argon (`Low` / `Medium`):** Best reserved for quick post-slice follow-ups (copy tweaks, CSS pixel adjustments, or adding extra endless client templates) rather than full multi-file vertical slices.
> - **Claude Opus 5.5 (`Medium` / `High`):** Capable alternative for **Slice 1** or **Slice 2** if cross-checking complex state/UI ergonomics, though Neon (`High`) + Carbon (`High`) + Sonnet 5.5 (`Medium`) hits the optimal reasoning-to-efficiency frontier.

---

## 3. Canonical 5-Locus Mendelian Specification

All five loci assort independently (unlinked autosomal complete dominance). Consistent with `DEFAULT_PHENOTYPE` in `src/plant/phenotype.ts`, the default studio specimen (`WD-PU-LG-BR-OV-TU`) represents the **wild-type dominant phenotype** across all five loci:

| Locus | `TraitKey` | Dominant Allele (`Dom`) | Dominant Phenotype (`TT`, `Tt`) | Recessive Allele (`Rec`) | Recessive Phenotype (`tt`) |
| :---: | :--- | :---: | :--- | :---: | :--- |
| **C** | `flowerColor` | `C` | `'purple'` (Purple) | `c` | `'golden-yellow'` (Golden Yellow) |
| **S** | `flowerHeadSize` | `S` | `'large'` (Large) | `s` | `'small'` (Small) |
| **R** | `rayFloretShape` | `R` | `'broad-rounded'` (Broad & Rounded) | `r` | `'narrow-elongated'` (Narrow & Elongated) |
| **L** | `leafShape` | `L` | `'broad-ovate'` (Broad & Ovate) | `l` | `'narrow-lance'` (Narrow & Lance-Shaped) |
| **F** | `plantForm` | `F` | `'tall-upright'` (Tall & Upright) | `f` | `'compact-bushy'` (Compact & Bushy) |

- **Canonical Allele Pair Ordering:** Always normalize heterozygous pairs as dominant-first (`['C', 'c']`, formatted `"Cc"`) so display, equality, and Punnett cells are deterministic.
- **Zygosity Classification:** Homozygous Dominant (`CC`), Heterozygous Carrier (`Cc`), Homozygous Recessive (`cc`).

---

## 4. Target Codebase Architecture

```text
src/
├── main.tsx
├── App.tsx                                 # Top-level Portal Shell + mode switcher + GameStateProvider
├── plant/                                  # [PURE 3D RENDERER — ZERO GAMEPLAY IMPORTS]
│   ├── index.ts
│   ├── phenotype.ts
│   ├── buildWunderdaisy.ts
│   ├── materials.ts
│   ├── textures.ts                         # Slice 2: memoized shared procedural CanvasTextures
│   ├── random.ts
│   └── geometry/...
├── viewer/                                 # [REUSABLE THREE.JS STUDIO VIEWPORT]
│   ├── BotanicalStudioScene.ts             # Slice 2: optional shadowMapSize & framing presets
│   └── SpecimenViewport.tsx
├── genetics/                               # [SLICE 1: MENDELIAN ENGINE & PUNNETT MATH]
│   ├── types.ts                            # Locus definitions, AllelePair, WunderdaisyGenotype, Specimen
│   ├── mendel.ts                           # resolvePhenotype, crossPollinate, selfPollinate, cloneSpecimen
│   ├── punnett.ts                          # 2x2 locus Punnett grids, joint target probabilities, strategic hints
│   └── __tests__/genetics.test.ts          # Native Node 24 unit & statistical tests
├── varieties/                              # [SLICE 1: CULTIVARS & TRAIT-USE CORRELATIONS]
│   └── catalog.ts                          # Named varieties, use categories, correlation vs. causation notes
├── contracts/                              # [SLICE 1: CAMPAIGN, ENDLESS GENERATOR & SOLVABILITY]
│   ├── types.ts
│   ├── campaign.ts                         # 10 progressive campaign contracts + endless generator
│   ├── generator.ts                        # Constrained solvable starting-pair generator & validator
│   └── __tests__/contracts.test.ts         # 1,000-seed solvability & negative-constraint property tests
├── state/                                  # [SLICE 1: GAME REDUCER & LOCALSTORAGE PERSISTENCE]
│   ├── gameState.ts                        # Actions, reducer, Clone Tray wipe on completion, Codex archiving
│   ├── storage.ts                          # Versioned localStorage load/save/reset helpers
│   └── __tests__/gameState.test.ts
├── components/
│   ├── layout/                             # [SLICE 2: PORTAL BANNER & MODE NAVIGATION]
│   │   └── PortalHeader.tsx
│   ├── explorer/                           # [SLICE 2: EXTRACTED TRAIT EXPLORER]
│   │   └── TraitExplorerView.tsx           # Preserves 100% of v0.1.0 viewer features
│   ├── workbench/                          # [SLICE 2: CORE BREEDING GAMEPLAY UI]
│   │   ├── BreedingWorkbenchView.tsx
│   │   ├── ContractBriefBar.tsx
│   │   ├── SpecimenSlotCard.tsx            # 3D viewport + genotype/phenotype HUD + clone/deliver actions
│   │   ├── PollinationDeck.tsx             # Self A, Cross A×B, Self B + Offspring 3D chamber
│   │   ├── CloneTrayPanel.tsx              # Ephemeral clones + Load→A / Load→B + count badge
│   │   └── ContractCompleteModal.tsx       # Fulfillment report + Variety unlock + Clone wipe notice
│   ├── genetics/                           # [SLICE 3: PUNNETT ANALYZER & INHERITANCE GUIDE]
│   │   ├── PunnettDrawer.tsx               # Live 2x2 grids for A×B / A×A / B×B + joint probability
│   │   └── InheritanceGuideModal.tsx       # Dotcom Mendelian reference sheet
│   └── codex/                              # [SLICE 3: PERMANENT HERBARIUM CODEX]
│       └── HerbariumCodexView.tsx          # Unlocked varieties, Variety Profiles, 3D cultivar viewer
└── styles/
    └── retro-specimen.css                  # Extended dotcom-era retro-futurist stylesheet
```

---

## 5. Detailed Slice Specifications

---

### Slice 1: Mendelian Genetics Engine, Variety Catalog, Solvable Contract Generator & Game State

- **Recommended Model & Thinking Effort:** **Gemini 4 Neon — High** *(Alternative: Claude Opus 5.5 — Medium)*
- **Objective:** Build and mathematically verify the complete pure-TypeScript simulation core—Mendelian inheritance, Punnett probability calculator, botanical Variety Profiles with trait–use correlations, ramping campaign + endless contract generator with guaranteed starting-pair solvability, and `localStorage`-backed game state reducer.

#### Files to Create / Modify
- `package.json` — Add `"test": "node --test \"src/**/__tests__/*.test.ts\""` script (leverages native Node 24 TypeScript + test runner with zero external package installs).
- `src/genetics/types.ts` — Define `LocusSymbol` (`'C' | 'S' | 'R' | 'L' | 'F'`), `AllelePair<D, R>`, `WunderdaisyGenotype`, `SpecimenOrigin` (`'wild-stock' | 'cross' | 'self' | 'clone'`), and `Specimen`:
  ```ts
  export interface Specimen {
    id: string;
    label: string;
    seed: number;
    genotype: WunderdaisyGenotype;
    phenotype: WunderdaisyPhenotype;
    generation: number;
    origin: SpecimenOrigin;
    parentIds: [string, string] | null;
  }
  ```
- `src/genetics/mendel.ts`:
  - `LOCUS_DEFINITIONS`: Metadata mapping each `TraitKey` to dominant/recessive symbols, alleles, labels, and phenotype values.
  - `resolvePhenotype(genotype: WunderdaisyGenotype): WunderdaisyPhenotype`: Pure genotype-to-phenotype mapping.
  - `formatGenotypeString(genotype)` (e.g., `"Cc Ss rr Ll Ff"`) and `getLocusZygosity(pair)`.
  - `sampleGamete(genotype, rng)` & `combineGametes(gA, gB)`: Independent 50/50 Mendelian segregation at each of the 5 loci using `SeededRandom` from `src/plant/random.ts`.
  - `crossPollinate(parentA, parentB, rng, nextId)` & `selfPollinate(parent, rng, nextId)`: Produce a new `Specimen` with `generation = Math.max(pA.generation, pB.generation) + 1` and a fresh deterministic visual `seed`.
  - `cloneSpecimen(source, nextCloneNumber)`: Produces a vegetative clone `Specimen` with **identical `genotype`, `phenotype`, and `seed`**, `origin: 'clone'`, and label `CLN-XX`.
- `src/genetics/punnett.ts`:
  - `computeLocusPunnett(pairA, pairB, traitKey)`: Returns gamete axes (`[gA0, gA1]`, `[gB0, gB1]`), the $2 \times 2$ cell matrix (normalized genotype + expressed phenotype), exact genotype distribution (`CC`, `Cc`, `cc` fractions out of 4), and phenotype probabilities.
  - `computeCrossAnalysis(parentA, parentB, targetTraits)`: Computes per-locus Punnett tables for all 5 traits, exact **joint probability** $\prod_{k \in \text{targets}} P(\text{offspring}_k = \text{target}_k)$ that a single pollination satisfies the contract, expected pollinations ($1 / P$ when $P > 0$), and actionable **Breeding Strategy Hints** (e.g., detecting when `A × B` has `0%` direct recessive match because one parent is `TT`, while highlighting that `A × B` yields `50% Tt` carriers that can be cloned and self-pollinated for `25% tt`).
- `src/varieties/catalog.ts`:
  - Define 12–16 rich *Wunderdaisy (`W. mirabellia`)* varieties spanning **Medicine**, **Culinary**, **Decoration**, **Textiles**, **Grazing**, and **Soil Improvement**.
  - Each `VarietyProfile` includes `id`, `cultivarName`, `commonName`, `useCategory`, `signatureTraits: Partial<WunderdaisyPhenotype>`, `archetypePhenotype: WunderdaisyPhenotype` (for 3D Codex rendering), `practicalApplications`, and `correlationExplanation` explicitly distinguishing correlative genetic linkage / shared secondary-metabolite pathways from direct morphological causation.
- `src/contracts/types.ts`, `src/contracts/campaign.ts`, & `src/contracts/generator.ts`:
  - **10-Contract Campaign (`CAMPAIGN_CONTRACTS`):**
    - *Contracts 1–2 (1–2 traits, Tier 1 — Novice Breeder):* Unlocking hidden recessives via self-pollination (`Cc → cc`) and simple 2-trait crosses.
    - *Contracts 3–6 (2–3 traits, Tier 2 — Guild Botanist):* Combining split dominant + recessive traits across two parents using intermediate F1 cloning + selfing/backcrossing.
    - *Contracts 7–9 (4 traits, Tier 3 — Senior Agronomist):* Multi-generation trait stacking across culinary, medicinal, textile, and soil-remediation clients.
    - *Contract 10 (5 traits, Tier 4 — Master Cultivar Synthesis):* Full 5-trait signature *Wunderdaisy* cultivar.
  - **Endless Contract Generator (`generateEndlessContract(index, seed)`):** Procedurally pairs client personas, variety profiles/uses, and 3–5 target traits for infinite replayability after Contract 10 (or via Endless toggle).
  - **Constrained Starting Specimen Generator (`generateStartingPair(contract, rng)`):**
    - Enforces `matchesTargetTraits(parentA.phenotype, contract.targetTraits) === false` AND `matchesTargetTraits(parentB.phenotype, contract.targetTraits) === false`.
    - Enforces **Allele Sufficiency**: For every `[traitKey, desiredValue]` in `contract.targetTraits`:
      - If `desiredValue` is dominant, at least one allele across `(parentA, parentB)` is the dominant allele `T` (while that parent fails at least one other target trait, hence 1-trait contracts always target a recessive value).
      - If `desiredValue` is recessive, at least one allele across `(parentA, parentB)` is the recessive allele `t`.
    - Assigns natural randomized genotypes (`TT`, `Tt`, `tt`) to non-target traits so every specimen looks distinct and organic.
    - Exports `verifyContractPairSolvable(contract, parentA, parentB)` validator used both at runtime and in automated tests.
- `src/state/gameState.ts` & `src/state/storage.ts`:
  - State slices:
    - `activeMode`: `'breeding' | 'explorer' | 'codex'`
    - `campaignIndex`, `isEndlessMode`, `endlessCompletedCount`
    - `activeContract`: `ContractDefinition`
    - `slotA: Specimen`, `slotB: Specimen`, `offspring: Specimen | null`
    - `cloneTray: Specimen[]` *(cleared to `[]` automatically on `COMPLETE_CONTRACT` / advancing)*
    - `pollinationCount: number` (for current contract telemetry)
    - `completedRecords: CompletedContractRecord[]` *(persisted permanently to `localStorage` for Herbarium Codex)*
    - `pendingCompletion: CompletedContractRecord | null` *(drives completion modal before advancing)*
  - Versioned `localStorage` persistence (`wunderdaisy.save.v1`) with graceful fallback if storage is unavailable or corrupted, plus `RESET_SAVE` action.

#### Slice 1 Acceptance Criteria & Verification
1. `node --test "src/**/__tests__/*.test.ts"` passes 100%:
   - Verifies `resolvePhenotype` for all $3^5 = 243$ genotypes.
   - Verifies Mendelian segregation ratios ($\chi^2$ / tolerance check on `Tt × Tt` → ~25% `TT`, 50% `Tt`, 25% `tt` and `Tt × tt` → ~50%/50%) and exact agreement with `punnett.ts` analytical probabilities.
   - Property-tests `generateStartingPair` across **1,000+ random seeds** across all 10 campaign contracts and 200 endless contracts: asserts **0% pre-solved starting parents** and **100% allele-pool solvability**.
   - Verifies `gameState` reducer: cloning `Slot A`/`Slot B`/`Offspring`, replacing `Slot A`/`Slot B` with a clone, rejecting non-matching contract deliveries, accepting matching deliveries, archiving to `completedRecords`, and **wiping `cloneTray` to `[]` upon contract completion**.
2. `npm run build` (`tsc --noEmit && vite build`) succeeds with zero errors, and `src/plant/` has zero diffs/imports from gameplay modules.

---

### Slice 2: Retro Portal Shell, Trait Explorer Preservation & 3D Breeding Workbench

- **Recommended Model & Thinking Effort:** **Gemini 4 Carbon — High** *(Alternative: Claude Opus 5.5 — High)*
- **Objective:** Transform the UI into a multi-mode dotcom-era botanical terminal, preserve the existing viewer as the always-accessible **Trait Explorer**, optimize Three.js texture reuse for concurrent viewports, and deliver the complete, playable **3D Breeding Workbench** loop.

#### Files to Create / Modify
- `src/plant/textures.ts` & `src/viewer/BotanicalStudioScene.ts` *(Pure rendering performance safeguards)*:
  - Memoize deterministic procedural `TextureTriplet` instances in `src/plant/textures.ts` by variant key (`ray:purple`, `ray:golden-yellow`, `leaf:broad-ovate`, `leaf:narrow-lance`, `stem`, `bract:purple`, `bract:golden-yellow`) so rebuilding plants during rapid pollination reuses GPU-resident textures in ~2 ms and disposing one `BuiltWunderdaisy` never disposes a shared texture still bound in another viewport.
  - Extend `BotanicalStudioScene` & `SpecimenViewport` with optional `shadowMapSize?: 1024 | 2048` (default `2048` for single-specimen Explorer/Codex; `1024` for the 3 concurrent Breeding Workbench viewports) and clean `ResizeObserver` handling.
- `src/components/layout/PortalHeader.tsx`:
  - Upgrades `.retro-banner` with top-level mode tabs styled as tactile beveled terminal selectors:
    1. **`[ BREEDING LAB ]`** (shows active contract badge, e.g., `CONTRACT 01/10`)
    2. **`[ TRAIT EXPLORER ]`** (always accessible at one click)
    3. **`[ HERBARIUM CODEX ]`** (shows unlocked count badge, e.g., `03/14`; renders clean placeholder shell in Slice 2 if clicked before Slice 3 fills full Codex view, or basic unlocked list)
- `src/components/explorer/TraitExplorerView.tsx`:
  - Extracts the current `App.tsx` split-pane viewer (`SpecimenViewport`, camera preset bar, `SPECIMEN-ID` LCD readout, height/spread/head telemetry bar, 5-trait Phenotype Matrix radio buttons, Reset Specimen button, and Asteraceae Structure Census) with zero regression.
  - State (`explorerPhenotype`, `explorerCamera`) lives in `App.tsx` so switching between `Breeding Lab` and `Trait Explorer` preserves exact Trait Explorer settings while unmounting inactive WebGL canvases to keep active WebGL contexts $\le 3$.
- `src/components/workbench/ContractBriefBar.tsx`:
  - Compact beveled mission header displaying:
    - Client badge & title (e.g., *CLIENT: MAREN VOS // HIGHLAND APOTHECARY*), contract tier/number, and Endless mode toggle (unlocked after Campaign Contract 10, or via freeplay switch).
    - Concise client brief & **Trait–Use Correlation Note** explaining why the client seeks this cultivar.
    - **Target Trait Checklist** (`1–5` trait pills) highlighting in real time which target traits are present on `Slot A`, `Slot B`, or `Offspring`.
- `src/components/workbench/SpecimenSlotCard.tsx` & `src/components/workbench/PollinationDeck.tsx`:
  - Three-column studio stage (`PARENT SLOT A` | `POLLINATION & OFFSPRING CHAMBER` | `PARENT SLOT B`):
    - **`PARENT SLOT A` & `PARENT SLOT B` Cards:**
      - Recessed 3D `SpecimenViewport` (`shadowMapSize={1024}`) with compact camera preset buttons (`3/4`, `Head`, `Profile`) and orbit/zoom support.
      - Always-visible **Genotype + Phenotype Matrix Strip**: displays all 5 loci (`CC`/`Cc`/`cc`) with expressed trait labels and illuminated match LEDs for traits sought by the active contract.
      - Action bar: **`[ CLONE TO TRAY ]`** and (if specimen matches all contract targets) **`[ ★ DELIVER SPECIMEN ]`**.
    - **Center `POLLINATION & OFFSPRING CHAMBER`:**
      - Tactile pollination action buttons:
        - **`[ SELF SLOT A (A × A) ]`**
        - **`[ CROSS-POLLINATE (A × B) ]`** *(primary amber/teal beveled CTA)*
        - **`[ SELF SLOT B (B × B) ]`**
      - Pollination counter (`POLLINATIONS: 04`) & lineage tag (`ORIGIN: CROSS A×B · GEN F2`).
      - Recessed 3D `SpecimenViewport` for `Offspring` (shows a styled retro CRT/studio standby plate *"AWAITING POLLINATION — SELECT SELF OR CROSS ABOVE"* before the first pollination of a contract, so only 2 WebGL contexts run until pollination begins, and 3 once active).
      - Offspring Genotype/Phenotype readout + **`[ CLONE OFFSPRING ]`** + **`[ ★ DELIVER TO CLIENT ]`** (highlighted with pulsing emerald LED when `Offspring` satisfies all contract traits!).
- `src/components/workbench/CloneTrayPanel.tsx`:
  - Docked workbench panel displaying all clones saved during the current contract (`CLONE TRAY // EPHEMERAL STOCK [WIPED ON CONTRACT COMPLETION]`).
  - Each clone row/card shows its label (`CLN-01`), compact 5-locus genotype + phenotype summary, contract trait match score (e.g., `2/3 TARGETS`), and one-click buttons:
    - **`[ → SLOT A ]`** (replaces Parent A with this clone)
    - **`[ → SLOT B ]`** (replaces Parent B with this clone)
    - **`[ ★ DELIVER ]`** (if clone matches contract) and **`[ × ]`** (discard individual clone).
- `src/components/workbench/ContractCompleteModal.tsx`:
  - Dotcom-styled dialog presented on contract fulfillment showing client commendation, pollination efficiency stats, unlocked **Variety Profile** summary, explicit confirmation notice (*"Workbench Clone Tray sterilized for next contract"*), and **`[ PROCEED TO NEXT CONTRACT → ]`**.
- `src/styles/retro-specimen.css`:
  - Extend stylesheet with portal tab navigation, 3-column breeding stage grid, genotype allele chips (`dom`, `het`, `rec`), contract trait lamps, clone tray cards, and responsive breakpoints (`@media (max-width: 1180px)` and `@media (max-width: 900px)`).

#### Slice 2 Acceptance Criteria & Verification
1. `npm run build` passes cleanly with zero TypeScript or Vite errors.
2. Existing tests (`npm test`) continue to pass.
3. Interactive verification:
   - **Trait Explorer** works identically to `v0.1.0` (all 5 traits update live, camera glides work, Reset works, URL params work) and can be switched to/from mid-contract without resetting active breeding slots or clones.
   - **Breeding Workbench** starts Contract 1 with two randomized specimens where neither satisfies the contract.
   - Self-pollination (`A × A`, `B × B`) and Cross-pollination (`A × B`) can be clicked repeatedly, updating the 3D Offspring specimen, genotype readout, and pollination counter smoothly without WebGL errors or texture loss.
   - Cloning `Slot A`, `Slot B`, or `Offspring` adds clones to the Clone Tray; clicking `→ SLOT A` or `→ SLOT B` replaces that parent's 3D specimen and genotype immediately.
   - Delivering a matching specimen opens the completion modal, persists progress to `localStorage`, **deletes all clones in the Clone Tray**, and loads two fresh solvable randomized specimens for the next contract.

---

### Slice 3: Live Punnett Square Analyzer, Permanent Herbarium Codex & Final Polish

- **Recommended Model & Thinking Effort:** **Claude Sonnet 5.5 — Medium** *(Alternative: Gemini 4 Hydrogen — High)*
- **Objective:** Complete all educational Mendelian visualization and permanent collection features from `prompt.md`—an interactive Punnett Square & Inheritance Analyzer integrated into the Breeding Workbench, the permanent read-only **Herbarium Codex** with 3D variety inspection and trait–use correlation profiles, and end-to-end polish.

#### Files to Create / Modify
- `src/components/genetics/PunnettDrawer.tsx`:
  - Integrated collapsible/tabbed **Genetics & Punnett Analyzer** panel inside the Breeding Workbench (accessible via a prominent **`[ PUNNETT & ODDS ]`** toggle button in the Pollination Deck / Workbench toolbar, showing live `P(CONTRACT MATCH: XX.X%)` even when collapsed!).
  - Cross mode selector: **`A × B (Cross)`** | **`A × A (Self Slot A)`** | **`B × B (Self Slot B)`** (syncs dynamically as `Slot A` and `Slot B` change!).
  - **All-5-Loci Overview Strip + Interactive $2 \times 2$ Punnett Grid:**
    - Displays compact single-locus probability cards for all 5 traits (highlighting active contract target traits with a target badge) and renders full $2 \times 2$ gamete Punnett tables (`Gametes of Parent 1` × `Gametes of Parent 2`, color-coded genotype cells, genotype ratio `1:2:1`, phenotype ratio `3:1` / `1:1` / `100%`).
  - **Multi-Trait Joint Probability & Strategy Readout:**
    - Displays the exact product-rule calculation (e.g., `P(Golden Yellow) 25% × P(Narrow Leaf) 50% = 12.5% [1 in 8 pollinations]`).
    - Surfaces contextual strategic guidance from `computeCrossAnalysis` (e.g., explaining why a `0%` direct cross still produces valuable heterozygous carriers to clone and self-pollinate).
- `src/components/genetics/InheritanceGuideModal.tsx`:
  - Concise dotcom-styled **"MENDELIAN BOTANY MANUAL"** reference modal accessible from the Punnett panel or header, explaining:
    - Genotype vs. Phenotype & Dominant (`C`) vs. Recessive (`c`) alleles in *Wunderdaisy*,
    - Self-Pollination vs. Cross-Pollination vs. Vegetative Cloning,
    - How to breed recessive traits out of heterozygous (`Cc`) carriers,
    - Why visible traits can *correlate* with medicinal, culinary, or agronomic uses without directly causing them.
- `src/components/codex/HerbariumCodexView.tsx`:
  - Full implementation of the **`[ HERBARIUM CODEX ]`** top-level tab:
    - **Left / Center Studio Inspector:** Interactive 3D `SpecimenViewport` (`shadowMapSize={2048}`) + camera presets to inspect any unlocked variety (using either the exact archived specimen the player bred or its canonical cultivar archetype), with specimen metrics and date/generation bred.
    - **Right Variety Index & Profile Sheet:**
      - Grid/list of all cataloged varieties + completed contract archive entries (unlocked entries selectable in full color; undiscovered campaign cultivars shown as classified `[ UNCATALOGED CULTIVAR ]` entries with client/category hints).
      - Detailed **Variety Profile Card** displaying cultivar name, botanical code, use category badge (`MEDICINE`, `CULINARY`, `DECORATION`, `TEXTILES`, `GRAZING`, `SOIL IMPROVEMENT`), practical applications, and the scientific **Trait–Use Correlation Analysis**.
      - Read-only archival notice confirming Codex specimens are preserved herbarium vouchers and cannot be loaded into active contract slots.
      - Includes a safe two-step **`[ RESET LAB ARCHIVE ]`** control (with confirmation) in the Codex/settings footer for starting a fresh playthrough.
- `README.md` *(if any final command/shortcut updates are needed)* & final CSS/layout polish in `src/styles/retro-specimen.css`.

#### Slice 3 Acceptance Criteria & Verification
1. `npm test` and `npm run build` pass with zero warnings/errors in TypeScript.
2. Live Punnett Square probabilities dynamically update whenever `Slot A` or `Slot B` is replaced with a clone, and match theoretical Mendelian product-rule probabilities across `A × B`, `A × A`, and `B × B`.
3. Completing campaign contracts unlocks corresponding cultivars and records the player's delivered specimen in the **Herbarium Codex**, persisting across page reloads via `localStorage` while confirming Codex specimens cannot be injected into active contracts.
4. Completing Campaign Contract 10 unlocks **Endless Contracts**, seamlessly generating solvable new contracts indefinitely.
5. Switching rapidly across `Breeding Lab` ↔ `Trait Explorer` ↔ `Herbarium Codex` and performing 30+ consecutive pollinations maintains smooth framerate and $\le 3$ active WebGL contexts with zero console errors.

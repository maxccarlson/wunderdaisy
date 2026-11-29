# WUNDERDAISY // Procedural Specimen & Mendelian Breeding Lab

**Wunderdaisy** (*Wunderdaisy mirabellia*) is a browser-based 3D botanical specimen viewer and Mendelian plant-breeding simulation built with **Three.js**, **React 19**, and **TypeScript**, styled as a tactile 1999–2001 dotcom-era scientific web terminal.

Every specimen is generated **100% procedurally in Three.js** (zero external 3D models or image assets) with botanically accurate **Asteraceae** morphology—multi-seriate involucral bracts (phyllaries), convex receptacles, notched/tapered outer ray florets, Fibonacci-spiral central disk florets across developmental stages, cauline and basal foliage with sculpted venation, and deterministic per-specimen organic variation.

**Live Deployment:** https://wunderdaisy.pages.dev/

---

## Five Inherited Phenotype Traits

The procedural renderer (`src/plant/`) constructs each specimen from five contrasting visual traits. In the breeding simulation, these correspond to five independently assorting Mendelian loci:

| Locus | Trait | Wild-Type Dominant (`T_`) | Recessive (`tt`) |
| :---: | :--- | :--- | :--- |
| **C** | **Flower Color** | Purple (`purple`) | Golden Yellow (`golden-yellow`) |
| **S** | **Flower-Head Size** | Large (`large`) | Small (`small`) |
| **R** | **Ray-Floret Shape** | Broad & Rounded (`broad-rounded`) | Narrow & Elongated (`narrow-elongated`) |
| **L** | **Leaf Shape** | Broad & Ovate (`broad-ovate`) | Narrow & Lance-Shaped (`narrow-lance`) |
| **F** | **Plant Form** | Tall & Upright (`tall-upright`) | Compact & Bushy (`compact-bushy`) |

---

## Features

### Currently Implemented

#### `v0.1.0` Baseline — 3D Botanical Engine & Trait Explorer
- **Procedural Asteraceae 3D Engine (`src/plant/`):** Pure Three.js + TypeScript geometry, procedural canvas albedo/bump/roughness textures, and PBR botanical materials completely decoupled from UI and genetics logic.
- **Botanical Studio Viewport (`src/viewer/`):** Softbox PMREM studio lighting, ACES Filmic tone mapping, seamless soft shadow catcher, smooth camera preset glides (`3/4 Studio`, `Capitulum`, `Bracts`, `Top`, `Profile`), and full mouse orbit/pan/zoom.
- **Trait Explorer (`src/components/explorer/TraitExplorerView.tsx`):** Interactive dotcom-era retro-futurist terminal with live 5-trait switching, deterministic `SPECIMEN-ID` codes, physical measurements, and Asteraceae structure census.

#### Slice 1 — Mendelian Genetics Engine, Variety Catalog, Contracts & Game State
- **5-Locus Mendelian Inheritance Engine (`src/genetics/mendel.ts`, `types.ts`):** Canonical diploid genotypes across all 5 unlinked loci (`C/c`, `S/s`, `R/r`, `L/l`, `F/f`) with dominant-first normalization, pure `resolvePhenotype` mapping, independent 50/50 gamete assortment, `crossPollinate`, `selfPollinate`, and exact vegetative `cloneSpecimen` (`CLN-XX`).
- **Analytical Punnett & Strategy Engine (`src/genetics/punnett.ts`):** Exact $2 \times 2$ gamete grids per locus, genotype/phenotype ratios, multi-trait product-rule `jointMatchProbability`, expected pollination counts, and contextual breeding strategy hints (e.g., detecting `0%` direct recessive crosses that produce heterozygous carriers).
- **Wunderdaisy Variety Catalog (`src/varieties/catalog.ts`):** 14 named *W. mirabellia* cultivars (`WM-01`–`WM-14`) spanning **Medicine**, **Culinary**, **Decoration**, **Textiles & Dyes**, **Grazing & Forage**, and **Soil Improvement**, each with 3D archetype phenotypes and trait–use correlation notes.
- **10-Contract Campaign & Endless Generator (`src/contracts/`):** Ramping 10-contract campaign (1-trait recessive discovery up to 5-trait Master Cultivar Synthesis) plus deterministic `generateEndlessContract`, paired with a constrained `generateStartingPair` generator and `verifyContractPairSolvable` validator guaranteeing **0% pre-solved starting parents** and **100% allele-pool solvability**.
- **Game State Reducer & Persistence (`src/state/`):** Pure `gameStateReducer` managing portal modes, pollination, ephemeral Clone Tray management (automatically wiped to `[]` on contract completion), permanent Herbarium Codex archiving, Endless Mode transitions, and versioned `localStorage` persistence (`wunderdaisy.save.v1`).
- **Automated Test Suite:** Native Node 24 test runner (`npm test`) verifying all $3^5 = 243$ genotypes, $\chi^2$ Mendelian segregation, 2,200 generated contract starting pairs, memoized procedural texture reuse, reducer transitions, and storage resilience.

#### Slice 2 — Retro Portal Shell, Trait Explorer Preservation & 3D Breeding Workbench
- **Shared Procedural Texture Cache & Multi-Viewport Studio (`src/plant/textures.ts`, `src/viewer/`):** Memoized procedural `CanvasTexture` triplets across all 7 botanical variants so rapid pollination reuses GPU-resident maps without premature cross-viewport disposal, paired with configurable `shadowMapSize` (`1024` for concurrent workbench viewports, `2048` for single-specimen studio inspection).
- **Multi-Mode Retro Portal Shell (`src/components/layout/PortalHeader.tsx`, `src/App.tsx`):** Tactile beveled mode selectors switching between **`[ BREEDING LAB ]`** (live contract badge), **`[ TRAIT EXPLORER ]`** (always accessible mid-contract without losing active breeding state or clones), and **`[ HERBARIUM CODEX ]`** (permanent cultivar voucher archive), keeping active WebGL contexts $\le 3$.
- **3D Mendelian Breeding Workbench (`src/components/workbench/`):**
  - **Contract Brief & Live Target Checklist (`ContractBriefBar.tsx`):** Displays client persona, commission brief, **Trait–Use Correlation** notes, Endless Freeplay toggle, and real-time `A` / `OFF` / `B` target expression lamps.
  - **Three-Column Studio Stage (`SpecimenSlotCard.tsx`, `PollinationDeck.tsx`):** Concurrent 3D viewports for **Parent Slot A**, **Offspring Chamber** (with CRT standby plate prior to first pollination), and **Parent Slot B**, always-visible 5-locus **Genotype + Phenotype Matrix Strips** (`DOM` / `HET` / `REC` allele chips), and tactile **`[ SELF SLOT A ]`**, **`[ CROSS-POLLINATE (A × B) ]`**, and **`[ SELF SLOT B ]`** controls.
  - **Ephemeral Clone Tray & Contract Fulfillment (`CloneTrayPanel.tsx`, `ContractCompleteModal.tsx`):** Save vegetative cuttings (`CLN-XX`), load clones into `Slot A` or `Slot B`, deliver matching specimens, unlock permanent **Variety Profiles** in `localStorage`, and automatically sterilize/wipe the Clone Tray before advancing to the next contract.

#### Slice 3 — Live Punnett Analyzer, Mendelian Manual & Herbarium Codex
- **Live Punnett & Odds Drawer (`src/components/genetics/PunnettDrawer.tsx`):** Collapsible **`[ PUNNETT & ODDS ]`** panel in the Breeding Lab that always shows live `P(CONTRACT MATCH)`, with `A × B` / `A × A` / `B × B` mode tabs, a 5-locus overview strip (contract targets badged), interactive $2 \times 2$ gamete grids with genotype/phenotype ratios, the explicit product-rule calculation, and strategy hints. Odds update whenever a slot is replaced.
- **Mendelian Botany Manual (`InheritanceGuideModal.tsx`):** Reference modal covering genotype vs. phenotype, selfing/crossing/cloning, breeding recessives from carriers, and trait–use correlation vs. causation.
- **Herbarium Codex (`src/components/codex/HerbariumCodexView.tsx`):** Full 3D cultivar inspector (5 camera presets, your delivered voucher or the cultivar archetype), variety index with `[ UNCATALOGED CULTIVAR ]` placeholders, Variety Profile sheet (use category, applications, trait–use correlation analysis), read-only voucher notice, and a two-step **`[ RESET LAB ARCHIVE ]`** control.

---

## Getting Started

### Prerequisites
- **Node.js** `>= 22` (tested on Node `v24.x`)
- **npm**

### Install & Run

```bash
# Install dependencies
npm install

# Start local Vite dev server
npm run dev

# Run Mendelian genetics, texture cache, contract solvability & state tests
npm test

# Type-check and build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## URL Parameters (Portal Mode & Trait Explorer)

Passing any phenotype or camera query parameter deep-links directly into the **Trait Explorer** with that specimen configuration while preserving any saved breeding campaign progress:

```text
/?color=golden-yellow&size=small&ray=narrow-elongated&leaf=narrow-lance&form=compact-bushy&cam=capitulum
```

- `color`: `purple` | `golden-yellow`
- `size`: `large` | `small`
- `ray`: `broad-rounded` | `narrow-elongated`
- `leaf`: `broad-ovate` | `narrow-lance`
- `form`: `tall-upright` | `compact-bushy`
- `cam`: `studio-34` | `capitulum` | `involucre` | `top-down` | `profile`
- `mode`: `breeding` | `explorer` | `codex`

---

## Project Structure

```text
src/
├── plant/                  # Pure Three.js procedural Asteraceae generator (zero gameplay imports)
│   ├── phenotype.ts        # Centralized 5-trait phenotype types, metadata & specimen codes
│   ├── buildWunderdaisy.ts # Top-level deterministic specimen builder & bounding metrics
│   ├── materials.ts        # Calibrated PBR botanical materials
│   ├── textures.ts         # Memoized procedural 2D canvas albedo, bump & roughness maps
│   ├── random.ts           # Deterministic Mulberry32 + FNV-1a seeded PRNG
│   └── geometry/           # Reusable generators for stems, leaves, bracts, ray & disk florets
├── viewer/                 # Framework-agnostic Three.js studio scene & React viewport wrapper
├── genetics/               # 5-locus Mendelian inheritance, Punnett math & strategy hints
├── varieties/              # 14 W. mirabellia cultivar profiles & trait-use correlation notes
├── contracts/              # 10-contract campaign, endless generator & solvability validator
├── state/                  # Game state reducer, Clone Tray lifecycle & localStorage persistence
├── components/
│   ├── layout/             # PortalHeader top-level mode switcher & status badges
│   ├── explorer/           # Extracted standalone 5-trait TraitExplorerView
│   ├── workbench/          # 3D Breeding Workbench (Brief, Slot Cards, Pollination Deck, Clone Tray, Modal)
│   ├── genetics/           # Live Punnett & Odds drawer, Mendelian Botany Manual modal
│   └── codex/              # Herbarium Codex with 3D cultivar inspector & variety profiles
├── styles/                 # 1999-2001 dotcom-era retro-futurist terminal chrome CSS
└── App.tsx                 # Portal shell, URL deep-linking & state persistence
```

For the full multi-slice roadmap, genetics specification, and model execution recommendations, see **[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md)**.

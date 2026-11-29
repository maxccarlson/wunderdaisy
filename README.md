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
- **Trait Explorer (`src/App.tsx`):** Interactive dotcom-era retro-futurist terminal with live 5-trait switching, deterministic `SPECIMEN-ID` codes, physical measurements, and Asteraceae structure census.

#### Slice 1 — Mendelian Genetics Engine, Variety Catalog, Contracts & Game State
- **5-Locus Mendelian Inheritance Engine (`src/genetics/mendel.ts`, `types.ts`):** Canonical diploid genotypes across all 5 unlinked loci (`C/c`, `S/s`, `R/r`, `L/l`, `F/f`) with dominant-first normalization, pure `resolvePhenotype` mapping, independent 50/50 gamete assortment, `crossPollinate`, `selfPollinate`, and exact vegetative `cloneSpecimen` (`CLN-XX`).
- **Analytical Punnett & Strategy Engine (`src/genetics/punnett.ts`):** Exact $2 \times 2$ gamete grids per locus, genotype/phenotype ratios, multi-trait product-rule `jointMatchProbability`, expected pollination counts, and contextual breeding strategy hints (e.g., detecting `0%` direct recessive crosses that produce heterozygous carriers).
- **Wunderdaisy Variety Catalog (`src/varieties/catalog.ts`):** 14 named *W. mirabellia* cultivars (`WM-01`–`WM-14`) spanning **Medicine**, **Culinary**, **Decoration**, **Textiles & Dyes**, **Grazing & Forage**, and **Soil Improvement**, each with 3D archetype phenotypes and trait–use correlation notes.
- **10-Contract Campaign & Endless Generator (`src/contracts/`):** Ramping 10-contract campaign (1-trait recessive discovery up to 5-trait Master Cultivar Synthesis) plus deterministic `generateEndlessContract`, paired with a constrained `generateStartingPair` generator and `verifyContractPairSolvable` validator guaranteeing **0% pre-solved starting parents** and **100% allele-pool solvability**.
- **Game State Reducer & Persistence (`src/state/`):** Pure `gameStateReducer` managing portal modes, pollination, ephemeral Clone Tray management (automatically wiped to `[]` on contract completion), permanent Herbarium Codex archiving, Endless Mode transitions, and versioned `localStorage` persistence (`wunderdaisy.save.v1`).
- **Automated Test Suite:** Native Node 24 test runner (`npm test`) verifying all $3^5 = 243$ genotypes, $\chi^2$ Mendelian segregation, 2,200 generated contract starting pairs, reducer transitions, and storage resilience.

### Upcoming UI Layers (Slices 2–3 in [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md))
- **Multi-Mode Retro Portal & 3D Breeding Workbench (Slice 2):** Top-level navigation between **Breeding Lab**, **Trait Explorer**, and **Herbarium Codex**, multi-viewport `Slot A` / `Offspring` / `Slot B` 3D stage, Clone Tray controls, and Contract Completion modal.
- **Live Punnett Analyzer & Herbarium Codex UI (Slice 3):** Interactive $2 \times 2$ Punnett drawer with live odds, Mendelian Botany Manual modal, and read-only 3D Herbarium Codex archive.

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

# Run Mendelian genetics, contract solvability & state tests
npm test

# Type-check and build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## URL Parameters (Trait Explorer)

You can deep-link directly to any specimen configuration and camera angle via query parameters:

```text
/?color=golden-yellow&size=small&ray=narrow-elongated&leaf=narrow-lance&form=compact-bushy&cam=capitulum
```

- `color`: `purple` | `golden-yellow`
- `size`: `large` | `small`
- `ray`: `broad-rounded` | `narrow-elongated`
- `leaf`: `broad-ovate` | `narrow-lance`
- `form`: `tall-upright` | `compact-bushy`
- `cam`: `studio-34` | `capitulum` | `involucre` | `top-down` | `profile`

---

## Project Structure

```text
src/
├── plant/                  # Pure Three.js procedural Asteraceae generator (phenotype -> 3D group)
│   ├── phenotype.ts        # Centralized 5-trait phenotype types, metadata & specimen codes
│   ├── buildWunderdaisy.ts # Top-level deterministic specimen builder & bounding metrics
│   ├── materials.ts        # Calibrated PBR botanical materials
│   ├── textures.ts         # Procedural 2D canvas albedo, bump & roughness maps
│   ├── random.ts           # Deterministic Mulberry32 + FNV-1a seeded PRNG
│   └── geometry/           # Reusable generators for stems, leaves, bracts, ray & disk florets
├── viewer/                 # Framework-agnostic Three.js studio scene & React viewport wrapper
├── genetics/               # 5-locus Mendelian inheritance, Punnett math & strategy hints
├── varieties/              # 14 W. mirabellia cultivar profiles & trait-use correlation notes
├── contracts/              # 10-contract campaign, endless generator & solvability validator
├── state/                  # Game state reducer, Clone Tray lifecycle & localStorage persistence
├── styles/                 # 1999-2001 dotcom-era retro-futurist terminal chrome CSS
└── App.tsx                 # Application shell & Trait Explorer controls
```

For the full multi-slice roadmap, genetics specification, and model execution recommendations, see **[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md)**.

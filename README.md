# WUNDERDAISY // Procedural Specimen & Mendelian Breeding Lab

Wunderdaisy is a browser-based 3D botanical specimen viewer and Mendelian plant-breeding simulation built with Three.js, React 19, and TypeScript.

Every specimen is generated 100% procedurally in Three.js with botanically accurate Asteraceae morphology—multi-seriate involucral bracts (phyllaries), convex receptacles, notched/tapered outer ray florets, spiral central disk florets across developmental stages, cauline and basal foliage with sculpted venation, and deterministic per-specimen organic variation.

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

- **Procedural 3D plants:** Every specimen is generated in Three.js with Asteraceae morphology, studio lighting, camera presets, and orbit/pan/zoom.
- **Trait Explorer:** Switch the five traits live and inspect any combination, always one click away.
- **Mendelian breeding lab:** Cross, self-pollinate, and clone plants across five independent loci with always-visible genotypes and phenotypes.
- **Contracts:** A 10-contract campaign followed by endless contracts, each guaranteed solvable from the two starting specimens.
- **Live Punnett analyzer:** 2x2 grids, genotype/phenotype ratios, joint odds for the active contract, and strategy hints, plus an in-game Mendelian manual.
- **Herbarium Codex:** A permanent archive of 14 cultivars with 3D inspection and trait-use correlation profiles, saved in `localStorage`.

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

For the genetics specification and design notes, see **[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md)**.

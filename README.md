# WUNDERDAISY // Procedural Specimen & Mendelian Breeding Lab

**Wunderdaisy** (*Wunderdaisy mirabellia*) is a browser-based 3D botanical specimen viewer and Mendelian plant-breeding simulation built with **Three.js**, **React 19**, and **TypeScript**, styled as a tactile 1999–2001 dotcom-era scientific web terminal.

Every specimen is generated **100% procedurally in Three.js** (zero external 3D models or image assets) with botanically accurate **Asteraceae** morphology—multi-seriate involucral bracts (phyllaries), convex receptacles, notched/tapered outer ray florets, Fibonacci-spiral central disk florets across developmental stages, cauline and basal foliage with sculpted venation, and deterministic per-specimen organic variation.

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

### Currently Implemented (`v0.1.0` Baseline)
- **Procedural Asteraceae 3D Engine (`src/plant/`):** Pure Three.js + TypeScript geometry, procedural canvas albedo/bump/roughness textures, and PBR botanical materials completely decoupled from UI and genetics logic.
- **Botanical Studio Viewport (`src/viewer/`):** Softbox PMREM studio lighting, ACES Filmic tone mapping, seamless soft shadow catcher, smooth camera preset glides (`3/4 Studio`, `Capitulum`, `Bracts`, `Top`, `Profile`), and full mouse orbit/pan/zoom.
- **Trait Explorer (`src/App.tsx`):** Interactive dotcom-era retro-futurist terminal with live 5-trait switching, deterministic `SPECIMEN-ID` codes, physical measurements, and Asteraceae structure census.

### Planned Gameplay Architecture (See [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md))
- **Always-Accessible Trait Explorer:** Switch between active gameplay and the freeform 3D Trait Explorer at any time.
- **Mendelian Breeding Workbench:**
  - Begin each client contract with **two randomized starting specimens** guaranteed not to pre-satisfy the contract while carrying all necessary alleles for Mendelian solvability.
  - Perform repeatable **Self-Pollination** (`A × A`, `B × B`) and **Cross-Pollination** (`A × B`) to breed 3D offspring.
  - **Clone** promising parents or offspring into an **Ephemeral Clone Tray** and swap clones into either parent slot to stack multi-locus traits across generations (collected clones reset automatically whenever a contract is completed).
- **Live Punnett Square & Inheritance Analyzer:** Inspect $2 \times 2$ gamete grids, zygosity, and exact multi-trait target probabilities in real time.
- **Ramping Contract Campaign + Endless Mode:** Breed specialized cultivars for herbalists, chefs, textile dyers, shepherds, florists, and soil conservationists across a 10-contract campaign and endless procedural contracts.
- **Permanent Herbarium Codex & Variety Profiles:** Catalog bred varieties with 3D studio inspection and botanical profiles exploring how visible traits correlate with medicinal, culinary, textile, grazing, decorative, and soil-improvement uses.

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
├── styles/                 # 1999-2001 dotcom-era retro-futurist terminal chrome CSS
└── App.tsx                 # Application shell & Trait Explorer controls
```

For the full multi-slice roadmap, genetics specification, and model execution recommendations, see **[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md)**.

# Project: Procedural Plant Specimen

Build the first component of a browser-based plant-breeding simulation: a visually impressive, procedurally generated fictional flowering plant (Wunderdaisy) belonging to the **Asteraceae family**.

The immediate priority is the quality of the 3D plant model. Do not build the full game yet. Create a standalone specimen viewer that can later become the visual foundation for a genetics and breeding application.

## Project context

The eventual application will let players breed varieties of a fictional, useful flowering plant. Different varieties may have value for medicine, decoration, culinary uses, textiles, grazing, soil improvement, and other purposes.

The eventual game will feature scientifically accurate Mendelian inheritance for five visible traits. The usefulness of a variety does not necessarily have to be caused by its visible traits: traits may simply correlate with desirable uses across different varieties. This gameplay layer comes later; for now, focus on the plant itself.

## The five visual traits

Design the plant around exactly five distinct, easily recognizable traits. Each should eventually support two contrasting inherited phenotypes:

1. **Flower color:** purple or golden yellow.
2. **Flower-head size:** small or large.
3. **Ray-floret shape:** broad and rounded or narrow and elongated.
4. **Leaf shape:** broad and ovate or narrow and lance-shaped.
5. **Plant form:** compact and bushy or tall and upright.

These are visual phenotype parameters, not genetic rules. Keep the rendering system completely separate from any future genetics engine. The renderer should receive a phenotype configuration and faithfully produce the corresponding plant.

## Botanical appearance

Make the plant recognizably Asteraceae rather than a generic flower with petals. Each flower head (capitulum) should contain:

- Outer ray florets, which create the visible flower-like perimeter.
- Numerous small central disk florets.
- Involucral bracts beneath the flower head.
- A common receptacle supporting the florets.

Include believable stems, branching, leaves, and natural proportions. The plant should look like a plausible fictional botanical species, not a direct copy of a familiar garden flower.

Prioritize attractive, detailed geometry: curved and tapered surfaces, natural variation, overlapping structures, subtle leaf venation, convincing materials, and coherent proportions. Avoid the appearance of simple primitives assembled into a flower.

## Technical implementation

- Use **Three.js** with procedural geometry. Do not require Blender, downloaded models, purchased assets, or manually created 3D assets.
- Generate the plant through reusable functions for stems, leaves, flower heads, ray florets, disk florets, and bracts.
- Use a clear, centralized phenotype configuration that controls all five visual traits.
- Make the model deterministic for a given configuration, while allowing subtle natural variation within a specimen.
- Organize the code so the procedural renderer can later be imported into a larger React/TypeScript application.
- Keep performance reasonable in a normal desktop browser.

## Viewer

The viewer and all UI/web elements outside the flower should have simple, "old-school" dotcom-era website styling. Don't let it be too boring, imagine it as kind of a retro-futurist experience with the juxtaposition of the 3D rendered flowers. Create the specimen viewer in such a style with:

- A neutral botanical-studio background.
- Attractive lighting, materials, and soft shadows.
- Mouse orbit and zoom controls.
- A control panel allowing me to change each of the five traits and immediately see the plant update.
- A way to reset the specimen to its default appearance.

This is a specimen viewer, not an environment or world simulation. Do not add terrain, weather, exploration, idle-game mechanics, or elaborate scenery.

## Future compatibility

Keep the architecture ready for later additions, without implementing them now:

- A genetics engine with five independently inherited traits, genotype/phenotype separation, and scientifically correct Mendelian probabilities.
- Self-pollination, cross-pollination, and cloning.
- A breeding interface presenting two specimens at a time, allowing to clone selected offspring.
- Punnett squares and explanations of inheritance.
- A collection or seed bank for saving specimens.
- Variety profiles describing potential uses, with desirable uses allowed to correlate with visual traits without necessarily being caused by them.  
- "Contracts" to produce certain varieties for "clients" such as farmers, chefs, etc.

Do not hard-code inheritance or breeding logic into the 3D renderer.

## Working approach

First inspect the existing project and its structure. Then implement the viewer and procedural plant rather than returning only a plan or a tutorial.

Once it runs, assess the actual rendered result from multiple angles. Refine the geometry and materials where the plant looks artificial, generic, or botanically implausible. Prioritize the quality of the flower heads and foliage over adding more features.

Keep the implementation understandable and maintainable. Make sensible decisions independently, and explain briefly how to run the finished viewer and where to adjust the five phenotype parameters.

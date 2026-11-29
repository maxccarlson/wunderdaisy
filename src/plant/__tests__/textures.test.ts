import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clearProceduralTextureCache,
  createBractTextures,
  createLeafTextures,
  createRayFloretTextures,
  createStemTextures,
} from '../textures.ts';

function createMockCanvasContext() {
  const noop = () => {};
  const makeGrad = () => ({ addColorStop: noop });
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    createLinearGradient: makeGrad,
    createRadialGradient: makeGrad,
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    bezierCurveTo: noop,
    quadraticCurveTo: noop,
    stroke: noop,
  };
}

describe('Memoized Procedural Botanical Textures (src/plant/textures.ts)', () => {
  it('memoizes TextureTriplets by variant key and keeps per-specimen dispose() safe', () => {
    const globalRecord = globalThis as unknown as Record<string, unknown>;
    const originalDocument = globalRecord.document;
    let createdCanvasCount = 0;

    clearProceduralTextureCache();
    globalRecord.document = {
      createElement(tag: string) {
        if (tag !== 'canvas') {
          throw new Error(`Unexpected tag: ${tag}`);
        }
        createdCanvasCount += 1;
        return {
          width: 0,
          height: 0,
          getContext: () => createMockCanvasContext(),
        };
      },
    };

    try {
      const purple1 = createRayFloretTextures('purple');
      const purple2 = createRayFloretTextures('purple');
      const yellow = createRayFloretTextures('golden-yellow');

      assert.equal(purple1, purple2, 'Repeated purple ray texture requests reuse cached triplet');
      assert.notEqual(purple1, yellow, 'Distinct flower colors produce distinct triplets');
      // 2 variants * 3 maps (albedo, bump, roughness) = 6 canvases total
      assert.equal(createdCanvasCount, 6);

      const ovate1 = createLeafTextures('broad-ovate');
      const ovate2 = createLeafTextures('broad-ovate');
      const lance = createLeafTextures('narrow-lance');
      assert.equal(ovate1, ovate2);
      assert.notEqual(ovate1, lance);

      const stem1 = createStemTextures();
      const stem2 = createStemTextures();
      assert.equal(stem1, stem2);

      const bractP1 = createBractTextures('purple');
      const bractP2 = createBractTextures('purple');
      const bractY = createBractTextures('golden-yellow');
      assert.equal(bractP1, bractP2);
      assert.notEqual(bractP1, bractY);

      // Total across all 7 variants = 7 * 3 = 21 canvases
      assert.equal(createdCanvasCount, 21);

      // Calling per-specimen dispose() must NOT invalidate the shared cache
      let underlyingDisposed = false;
      purple1.map.addEventListener('dispose', () => {
        underlyingDisposed = true;
      });
      purple1.dispose();
      assert.equal(
        underlyingDisposed,
        false,
        'Per-specimen triplet.dispose() must not dispose shared GPU texture'
      );
      assert.equal(createRayFloretTextures('purple'), purple1);

      // Explicit cache flush disposes underlying textures and allows fresh rebuild
      clearProceduralTextureCache();
      assert.equal(
        underlyingDisposed,
        true,
        'clearProceduralTextureCache() disposes underlying Three.js textures'
      );
      const purpleAfterFlush = createRayFloretTextures('purple');
      assert.notEqual(purpleAfterFlush, purple1);
    } finally {
      clearProceduralTextureCache();
      if (originalDocument === undefined) {
        delete globalRecord.document;
      } else {
        globalRecord.document = originalDocument;
      }
    }
  });
});

import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { PNG } = require('/app/node_modules/pngjs');

const tiles = {};
for (const name of ['terrestrial','desert','glacial','volcanic','oceanic','rocky']) {
  tiles[name] = PNG.sync.read(fs.readFileSync(`/tmp/mat/out/odyssey-${name}-albedo.png`));
}

let current = null;
let lastPut = null;
globalThis.window = {};
globalThis.Image = class {
  set src(value) {
    const name = Object.keys(tiles).find((n) => value.includes(`-${n}-albedo`));
    this._png = tiles[name];
    this.naturalWidth = this._png.width;
    this.naturalHeight = this._png.height;
    setTimeout(() => this.onload && this.onload(), 0);
  }
};
globalThis.document = {
  createElement: () => {
    const canvas = { width: 0, height: 0 };
    canvas.getContext = () => ({
      drawImage: (image) => { current = image; },
      getImageData: () => ({ width: current._png.width, height: current._png.height, data: current._png.data }),
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (img) => { lastPut = img; },
      toDataURL: () => 'data:,',
    });
    return canvas;
  },
};

const { identityFor } = await import('./src/lib/living-journey/atlas/planetIdentity.js');
const { surfaceCanvas } = await import('./src/lib/living-journey/atlas/planetRender.js');
const { loadMaterial, materialPixels } = await import('./src/lib/living-journey/atlas/materials.js');

const stats = (img) => {
  const d = img.data;
  let sum = 0, sum2 = 0, n = 0;
  const colMean = [];
  for (let x = 0; x < img.width; x += 1) colMean.push([0, 0]);
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      const i = (y * img.width + x) * 4;
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += l; sum2 += l * l; n += 1;
      colMean[x][0] += l; colMean[x][1] += 1;
    }
  }
  const mean = sum / n;
  const sd = Math.sqrt(sum2 / n - mean * mean);
  const first = colMean[0][0] / colMean[0][1];
  const last = colMean[img.width - 1][0] / colMean[img.width - 1][1];
  const second = colMean[1][0] / colMean[1][1];
  return { mean, sd, seamGap: Math.abs(first - last), neighbourGap: Math.abs(second - last) };
};

const names = ['glacial', 'volcanic', 'desert', 'oceanic', 'rocky', 'terrestrial'];
console.log('biome         proc mean   mat mean   delta   proc sd  mat sd   sd gain   seam  ref');
for (const biome of names) {
  const identity = identityFor(`verify-${biome}`, { profile: biome });
  surfaceCanvas(identity, 1280);
  const proc = stats(lastPut);
  await loadMaterial(biome);
  if (!materialPixels(biome)) { console.log(`${biome}: material FAILED to load`); continue; }
  surfaceCanvas(identity, 1280);
  const mat = stats(lastPut);
  const delta = ((mat.mean - proc.mean) / proc.mean) * 100;
  console.log(
    biome.padEnd(13),
    proc.mean.toFixed(1).padStart(9),
    mat.mean.toFixed(1).padStart(10),
    `${delta.toFixed(2)}%`.padStart(8),
    proc.sd.toFixed(1).padStart(8),
    mat.sd.toFixed(1).padStart(7),
    `${(((mat.sd - proc.sd) / proc.sd) * 100).toFixed(1)}%`.padStart(9),
    mat.seamGap.toFixed(1).padStart(6),
    mat.neighbourGap.toFixed(1).padStart(5)
  );
}

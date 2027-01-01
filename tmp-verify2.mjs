import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { PNG } = require('/app/node_modules/pngjs');
const tiles = {};
for (const name of ['terrestrial','desert','glacial','volcanic','oceanic','rocky']) {
  tiles[name] = PNG.sync.read(fs.readFileSync(`/tmp/mat/out/odyssey-${name}-albedo.png`));
}
let current = null, lastPut = null;
globalThis.window = {};
globalThis.Image = class {
  set src(value) {
    this._png = tiles[Object.keys(tiles).find((n) => value.includes(`-${n}-albedo`))];
    this.naturalWidth = 512; this.naturalHeight = 512;
    setTimeout(() => this.onload && this.onload(), 0);
  }
};
globalThis.document = { createElement: () => { const c = { width: 0, height: 0 };
  c.getContext = () => ({
    drawImage: (i) => { current = i; },
    getImageData: () => ({ width: 512, height: 512, data: current._png.data }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: (img) => { lastPut = img; },
    toDataURL: () => 'data:,',
  }); return c; } };

const { identityFor, fieldAt } = await import('./src/lib/living-journey/atlas/planetIdentity.js');
const { surfaceCanvas } = await import('./src/lib/living-journey/atlas/planetRender.js');
const { loadMaterial, materialPixels } = await import('./src/lib/living-journey/atlas/materials.js');

const landStats = (img, identity) => {
  const d = img.data;
  let n = 0, sum = 0, sum2 = 0, hf = 0, hfN = 0, water = 0;
  for (let y = 1; y < img.height - 1; y += 2) {
    const v = (y + 0.5) / img.height;
    for (let x = 1; x < img.width - 1; x += 1) {
      const u = (x + 0.5) / img.width;
      if (fieldAt(identity, u, v) <= identity.seaLevel) { water += 1; continue; }
      const i = (y * img.width + x) * 4;
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      const i2 = i + 4;
      const l2 = 0.2126 * d[i2] + 0.7152 * d[i2 + 1] + 0.0722 * d[i2 + 2];
      sum += l; sum2 += l * l; n += 1;
      hf += Math.abs(l2 - l); hfN += 1;
    }
  }
  const mean = sum / n;
  return { landMean: mean, landSd: Math.sqrt(sum2 / n - mean * mean), grain: hf / hfN, n, water };
};

console.log('biome         land%   proc sd   mat sd   grain proc  grain mat   grain gain');
for (const biome of ['glacial', 'volcanic', 'desert', 'oceanic', 'rocky', 'terrestrial']) {
  const identity = identityFor(`verify-${biome}`, { profile: biome });
  surfaceCanvas(identity, 1280);
  const proc = landStats(lastPut, identity);
  await loadMaterial(biome);
  if (!materialPixels(biome)) { console.log(`${biome}: load failed`); continue; }
  surfaceCanvas(identity, 1280);
  const mat = landStats(lastPut, identity);
  const landPct = ((proc.n / (proc.n + proc.water)) * 100).toFixed(0);
  console.log(
    biome.padEnd(13),
    `${landPct}%`.padStart(6),
    proc.landSd.toFixed(1).padStart(8),
    mat.landSd.toFixed(1).padStart(8),
    proc.grain.toFixed(2).padStart(11),
    mat.grain.toFixed(2).padStart(10),
    `${(((mat.grain - proc.grain) / proc.grain) * 100).toFixed(0)}%`.padStart(11)
  );
}

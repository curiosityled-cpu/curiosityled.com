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
const { loadMaterial, materialPixels, materialStats } = await import('./src/lib/living-journey/atlas/materials.js');

const stats = (img, identity) => {
  const d = img.data;
  let n = 0, sum = 0, sum2 = 0, fine = 0, fineN = 0, coarse = 0, coarseN = 0;
  for (let y = 1; y < img.height - 9; y += 2) {
    const v = (y + 0.5) / img.height;
    for (let x = 1; x < img.width - 9; x += 1) {
      const u = (x + 0.5) / img.width;
      if (fieldAt(identity, u, v) <= identity.seaLevel) continue;
      const L = (i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      const i = (y * img.width + x) * 4;
      const l = L(i);
      sum += l; sum2 += l * l; n += 1;
      fine += Math.abs(L(i + 4) - l); fineN += 1;
      coarse += Math.abs(L(i + 32) - l); coarseN += 1;
    }
  }
  const mean = sum / n;
  return { mean, sd: Math.sqrt(sum2 / n - mean * mean), fine: fine / fineN, coarse: coarse / coarseN };
};

console.log('biome         land sd      fine grain        coarse 8px     sigma  gain');
for (const biome of ['glacial', 'volcanic', 'desert', 'oceanic', 'rocky', 'terrestrial']) {
  const identity = identityFor(`verify-${biome}`, { profile: biome });
  surfaceCanvas(identity, 1280);
  const proc = stats(lastPut, identity);
  await loadMaterial(biome);
  if (!materialPixels(biome)) { console.log(`${biome}: load failed`); continue; }
  surfaceCanvas(identity, 1280);
  const mat = stats(lastPut, identity);
  const entry = materialStats().cached.find((c) => c.id === biome);
  console.log(
    biome.padEnd(13),
    `${proc.sd.toFixed(1)}→${mat.sd.toFixed(1)}`.padStart(11),
    `${proc.fine.toFixed(2)}→${mat.fine.toFixed(2)} (${(((mat.fine - proc.fine) / proc.fine) * 100).toFixed(0)}%)`.padStart(26),
    `${proc.coarse.toFixed(2)}→${mat.coarse.toFixed(2)} (${(((mat.coarse - proc.coarse) / proc.coarse) * 100).toFixed(0)}%)`.padStart(24),
    entry.sigma.toFixed(3).padStart(8),
    entry.gain.toFixed(2).padStart(5)
  );
}

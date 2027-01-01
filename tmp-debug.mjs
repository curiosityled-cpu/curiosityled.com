import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { PNG } = require('/app/node_modules/pngjs');
const tiles = {};
for (const name of ['glacial','volcanic']) tiles[name] = PNG.sync.read(fs.readFileSync(`/tmp/mat/out/odyssey-${name}-albedo.png`));
let current = null;
globalThis.window = {};
globalThis.Image = class { set src(v){ this._png = tiles[v.includes('-glacial-') ? 'glacial' : 'volcanic']; this.naturalWidth=512; this.naturalHeight=512; setTimeout(()=>this.onload&&this.onload(),0);} };
globalThis.document = { createElement: () => { const c={width:0,height:0}; c.getContext=()=>({ drawImage:(i)=>{current=i;}, getImageData:()=>({width:current._png.width,height:current._png.height,data:current._png.data}), createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}), putImageData:()=>{}, toDataURL:()=>'data:,' }); return c; } };

const { loadMaterial, materialPixels, sampleDetail, materialLod } = await import('./src/lib/living-journey/atlas/materials.js');
await loadMaterial('glacial');
const entry = materialPixels('glacial');
console.log('entry:', entry && { status: entry.status, w: entry.width, h: entry.height, luma: entry.luma, gain: entry.gain, dataLen: entry.data && entry.data.length });

const lod = materialLod('surface');
console.log('lod:', lod);
let min = 9, max = -9, sum = 0, n = 0, zeros = 0;
for (let i = 0; i < 20000; i += 1) {
  const u = (i % 200) / 200, v = Math.floor(i / 200) / 100;
  const d = sampleDetail(entry, u, v, lod.tiles, 0.31);
  if (d === 0) zeros += 1;
  min = Math.min(min, d); max = Math.max(max, d); sum += Math.abs(d); n += 1;
}
console.log({ min, max, meanAbs: sum / n, zeros });

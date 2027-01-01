const ctxStub = (w, h) => ({
  createImageData: (a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }),
  putImageData: () => {},
  drawImage: () => {},
  getImageData: (x, y, a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }),
  clearRect: () => {},
  toDataURL: () => "data:image/jpeg;base64,",
});
globalThis.document = {
  createElement: () => {
    const c = { width: 0, height: 0 };
    c.getContext = () => ctxStub(c.width, c.height);
    return c;
  },
};

const { identityFor } = await import("./src/lib/living-journey/atlas/planetIdentity.js");
const { sphereCanvas, approachCanvas, surfaceCanvas, cacheStats } = await import("./src/lib/living-journey/atlas/planetRender.js");
const { sampleDetail, MATERIALS, materialLod } = await import("./src/lib/living-journey/atlas/materials.js");

const biomes = Object.keys(MATERIALS);
const now = () => Number(process.hrtime.bigint()) / 1e6;

// A synthetic tile with the real contrast, so sampling cost is measured honestly.
const size = 512;
const data = new Uint8ClampedArray(size * size * 4);
for (let i = 0; i < data.length; i += 4) {
  const v = 40 + Math.random() * 170;
  data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
}
const entry = { width: size, height: size, data, luma: 0.5, gain: 1 };

console.log("tier                px        ms      ms/Mpx");
for (const [label, w, h, fn] of [
  ["sphere 88", 88, 88, null],
  ["approach 460", 460, 460, null],
  ["surface 1280", 1280, 720, null],
]) {
  const t0 = now();
  const runs = label.startsWith("sphere") ? 20 : label.startsWith("approach") ? 3 : 2;
  for (let i = 0; i < runs; i += 1) {
    const id = identityFor(`perf-${label}-${i}`, { profile: biomes[i % biomes.length] });
    if (label.startsWith("sphere")) sphereCanvas(id, 88);
    else if (label.startsWith("approach")) approachCanvas(id, 460);
    else surfaceCanvas(id, 1280);
  }
  const ms = (now() - t0) / runs;
  const px = w * h;
  console.log(
    label.padEnd(18),
    String(px).padStart(8),
    ms.toFixed(1).padStart(8),
    ((ms / px) * 1e6).toFixed(1).padStart(8)
  );
}

// Material sampling, on its own.
const N = 2_000_000;
const t0 = now();
let acc = 0;
for (let i = 0; i < N; i += 1) acc += sampleDetail(entry, (i % 997) / 997, ((i * 7) % 991) / 991, materialLod("surface").tiles, 0.31);
const sampleMs = now() - t0;
console.log(`\nmaterial sample     ${N} calls  ${sampleMs.toFixed(0)}ms  ${(sampleMs / N * 1e6).toFixed(0)}ns each  (checksum ${acc.toFixed(0)})`);
console.log(`added to a 1280x720 surface: ~${(sampleMs / N * 1280 * 720).toFixed(0)}ms`);

// Smoke: every biome at every tier, plus cache bounds.
let failures = 0;
for (const biome of biomes) {
  const id = identityFor(`smoke-${biome}`, { profile: biome });
  for (const [name, fn] of [["sphere", () => sphereCanvas(id, 96)], ["approach", () => approachCanvas(id, 420)], ["surface", () => surfaceCanvas(id, 1280)]]) {
    try {
      const out = fn();
      if (!out) { console.log(`FAIL ${biome}/${name}: null`); failures += 1; }
    } catch (error) {
      console.log(`FAIL ${biome}/${name}: ${error.message}`);
      failures += 1;
    }
  }
}
console.log(`\nrender smoke: ${failures === 0 ? "PASS" : failures + " failures"} — ${biomes.length} biomes x 3 tiers`);
console.log("cache after smoke:", JSON.stringify(cacheStats()));

/**
 * Galactic Odyssey — hosted biome albedo materials.
 *
 * Six reusable tiles, one per biome. They are *detail*, never a surface map: the
 * height field still decides where every continent, coast and range is, and the
 * biome ramp still decides what colour that geography is. The tile only adds the
 * fine grain a generated field cannot invent — mineral speckle on basalt, crystal
 * on ice, grit in sand.
 *
 * Four decisions matter here:
 *
 *  1. Each tile is high-passed once at load. A photograph of sand carries broad
 *     soft patches; multiplied across a planet those patches read as blotches or
 *     as a carpet, not as ground. Removing the low frequencies leaves the grain,
 *     and hands large-scale variation back to the ramp where it belongs.
 *
 *  2. `luma` is the material's own measured mean luminance, taken from the
 *     delivered files. Every tile is divided by its own brightness before it is
 *     blended, so a charcoal basalt world is not rendered darker than an ice
 *     world simply because its artwork is dark. This is what stops "subtle
 *     detail" from becoming "artificially dark terrain".
 *
 *  3. The high-passed amplitude is measured at load and the tile's contrast is
 *     lifted to a shared target, so smooth ice is not silent next to gritty
 *     basalt.
 *
 *  4. Sampling happens in *planetary* coordinates — the same longitude/latitude
 *     the terrain itself is generated from — so the grain on the sphere is the
 *     grain on the surface map at the same place. There is no screen-space
 *     overlay anywhere in this pipeline.
 *
 * The delivered tiles are the supplied 1024 × 1024 WebP originals, served as-is:
 * 1,523,296 bytes for all six (1.45 MB). They are decoded once into a fixed
 * 512 × 512 canvas rather than stored at source resolution — the sampler only ever
 * reads a normalised detail channel, so a 1024 px decode would cost 4 MB of
 * texture memory per biome for grain the surface cannot resolve. Transfer size and
 * resident size are therefore independent decisions, and the high-pass radius,
 * brightness normalisation and contrast calibration below are all calibrated to
 * the 512 decode and stay exactly as they were.
 */

export const MATERIAL_SIZE = 512;

/**
 * `luma` and `sigma` are measured from the delivered files, not assumed:
 *
 *   luma   mean luminance of the tile (the brightness normalisation term)
 *   sigma  standard deviation of its raw detail (its overall contrast)
 */
export const MATERIALS = {
  terrestrial: {
    label: "Earthy olive terrain",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f7f511a3fdfd25f3477661adc2ad728d_476278344910a021305af87f2d15f9aa_odyssey-terrestrial-albedo1.webp",
    bytes: 299358,
    luma: 0.373,
    sigma: 0.12,
  },
  desert: {
    label: "Sandy desert microtexture",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f01b9ae7e17dba4b8a4fe4b2ffc26c3c_6a8701fbbc46a35359f5798b5088b3bc_odyssey-desert-albedo1.webp",
    bytes: 265466,
    luma: 0.67,
    sigma: 0.061,
  },
  glacial: {
    label: "Glacial ice microtexture",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/23cf064a3f910eee707a5e7ad62f46e6_957dc27f997ef665828883d0a15b5215_odyssey-glacial-albedo1.webp",
    bytes: 125998,
    luma: 0.846,
    sigma: 0.036,
  },
  volcanic: {
    label: "Weathered charcoal basalt",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/69aab11ae23ebabe13831337808c7799_60733a969810f92d804a86eb9b0c614f_odyssey-volcanic-albedo1.webp",
    bytes: 318924,
    luma: 0.295,
    sigma: 0.157,
  },
  oceanic: {
    label: "Blue-grey mineral sandstone",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/971de4ffbad18522e2bc381cc013155b_765b14359668199fcb9f77c688793560_odyssey-oceanic-albedo1.webp",
    bytes: 259116,
    luma: 0.592,
    sigma: 0.067,
  },
  rocky: {
    label: "Extraterrestrial regolith",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/7a9cdbc502dcee330add497a40ac47ef_0ab5d7b067aa69481be0f379b74f6057_odyssey-rocky-albedo1.webp",
    bytes: 254434,
    luma: 0.483,
    sigma: 0.083,
  },
};

export const MATERIAL_IDS = Object.keys(MATERIALS);

/**
 * How much of the tile each level of detail shows.
 *
 * Distance does not mean "less texture" so much as *coarser* texture: at orbital
 * range the tile is repeated a handful of times, so its features stay larger than
 * a pixel and cannot alias into noise. Approaching multiplies the repeat count and
 * the strength together, which is what makes detail appear to resolve out of the
 * surface rather than fade in as a flat wash.
 */
const LOD = {
  sphere: { tiles: 5, alpha: 0.1 },
  approach: { tiles: 9, alpha: 0.3 },
  surface: { tiles: 24, alpha: 0.62 },
};

export const materialLod = (tier) => LOD[tier] || LOD.surface;

/** Target standard deviation for every tile's high-passed detail. */
const TARGET_SIGMA = 0.085;
/**
 * The blur radius that separates grain from blotches, in tile pixels.
 *
 * A tile is repeated 24 times across the surface, so one tile is only ~53 map
 * pixels wide: the slow patches inside the photograph are 10–30 map pixels across
 * and read as blotches once multiplied over a planet. Blurring at roughly a fifth
 * of the tile removes exactly those and leaves the speckle.
 */
const HIGH_PASS_RADIUS = 96;

const CACHE = new Map();
const MAX_DECODED = 3;
const listeners = new Set();
let tick = 0;

const idFor = (biomeId) => (MATERIALS[biomeId] ? biomeId : "terrestrial");

/** Components re-render when a tile finishes decoding. */
export function subscribeMaterials(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const materialTick = () => tick;

function notify() {
  tick += 1;
  listeners.forEach((listener) => listener(tick));
}

/** Keep only the worlds in play: current, likely next, and one warm spare. */
function boundCache() {
  if (CACHE.size <= MAX_DECODED) return;
  const ready = [...CACHE.entries()].filter(([, entry]) => entry.status !== "loading");
  ready.sort((a, b) => a[1].used - b[1].used);
  while (CACHE.size > MAX_DECODED && ready.length) {
    const [id] = ready.shift();
    CACHE.delete(id);
  }
}

/**
 * Turn a tile into its own high-frequency detail, measured as it goes.
 *
 * Separable box blur, wrapped on both axes so the tile stays seamless, then the
 * difference between the tile and its blur. What is left is grain; what is thrown
 * away is the slow mottling that would have looked like weather on a desert and
 * would have revealed the tiling.
 */
function buildDetail(data, width, height, radius = HIGH_PASS_RADIUS) {
  const count = width * height;
  const luma = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const o = i << 2;
    luma[i] = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255;
  }

  const span = radius * 2 + 1;
  const horizontal = new Float32Array(count);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    let sum = 0;
    for (let k = -radius; k <= radius; k += 1) sum += luma[row + ((k % width) + width) % width];
    for (let x = 0; x < width; x += 1) {
      horizontal[row + x] = sum / span;
      sum += luma[row + ((x + radius + 1) % width)];
      sum -= luma[row + (((x - radius) % width) + width) % width];
    }
  }

  const blurred = new Float32Array(count);
  for (let x = 0; x < width; x += 1) {
    let sum = 0;
    for (let k = -radius; k <= radius; k += 1) sum += horizontal[((k % height) + height) % height * width + x];
    for (let y = 0; y < height; y += 1) {
      blurred[y * width + x] = sum / span;
      sum += horizontal[((y + radius + 1) % height) * width + x];
      sum -= horizontal[((((y - radius) % height) + height) % height) * width + x];
    }
  }

  const detail = new Float32Array(count);
  let sum = 0;
  let sum2 = 0;
  for (let i = 0; i < count; i += 1) {
    const value = luma[i] - blurred[i];
    detail[i] = value;
    sum += value;
    sum2 += value * value;
  }
  const mean = sum / count;
  const sigma = Math.sqrt(Math.max(0, sum2 / count - mean * mean));
  return { detail, mean, sigma };
}

/**
 * Load one biome's tile.
 *
 * Storage serves `access-control-allow-origin: *`, so the image is drawn into a
 * canvas and read back once — that single read is what lets the renderer sample
 * the material per pixel instead of pasting a tile over the picture. Any failure
 * (offline, blocked, decode error) leaves the world on its procedural render; it
 * is never retried in a loop and never blocks navigation.
 */
export function loadMaterial(biomeId) {
  const id = idFor(biomeId);
  const existing = CACHE.get(id);
  if (existing) {
    existing.used = Date.now();
    return existing.promise;
  }

  const entry = {
    status: "loading",
    detail: null,
    width: 0,
    height: 0,
    mean: 0,
    sigma: 0,
    gain: 1,
    luma: MATERIALS[id].luma,
    used: Date.now(),
  };

  entry.promise = new Promise((resolve) => {
    if (typeof window === "undefined" || typeof Image === "undefined") {
      entry.status = "idle";
      resolve(entry);
      return;
    }
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      try {
        // Decoded at one fixed size whatever the delivered file's dimensions: the
        // sampler only ever reads a normalised detail channel, so a 1024 px source
        // would cost 4 MB of texture memory per biome for detail the surface can
        // never resolve. This bounds the resident cost at 1 MB per tile and leaves
        // the choice of source resolution a pure transfer-size decision.
        const canvas = document.createElement("canvas");
        canvas.width = MATERIAL_SIZE;
        canvas.height = MATERIAL_SIZE;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, MATERIAL_SIZE, MATERIAL_SIZE);
        const shot = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const built = buildDetail(shot.data, shot.width, shot.height);
        entry.detail = built.detail;
        entry.width = shot.width;
        entry.height = shot.height;
        entry.mean = built.mean;
        entry.sigma = built.sigma;
        entry.gain = Math.min(2.6, Math.max(0.7, TARGET_SIGMA / Math.max(0.002, built.sigma)));
        entry.status = "ready";
      } catch (error) {
        entry.status = "error";
      }
      boundCache();
      notify();
      resolve(entry);
    };
    image.onerror = () => {
      entry.status = "error";
      notify();
      resolve(entry);
    };
    image.src = MATERIALS[id].url;
  });

  CACHE.set(id, entry);
  boundCache();
  return entry.promise;
}

/** Warm a set of worlds without waiting on any of them. */
export function preloadMaterials(biomeIds = []) {
  biomeIds.filter(Boolean).forEach((id) => loadMaterial(id));
}

/** The decoded tile, or null while it is still on its way. */
export function materialPixels(biomeId) {
  const entry = CACHE.get(idFor(biomeId));
  return entry && entry.status === "ready" ? entry : null;
}

/**
 * Normalised detail at a point, in planetary coordinates.
 *
 * `u` wraps (longitude), `v` is clamped (latitude). Horizontal wrap reads the
 * opposite edge instead of clamping, so the tile is continuous across the
 * longitudinal seam — the same seam the height field itself wraps across.
 *
 * Returns roughly -1…1, centred on zero by construction: a neutral blend leaves
 * the terrain exactly as the ramp drew it.
 */
export function sampleDetail(entry, u, v, tiles, phase = 0) {
  const { width, height, detail, mean, gain } = entry;
  const rows = Math.max(1, Math.round(tiles / 2));

  let mu = u * tiles + phase;
  mu -= Math.floor(mu);
  let mv = v * rows + phase * 0.37;
  mv -= Math.floor(mv);

  const fx = mu * (width - 1);
  const fy = mv * (height - 1);
  const x0 = fx | 0;
  const y0 = fy | 0;
  const x1 = x0 + 1 >= width ? 0 : x0 + 1;
  const y1 = y0 + 1 >= height ? height - 1 : y0 + 1;
  const ax = fx - x0;
  const ay = fy - y0;

  const row0 = y0 * width;
  const row1 = y1 * width;
  const top = detail[row0 + x0] + (detail[row0 + x1] - detail[row0 + x0]) * ax;
  const bottom = detail[row1 + x0] + (detail[row1 + x1] - detail[row1 + x0]) * ax;
  const value = ((top + (bottom - top) * ay) - mean) * gain;

  return value < -1 ? -1 : value > 1 ? 1 : value;
}

/** What the material cache is holding — reported by the blueprints and harness. */
export function materialStats() {
  return {
    cached: [...CACHE.entries()].map(([id, entry]) => ({
      id,
      status: entry.status,
      sigma: Number(entry.sigma.toFixed(4)),
      gain: Number(entry.gain.toFixed(2)),
    })),
    limit: MAX_DECODED,
    tick,
  };
}
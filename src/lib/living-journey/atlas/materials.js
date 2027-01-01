/**
 * Galactic Odyssey — hosted biome albedo materials.
 *
 * Six reusable tiles, one per biome. They are *detail*, never a surface map: the
 * height field still decides where every continent, coast and range is, and the
 * biome ramp still decides what colour that geography is. The tile only adds the
 * fine grain a generated field cannot invent — mineral speckle on basalt, crystal
 * on ice, grit in sand.
 *
 * Two decisions matter here:
 *
 *  1. `luma` is the material's own measured mean luminance, taken from the
 *     delivered files. It is the normalisation term: every tile is divided by its
 *     own brightness before it is blended, so a charcoal basalt world is not
 *     rendered darker than an ice world simply because its artwork is dark. This
 *     is what stops "subtle detail" from becoming "artificially dark terrain".
 *
 *  2. Sampling happens in *planetary* coordinates — the same longitude/latitude
 *     the terrain itself is generated from — so the grain on the sphere is the
 *     grain on the surface map at the same place. There is no screen-space
 *     overlay anywhere in this pipeline.
 *
 * The delivered tiles are 512 × 512 PNG (the supplied 1254 × 1254 PNGs, 3.6 MB
 * each, resampled once for delivery — 2.8 MB for all six instead of 21 MB).
 */

export const MATERIAL_SIZE = 512;

/**
 * `luma` and `sigma` are measured from the delivered files, not assumed:
 *
 *   luma   mean luminance of the tile (the brightness normalisation term)
 *   sigma  standard deviation of its normalised detail (its actual contrast)
 *
 * The tiles differ fourfold in contrast — smooth ice against gritty basalt — so a
 * single blend strength would leave one world invisible and another noisy. `gain`
 * is derived from sigma to bring every tile to a comparable, modest amplitude.
 */
export const MATERIALS = {
  terrestrial: {
    label: "Earthy olive terrain",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/45e65f5ad275a5dbfb58a4cf48f8ec71_odyssey-terrestrial-albedo.png",
    bytes: 509822,
    luma: 0.373,
    sigma: 0.12,
  },
  desert: {
    label: "Sandy desert microtexture",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/939e2bce1cc2bca2159d9a30d8069b7f_odyssey-desert-albedo.png",
    bytes: 488532,
    luma: 0.67,
    sigma: 0.061,
  },
  glacial: {
    label: "Glacial ice microtexture",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/5b67a1f2b1ace0350f7de992b27d639d_odyssey-glacial-albedo.png",
    bytes: 400880,
    luma: 0.846,
    sigma: 0.036,
  },
  volcanic: {
    label: "Weathered charcoal basalt",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/36827b821ff60183a3b8cddf48a2d7fe_odyssey-volcanic-albedo.png",
    bytes: 525290,
    luma: 0.295,
    sigma: 0.157,
  },
  oceanic: {
    label: "Blue-grey mineral sandstone",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/2a7be5e8c59117226cc801dc64d8ed09_odyssey-oceanic-albedo.png",
    bytes: 484916,
    luma: 0.592,
    sigma: 0.067,
  },
  rocky: {
    label: "Extraterrestrial regolith",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/dbfd4d9a0d14484f54660945958a84a3_odyssey-rocky-albedo.png",
    bytes: 482318,
    luma: 0.483,
    sigma: 0.083,
  },
};

/** Bring every tile to a comparable amplitude, without turning ice into gravel. */
const gainFor = (sigma) => Math.min(1.7, Math.max(0.85, 0.1 / Math.max(0.01, sigma)));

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
  sphere: { tiles: 5, alpha: 0.06 },
  approach: { tiles: 9, alpha: 0.16 },
  surface: { tiles: 24, alpha: 0.3 },
};

export const materialLod = (tier) => LOD[tier] || LOD.surface;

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
    data: null,
    width: 0,
    height: 0,
    luma: MATERIALS[id].luma,
    gain: gainFor(MATERIALS[id].sigma),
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
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth || MATERIAL_SIZE;
        canvas.height = image.naturalHeight || MATERIAL_SIZE;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const shot = ctx.getImageData(0, 0, canvas.width, canvas.height);
        entry.data = shot.data;
        entry.width = shot.width;
        entry.height = shot.height;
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
 * Returns roughly -1…1: 0 is the tile's own average, so a neutral blend leaves
 * the terrain exactly as the ramp drew it.
 */
export function sampleDetail(entry, u, v, tiles, phase = 0) {
  const { width, height, data, luma } = entry;
  const gain = entry.gain || 1;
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

  const i00 = (y0 * width + x0) << 2;
  const i10 = (y0 * width + x1) << 2;
  const i01 = (y1 * width + x0) << 2;
  const i11 = (y1 * width + x1) << 2;

  const l00 = 0.2126 * data[i00] + 0.7152 * data[i00 + 1] + 0.0722 * data[i00 + 2];
  const l10 = 0.2126 * data[i10] + 0.7152 * data[i10 + 1] + 0.0722 * data[i10 + 2];
  const l01 = 0.2126 * data[i01] + 0.7152 * data[i01 + 1] + 0.0722 * data[i01 + 2];
  const l11 = 0.2126 * data[i11] + 0.7152 * data[i11 + 1] + 0.0722 * data[i11 + 2];

  const top = l00 + (l10 - l00) * ax;
  const bottom = l01 + (l11 - l01) * ax;
  const raw = (top + (bottom - top) * ay) / 255;

  // Divide by the tile's own mean so the result is centred on zero whatever the
  // artwork's exposure happens to be, then lift its contrast to the shared target.
  const detail = (raw / luma - 1) * gain;
  return detail < -1 ? -1 : detail > 1 ? 1 : detail;
}

/** What the material cache is holding — reported by the blueprints and harness. */
export function materialStats() {
  return {
    cached: [...CACHE.entries()].map(([id, entry]) => ({ id, status: entry.status })),
    limit: MAX_DECODED,
    tick,
  };
}
/**
 * Planetary identity — the shared source of a world's look.
 *
 * This module is the reason a planet and its surface map are the same place. A
 * chapter's stable key produces one seed; that seed produces one height field;
 * and that height field is what every level of detail reads — the distant
 * sphere, the approach body and the geographic surface alike. Nothing here is
 * randomised per render, so a world never changes between a reload, a resize or
 * a navigation.
 *
 * The *look* is not authored per chapter: it is composed from a reusable biome
 * profile (`biomes.js`) plus this chapter's seed. Two chapters in the same biome
 * are still two different worlds, because their terrain — not their palette —
 * differs.
 *
 * It carries no journey logic: status, eligibility and completion stay in
 * `progress.js`, and this module never asks about them.
 */

import { clamp01, fbm3, hashString, lerp, mulberry32, smoothstep } from "./noise";
import { BIOMES, BIOME_IDS, biomeFor } from "./biomes";
import { formationAt } from "./formations";

/**
 * Palette profiles, derived from the biome library so there is exactly one place
 * a colour is defined. `sea` is the biome's water level, `palette` the land ramp
 * the surface colour function reads.
 */
export const PROFILES = BIOME_IDS.reduce((out, id) => {
  const biome = BIOMES[id];
  const m = biome.materials;
  out[id] = {
    label: biome.label,
    sea: biome.water.level,
    palette: {
      deep: m.deep,
      shallow: m.shelf,
      coast: m.shore,
      low: m.plain,
      mid: m.upland,
      high: m.highland,
      peak: m.peak,
      ice: biome.ice.color,
    },
    atmosphere: biome.atmosphere.tint,
    atmosphereStrength: biome.atmosphere.strength,
    cloud: biome.clouds.coverage,
  };
  return out;
}, {});

/** Feature names, combined deterministically — a settlement never repeats a name. */
const NAMES = [
  "Meridian", "Vela", "Halcyon", "Kepler", "Aster", "Cinder", "Nimbus", "Orion",
  "Thalassa", "Ember", "Lyra", "Corvus", "Sable", "Ionia", "Tethys", "Rune",
  "Calder", "Onyx", "Sirocco", "Lumen", "Boreal", "Quill", "Tarn", "Ardent",
];
const FEATURES = [
  "Station", "Outpost", "Observatory", "Settlement", "Spaceport",
  "Ridge", "Basin", "Array", "Haven", "Landing",
];

const fieldCache = new Map();
let lastFieldKey = null;
let lastField = null;

/**
 * The resolution the terrain is generated at, then sampled from.
 *
 * This number is the ceiling on how much geography a district close-up can show:
 * the surface map is drawn by sampling this field, so a camera magnified three
 * times sees each cell three times larger. At 240 × 135 a district read as a soft
 * wash, because one cell covered roughly eleven screen pixels — the landforms
 * were there, but coarser than the eye could resolve. 400 × 225 halves that,
 * which is what makes a mesa edge and a crater rim legible at district scale
 * while still costing a single build per world.
 */
export const FIELD = { width: 400, height: 225 };

/** How many worlds' fields stay resident: current, neighbours, and a spare. */
const MAX_FIELDS = 6;

function boundFieldCache() {
  while (fieldCache.size > MAX_FIELDS) {
    fieldCache.delete(fieldCache.keys().next().value);
  }
}

/**
 * A chapter's planetary identity. Pure and deterministic: the same key always
 * produces the same world, on every device and every reload.
 */
export function identityFor(chapterKey, options = {}) {
  const seed = hashString(chapterKey);
  const rng = mulberry32(seed);

  // The biome is chosen by the seed, with an optional hint so a caller can
  // deliberately keep a family of worlds apart without hard-coding any chapter.
  const biomeId = options.profile && BIOMES[options.profile]
    ? options.profile
    : BIOME_IDS[Math.floor(rng() * BIOME_IDS.length)];
  const biome = biomeFor(biomeId);
  const profile = PROFILES[biomeId];

  const tilt = -0.42 + rng() * 0.84;
  const rotation = rng() * Math.PI * 2;
  const noiseScale = 2.1 + rng() * 1.9;
  const seaBias = -0.05 + rng() * 0.1;
  const ridge = 0.35 + rng() * 0.5;

  // Per-world variation inside the biome, so two terrestrial worlds are not the
  // same recipe: roughness, ice reach and cloud density all drift a little.
  const roughness = clamp01(biome.roughness + (rng() * 0.18 - 0.09));
  const iceExtent = clamp01(biome.ice.extent + (rng() * 0.1 - 0.05));
  const cloudiness = clamp01(biome.clouds.coverage + (rng() * 0.16 - 0.08));

  // Names and features are each drawn without replacement, so a world with a
  // hundred activities still has 24 × 10 distinct settlement names to spend
  // before any designator is needed.
  const shuffle = (source) => {
    const out = [...source];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const namePool = shuffle(NAMES);
  const featurePool = shuffle(FEATURES);
  const names = featurePool.map((feature, i) => `${namePool[i % namePool.length]} ${feature}`);

  return {
    id: `atlas-world:${chapterKey}`,
    chapterKey,
    seed,
    biomeId,
    biome,
    profileId: biomeId,
    profile,
    label: biome.label,
    tilt,
    rotation,
    noiseScale,
    seaBias,
    ridge,
    seaLevel: clamp01(profile.sea + seaBias),
    palette: profile.palette,
    atmosphere: profile.atmosphere,
    atmosphereStrength: profile.atmosphereStrength,
    cloudiness,
    /** Render levers the visual system reads, all from the reusable biome. */
    clouds: { ...biome.clouds, coverage: cloudiness },
    lighting: biome.lighting,
    roughness,
    waterSpecular: biome.water.specular,
    iceExtent,
    detail: biome.detail,
    settlementNames: names,
    namePool,
    featurePool,
  };
}

/** Scratch record so the per-sample path allocates nothing. */
const SAMPLE = { height: 0, cover: 0 };

/**
 * One point of the world: how high it stands, and what grows or flowed there.
 *
 * Three layers, in this order:
 *
 *   1. **Continents** — a low-frequency field deciding where land exists at all,
 *      so a world has a few large masses rather than noise everywhere.
 *   2. **Relief** — layered on top, so a continent has structure instead of being
 *      a flat shape.
 *   3. **Formations** — named landforms from `formations.js` (ranges, mesas,
 *      calderas, island chains, craters), weighted by how far inland the point is
 *      so the coast the continents drew is preserved.
 *
 * `cover` is colour only: canopy or fresh basalt. It never enters the height, so
 * a forest costs the terrain nothing and cannot move a settlement.
 *
 * Returns the shared scratch record — read it immediately, do not retain it.
 */
export function sampleWorld(identity, u, v) {
  const lon = u * Math.PI * 2;
  const lat = (0.5 - v) * Math.PI;
  const cosLat = Math.cos(lat);
  const px = cosLat * Math.cos(lon);
  const py = Math.sin(lat);
  const pz = cosLat * Math.sin(lon);
  const s = identity.noiseScale;
  const continents = identity.detail?.continents || 1.7;
  const weight = identity.detail?.relief ?? 0.24;

  const masses = fbm3(identity.seed, px * continents, py * continents, pz * continents, 3, 0.5, 2);
  const relief = fbm3(identity.seed + 7717, px * s, py * s, pz * s, 4, 0.5, 2.03);

  let h = masses * (1 - weight) + relief * weight;

  // A gentle equator-to-pole fall keeps poles colder and seas wider at the top.
  const polar = smoothstep(0.3, 0.5, Math.abs(v - 0.5));
  h -= polar * 0.06;

  // 0 at the waterline, 1 well inland. Landforms fade out across the shore band,
  // which is what keeps a coastline where the continent field put it.
  const shore = smoothstep(identity.seaLevel - 0.01, identity.seaLevel + 0.07, h);
  const formed = formationAt(identity, px, py, pz, shore);
  const amp = identity.detail?.formation ?? 0.7;

  SAMPLE.height = clamp01(h + formed.relief * amp * (0.25 + 0.75 * shore));
  SAMPLE.cover = formed.cover;
  return SAMPLE;
}

/**
 * The terrain height at a point on the sphere, as longitude/latitude in 0…1.
 * 0 is the deepest ocean floor, 1 the highest peak.
 */
export function heightAt(identity, u, v) {
  return sampleWorld(identity, u, v).height;
}

/**
 * The cached height field a view samples instead of recomputing per pixel.
 *
 * Built once per world and then read by every level of detail — the sphere's
 * colour table, the approach body, the surface map and the district close-up all
 * draw the same geography from this one array, which is the reason a descent
 * never changes the world underneath it. Bounded, so a long journey cannot hold
 * every planet it has ever shown.
 */
export function fieldFor(identity) {
  const key = `${identity.id}:${identity.seed}`;
  const hit = fieldCache.get(key);
  if (hit) return hit;

  const { width, height } = FIELD;
  const field = new Float32Array(width * height);
  const cover = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const sample = sampleWorld(identity, (x + 0.5) / width, v);
      field[row + x] = sample.height;
      cover[row + x] = sample.cover;
    }
  }
  const record = { width, height, field, cover };
  fieldCache.set(key, record);
  boundFieldCache();
  return record;
}

/**
 * The record for this world, remembered between reads.
 *
 * A render calls the accessors below per pixel, so the last world is held rather
 * than re-keyed on every read; a different world swaps it.
 */
function recordFor(identity) {
  const key = `${identity.id}:${identity.seed}`;
  if (key !== lastFieldKey) {
    lastFieldKey = key;
    lastField = fieldFor(identity);
  }
  return lastField;
}

/** Bilinear read of a channel of the cached field, in 0…1 surface coordinates. */
function bilinear(record, channel, u, v) {
  const { width, height } = record;
  const fx = clamp01(u) * (width - 1);
  const fy = clamp01(v) * (height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const a = channel[y0 * width + x0];
  const b = channel[y0 * width + x1];
  const c = channel[y1 * width + x0];
  const d = channel[y1 * width + x1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}

/** Bilinear read of the cached field's height, in 0…1 surface coordinates. */
export function fieldAt(identity, u, v) {
  const record = recordFor(identity);
  return bilinear(record, record.field, u, v);
}

/**
 * The colour-only cover at a point: +1 dense canopy, −1 fresh basalt, 0 neither.
 *
 * Kept out of the height field on purpose — vegetation and lava flows change what
 * the ground *looks* like, not how high it stands, and a settlement's footing must
 * not move because a forest grew beside it.
 */
export function coverAt(identity, u, v) {
  const record = recordFor(identity);
  return bilinear(record, record.cover, u, v);
}

export const isLand = (identity, u, v, margin = 0.015) =>
  fieldAt(identity, u, v) > identity.seaLevel + margin;

const RGB = new Map();
function rgbOf(hex) {
  const hit = RGB.get(hex);
  if (hit) return hit;
  const value = hex.replace("#", "");
  const parsed = [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
  RGB.set(hex, parsed);
  return parsed;
}

const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * The same blend, written into a caller-owned triple.
 *
 * A 1280×720 surface is 921,600 pixels and each one used to allocate two or three
 * throwaway arrays on the way to a colour. That is millions of short-lived objects
 * per render — the single largest source of GC pressure in the whole atlas — for a
 * result that is immediately copied into the pixel buffer. Writing into a reusable
 * triple produces the identical colour with no allocation at all. Blending into
 * `out` itself is safe: every channel is read before it is written.
 */
function mixInto(a, b, t, out) {
  out[0] = lerp(a[0], b[0], t);
  out[1] = lerp(a[1], b[1], t);
  out[2] = lerp(a[2], b[2], t);
  return out;
}

/**
 * The grain plane, split so a full render costs no trigonometry.
 *
 * `grainAt` multiplies a sine of (u, v) by a cosine of (v, u), which is four
 * trig calls per pixel — 3.7 million of them for one surface. Both factors are
 * separable:
 *
 *   sin(A + B) = sinA·cosB + cosA·sinB      A = u·63.7s,  B = v·21.3
 *   cos(C − D) = cosC·cosD + sinC·sinD      C = v·47.1s,  D = u·11.9
 *
 * so the four per-column terms and the four per-row terms are computed once and
 * the per-pixel cost falls to a handful of multiplies. The value is the same
 * function of (u, v) it always was, to within floating-point rounding — the
 * geography, the palette and the world's identity are untouched.
 */
export function grainPlan(identity, width, height) {
  const amount = identity.detail?.grain || 0;
  if (amount <= 0) return null;
  const s = identity.detail.grainScale || 1;

  const sinA = new Float64Array(width);
  const cosA = new Float64Array(width);
  const sinD = new Float64Array(width);
  const cosD = new Float64Array(width);
  for (let x = 0; x < width; x += 1) {
    const u = (x + 0.5) / width;
    sinA[x] = Math.sin(u * 63.7 * s);
    cosA[x] = Math.cos(u * 63.7 * s);
    sinD[x] = Math.sin(u * 11.9);
    cosD[x] = Math.cos(u * 11.9);
  }

  const sinB = new Float64Array(height);
  const cosB = new Float64Array(height);
  const sinC = new Float64Array(height);
  const cosC = new Float64Array(height);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    sinB[y] = Math.sin(v * 21.3);
    cosB[y] = Math.cos(v * 21.3);
    sinC[y] = Math.sin(v * 47.1 * s);
    cosC[y] = Math.cos(v * 47.1 * s);
  }

  return { amount, sinA, cosA, sinD, cosD, sinB, cosB, sinC, cosC };
}

/** One grain sample from a prepared plan — no trig, no allocation. */
export function grainSample(plan, x, y) {
  const a = plan.sinA[x] * plan.cosB[y] + plan.cosA[x] * plan.sinB[y];
  const b = plan.cosC[y] * plan.cosD[x] + plan.sinC[y] * plan.sinD[x];
  return a * b * plan.amount;
}

/** The two colour-only covers. Vegetation reads green, fresh basalt reads cool-dark. */
const CANOPY = [52, 96, 54];
const BASALT = [30, 26, 26];

/**
 * The fine surface grain of a biome. Deliberately a function of *world position*
 * rather than of pixel index, so the sphere, the approach body and the close
 * surface all carry the same texture at their own resolutions instead of each
 * inventing its own noise.
 */
export function grainAt(identity, u, v) {
  const amount = identity.detail?.grain || 0;
  if (amount <= 0) return 0;
  const s = identity.detail.grainScale || 1;
  return (
    Math.sin(u * 63.7 * s + v * 21.3) * Math.cos(v * 47.1 * s - u * 11.9) * amount
  );
}

/**
 * The surface colour at a point, given its height. Shared by every level of
 * detail, which is what keeps them visibly the same world.
 */
export function colorInto(identity, u, v, height, out, grain, cover) {
  const p = identity.palette;
  const h = height === undefined ? fieldAt(identity, u, v) : height;
  const sea = identity.seaLevel;

  if (h < sea) {
    const t = clamp01((sea - h) / Math.max(0.001, sea));
    mixInto(rgbOf(p.shallow), rgbOf(p.deep), Math.pow(t, 0.7), out);
    if (t < 0.16) mixInto(rgbOf(p.coast), out, t / 0.16, out);
  } else {
    const t = clamp01((h - sea) / Math.max(0.001, 1 - sea));
    if (t < 0.34) mixInto(rgbOf(p.low), rgbOf(p.mid), t / 0.34, out);
    else if (t < 0.72) mixInto(rgbOf(p.mid), rgbOf(p.high), (t - 0.34) / 0.38, out);
    else mixInto(rgbOf(p.high), rgbOf(p.peak), (t - 0.72) / 0.28, out);
  }

  // Ice caps are part of the world, not a lighting effect: they exist on the map.
  const extent = identity.iceExtent ?? 0.36;
  const polar = smoothstep(0.5 - extent, 0.5, Math.abs(v - 0.5));
  if (polar > 0) mixInto(out, rgbOf(p.ice), clamp01(polar * 1.15), out);

  // Cover — forest canopy or fresh basalt — is a colour, not a height: it changes
  // what the ground looks like without moving it. Confined to land so a dark
  // canopy never bleeds into open water.
  if (h >= sea) {
    const c = cover === undefined ? coverAt(identity, u, v) : cover;
    if (c > 0.02) mixInto(out, CANOPY, clamp01(c) * 0.62, out);
    else if (c < -0.02) mixInto(out, BASALT, clamp01(-c) * 0.55, out);
  }

  const g = grain === undefined ? grainAt(identity, u, v) : grain;
  if (g !== 0) {
    const k = 1 + g;
    out[0] *= k;
    out[1] *= k;
    out[2] *= k;
  }

  out[0] = Math.max(0, Math.min(255, out[0]));
  out[1] = Math.max(0, Math.min(255, out[1]));
  out[2] = Math.max(0, Math.min(255, out[2]));
  return out;
}

export function colorAt(identity, u, v, height) {
  return colorInto(identity, u, v, height, [0, 0, 0]);
}

/** How much of this world is land, for the report and for placement fallbacks. */
export function landRatio(identity, steps = 48) {
  let land = 0;
  let total = 0;
  for (let y = 0; y < steps; y += 1) {
    for (let x = 0; x < steps; x += 1) {
      total += 1;
      if (isLand(identity, (x + 0.5) / steps, (y + 0.5) / steps)) land += 1;
    }
  }
  return total ? land / total : 0;
}
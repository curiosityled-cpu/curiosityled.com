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

/** The resolution the terrain is generated at, then sampled from. */
export const FIELD = { width: 240, height: 135 };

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

/**
 * The terrain height at a point on the sphere, as longitude/latitude in 0…1.
 * 0 is the deepest ocean floor, 1 the highest peak.
 */
export function heightAt(identity, u, v) {
  const lon = u * Math.PI * 2;
  const lat = (0.5 - v) * Math.PI;
  const cosLat = Math.cos(lat);
  const px = cosLat * Math.cos(lon);
  const py = Math.sin(lat);
  const pz = cosLat * Math.sin(lon);
  const s = identity.noiseScale;
  const continents = identity.detail?.continents || 1.7;

  // Continents first: a low-frequency field decides where land exists at all, so
  // a world has a few large masses rather than noise scattered everywhere. Relief
  // is layered on top, so a continent has structure instead of being a flat shape.
  const masses = fbm3(identity.seed, px * continents, py * continents, pz * continents, 3, 0.5, 2);
  const relief = fbm3(identity.seed + 7717, px * s, py * s, pz * s, 4, 0.5, 2.03);

  let h = masses * (1 - (identity.detail?.relief ?? 0.24)) + relief * (identity.detail?.relief ?? 0.24);

  // A gentle equator-to-pole fall keeps poles colder and seas wider at the top.
  const polar = smoothstep(0.3, 0.5, Math.abs(v - 0.5));
  h -= polar * 0.06;

  return clamp01(h);
}

/** The cached height field a view samples instead of recomputing per pixel. */
export function fieldFor(identity) {
  const key = `${identity.id}:${identity.seed}`;
  const hit = fieldCache.get(key);
  if (hit) return hit;

  const { width, height } = FIELD;
  const field = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x += 1) {
      field[y * width + x] = heightAt(identity, (x + 0.5) / width, v);
    }
  }
  const record = { width, height, field };
  fieldCache.set(key, record);
  return record;
}

/** Bilinear read of the cached field, in 0…1 surface coordinates. */
export function fieldAt(identity, u, v) {
  // The record is looked up by key; a render calls this per pixel, so the last
  // world is remembered rather than re-keyed on every read.
  const key = `${identity.id}:${identity.seed}`;
  if (key !== lastFieldKey) {
    lastFieldKey = key;
    lastField = fieldFor(identity);
  }
  const { width, height, field } = lastField;
  const fx = clamp01(u) * (width - 1);
  const fy = clamp01(v) * (height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const a = field[y0 * width + x0];
  const b = field[y0 * width + x1];
  const c = field[y1 * width + x0];
  const d = field[y1 * width + x1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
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
export function colorAt(identity, u, v, height) {
  const p = identity.palette;
  const h = height === undefined ? fieldAt(identity, u, v) : height;
  const sea = identity.seaLevel;
  let color;

  if (h < sea) {
    const t = clamp01((sea - h) / Math.max(0.001, sea));
    color = mix(rgbOf(p.shallow), rgbOf(p.deep), Math.pow(t, 0.7));
    if (t < 0.16) color = mix(rgbOf(p.coast), color, t / 0.16);
  } else {
    const t = clamp01((h - sea) / Math.max(0.001, 1 - sea));
    color = t < 0.34
      ? mix(rgbOf(p.low), rgbOf(p.mid), t / 0.34)
      : t < 0.72
        ? mix(rgbOf(p.mid), rgbOf(p.high), (t - 0.34) / 0.38)
        : mix(rgbOf(p.high), rgbOf(p.peak), (t - 0.72) / 0.28);
  }

  // Ice caps are part of the world, not a lighting effect: they exist on the map.
  const extent = identity.iceExtent ?? 0.36;
  const polar = smoothstep(0.5 - extent, 0.5, Math.abs(v - 0.5));
  if (polar > 0) color = mix(color, rgbOf(p.ice), clamp01(polar * 1.15));

  const grain = grainAt(identity, u, v);
  if (grain !== 0) {
    const k = 1 + grain;
    color = [color[0] * k, color[1] * k, color[2] * k];
  }

  return [
    Math.max(0, Math.min(255, color[0])),
    Math.max(0, Math.min(255, color[1])),
    Math.max(0, Math.min(255, color[2])),
  ];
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
/**
 * Planetary identity — the shared source of a world's look.
 *
 * This module is the reason a planet and its surface map are the same place. A
 * chapter's stable key produces one seed; that seed produces one height field;
 * and that height field is what both the distant sphere and the close surface
 * read. Nothing here is randomised per render, so a world never changes between a
 * reload, a resize or a navigation.
 *
 * It carries no journey logic: status, eligibility and completion stay in
 * `progress.js`, and this module never asks about them.
 */

import { clamp01, fbm3, hashString, lerp, mulberry32, smoothstep } from "./noise";

/**
 * Terrain archetypes. Each is a whole look — sea colour, land ramp, ice, air —
 * so two chapters in the same profile still read as two different worlds because
 * their terrain, not their palette, differs.
 */
export const PROFILES = {
  terran: {
    label: "Terran",
    sea: 0.47,
    palette: {
      deep: "#0a2440", shallow: "#17587f", coast: "#3d8fa0",
      low: "#4c7a3d", mid: "#6d8c46", high: "#8b7a55", peak: "#cdc6b8", ice: "#eaf3fa",
    },
    atmosphere: "#7fb6ff",
    atmosphereStrength: 0.62,
    cloud: 0.38,
  },
  oceanic: {
    label: "Oceanic",
    sea: 0.63,
    palette: {
      deep: "#061a33", shallow: "#12557d", coast: "#2f8b9c",
      low: "#3f7a52", mid: "#5d8a58", high: "#8a8b64", peak: "#d6d2c4", ice: "#eaf4fb",
    },
    atmosphere: "#6fc3ff",
    atmosphereStrength: 0.72,
    cloud: 0.52,
  },
  arid: {
    label: "Arid",
    sea: 0.36,
    palette: {
      deep: "#2a1a12", shallow: "#6b4327", coast: "#9a6b3c",
      low: "#b07f4a", mid: "#c39a63", high: "#8d6a45", peak: "#e2d3b6", ice: "#f0ece2",
    },
    atmosphere: "#f0b078",
    atmosphereStrength: 0.42,
    cloud: 0.14,
  },
  frozen: {
    label: "Frozen",
    sea: 0.44,
    palette: {
      deep: "#0d2a3a", shallow: "#2c6c86", coast: "#79b3c4",
      low: "#c3d8e2", mid: "#d9e8ef", high: "#eef6fa", peak: "#ffffff", ice: "#f6fbff",
    },
    atmosphere: "#bfe6ff",
    atmosphereStrength: 0.58,
    cloud: 0.46,
  },
  verdant: {
    label: "Verdant",
    sea: 0.45,
    palette: {
      deep: "#07281f", shallow: "#14624a", coast: "#2f9c74",
      low: "#2f6b39", mid: "#4b8b3d", high: "#7d9a4a", peak: "#d3d6b4", ice: "#e6f4ec",
    },
    atmosphere: "#8fe0b0",
    atmosphereStrength: 0.55,
    cloud: 0.44,
  },
  volcanic: {
    label: "Volcanic",
    sea: 0.42,
    palette: {
      deep: "#2a0f0c", shallow: "#6b2313", coast: "#9c3d1e",
      low: "#4a3a36", mid: "#6b5148", high: "#8d6f60", peak: "#d8c2b0", ice: "#f0e6e0",
    },
    atmosphere: "#ff9a6a",
    atmosphereStrength: 0.5,
    cloud: 0.3,
  },
};

const PROFILE_IDS = Object.keys(PROFILES);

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

/** The resolution the terrain is generated at, then sampled from. */
export const FIELD = { width: 240, height: 135 };

/**
 * A chapter's planetary identity. Pure and deterministic: the same key always
 * produces the same world, on every device and every reload.
 */
export function identityFor(chapterKey, options = {}) {
  const seed = hashString(chapterKey);
  const rng = mulberry32(seed);

  // The profile is chosen by the seed, with an optional hint so a caller can
  // deliberately keep a family of worlds apart without hard-coding any chapter.
  const profileId = options.profile && PROFILES[options.profile]
    ? options.profile
    : PROFILE_IDS[Math.floor(rng() * PROFILE_IDS.length)];
  const profile = PROFILES[profileId];

  const tilt = -0.42 + rng() * 0.84;
  const rotation = rng() * Math.PI * 2;
  const noiseScale = 2.1 + rng() * 1.9;
  const seaBias = -0.05 + rng() * 0.1;
  const ridge = 0.35 + rng() * 0.5;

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
    profileId,
    profile,
    label: profile.label,
    tilt,
    rotation,
    noiseScale,
    seaBias,
    ridge,
    seaLevel: clamp01(profile.sea + seaBias),
    palette: profile.palette,
    atmosphere: profile.atmosphere,
    atmosphereStrength: profile.atmosphereStrength,
    cloudiness: profile.cloud,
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

  // Continents first: a low-frequency field decides where land exists at all, so
  // a world has a few large masses rather than noise scattered everywhere. Relief
  // is layered on top, so a continent has structure instead of being a flat shape.
  const continents = fbm3(identity.seed, px * 1.7, py * 1.7, pz * 1.7, 3, 0.5, 2);
  const relief = fbm3(identity.seed + 7717, px * s, py * s, pz * s, 4, 0.5, 2.03);

  let h = continents * 0.76 + relief * 0.24;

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
  const { width, height, field } = fieldFor(identity);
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
 * The surface colour at a point, given its height. Shared by the sphere table and
 * the surface map, which is what keeps the two visibly the same world.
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
  const polar = smoothstep(0.36, 0.5, Math.abs(v - 0.5));
  if (polar > 0) color = mix(color, rgbOf(p.ice), clamp01(polar * 1.15));

  return color;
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
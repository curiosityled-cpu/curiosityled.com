/**
 * Procedural geographic formations — the landmarks a world is known by.
 *
 * A continent field alone gives a planet shapes; it does not give it *places*.
 * This module layers named landform families on top of the continent field so a
 * learner descending onto a world recognises a mountain belt, a dune sea, a
 * caldera rim or an island chain — geography they can navigate by, rather than an
 * even wash of relief.
 *
 * Three rules make this safe to build on:
 *
 *  1. **Nothing here is an image.** Every formation is evaluated from the world's
 *     own seed at the point being drawn, so it exists at whatever resolution the
 *     caller samples — the distant sphere, the approach body, the surface map and
 *     the district close-up all read the same geometry at their own grain. There
 *     is no per-scale artwork to keep in sync, and no way for two scales to
 *     disagree about where a range is.
 *
 *  2. **Formations bend the relief, they do not redraw the coast.** The caller
 *     passes `shore`, which is 0 at the waterline and 1 well inland, and every
 *     term is weighted by it. A world keeps the coastline its continent field
 *     drew; what changes is how much structure stands inland. This is what lets a
 *     new landform family be added without moving a single settlement that was
 *     placed on a shore.
 *
 *  3. **Everything is deterministic and cheap.** Feature centres (craters,
 *     calderas, the axis an island chain follows) are drawn once per world from
 *     its seed and cached; per-sample work is a handful of noise reads and a few
 *     dot products. No allocation happens in the sampling path.
 *
 * The output is deliberately modest in amplitude. A range should read as a range
 * under relief shading, never as a wall that swallows the settlement standing on
 * it: `cover` carries the colour-only families (canopy, fresh basalt) so they
 * cost the height field nothing at all.
 */

import { fbm3, mulberry32, smoothstep, valueNoise3 } from "./noise";

/**
 * Ridged fractal noise: 0…1 with sharp crest lines near 1.
 *
 * Plain fbm gives rounded hills. Folding each octave about its midpoint
 * (`1 - |2n - 1|`) turns the field's zero crossings into ridges, which is what a
 * mountain belt actually is, and squaring sharpens the crest without adding
 * octaves.
 */
function ridged(seed, x, y, z, octaves = 3) {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o += 1) {
    const n = valueNoise3(seed + o * 917, x * freq, y * freq, z * freq);
    const crest = 1 - Math.abs(n * 2 - 1);
    sum += amp * crest * crest;
    norm += amp;
    amp *= 0.52;
    freq *= 2.13;
  }
  return sum / norm;
}

/** A point on the unit sphere, drawn from a seeded generator. */
function unitVector(rng) {
  const z = rng() * 2 - 1;
  const theta = rng() * Math.PI * 2;
  const r = Math.sqrt(Math.max(0, 1 - z * z));
  return [r * Math.cos(theta), z, r * Math.sin(theta)];
}

const FEATURE_CACHE = new Map();
const MAX_FEATURES = 16;

/**
 * A world's discrete features, drawn once from its seed.
 *
 * Craters, calderas and the axis an island chain follows are *places*, not
 * fields: they need a stable centre and a radius, and re-drawing them per sample
 * would both cost a generator call and let them drift. They are keyed by seed and
 * biome and bounded, so a long journey never accumulates them.
 */
function featuresFor(identity) {
  const key = `${identity.seed}:${identity.biomeId}`;
  const hit = FEATURE_CACHE.get(key);
  if (hit) return hit;

  const rng = mulberry32((identity.seed ^ 0x9e3779b9) >>> 0);
  const record = {
    axis: unitVector(rng),
    axis2: unitVector(rng),
    craters: Array.from({ length: 7 }, () => ({
      dir: unitVector(rng),
      radius: 0.16 + rng() * 0.46,
      depth: 0.45 + rng() * 0.55,
      rim: 0.35 + rng() * 0.65,
    })),
    calderas: Array.from({ length: 3 }, () => ({
      dir: unitVector(rng),
      radius: 0.2 + rng() * 0.36,
      depth: 0.5 + rng() * 0.5,
    })),
    phase: rng() * Math.PI * 2,
    duneAngle: rng() * Math.PI,
  };

  FEATURE_CACHE.set(key, record);
  if (FEATURE_CACHE.size > MAX_FEATURES) {
    FEATURE_CACHE.delete(FEATURE_CACHE.keys().next().value);
  }
  return record;
}

/**
 * Impact basins: a depressed floor inside a raised rim.
 *
 * `e` runs 0 at the centre to 1 at the rim, so the floor is cut by the first term
 * and the rim raised by the second. Both are smoothstep-shaped rather than
 * absolute, because a crater whose wall is a discontinuity aliases badly at every
 * scale except the one it was authored at.
 */
function basins(craters, count, px, py, pz, scale = 1) {
  let relief = 0;
  for (let i = 0; i < count; i += 1) {
    const c = craters[i];
    const dot = px * c.dir[0] + py * c.dir[1] + pz * c.dir[2];
    const cosR = Math.cos(c.radius);
    if (dot <= cosR) continue;
    const e = 1 - (dot - cosR) / (1 - cosR);
    relief -= c.depth * (1 - smoothstep(0.45, 0.9, e)) * scale;
    relief += c.rim * smoothstep(0.8, 0.94, e) * (1 - smoothstep(0.94, 1, e)) * scale;
  }
  return relief;
}

/** Calderas: the same ring, inverted — a rim with a deep collapsed centre. */
function calderas(features, px, py, pz) {
  let relief = 0;
  for (let i = 0; i < features.calderas.length; i += 1) {
    const c = features.calderas[i];
    const dot = px * c.dir[0] + py * c.dir[1] + pz * c.dir[2];
    const cosR = Math.cos(c.radius);
    if (dot <= cosR) continue;
    const e = 1 - (dot - cosR) / (1 - cosR);
    relief -= c.depth * (1 - smoothstep(0.25, 0.85, e)) * 0.9;
    relief += smoothstep(0.72, 0.9, e) * (1 - smoothstep(0.9, 1, e)) * 0.55;
  }
  return relief;
}

/**
 * One world's landform family at one point.
 *
 * `shore` is 0 at the waterline and 1 well inland; every term is weighted by it
 * so the coast the continent field drew survives the new relief.
 *
 * Returns the height contribution and a colour-only `cover` channel
 * (+1 canopy, −1 fresh basalt), which the ramp blends but the height field never
 * sees.
 */
export function formationAt(identity, px, py, pz, shore) {
  const seed = identity.seed;
  const f = featuresFor(identity);
  const biome = identity.biomeId;

  // Where formations are allowed to gather. A belt mask keeps ranges in belts
  // rather than sprinkled evenly, which is the difference between geography and
  // texture.
  const belt = fbm3(seed + 101, px * 1.15, py * 1.15, pz * 1.15, 2, 0.5, 2);

  let relief = 0;
  let cover = 0;

  switch (biome) {
    /* ── Terrestrial: ranges, valleys, drainage, forest ──────────────────── */
    case "terrestrial": {
      const ranges = ridged(seed + 11, px * 3.1, py * 3.1, pz * 3.1, 3);
      const rangeMask = smoothstep(0.44, 0.74, belt);
      relief += (ranges - 0.42) * 0.66 * rangeMask;

      const valleys = fbm3(seed + 29, px * 1.7, py * 1.7, pz * 1.7, 2, 0.5, 2);
      relief += (valleys - 0.5) * 0.22 * shore;

      // Drainage: where a mid-frequency field crosses its own midpoint, a river
      // runs. Carving the crossing rather than drawing a line means the channels
      // branch and merge the way water does.
      const drainage = fbm3(seed + 53, px * 4.4, py * 4.4, pz * 4.4, 3, 0.5, 2.1);
      const river = 1 - smoothstep(0, 0.05, Math.abs(drainage - 0.5));
      relief -= river * 0.15 * shore;

      cover = smoothstep(0.5, 0.74, fbm3(seed + 71, px * 2.4, py * 2.4, pz * 2.4, 2, 0.5, 2)) * shore;
      break;
    }

    /* ── Desert: mesas, canyons, dune seas, dry channels ─────────────────── */
    case "desert": {
      // Mesas: the field quantised into terraces, so each step is a cliff face
      // and each tread a plateau top.
      const plateau = fbm3(seed + 19, px * 2.2, py * 2.2, pz * 2.2, 3, 0.5, 2.05);
      const steps = 4;
      const raw = plateau * steps;
      const level = Math.floor(raw);
      const riser = smoothstep(0.82, 1, raw - level);
      relief += ((level + riser) / steps - 0.5) * 0.42 * smoothstep(0.38, 0.62, belt);

      // Canyons: deep, narrow, following the same crossing rule as rivers.
      const canyonField = fbm3(seed + 37, px * 3.4, py * 3.4, pz * 3.4, 3, 0.5, 2.1);
      const canyon = 1 - smoothstep(0, 0.038, Math.abs(canyonField - 0.5));
      relief -= canyon * 0.24;

      // Dune seas: an anisotropic wave, warped so crests curve instead of
      // reading as corduroy.
      const warp = fbm3(seed + 61, px * 1.9, py * 1.9, pz * 1.9, 2, 0.5, 2);
      const across = px * Math.cos(f.duneAngle) + pz * Math.sin(f.duneAngle);
      const dunes = Math.sin(across * 34 + warp * 7 + f.phase);
      relief += dunes * 0.055 * smoothstep(0.42, 0.7, belt) * shore;

      // Dry channels: shallow, broad, and clearly older than the canyons.
      const channelField = fbm3(seed + 83, px * 2.6, py * 2.6, pz * 2.6, 2, 0.5, 2);
      relief -= (1 - smoothstep(0, 0.07, Math.abs(channelField - 0.5))) * 0.09 * shore;
      break;
    }

    /* ── Glacial: ice ridges, frozen valleys, cirques ────────────────────── */
    case "glacial": {
      const ridges = ridged(seed + 13, px * 2.7, py * 2.7, pz * 2.7, 3);
      relief += (ridges - 0.4) * 0.5;

      const troughs = fbm3(seed + 31, px * 1.4, py * 1.4, pz * 1.4, 2, 0.5, 2);
      relief += (troughs - 0.5) * 0.26 * shore;

      // Cirques: small bowls scooped out at the head of a frozen valley.
      const cirque = 1 - smoothstep(0, 0.055, Math.abs(fbm3(seed + 47, px * 5.2, py * 5.2, pz * 5.2, 2, 0.5, 2) - 0.5));
      relief -= cirque * 0.09 * shore;
      break;
    }

    /* ── Volcanic: calderas, ridges, basalt flows ────────────────────────── */
    case "volcanic": {
      relief += calderas(f, px, py, pz);

      const ridges = ridged(seed + 17, px * 3.0, py * 3.0, pz * 3.0, 3);
      relief += (ridges - 0.44) * 0.5;

      // Basalt flows: a lobed sheet with a sharp leading edge — the positive
      // half is terrain, the whole of it darkens the ramp.
      const flowField = fbm3(seed + 41, px * 2.6, py * 2.6, pz * 2.6, 3, 0.5, 2.05);
      const flow = smoothstep(0.54, 0.6, flowField);
      relief += (flow - 0.34) * 0.24 * shore;
      cover = -flow * 0.9;
      break;
    }

    /* ── Oceanic: archipelagos and coastal formations ────────────────────── */
    case "oceanic": {
      // An island chain follows a great circle: the distance from the plane the
      // axis defines, so the chain curves across the globe instead of clustering.
      const band = Math.abs(px * f.axis[0] + py * f.axis[1] + pz * f.axis[2]);
      const chain = 1 - smoothstep(0.0, 0.26, band);
      const second = 1 - smoothstep(0.0, 0.16, Math.abs(px * f.axis2[0] + py * f.axis2[1] + pz * f.axis2[2]));
      relief += (chain * 0.9 + second * 0.4) * 0.34;

      // Individual islands: crests along the chain lift the sea floor above the
      // waterline, which is how an archipelago is made without redrawing a coast.
      const peaks = ridged(seed + 23, px * 5.4, py * 5.4, pz * 5.4, 3);
      relief += (peaks - 0.5) * 0.5 * chain;

      // Coastal shelves: a shallow step just off the land, so a coast has depth
      // rather than a hard edge.
      relief += (0.5 - Math.abs(shore - 0.32)) * 0.1;
      break;
    }

    /* ── Rocky: impact basins, escarpments, fault lines, ridges ──────────── */
    case "rocky": {
      relief += basins(f.craters, 7, px, py, pz, 1);

      // Escarpments: a stepped fault block along a seeded plane. Quantising one
      // axis gives a straight cliff line with terraces behind it.
      const plane = px * f.axis[0] + py * f.axis[1] + pz * f.axis[2];
      const blocks = 3;
      const raw = (plane * 0.5 + 0.5) * blocks;
      const level = Math.floor(raw);
      const riser = smoothstep(0.88, 1, raw - level);
      relief += ((level + riser) / blocks - 0.5) * 0.34;

      // Fault lines: narrow, straight, and deeper than a canyon.
      const fault = fbm3(seed + 67, px * 3.6, py * 3.6, pz * 3.6, 3, 0.5, 2.1);
      relief -= (1 - smoothstep(0, 0.03, Math.abs(fault - 0.5))) * 0.2;

      const ridges = ridged(seed + 89, px * 3.3, py * 3.3, pz * 3.3, 3);
      relief += (ridges - 0.46) * 0.42;
      break;
    }

    default:
      break;
  }

  return { relief, cover };
}
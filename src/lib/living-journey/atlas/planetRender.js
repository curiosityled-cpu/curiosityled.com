/**
 * Progressive planetary rendering — one geography, five levels of detail.
 *
 * Every level reads the *same* height field, which is the whole reason a descent
 * never feels like a swap. Each level differs only in how many samples it takes
 * and how much shading it adds:
 *
 *   sphere    96–160   lit disc, cloud bands, atmospheric rim
 *   approach  320–480  the same projection at four times the samples, with relief
 *                      shading, a specular sheen and a real cloud layer
 *   surface   1280     the geographic map, relief-shaded with coastlines
 *
 * The approach body is therefore not a magnified thumbnail: it is a genuinely
 * higher-resolution render of the same world, so coastlines and mountain ranges
 * survive the transition instead of being replaced by an unrelated picture.
 *
 * Surface detail comes from three things, in this order of importance:
 *
 *   1. the height field — it decides where land is, how high it stands and which
 *      way every slope faces;
 *   2. the biome ramp — it decides what colour that geography is;
 *   3. the hosted albedo tile — it adds the fine grain neither of the first two
 *      can invent, sampled in planetary coordinates and normalised by the tile's
 *      own measured brightness so no world is darkened by its artwork.
 *
 * Everything is cached per world and per tier, and every cache is bounded, so a
 * hundred-chapter journey never holds a hundred full-resolution surfaces.
 */

import { clamp01, lerp, smoothstep } from "./noise";
import { colorAt, fieldAt, FIELD, fieldFor } from "./planetIdentity";
import { materialLod, materialPixels, sampleDetail } from "./materials";
import { KEY_LIGHT, specular } from "./lighting";

const tableCache = new Map();
const discCache = new Map();
const surfaceCache = new Map();
const urlCache = new Map();

const TABLE = { width: 176, height: 88 };
const DETAIL_TABLE = { width: 352, height: 176 };

/** Bounded caches: large journeys stay inside a predictable memory budget. */
const LIMITS = { table: 90, disc: 90, surface: 8, url: 10, normal: 8 };

function bound(cache, limit) {
  if (cache.size <= limit) return;
  const excess = cache.size - limit;
  let removed = 0;
  for (const key of cache.keys()) {
    cache.delete(key);
    removed += 1;
    if (removed >= excess) break;
  }
}

/**
 * A fast bilinear reader over a world's cached field.
 *
 * `fieldAt` is the shared accessor and stays that way, but it looks its record up
 * by key on every call — which a million-pixel render cannot afford. This binds
 * the record once and reads the typed array directly. Longitude wraps, because
 * the field is generated from periodic noise and the map's seam must be as
 * continuous as the sphere's.
 */
function fieldReader(identity) {
  const { width: fw, height: fh, field } = fieldFor(identity);
  const fw1 = fw - 1;
  const fh1 = fh - 1;
  return (u, v) => {
    const fu = u - Math.floor(u);
    const fv = v < 0 ? 0 : v > 1 ? 1 : v;
    const fx = fu * fw1;
    const fy = fv * fh1;
    const x0 = fx | 0;
    const y0 = fy | 0;
    const x1 = x0 < fw1 ? x0 + 1 : 0;
    const y1 = y0 < fh1 ? y0 + 1 : fh1;
    const ax = fx - x0;
    const ay = fy - y0;
    const a = field[y0 * fw + x0];
    const b = field[y0 * fw + x1];
    const c = field[y1 * fw + x0];
    const d = field[y1 * fw + x1];
    return a + (b - a) * ax + (c - a) * ay + (a - b - c + d) * ax * ay;
  };
}

/** An equirectangular colour table, sampled by the disc projections. */
function colorTable(identity, detail = false) {
  const spec = detail ? DETAIL_TABLE : TABLE;
  const key = `${identity.id}:${detail ? "d" : "s"}`;
  const hit = tableCache.get(key);
  if (hit) return hit;

  const { width, height } = spec;
  const data = new Uint8ClampedArray(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const rgb = colorAt(identity, u, v, fieldAt(identity, u, v));
      const index = (y * width + x) * 3;
      data[index] = rgb[0];
      data[index + 1] = rgb[1];
      data[index + 2] = rgb[2];
    }
  }
  const record = { width, height, data };
  tableCache.set(key, record);
  bound(tableCache, LIMITS.table);
  return record;
}

function sampleTable(table, u, v) {
  const x = ((u % 1) + 1) % 1;
  const y = clamp01(v);
  const fx = x * (table.width - 1);
  const fy = y * (table.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(table.width - 1, x0 + 1);
  const y1 = Math.min(table.height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const at = (xx, yy) => {
    const i = (yy * table.width + xx) * 3;
    return [table.data[i], table.data[i + 1], table.data[i + 2]];
  };
  const top = at(x0, y0);
  const bottom = at(x0, y1);
  const rightTop = at(x1, y0);
  const rightBottom = at(x1, y1);
  return [
    lerp(lerp(top[0], rightTop[0], tx), lerp(bottom[0], rightBottom[0], tx), ty),
    lerp(lerp(top[1], rightTop[1], tx), lerp(bottom[1], rightBottom[1], tx), ty),
    lerp(lerp(top[2], rightTop[2], tx), lerp(bottom[2], rightBottom[2], tx), ty),
  ];
}

const hexToRgb = (hex) => {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
};

/**
 * Layered weather, as a coverage value.
 *
 * Three bands at different frequencies, each with its own threshold, so a world
 * has broad systems with wisps over them rather than one sine pattern stretched
 * across the globe. The result is lit by the same terminator as the ground, which
 * is what makes a cloud read as being *above* the surface rather than painted on.
 */
function cloudCover(identity, u, v, lambert) {
  const clouds = identity.clouds || { coverage: 0.4, opacity: 0.5, scale: 1 };
  const s = clouds.scale || 1;
  const rot = identity.rotation;

  const systems =
    Math.sin(u * Math.PI * 2 * 2.4 * s + rot) * 0.5 +
    Math.sin(v * Math.PI * 4.1 * s - rot * 0.6) * 0.3 +
    Math.sin((u + v) * Math.PI * 6.2 * s) * 0.2;

  const wisps =
    Math.sin(u * Math.PI * 2 * 6.1 * s - rot * 1.7) * 0.34 +
    Math.sin(v * Math.PI * 9.4 * s + rot * 0.9) * 0.26 +
    Math.sin((u * 1.4 + v * 2.6) * Math.PI * 7.7 * s) * 0.18;

  const cut = 1 - clouds.coverage;
  const broad = smoothstep(cut, 1, systems * 0.5 + 0.5);
  const fine = smoothstep(cut + 0.16, 1, wisps * 0.5 + 0.5);

  // A drifting offset in latitude gives the two layers parallax, so they read as
  // separate altitudes instead of one texture.
  const stack = broad * 0.78 + fine * 0.34;
  return clamp01(stack) * (0.45 + 0.55 * lambert);
}

/**
 * One disc projection, shared by the sphere and the approach body.
 *
 * `detail` turns on the extra work only the approach level can afford: relief
 * shading from the field gradient, a specular sheen on water and ice, and the
 * full layered cloud stack.
 */
function renderDisc(identity, size, options = {}) {
  const { detail = false, focus = null } = options;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);

  const table = colorTable(identity, detail);
  const air = hexToRgb(identity.atmosphere);
  const lighting = identity.lighting || { azimuth: -0.46, elevation: 0.4, ambient: 0.1, key: 0.86 };
  const clouds = identity.clouds || { coverage: 0.4, opacity: 0.5, scale: 1 };
  const roughness = identity.roughness ?? 0.5;
  const waterSpecular = identity.waterSpecular ?? 0.3;
  const seaLevel = identity.seaLevel;
  const contrast = identity.biome?.grade?.contrast ?? 1;

  const material = materialPixels(identity.biomeId);
  const lod = materialLod(detail ? "approach" : "sphere");
  const phase = (identity.rotation / (Math.PI * 2)) % 1;

  // Light from the biome's own key direction, slightly in front of the planet.
  const L = [lighting.azimuth, lighting.elevation, 0.8];
  const lLen = Math.hypot(L[0], L[1], L[2]);
  const lx = L[0] / lLen;
  const ly = L[1] / lLen;
  const lz = L[2] / lLen;

  // Which hemisphere faces the camera. Left alone, the world shows whatever its
  // own axial rotation puts forward — which is why a descent used to land on a
  // face that had nothing to do with where the learner was going. Given a focus
  // point, the body is turned so that point sits at the centre of the disc, and
  // therefore in the light: the district being landed in is the district the
  // learner watched the whole way down. The terrain, palette and lighting are
  // untouched; only the orientation of the same field changes.
  let cosTilt = Math.cos(identity.tilt);
  let sinTilt = Math.sin(identity.tilt);
  let cosRot = Math.cos(identity.rotation);
  let sinRot = Math.sin(identity.rotation);
  if (focus) {
    const lon = (focus.u - 0.5) * Math.PI * 2;
    const lat = (0.5 - focus.v) * Math.PI;
    const fx = Math.cos(lat) * Math.cos(lon);
    const fy = Math.sin(lat);
    const fz = Math.cos(lat) * Math.sin(lon);
    // Solved from the inverse projection below, so the focus point maps to the
    // disc centre: rot = asin(fx), tilt = atan2(-fy, fz).
    const rot = Math.asin(Math.max(-1, Math.min(1, fx)));
    if (Math.abs(Math.cos(rot)) > 1e-4) {
      const tilt = Math.atan2(-fy, fz);
      cosRot = Math.cos(rot);
      sinRot = Math.sin(rot);
      cosTilt = Math.cos(tilt);
      sinTilt = Math.sin(tilt);
    }
  }

  const radius = size / 2 - 0.5;
  const centre = size / 2;
  const fieldStep = 1 / FIELD.width;
  const read = fieldReader(identity);
  const cloudStrength = detail ? clouds.opacity : clouds.opacity * 0.6;

  for (let py = 0; py < size; py += 1) {
    const dy = (py + 0.5 - centre) / radius;
    for (let px = 0; px < size; px += 1) {
      const dx = (px + 0.5 - centre) / radius;
      const d2 = dx * dx + dy * dy;
      const index = (py * size + px) * 4;
      if (d2 > 1) {
        image.data[index + 3] = 0;
        continue;
      }

      const radial = Math.sqrt(d2);
      const nz = Math.sqrt(Math.max(0, 1 - d2));
      const cx = dx;
      const cy = -dy;
      const cz = nz;

      // Undo the planet's rotation about its axis, then its axial tilt.
      const rx = cx * cosRot + cz * sinRot;
      const rz = -cx * sinRot + cz * cosRot;
      const qy = cy * cosTilt - rz * sinTilt;
      const qz = cy * sinTilt + rz * cosTilt;

      const lat = Math.asin(Math.max(-1, Math.min(1, qy)));
      const lon = Math.atan2(qz, rx);
      const u = lon / (Math.PI * 2) + 0.5;
      const v = 0.5 - lat / Math.PI;

      const height = read(u, v);
      const base = sampleTable(table, u, v);
      const lambert = Math.max(0, cx * lx + cy * ly + cz * lz);

      let shade = lighting.ambient + lighting.key * Math.pow(lambert, 0.85);

      // The same albedo the surface will show, at this level's own grain.
      let matDetail = 0;
      if (material) {
        const land = smoothstep(seaLevel, seaLevel + 0.03, height);
        if (land > 0) {
          const polar = smoothstep(0.34, 0.5, Math.abs(v - 0.5));
          matDetail = sampleDetail(material, u, v, lod.tiles, phase) * land * (1 - polar * 0.55);
        }
      }

      if (detail) {
        // Relief: the gradient of the same field, in world space, lit from the
        // key direction. This is what makes ranges read on the approach body.
        const left = read(u - fieldStep, v);
        const right = read(u + fieldStep, v);
        const up = read(u, v - fieldStep);
        const down = read(u, v + fieldStep);
        const slopeX = (right - left) * 9;
        const slopeY = (down - up) * 9;
        const relief = 1 - slopeX * 0.34 + slopeY * 0.34;
        shade *= Math.max(0.7, Math.min(1.34, relief));

        // Specular sheen on open water and ice: roughness decides how tight.
        if (height < seaLevel) {
          const glint = Math.pow(Math.max(0, lambert), 8 + roughness * 26);
          shade += glint * waterSpecular * (1 - roughness) * 1.6;
        }
      }

      // A soft terminator, then limb darkening so the sphere reads as a body.
      const limb = Math.pow(nz, 0.34);
      let r = base[0] * shade * limb;
      let g = base[1] * shade * limb;
      let b = base[2] * shade * limb;

      if (matDetail !== 0) {
        const k = 1 + matDetail * lod.alpha;
        r *= k;
        g *= k;
        b *= k;
      }

      // Weather: layered, lit by the same terminator, thicker toward the limb
      // where the line of sight passes through more of it.
      if (cloudStrength > 0) {
        const depth = 0.78 + 0.34 * radial;
        const lit = clamp01(cloudCover(identity, u, v, lambert)) * cloudStrength * depth;
        r = lerp(r, 246, lit);
        g = lerp(g, 248, lit);
        b = lerp(b, 252, lit);
      }

      // Atmosphere: haze that deepens toward the limb, then a limb glow — the
      // band of scattered light at the very edge of the disc.
      const haze = smoothstep(0.74, 1, radial) * identity.atmosphereStrength * 0.3;
      if (haze > 0) {
        r = lerp(r, air[0], haze);
        g = lerp(g, air[1], haze);
        b = lerp(b, air[2], haze);
      }
      const rim = smoothstep(0.94, 1, radial);
      if (rim > 0) {
        const strength = rim * identity.atmosphereStrength * (0.4 + 0.6 * lambert);
        r = lerp(r, lerp(air[0], 255, 0.45), strength);
        g = lerp(g, lerp(air[1], 255, 0.45), strength);
        b = lerp(b, lerp(air[2], 255, 0.45), strength);
      }

      if (contrast !== 1) {
        r = (r - 128) * contrast + 128;
        g = (g - 128) * contrast + 128;
        b = (b - 128) * contrast + 128;
      }

      image.data[index] = r;
      image.data[index + 1] = g;
      image.data[index + 2] = b;
      image.data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Level 1 — the distant planet. Cheap enough that a hundred of them render.
 * Resolution is chosen from the marker's own size, never fixed at one value.
 */
export function sphereCanvas(identity, size = 128) {
  const tier = Math.max(72, Math.min(176, Math.round(size)));
  const key = `${identity.id}:s:${tier}:${materialPixels(identity.biomeId) ? "m" : "p"}`;
  const hit = discCache.get(key);
  if (hit) return hit;

  const canvas = renderDisc(identity, tier, { detail: false });
  if (!canvas) return null;
  discCache.set(key, canvas);
  bound(discCache, LIMITS.disc);
  return canvas;
}

/**
 * Level 2 — the approach body. The same world at four times the samples, with
 * relief, sheen and weather, so the descent is a resolution gain rather than a
 * magnification of a thumbnail.
 */
/**
 * The relief gradient of a world, computed once and then sampled.
 *
 * The surface used to read the field four extra times per pixel to derive its
 * own normals, which measured at 56% of a 1280x720 render (~330 ms of ~585 ms).
 * A slope is a property of the field, not of the camera, so it is calculated
 * once per world and reused. Geography, the land mask, the colour ramp and every
 * settlement coordinate are untouched — only how the same slopes are lit is
 * cached instead of recomputed.
 */
const normalCache = new Map();
function normalFieldFor(identity) {
  const key = `${identity.id}:${identity.seed}`;
  const hit = normalCache.get(key);
  if (hit) return hit;

  const read = fieldReader(identity);
  const width = FIELD.width;
  const height = FIELD.height;
  const gx = new Float32Array(width * height);
  const gy = new Float32Array(width * height);
  const sx = 1 / width;
  const sy = 1 / height;

  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const i = y * width + x;
      gx[i] = (read(u + sx, v) - read(u - sx, v)) * 26;
      gy[i] = (read(u, v + sy) - read(u, v - sy)) * 26;
    }
  }

  const field = { width, height, gx, gy };
  normalCache.set(key, field);
  bound(normalCache, LIMITS.normal);
  return field;
}

/** Bilinear read of the cached gradient, into a reused pair of numbers. */
const GRAD = { x: 0, y: 0 };
function sampleNormal(normals, u, v) {
  const width = normals.width;
  const height = normals.height;
  const x = u * width - 0.5;
  const y = v * height - 0.5;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const clampX = (value) => (value < 0 ? 0 : value > width - 1 ? width - 1 : value);
  const clampY = (value) => (value < 0 ? 0 : value > height - 1 ? height - 1 : value);
  const ax = clampX(x0);
  const bx = clampX(x0 + 1);
  const ay = clampY(y0);
  const by = clampY(y0 + 1);
  const i00 = ay * width + ax;
  const i10 = ay * width + bx;
  const i01 = by * width + ax;
  const i11 = by * width + bx;
  const gxTop = normals.gx[i00] * (1 - fx) + normals.gx[i10] * fx;
  const gxBottom = normals.gx[i01] * (1 - fx) + normals.gx[i11] * fx;
  const gyTop = normals.gy[i00] * (1 - fx) + normals.gy[i10] * fx;
  const gyBottom = normals.gy[i01] * (1 - fx) + normals.gy[i11] * fx;
  GRAD.x = gxTop * (1 - fy) + gxBottom * fy;
  GRAD.y = gyTop * (1 - fy) + gyBottom * fy;
  return GRAD;
}

export function approachCanvas(identity, size = 420, focus = null) {
  const tier = Math.max(240, Math.min(520, Math.round(size)));
  // The orientation is part of what the image is, so it is part of its key: the
  // same world approached from two districts is two different pictures.
  const focusKey = focus ? `${Math.round(focus.u)}x${Math.round(focus.v)}` : "default";
  const key = `${identity.id}:a:${tier}:${materialPixels(identity.biomeId) ? "m" : "p"}:${focusKey}`;
  const hit = discCache.get(key);
  if (hit) return hit;

  const canvas = renderDisc(identity, tier, { detail: true, focus });
  if (!canvas) return null;
  discCache.set(key, canvas);
  bound(discCache, LIMITS.disc);
  return canvas;
}

/**
 * Level 3 — the geographic surface: the same field, shaded by relief, with
 * coastlines and the biome's own water sheen.
 */
export function surfaceCanvas(identity, width = 1280) {
  const w = Math.min(1280, Math.max(480, Math.round(width)));
  const material = materialPixels(identity.biomeId);
  const key = `${identity.id}:surface:${w}:${material ? "m" : "p"}`;
  const hit = surfaceCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;

  const h = Math.max(270, Math.round(w * (9 / 16)));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h);

  const air = hexToRgb(identity.atmosphere);
  const read = fieldReader(identity);
  const normals = normalFieldFor(identity);
  const stepX = 1 / FIELD.width;
  const stepY = 1 / FIELD.height;
  const roughness = identity.roughness ?? 0.5;
  const waterSpecular = identity.waterSpecular ?? 0.3;
  const lighting = identity.lighting || { ambient: 0.1 };
  const contrast = identity.biome?.grade?.contrast ?? 1;
  const cloudiness = identity.cloudiness ?? 0.4;
  const lod = materialLod("surface");
  const phase = (identity.rotation / (Math.PI * 2)) % 1;

  for (let py = 0; py < h; py += 1) {
    const v = (py + 0.5) / h;
    for (let px = 0; px < w; px += 1) {
      const u = (px + 0.5) / w;
      const height = read(u, v);
      // Evaluated per pixel rather than read from the table: the ramp is what
      // draws the coastline, and an upscaled table rounds that edge off.
      const base = colorAt(identity, u, v, height);

      // Relief: the gradient of the same field, turned into a normal and lit by
      // the shared key, so a slope faces the same sun the settlements do.
      const grad = sampleNormal(normals, u, v);
      const gx = grad.x;
      const gy = grad.y;
      const nx = -gx * 0.55;
      const ny = -gy * 0.55;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const facing = (nx * KEY_LIGHT.x + ny * KEY_LIGHT.y + KEY_LIGHT.z) * inv;
      let shade = 0.72 + 0.46 * (0.06 + 0.94 * Math.max(0, facing));
      // Relief strength is per-biome. A mesa field and a cratered highland carry
      // steep enough slopes that full-strength shading starts to compete with the
      // settlements for the eye, so those worlds compress their shading toward
      // flat. The light direction, the terrain and the palette are untouched —
      // only how hard the slopes are lit changes.
      const shadeStrength = identity.biome?.shade ?? 1;
      if (shadeStrength !== 1) shade = 1 + (shade - 1) * shadeStrength;

      const isWater = height < identity.seaLevel;
      if (isWater) {
        // Seas are flat: their normal is the surface itself, so the highlight is
        // a single broad glint rather than a per-slope sparkle.
        const flat = { x: 0, y: 0, z: 1 };
        shade += specular(flat, roughness, waterSpecular) * 1.15;
      }

      // Coastline: a thin darker line right at the water's edge.
      const coast = smoothstep(0.02, 0, Math.abs(height - identity.seaLevel));

      // The hosted albedo, sampled in planetary coordinates and confined to land.
      let matDetail = 0;
      if (material && !isWater) {
        const land = smoothstep(identity.seaLevel, identity.seaLevel + 0.02, height);
        // Detail thins toward the poles, where an equirectangular tile is
        // stretched and would otherwise smear into streaks.
        const polar = smoothstep(0.36, 0.5, Math.abs(v - 0.5));
        matDetail = sampleDetail(material, u, v, lod.tiles, phase) * land * (1 - polar * 0.5);
      }

      // A light veil of weather, kept low so the geography stays legible.
      const veil = Math.max(0, Math.sin(u * 9.1 + v * 5.3 + identity.rotation)) * cloudiness * 0.11;

      const index = (py * w + px) * 4;
      let r = base[0] * shade;
      let g = base[1] * shade;
      let b = base[2] * shade;

      if (matDetail !== 0) {
        const k = 1 + matDetail * lod.alpha;
        r *= k;
        g *= k;
        b *= k;
      }

      r = lerp(r, 12, coast * 0.35);
      g = lerp(g, 22, coast * 0.35);
      b = lerp(b, 30, coast * 0.35);

      r = lerp(r, 255, veil);
      g = lerp(g, 255, veil);
      b = lerp(b, 255, veil);

      // Atmosphere at the very top of the map, so the surface meets the sky.
      const top = smoothstep(0.9, 1, v) * 0.35 + smoothstep(0.1, 0, v) * 0.35;
      r = lerp(r, air[0], top);
      g = lerp(g, air[1], top);
      b = lerp(b, air[2], top);

      if (contrast !== 1) {
        r = (r - 128) * contrast + 128;
        g = (g - 128) * contrast + 128;
        b = (b - 128) * contrast + 128;
      }

      // Ambient floor keeps the darkest biome readable under the UI chrome.
      const floor = lighting.ambient || 0.08;
      image.data[index] = r + 255 * floor * 0.06;
      image.data[index + 1] = g + 255 * floor * 0.06;
      image.data[index + 2] = b + 255 * floor * 0.06;
      image.data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  surfaceCache.set(key, canvas);
  bound(surfaceCache, LIMITS.surface);
  return canvas;
}

/**
 * The surface as a data URL, drawn once per world.
 *
 * The map is a background image rather than a canvas element so it always fills
 * its frame exactly: `cover` cannot be defeated by a canvas's intrinsic size, and
 * the camera can scale the whole layer without the picture drifting off it.
 */
export function surfaceUrl(identity, width = 1280) {
  const w = Math.min(1280, Math.max(480, Math.round(width)));
  const key = `${identity.id}:url:${w}:${materialPixels(identity.biomeId) ? "m" : "p"}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const canvas = surfaceCanvas(identity, w);
  const url = canvas ? canvas.toDataURL("image/jpeg", 0.92) : null;
  urlCache.set(key, url);
  bound(urlCache, LIMITS.url);
  return url;
}

/** The field's own resolution, exposed so placement can work at the same grain. */
export const TERRAIN = FIELD;

/** Test/blueprint helper: drop every cached canvas for a seed. */
export function clearRenderCache() {
  tableCache.clear();
  discCache.clear();
  surfaceCache.clear();
  urlCache.clear();
}

/** What the caches currently hold — reported by the blueprint and the harness. */
export function cacheStats() {
  return {
    tables: tableCache.size,
    discs: discCache.size,
    surfaces: surfaceCache.size,
    urls: urlCache.size,
    limits: LIMITS,
  };
}
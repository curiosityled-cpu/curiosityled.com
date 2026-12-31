/**
 * Planet rendering — the same world at two scales.
 *
 * `sphereCanvas` draws the distant planet as a lit sphere by projecting each
 * pixel onto the world's own terrain table. `surfaceCanvas` draws the close map
 * from the same table with relief shading. Because both read one height field,
 * the continents a learner sees on the sphere are the continents they land on —
 * that continuity is the whole point, and it costs no image assets.
 *
 * Canvas only; never called during render, and every result is cached by seed.
 */

import { clamp01, lerp, smoothstep } from "./noise";
import { colorAt, fieldAt, FIELD, fieldFor } from "./planetIdentity";

const tableCache = new Map();
const sphereCache = new Map();
const surfaceCache = new Map();
const urlCache = new Map();

const TABLE = { width: 176, height: 88 };

/** A small equirectangular colour table, sampled by the sphere projection. */
function colorTable(identity) {
  const key = identity.id;
  const hit = tableCache.get(key);
  if (hit) return hit;

  const { width, height } = TABLE;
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
 * A lit planet: orthographic projection of the terrain table, a terminator, limb
 * darkening and a thin atmospheric rim. Cached per seed and size, so fifty
 * planets cost fifty small draws once.
 */
export function sphereCanvas(identity, size = 128) {
  const key = `${identity.id}:${size}`;
  const hit = sphereCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const table = colorTable(identity);
  const air = hexToRgb(identity.atmosphere);

  // Light from the upper left, slightly in front of the planet.
  const L = [-0.46, 0.4, 0.79];
  const lLen = Math.hypot(L[0], L[1], L[2]);
  const lx = L[0] / lLen;
  const ly = L[1] / lLen;
  const lz = L[2] / lLen;

  const cosTilt = Math.cos(identity.tilt);
  const sinTilt = Math.sin(identity.tilt);
  const cosRot = Math.cos(identity.rotation);
  const sinRot = Math.sin(identity.rotation);

  const radius = size / 2 - 0.5;
  const centre = size / 2;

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

      const nz = Math.sqrt(Math.max(0, 1 - d2));
      // Camera space: x right, y up, z toward the viewer.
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

      const base = sampleTable(table, u, v);

      const lambert = Math.max(0, cx * lx + cy * ly + cz * lz);
      // A soft terminator, then limb darkening so the sphere reads as a body.
      const light = 0.1 + 0.92 * Math.pow(lambert, 0.85);
      const limb = Math.pow(nz, 0.34);

      let r = base[0] * light * limb;
      let g = base[1] * light * limb;
      let b = base[2] * light * limb;

      // Atmosphere: a rim glow that also softens the lit edge.
      const rim = smoothstep(0.72, 1, Math.sqrt(d2));
      if (rim > 0) {
        const strength = rim * identity.atmosphereStrength * (0.45 + 0.55 * lambert);
        r = lerp(r, air[0], strength * 0.8);
        g = lerp(g, air[1], strength * 0.8);
        b = lerp(b, air[2], strength * 0.8);
      }

      image.data[index] = r;
      image.data[index + 1] = g;
      image.data[index + 2] = b;
      image.data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  sphereCache.set(key, canvas);
  return canvas;
}

/**
 * The close surface: the same field, shaded by relief, with coastlines and a
 * light cloud veil. Internal resolution is capped because this is one world at a
 * time, not fifty.
 */
export function surfaceCanvas(identity, width = 1120, height = 630) {
  const key = `${identity.id}:surface`;
  const hit = surfaceCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;

  const w = Math.min(1280, Math.max(480, Math.round(width)));
  const h = Math.max(270, Math.round(w * (9 / 16)));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h);

  const air = hexToRgb(identity.atmosphere);
  const { width: fw, height: fh, field } = fieldFor(identity);
  const stepX = 1 / fw;
  const stepY = 1 / fh;

  for (let py = 0; py < h; py += 1) {
    const v = (py + 0.5) / h;
    for (let px = 0; px < w; px += 1) {
      const u = (px + 0.5) / w;
      const height = fieldAt(identity, u, v);
      const base = colorAt(identity, u, v, height);

      // Relief: the gradient of the same field, lit from the north west.
      const left = fieldAt(identity, u - stepX, v);
      const right = fieldAt(identity, u + stepX, v);
      const up = fieldAt(identity, u, v - stepY);
      const down = fieldAt(identity, u, v + stepY);
      const slopeX = (right - left) * 12;
      const slopeY = (down - up) * 12;
      const shade = Math.max(0.6, Math.min(1.4, 1 - slopeX * 0.55 + slopeY * 0.55));

      // Coastline: a thin darker line right at the water's edge.
      const coast = smoothstep(0.02, 0, Math.abs(height - identity.seaLevel));

      // A light veil of cloud, kept low so the geography stays legible.
      const cloud =
        Math.sin(u * 9.1 + identity.rotation) * 0.5 +
        Math.sin(v * 7.3 + identity.seed % 7) * 0.5;
      const veil = Math.max(0, cloud) * identity.cloudiness * 0.16;

      const index = (py * w + px) * 4;
      let r = base[0] * shade;
      let g = base[1] * shade;
      let b = base[2] * shade;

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

      image.data[index] = r;
      image.data[index + 1] = g;
      image.data[index + 2] = b;
      image.data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  surfaceCache.set(key, canvas);
  return canvas;
}

/**
 * The surface as a data URL, drawn once per world.
 *
 * The map is a background image rather than a canvas element so it always fills
 * its frame exactly: `cover` cannot be defeated by a canvas's intrinsic size, and
 * the camera can scale the whole layer without the picture drifting off it.
 */
export function surfaceUrl(identity, width = 1120) {
  const key = `${identity.id}:url`;
  if (urlCache.has(key)) return urlCache.get(key);
  const canvas = surfaceCanvas(identity, width);
  const url = canvas ? canvas.toDataURL("image/jpeg", 0.9) : null;
  urlCache.set(key, url);
  return url;
}

/** The field's own resolution, exposed so placement can work at the same grain. */
export const TERRAIN = FIELD;

/** Test/blueprint helper: drop every cached canvas for a seed. */
export function clearRenderCache() {
  tableCache.clear();
  sphereCache.clear();
  surfaceCache.clear();
  urlCache.clear();
}
/**
 * One key light for the whole atlas.
 *
 * The settlement sprites are painted lit from the upper left, slightly in front.
 * Terrain shading reads this same vector, so a ridge and the building standing on
 * it are lit by the same sun instead of disagreeing — which is the single most
 * common reason generated terrain and pasted artwork look like two pictures.
 *
 * It is a plain direction, not a per-world property: every world in the system
 * shares the star, so every world shares its key.
 */

export const KEY_LIGHT = { x: -0.5, y: -0.56, z: 0.66 };

/** Ground shadow offset that agrees with the key: down and to the right. */
export const SHADOW_OFFSET = { x: 0.22, y: 0.34 };

/**
 * A normal from a height field gradient, in image axes (x right, y down).
 * `strength` is how much relief this scale can afford to express.
 */
export function normalFromSlope(gx, gy, strength) {
  const nx = -gx * strength;
  const ny = -gy * strength;
  const length = Math.hypot(nx, ny, 1) || 1;
  return { x: nx / length, y: ny / length, z: 1 / length };
}

/** Diffuse term for a normal against the shared key, with an ambient floor. */
export function diffuse(n, ambient = 0.1) {
  const lambert = n.x * KEY_LIGHT.x + n.y * KEY_LIGHT.y + n.z * KEY_LIGHT.z;
  return ambient + (1 - ambient) * Math.max(0, lambert);
}

/**
 * Specular highlight for a surface facing the viewer.
 * Roughness tightens the lobe: 0 is wet stone, 1 is chalk.
 */
export function specular(n, roughness, strength) {
  if (strength <= 0) return 0;
  const hx = KEY_LIGHT.x;
  const hy = KEY_LIGHT.y;
  const hz = KEY_LIGHT.z + 1;
  const hlen = Math.hypot(hx, hy, hz) || 1;
  const dot = (n.x * hx + n.y * hy + n.z * hz) / hlen;
  if (dot <= 0) return 0;
  const shininess = 4 + (1 - roughness) * 120;
  return Math.pow(dot, shininess) * strength * (1 - roughness * 0.5);
}
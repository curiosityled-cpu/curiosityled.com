/**
 * Atlas camera — scale, not just zoom.
 *
 * The Living Atlas moves through four named scales rather than one continuous
 * zoom: the system, the approach to a planet, the planetary surface, and a
 * district on that surface. Naming them keeps the transition honest (each is a
 * real change of scale, not a crossfade between unrelated pictures) and gives
 * reduced motion a single place to collapse every duration to zero.
 *
 * Framing maths is reused from the existing spatial engine rather than rewritten.
 */

import { frameFor } from "../spatial/camera";
import { clamp } from "../spatial/geometry";

export const ATLAS_SCALES = {
  system: 1,
  approach: 0.62,
  surface: 1.15,
  district: 2.1,
};

/** Durations in ms. Nothing here exceeds the 750ms ceiling the lab works to. */
export const ATLAS_CAMERA = {
  approach: 700,
  settle: 520,
  district: 460,
  reduced: 0,
};

export function atlasDuration(kind, reduced) {
  if (reduced) return ATLAS_CAMERA.reduced;
  return ATLAS_CAMERA[kind] ?? ATLAS_CAMERA.settle;
}

/** The frame a planet surface opens on, before settling into its first district. */
export function surfaceEntryFrame(district) {
  if (!district) return { zoom: 1, left: 0, top: 0 };
  return frameFor({ x: district.x, y: district.y }, clamp(district.zoom * 0.86, 1, district.zoom));
}

/** The frame a district settles into. */
export function districtFrame(district) {
  if (!district) return { zoom: 1, left: 0, top: 0 };
  return frameFor({ x: district.x, y: district.y }, district.zoom);
}

/**
 * How far the system camera travels toward a planet before its surface opens.
 * The planet grows toward the viewer; the surface arrives at the moment it would
 * fill the frame, so the eye never loses the body it chose.
 */
export function approachFrame(planet, viewport = { width: 1200 }) {
  const stage = Math.max(320, viewport.width || 1200);
  const diameter = Math.max(180, Math.min(420, stage * 0.34));
  return {
    x: planet.x,
    y: planet.y,
    zoom: Math.max(1.4, Math.min(2.6, (stage * 0.9) / diameter)),
    diameter,
  };
}
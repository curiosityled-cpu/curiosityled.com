/**
 * The camera: framing maths and transition timing.
 *
 * A "frame" is the camera's position over an environment plate — how far in it is
 * zoomed and where its centre sits, both as percentages of the artwork. Because
 * the plate is rendered as a box scaled and offset by that frame, moving the
 * camera is just animating those three numbers, which is what keeps markers and
 * the pathway locked to the architecture while the view travels.
 *
 * Pure functions plus one timing table. No React here; `useSpatialCamera` holds
 * the state, and reduced motion resolves every duration to zero so nothing is
 * animated for a learner who asked for stillness.
 */

import { clamp, round } from "./geometry";

/** Durations in ms, all within the 450–750ms band the stage calls for. */
export const CAMERA = {
  /** Settling into a chapter environment from the journey world. */
  enter: 620,
  /** Travelling between activity zones inside one environment. */
  zone: 520,
  /** Pushing the journey world towards a chosen destination before it opens. */
  push: 440,
  /** Reduced motion: no travel, no settle. */
  reduced: 0,
};

export function durationFor(kind, reduced) {
  if (reduced) return CAMERA.reduced;
  return CAMERA[kind] ?? CAMERA.zone;
}

/**
 * The frame that centres `focal` (artwork %) at `zoom`, clamped so the camera
 * never travels past the edge of the plate and expose empty space beside it.
 */
export function frameFor(focal, zoom) {
  const point = focal || { x: 50, y: 50 };
  const scale = zoom || 2;
  return {
    zoom: scale,
    left: round(clamp(50 - point.x * scale, 100 - scale * 100, 0)),
    top: round(clamp(50 - point.y * scale, 100 - scale * 100, 0)),
  };
}

/**
 * The frame a chapter opens on, before it settles into the room.
 *
 * Entering a chapter is a move *through* the place, not a cut: the camera arrives
 * close to the environment's entry anchor, then eases out to the room the chapter
 * actually starts in. Both frames are on the same plate, so the travel reads as
 * walking in rather than as a new picture appearing. Reduced motion skips it —
 * the caller passes the room's own frame instead.
 */
export function entryFrameFor(environment, zone) {
  const entry = environment?.entryAnchor;
  if (!entry) return zone?.frame;
  // A short push, and never past the environment's own ceiling: the plates were
  // upscaled from a smaller native render, so the arrival must not magnify the
  // artwork beyond the sharpness the manifest allows.
  const limits = environment?.zoomLimits || { min: 1.6, max: 2.9 };
  const zoom = clamp((zone?.zoom || environment?.zoom || 2) + 0.35, limits.min, limits.max);
  return frameFor({ x: entry.x, y: entry.y }, zoom);
}

/** Where a focal point lands in the framed view — used to light the destination. */
export function focusIn(frame, focal) {
  return {
    x: round(frame.left + (focal?.x ?? 50) * frame.zoom),
    y: round(frame.top + (focal?.y ?? 50) * frame.zoom),
  };
}
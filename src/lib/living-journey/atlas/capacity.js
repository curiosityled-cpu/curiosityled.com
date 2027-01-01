/**
 * Spatial capacity, measured from what a learner can actually hit.
 *
 * A planet's *artwork* may be small, but its button is `size + 18` px, so a
 * 26 px world is a 44 px target. Layout therefore has to be spaced by the
 * interactive target — not by the artwork — or two worlds become one ambiguous
 * tap. That mistake is what let a large journey pile 44 px targets 31 px apart.
 *
 * Capacity is the number of destinations one Star System can hold at or above
 * the minimum accessible target size. Above it, the journey opens into sectors;
 * the targets themselves never shrink.
 */

/** Apple HIG / WCAG minimum for a touch target. */
export const MIN_TARGET = 44;

/** Clear space between two targets, so a near-miss is never ambiguous. */
export const TARGET_GAP = 12;

/** Breathing room from the stage edge, so no target is clipped. */
export const STAGE_PADDING = 16;

/** The stage a system is laid out in when no measurement is available. */
export const REFERENCE_STAGE = { width: 590, height: 332 };

/**
 * The interactive target a planet of this artwork size renders at.
 * Mirrors PlanetSphere: the button is `size + 18`.
 */
export const targetFor = (size) => Math.max(MIN_TARGET, size + 18);

/** The centre-to-centre pitch two neighbours need. */
export const pitchFor = (size) => targetFor(size) + TARGET_GAP;

/** How many columns and rows fit a stage at this pitch. */
export function gridFor(stage, size) {
  const pitch = pitchFor(size);
  const width = Math.max(0, (stage?.width ?? REFERENCE_STAGE.width) - STAGE_PADDING * 2);
  const height = Math.max(0, (stage?.height ?? REFERENCE_STAGE.height) - STAGE_PADDING * 2);
  return {
    pitch,
    cols: Math.max(1, Math.floor(width / pitch)),
    rows: Math.max(1, Math.floor(height / pitch)),
  };
}

/**
 * The most destinations one Star System can present at accessible sizes on this
 * stage. Never zero: a stage too small for even one cell still shows one world.
 */
export function capacityFor(stage, size) {
  const { cols, rows } = gridFor(stage, size);
  return Math.max(1, cols * rows);
}

/** How many sectors a journey of this size needs on this stage. */
export function sectorCountFor(count, stage, size) {
  const capacity = capacityFor(stage, size);
  return Math.max(1, Math.ceil(count / capacity));
}

/**
 * The stage a container actually offers, in CSS px, with the camera controls'
 * band removed — they sit over the top-right corner and a destination must not
 * be placed underneath them.
 */
export function measureStage(box) {
  const width = Math.max(0, Math.round(box?.width || 0));
  const height = Math.max(0, Math.round(box?.height || 0));
  if (!width || !height) return REFERENCE_STAGE;
  return { width, height };
}
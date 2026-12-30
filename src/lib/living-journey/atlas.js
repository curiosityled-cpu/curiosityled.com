/**
 * Atlas geometry for the Living Journey overview.
 *
 * The Atlas of Becoming reads the journey as a chart: one route, six stops, and
 * three regions of the year. This module holds only *where* the chart is drawn —
 * never what a chapter is or whether it is open. States, progress and gates all
 * come from `progress.js`, so the map can never disagree with the data.
 *
 * Coordinates are percentages of the map box, so the route stretches with the
 * chart instead of being pinned to one width.
 */

/** The word each chapter state is called on the chart. */
export const ATLAS_STATE_LABEL = {
  completed: "Completed",
  current: "Open now",
  available: "Open now",
  locked: "Not open yet",
  empty: "No activities",
};

/**
 * One segment per gap between consecutive stops, in the map's own percentage
 * space. Each is a standalone path so the light pulse can travel a single
 * segment — the one leaving the chapter the journey is asking for.
 */
export const ATLAS_SEGMENTS = [
  "M25.6 8 C38 3 55 3 68 8",
  "M68 8 C56 22 34 28 25.6 42",
  "M25.6 42 C38 37 55 47 68 42",
  "M68 42 C56 56 34 62 25.6 76",
  "M25.6 76 C38 71 55 81 68 76",
];

/** The whole trail, drawn as one etched line. */
export const ATLAS_PATH =
  "M25.6 8 C38 3 55 3 68 8 C56 22 34 28 25.6 42 C38 37 55 47 68 42 C56 56 34 62 25.6 76 C38 71 55 81 68 76";

/** Where the recommended stop's marker sits, per stop index. */
export const ATLAS_ANCHORS = [
  [25.6, 8],
  [68, 8],
  [25.6, 42],
  [68, 42],
  [25.6, 76],
  [68, 76],
];

/**
 * The segment the light pulse travels: the one leaving the recommended chapter,
 * so the moving light only ever runs along route that is open to the learner.
 */
export function pulseSegmentFor(recommendedIndex) {
  if (recommendedIndex < 0) return null;
  if (recommendedIndex < ATLAS_SEGMENTS.length) return ATLAS_SEGMENTS[recommendedIndex];
  return ATLAS_SEGMENTS[ATLAS_SEGMENTS.length - 1] || null;
}
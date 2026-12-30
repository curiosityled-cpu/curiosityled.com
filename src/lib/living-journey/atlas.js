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
  "M26 10 C40 4 56 4 68.5 10",
  "M68.5 10 C57 22 38 28 26 40",
  "M26 40 C40 35 56 45 68.5 40",
  "M68.5 40 C57 54 38 60 26 71",
  "M26 71 C40 66 56 76 68.5 71",
];

/** The whole trail, drawn as one dashed thread. */
export const ATLAS_PATH =
  "M26 10 C40 4 56 4 68.5 10 C57 22 38 28 26 40 C40 35 56 45 68.5 40 C57 54 38 60 26 71 C40 66 56 76 68.5 71";

/** Where each stop's marker sits, by its order in the journey. */
export const ATLAS_ANCHORS = [
  [26, 10],
  [68.5, 10],
  [26, 40],
  [68.5, 40],
  [26, 71],
  [68.5, 71],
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
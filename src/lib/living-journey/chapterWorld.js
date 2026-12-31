import { buildWorld, slotForChapter } from "@/lib/living-journey/worldPlacement";
import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";
import { spineFor, toPathD } from "@/lib/living-journey/livingPath";
import {
  MIN_MARKER_GAP,
  clamp,
  inFrame,
  round,
  routeLength,
  sampleAlong,
  toFrame,
} from "@/lib/living-journey/spatial/geometry";

/**
 * A chapter's own view of the Living Atlas theme.
 *
 * The overview decides which destination a chapter stands in; this module turns
 * that destination into a chapter-level environment: a focused frame centred on
 * the calibrated region, plus a route and activity positions derived from the
 * chapter's own activities.
 *
 * Activities follow the theme's own pathway through the frame — the Continuum
 * ribbon, the Alpine trail, the care corridor — so they read as stops along a
 * journey rather than a ring of icons. When a theme's spine does not pass through
 * this particular frame, a gentle serpentine stands in, which is still a path and
 * never a circle.
 *
 * Presentation only. It reads the authoritative rows to find where the chapter
 * was placed and returns artwork, framing, route and pin positions — never
 * status, eligibility or progress.
 *
 * The geometry itself lives in `spatial/geometry.js` so this view and the spatial
 * engine place a pin with one implementation.
 */

/**
 * How far into the theme's own artwork a chapter looks. The overview shows the
 * whole place; a chapter steps inside it, so the surroundings it crops away are
 * the point — the frame holds the destination, not the atlas.
 */
const DEFAULT_ZOOM = 2.4;
/**
 * The pin ceiling for the six themes that are not yet migrated to the spatial
 * engine. Continuum has no such ceiling: its capacity is derived from the
 * environment's anchors and the viewport (see `spatial/layout.js`).
 */
const MAX_SPATIAL_PINS = 12;

/** A readable fallback path when the theme's spine misses this frame. */
const SERPENTINE = [
  { x: 14, y: 26 },
  { x: 36, y: 21 },
  { x: 62, y: 26 },
  { x: 82, y: 40 },
  { x: 64, y: 56 },
  { x: 38, y: 62 },
  { x: 16, y: 72 },
];

/**
 * The theme's own pathway, clipped to what this frame actually shows.
 *
 * A clipped spine can be only a few points long — a short stub of corridor at
 * this zoom. Placing a chapter's whole set of activities along a stub would
 * stack them on top of each other, so a spine that cannot hold this many pins
 * with room between them gives way to the serpentine, which always can.
 */
function routeFor(template, frame, count) {
  const spine = spineFor(template)
    .map((point) => toFrame(point, frame))
    .filter((point) => inFrame(point));
  const needed = Math.max(0, count - 1) * MIN_MARKER_GAP;
  if (spine.length >= 2 && routeLength(spine) >= needed) return spine;
  return SERPENTINE.map((point) => ({ ...point }));
}

/**
 * The chapter's environment for a theme, or null when there is no artwork to show.
 * The region is resolved through the same placement the overview uses, so a
 * chapter entered from the atlas, from list mode or from a deep link lands in the
 * destination the learner actually saw.
 */
export function chapterWorldFor(row, rows, themeId) {
  const template = worldTemplateFor(themeId);
  if (!row || !template?.image) return null;

  const world = buildWorld(rows || [], template);
  const region = slotForChapter(world, row.chapter.key)?.slot || template.regions?.[0];
  if (!region) return null;

  const zoom = template.chapterZoom || DEFAULT_ZOOM;
  const frame = {
    zoom,
    left: round(clamp(50 - region.x * zoom, 100 - zoom * 100, 0)),
    top: round(clamp(50 - region.y * zoom, 100 - zoom * 100, 0)),
  };

  const missions = row.chapter.missions || [];
  const points = routeFor(template, frame, missions.length);
  const placeable = missions.length > 0 && missions.length <= MAX_SPATIAL_PINS;
  const positions = placeable ? sampleAlong(points, missions.length) : [];

  // Pin coordinates are in the *frame's* percentages: the pin layer is drawn over
  // the frame rather than inside the scaled plate, so a marker keeps its 26px dot
  // at any zoom and never moves when the plate settles.
  const zones = positions.map((position, index) => ({
    id: `pin-${missions[index].key}`,
    // `label` is the place the activity sits in, which the mission panel and list
    // mode name; `pinLabel` is the activity itself, for the pin's tooltip.
    label: region.label,
    pinLabel: missions[index].title,
    missionKey: missions[index].key,
    x: position.x,
    y: position.y,
    stepKeys: [missions[index].key],
  }));

  return {
    template,
    region,
    frame,
    focus: {
      x: round(toFrame({ x: region.x, y: region.y }, frame).x),
      y: round(toFrame({ x: region.x, y: region.y }, frame).y),
    },
    zones,
    // A Living Path is only ever drawn between real destinations — two or more
    // pinned activities. One activity stands alone, and a chapter with none shows
    // no functional route at all rather than a decorative one.
    route: zones.length >= 2 ? { d: toPathD(positions, 1000, 1000) } : null,
    note:
      missions.length > MAX_SPATIAL_PINS
        ? `${missions.length} activities sit in this place, so they are listed in the panel rather than crowded onto the artwork, and no pathway is drawn between places that cannot be shown.`
        : null,
  };
}

/**
 * The same row with its chapter's places replaced by the themed pins, so the
 * mission panel and list mode read one consistent set of places. Everything else
 * on the row — progress, gates, missions — is untouched.
 */
export function withChapterZones(row, zones) {
  return { ...row, chapter: { ...row.chapter, hotspots: zones } };
}
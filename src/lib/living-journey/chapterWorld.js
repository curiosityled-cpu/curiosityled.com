import { buildWorld, slotForChapter } from "@/lib/living-journey/worldPlacement";
import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";
import { spineFor, toPathD } from "@/lib/living-journey/livingPath";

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
 */

/**
 * How far into the theme's own artwork a chapter looks. The overview shows the
 * whole place; a chapter steps inside it, so the surroundings it crops away are
 * the point — the frame holds the destination, not the atlas.
 */
const DEFAULT_ZOOM = 2.4;
/**
 * Beyond this, pins would crowd each other and imply places that do not exist.
 * A full first week (ten activities) still reads along the pathway, so the limit
 * sits above the busiest real chapter rather than below it.
 */
const MAX_SPATIAL_PINS = 12;
/** The artwork's own ratio, used so distances are measured in real proportions. */
const ASPECT = 1672 / 941;
/** Keep pins and the route clear of the frame's own vignette. */
const SAFE = { min: 6, max: 94 };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round = (value) => Math.round(value * 100) / 100;

/** A point in plate percentages, expressed in the frame's percentages. */
const toFrame = (point, frame) => ({
  x: frame.left + point.x * frame.zoom,
  y: frame.top + point.y * frame.zoom,
});

const inFrame = (point) =>
  point.x >= SAFE.min && point.x <= SAFE.max && point.y >= SAFE.min && point.y <= SAFE.max;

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

/** The theme's own pathway, clipped to what this frame actually shows. */
function routeFor(template, frame) {
  const spine = spineFor(template)
    .map((point) => toFrame(point, frame))
    .filter(inFrame);
  if (spine.length >= 2) return spine;
  return SERPENTINE.map((point) => ({ ...point }));
}

/** Even spacing along the route, measured in the frame's real proportions. */
function sampleAlong(points, count) {
  if (!points.length || count <= 0) return [];
  if (count === 1) return [{ ...points[Math.floor(points.length / 2)] }];
  if (points.length < 2) return [{ ...points[0] }];

  const lengths = [];
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const dx = (points[index].x - points[index - 1].x) * ASPECT;
    const dy = points[index].y - points[index - 1].y;
    const length = Math.hypot(dx, dy);
    lengths.push(length);
    total += length;
  }
  if (!total) return [{ ...points[0] }];

  const placed = [];
  for (let index = 0; index < count; index += 1) {
    let target = ((index + 0.5) / count) * total;
    let step = 0;
    while (step < lengths.length - 1 && target > lengths[step]) {
      target -= lengths[step];
      step += 1;
    }
    const t = lengths[step] ? Math.min(1, target / lengths[step]) : 0;
    const from = points[step];
    const to = points[step + 1] || from;
    placed.push({
      x: round(from.x + (to.x - from.x) * t),
      y: round(from.y + (to.y - from.y) * t),
    });
  }
  return placed;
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
  const points = routeFor(template, frame);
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
    // A route is drawn only when there are stops on it: an empty chapter shows the
    // place itself rather than a path leading nowhere.
    route: placeable && points.length >= 2 ? { d: toPathD(points, 1000, 1000) } : null,
    note:
      missions.length === 0
        ? "This chapter has no activities configured yet, so there is nothing to place here."
        : missions.length > MAX_SPATIAL_PINS
          ? `${missions.length} activities sit in this place, so they are listed in the panel rather than crowded onto the artwork.`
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
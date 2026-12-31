/**
 * A chapter's own view of the Living Atlas theme.
 *
 * The overview decides which destination a chapter stands in; this module takes
 * that same destination and turns it into a chapter-level environment: a focused
 * frame centred on the calibrated region, plus activity pins whose geometry is
 * derived from the chapter's own activities rather than borrowed from another
 * world's coordinates.
 *
 * Presentation only. It reads the authoritative rows to find where the chapter
 * was placed and returns artwork, framing and pin positions — never status,
 * eligibility or progress.
 */
import { buildWorld, slotForChapter } from "@/lib/living-journey/worldPlacement";
import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";

/** Close enough to native resolution at desktop width to stay crisp at 1×. */
const DEFAULT_ZOOM = 1.6;
/** Beyond this, pins would crowd each other and imply places that do not exist. */
const MAX_SPATIAL_PINS = 6;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round = (value) => Math.round(value * 100) / 100;

/**
 * Pins sit on an ellipse just inside the chapter's own region, evenly spaced, so
 * any number of activities works without new artwork and no pin ever lands on
 * unrelated scenery.
 */
function zonesFor(region, missions) {
  if (!missions.length || missions.length > MAX_SPATIAL_PINS) return [];
  return missions.map((mission, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / missions.length;
    const ring = missions.length === 1 ? 0 : 0.78;
    return {
      id: `pin-${mission.key}`,
      // `label` is the place the activity sits in, which is what the mission panel
      // and list mode name; `pinLabel` is the activity itself, for the pin.
      label: region.label,
      pinLabel: mission.title,
      missionKey: mission.key,
      x: round(region.x + Math.cos(angle) * region.rx * ring),
      y: round(region.y + Math.sin(angle) * region.ry * ring),
      stepKeys: [mission.key],
    };
  });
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
  const missions = row.chapter.missions || [];

  return {
    template,
    region,
    frame: {
      zoom,
      left: round(clamp(50 - region.x * zoom, 100 - zoom * 100, 0)),
      top: round(clamp(50 - region.y * zoom, 100 - zoom * 100, 0)),
    },
    zones: zonesFor(region, missions),
    note:
      missions.length > MAX_SPATIAL_PINS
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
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
/** The plate width the default layout is computed against, in CSS pixels. */
const DEFAULT_PLATE_WIDTH = 1400;
/** A marker's own size, and the breathing room it needs around it, in CSS pixels. */
const PIN_TARGET = 44;
const PIN_GAP = 10;
/** Candidate positions: rings out from the region's centre, and angles around it. */
const RINGS = [0.46, 0.62, 0.78, 0.92];
const ANGLES = 16;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round = (value) => Math.round(value * 100) / 100;

/**
 * Collision-aware marker placement.
 *
 * Markers are laid out in the region's own ellipse, but only where each one can
 * actually be told apart from the last: the minimum centre distance is a real
 * 44 px target plus a gap, converted into image units through the plate width the
 * artwork is being drawn at. That makes the layout responsive — a phone-sized
 * plate fits fewer markers, and when the activities genuinely cannot be separated
 * the caller is told (`fits: false`) so it can offer the deck instead of
 * overcrowding the environment.
 *
 * The search is deterministic: rings outward, a fixed angle sequence, first
 * position that clears everything already placed. The same chapter and the same
 * width always produce the same positions, so markers never shuffle between
 * renders or hover states.
 */
export function layoutZones({ template, region, missions, plateWidth }) {
  const list = missions || [];
  const width = template?.width || 1672;
  const height = template?.height || 941;

  if (!template || !region || !list.length) {
    return { zones: [], fits: true, capacity: 0, minSeparation: 0 };
  }

  const plate = Math.max(260, plateWidth || DEFAULT_PLATE_WIDTH);
  const scale = plate / width;
  const minSeparation = (PIN_TARGET + PIN_GAP) / scale;

  const cx = (region.x / 100) * width;
  const cy = (region.y / 100) * height;
  const rx = (region.rx / 100) * width;
  const ry = (region.ry / 100) * height;

  const placed = [];
  const candidateRings = list.length === 1 ? [0] : RINGS;

  list.forEach((mission) => {
    let spot = null;
    for (const ring of candidateRings) {
      const steps = ring === 0 ? 1 : ANGLES;
      for (let step = 0; step < steps; step += 1) {
        const angle = -Math.PI / 2 + (step * 2 * Math.PI) / ANGLES;
        const px = cx + Math.cos(angle) * rx * ring;
        const py = cy + Math.sin(angle) * ry * ring;
        const clear = placed.every((other) => Math.hypot(other.px - px, other.py - py) >= minSeparation);
        if (clear) {
          spot = { px, py };
          break;
        }
      }
      if (spot) break;
    }
    if (spot) placed.push({ mission, ...spot });
  });

  // Either every activity gets its own place, or none are pinned: a partial set
  // would suggest the missing ones are somewhere the artwork does not show.
  const fits = placed.length === list.length && list.length <= MAX_SPATIAL_PINS;

  const zones = fits
    ? placed.map(({ mission, px, py }) => ({
        id: `pin-${mission.key}`,
        // `label` is the place the activity sits in, which is what the mission panel
        // and list mode name; `pinLabel` is the activity itself, for the marker.
        label: region.label,
        pinLabel: mission.title,
        missionKey: mission.key,
        x: round((px / width) * 100),
        y: round((py / height) * 100),
        stepKeys: [mission.key],
      }))
    : [];

  return { zones, fits, capacity: placed.length, minSeparation: round(minSeparation) };
}

/**
 * Which side of a marker its tooltip should open on: above by default, flipped
 * away from a neighbour that would otherwise be covered. Deterministic, so a
 * tooltip never jumps between renders while the pointer is still.
 */
export function tooltipSideFor(zone, zones = []) {
  if (!zone) return "top";

  // Is there another marker sitting in the way of that side?
  const blocked = (side) =>
    zones.some((other) => {
      if (other.id === zone.id) return false;
      if (side === "top") return Math.abs(other.x - zone.x) < 11 && other.y < zone.y;
      if (side === "bottom") return Math.abs(other.x - zone.x) < 11 && other.y > zone.y;
      if (side === "left") return Math.abs(other.y - zone.y) < 9 && other.x < zone.x;
      return Math.abs(other.y - zone.y) < 9 && other.x > zone.x;
    });

  // Above when there is room above, otherwise below; if a neighbour blocks that,
  // open to the roomier side instead. First clear side wins, so it is stable.
  const preferred = zone.y >= 34 ? "top" : "bottom";
  const opposite = preferred === "top" ? "bottom" : "top";
  const beside = zone.x < 50 ? "left" : "right";
  const order = [preferred, opposite, beside, beside === "left" ? "right" : "left"];

  return order.find((side) => !blocked(side)) || preferred;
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
  const layout = layoutZones({ template, region, missions });

  return {
    template,
    region,
    frame: {
      zoom,
      left: round(clamp(50 - region.x * zoom, 100 - zoom * 100, 0)),
      top: round(clamp(50 - region.y * zoom, 100 - zoom * 100, 0)),
    },
    ...layout,
    note: layout.fits
      ? null
      : `${missions.length} activities sit in this place, so they are shown as a deck below the artwork rather than crowded onto it.`,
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
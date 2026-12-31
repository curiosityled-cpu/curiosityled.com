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
import { spineFor } from "@/lib/living-journey/livingPath";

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
/** How far out from the region's centre the chapter's own stretch of path is read. */
const PATH_SPAN = 1.9;
/** How far the stops step off the line, in multiples of the minimum separation. */
const LANES = [0, 0.62, 1.05, 1.55];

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

  // Stops along the place's own pathway, the way the overview arranges its
  // destinations along the route. Rings are only the fallback for a place whose
  // path is not visible in its frame at all.
  const along = placeAlongPath({ template, region, list, minSeparation, width, height });
  const placed = along ? along.placed : placeInRings({ region, list, minSeparation, width, height });

  // Either every activity gets its own place, or none are pinned: a partial set
  // would suggest the missing ones are somewhere the artwork does not show.
  const fits = placed.length === list.length && list.length <= MAX_SPATIAL_PINS;

  const zones = fits
    ? placed.map(({ mission, px, py, t }) => ({
        id: `pin-${mission.key}`,
        // `label` is the place the activity sits in, which is what the mission panel
        // and list mode name; `pinLabel` is the activity itself, for the marker.
        label: region.label,
        pinLabel: mission.title,
        missionKey: mission.key,
        x: round((px / width) * 100),
        y: round((py / height) * 100),
        // Where the stop sits along the pathway, so the map can light the route up
        // to it while the pointer is over it.
        t,
        stepKeys: [mission.key],
      }))
    : [];

  return {
    zones,
    fits,
    capacity: placed.length,
    minSeparation: round(minSeparation),
    spine: along && fits ? along.spine : null,
  };
}

/**
 * The chapter's own stretch of the theme's pathway: the authored spine resampled
 * and clipped to the place the chapter stands in. Percent coordinates, so it can
 * be drawn straight onto the artwork's own viewBox.
 */
function pathWindow(template, region) {
  const spine = spineFor(template);
  if (!spine || spine.length < 2) return null;

  const rx = region.rx * PATH_SPAN;
  const ry = region.ry * PATH_SPAN;

  const dense = [];
  for (let i = 0; i < spine.length - 1; i += 1) {
    const a = spine[i];
    const b = spine[i + 1];
    const steps = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 0.5));
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      dense.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  dense.push({ ...spine[spine.length - 1] });

  const inside = dense.filter((point) => {
    const nx = (point.x - region.x) / rx;
    const ny = (point.y - region.y) / ry;
    return nx * nx + ny * ny <= 1;
  });

  return inside.length >= 2 ? inside : null;
}

/** Cumulative length along a polyline, measured in image pixels. */
function measurePath(points, sx = 1, sy = 1) {
  const cum = [0];
  for (let i = 1; i < points.length; i += 1) {
    cum.push(
      cum[i - 1] +
        Math.hypot((points[i].x - points[i - 1].x) * sx, (points[i].y - points[i - 1].y) * sy)
    );
  }
  return cum;
}

/** A point at `t` (0–1) along a measured polyline, with its unit normal. */
function pointAt(points, cum, t, sx, sy) {
  const total = cum[cum.length - 1] || 1;
  const target = clamp(t, 0, 1) * total;
  let i = 1;
  while (i < points.length - 1 && cum[i] < target) i += 1;
  const a = points[i - 1];
  const b = points[i];
  const span = cum[i] - cum[i - 1] || 1;
  const local = (target - cum[i - 1]) / span;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const tx = dx * sx;
  const ty = dy * sy;
  const length = Math.hypot(tx, ty) || 1;
  return {
    x: a.x + dx * local,
    y: a.y + dy * local,
    nx: -ty / length,
    ny: tx / length,
  };
}

/**
 * Stops spread evenly along the visible pathway, in journey order, so a chapter
 * with several activities reads as several places on a route rather than a ring
 * of dots. When the stretch is too short for that spacing, the stops step off the
 * line into three cycling lanes — the way the overview offsets its labels — until
 * every one of them is clear of the others.
 */
function placeAlongPath({ template, region, list, minSeparation, width, height }) {
  const window = pathWindow(template, region);
  if (!window) return null;

  const sx = width / 100;
  const sy = height / 100;
  const cum = measurePath(window, sx, sy);
  if ((cum[cum.length - 1] || 0) < minSeparation * 0.8) return null;

  for (const lane of LANES) {
    const placed = list.map((mission, index) => {
      const t = (index + 0.5) / list.length;
      const point = pointAt(window, cum, t, sx, sy);
      // Three lanes, cycled: stops two apart along the line never share one.
      const offset = [-1, 0, 1][index % 3] * lane * minSeparation;
      return {
        mission,
        t,
        px: point.x * sx + point.nx * offset,
        py: point.y * sy + point.ny * offset,
      };
    });

    const clear = placed.every((zone, i) =>
      placed.every(
        (other, j) => i === j || Math.hypot(other.px - zone.px, other.py - zone.py) >= minSeparation
      )
    );
    if (clear) return { placed, spine: window };
  }

  return null;
}

/** Fallback arrangement: the region's own ellipse, when no path is visible. */
function placeInRings({ region, list, minSeparation, width, height }) {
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
        const clear = placed.every(
          (other) => Math.hypot(other.px - px, other.py - py) >= minSeparation
        );
        if (clear) {
          spot = { px, py };
          break;
        }
      }
      if (spot) break;
    }
    if (spot) placed.push({ mission, ...spot });
  });

  return placed;
}

/** Thin a dense polyline down to something cheap to hand to the path builder. */
function decimate(points) {
  const step = Math.max(1, Math.ceil(points.length / 40));
  const out = points.filter((_, index) => index % step === 0);
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

/**
 * The pathway from its start up to `t` (0–1), as percent points — the route the
 * map lights up when the pointer is over one of its stops.
 */
export function portionOf(points, t, width = 100, height = 100) {
  if (!points || points.length < 2) return [];
  const sx = width / 100;
  const sy = height / 100;
  const cum = measurePath(points, sx, sy);
  const total = cum[cum.length - 1] || 1;
  const target = clamp(t, 0, 1) * total;

  const out = [];
  for (let i = 0; i < points.length; i += 1) {
    if (i > 0 && cum[i] >= target) {
      const a = points[i - 1];
      const b = points[i];
      const span = cum[i] - cum[i - 1] || 1;
      const local = (target - cum[i - 1]) / span;
      out.push({ x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local });
      break;
    }
    out.push(points[i]);
  }

  return decimate(out);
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
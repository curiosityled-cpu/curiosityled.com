/**
 * Adaptive spatial layout.
 *
 * Turns "this chapter has N activities" into "here is where each one stands",
 * for any N, with no fixed ceiling anywhere in the chain.
 *
 * Capacity is measured from what a learner actually has to hit. A marker draws a
 * 26px dot inside a 44 × 44 target (`WorldHotspot`), and two targets need clear
 * space between them, so the unit of capacity is the hit box — not the visible
 * dot. From that unit two bounds are derived:
 *
 *   byRoute   how many hit boxes fit along the route through the room
 *   comfort   how many destinations one room may hold before it stops reading
 *             as a room (6 on a phone, 14 on a wide screen)
 *
 *   capacity  = min(byRoute, comfort)          per room
 *   zones     = max(min(activities, authored), ceil(activities / capacity))
 *   per zone  = ceil(activities / zones)       never above capacity
 *
 * The lower bound is the authored room count, so a chapter spreads across the
 * rooms the environment already has before anything repeats — that is what keeps
 * the approved eight-per-room look for a mid-sized chapter. The upper bound has
 * no ceiling: once every authored room is full, the next zone is an *annex*, a
 * reused room with its own camera variant, which needs no new artwork. A chapter
 * of a thousand activities simply keeps adding annexes.
 *
 * Order, identity, eligibility and progress are untouched: activities are placed
 * in the order they arrive and keep their own keys, so the same activity has the
 * same identity whether it is the fourth pin of one room or the first of an
 * annex three rooms later.
 *
 * Pure: no React, no theme knowledge beyond the manifest it is handed.
 */

import { toPathD } from "@/lib/living-journey/livingPath";
import { frameFor } from "./camera";
import {
  ASPECT,
  MIN_MARKER_GAP,
  clamp,
  inFrame,
  minSeparation,
  round,
  ringFor,
  routeLength,
  sampleAlong,
  toFrame,
} from "./geometry";

/** The interactive target of a marker, in px: `WorldHotspot` draws h-11 w-11. */
export const HIT_PX = 44;
/**
 * Clear space kept between two targets. Sized so that even two markers placed
 * diagonally against each other still clear the box: 64 ≥ 44·√2, which is the
 * worst case, so no two hit areas can ever overlap in either axis.
 */
export const HIT_BREATHING_PX = 20;
/** The unit every capacity figure in this module is measured in. */
export const HIT_GAP_PX = HIT_PX + HIT_BREATHING_PX;

/**
 * How many destinations one room may hold before it stops reading as a room.
 * Derived from the rendered viewport rather than fixed: a 44px target covers a
 * far larger share of a phone's frame, so a phone holds fewer per room and
 * expands into more rooms instead.
 */
export function comfortCapacityFor(viewport) {
  const width = clamp(viewport?.width || 1200, 360, 1200);
  const t = (width - 360) / (1200 - 360);
  return Math.round(6 + t * 8); // 6 on a phone → 14 on a wide screen
}

/**
 * The distance two markers need at this viewport, in % of the frame's height,
 * measured from the hit box rather than the dot. A narrow screen renders the
 * same plate in far fewer pixels, so the same 56px of clearance is a much larger
 * share of the frame.
 */
export function hitGapFor(viewport) {
  const width = clamp(viewport?.width || 1200, 320, 1400);
  const frameHeight = width / ASPECT;
  return Math.max(MIN_MARKER_GAP, round((HIT_GAP_PX / frameHeight) * 100));
}

/** @deprecated Kept for callers that only need the visible-marker gap. */
export function markerGapFor(viewport) {
  return hitGapFor(viewport);
}

/**
 * The part of the route that is actually inside the frame — as one unbroken run.
 *
 * Filtering points individually and keeping the survivors would join two points
 * that were never adjacent on the artwork, and that straight chord cuts clean
 * across whatever sits between them: a pool, a planting bed, a wall. Keeping the
 * longest *contiguous* run means every segment used for placement is a real
 * segment of the authored route, so a marker sampled from it stands on the floor
 * the route was drawn on.
 */
function longestRun(points, frame) {
  const runs = [];
  let current = [];
  for (const point of points || []) {
    const framed = toFrame(point, frame);
    if (inFrame(framed)) current.push(framed);
    else if (current.length) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length) runs.push(current);
  return runs.sort((a, b) => routeLength(b) - routeLength(a))[0] || [];
}

/** How many hit boxes fit along the route through one framed room. */
export function zoneCapacity(environment, frame, viewport) {
  const gap = hitGapFor(viewport);
  const clipped = longestRun(environment?.spine, frame);
  const route = clipped.length >= 2 ? clipped : ringFor(0, gap);
  const byRoute = Math.max(1, Math.floor(routeLength(route) / gap) + 1);
  const comfort = comfortCapacityFor(viewport);
  return { capacity: Math.max(1, Math.min(byRoute, comfort)), byRoute, comfort, gap };
}

/** The authored rooms of an environment, with a fallback for a bare manifest. */
function areasFor(environment) {
  if (environment?.zones?.length) return environment.zones;
  return [
    {
      id: "main",
      label: environment?.label || "The room",
      focal: environment?.focal,
      zoom: environment?.zoom,
    },
  ];
}

/**
 * Camera variants for reused rooms.
 *
 * An annex is the same architecture seen a little differently — nudged focal
 * point, slightly tighter framing — so a repeated room is visibly a second visit
 * rather than an identical picture with different pins on it. Deterministic per
 * pass, and always clamped inside the plate by `frameFor`.
 */
const ZONE_DRIFT = [
  { dx: 0, dy: 0, dz: 0.1 },
  { dx: 4.5, dy: -3, dz: 0.16 },
  { dx: -4.5, dy: 3, dz: 0.22 },
];

export const ANNEX_ZOOM_LIMITS = { min: 1.6, max: 2.9 };

/** The ordered room instances a plan will use, authored rooms first. */
export function zoneInstances(environment, count) {
  const areas = areasFor(environment);
  return Array.from({ length: Math.max(1, count) }, (_, index) => {
    const pass = Math.floor(index / areas.length);
    const area = areas[index % areas.length];
    const drift = pass === 0 ? null : ZONE_DRIFT[pass % ZONE_DRIFT.length];
    const baseFocal = area.focal || environment.focal || { x: 50, y: 50 };
    const baseZoom = area.zoom || environment.zoom || 2;
    const focal = drift
      ? {
          x: round(clamp(baseFocal.x + drift.dx, 8, 92)),
          y: round(clamp(baseFocal.y + drift.dy, 8, 92)),
        }
      : baseFocal;
    const zoom = drift
      ? round(clamp(baseZoom + drift.dz, ANNEX_ZOOM_LIMITS.min, ANNEX_ZOOM_LIMITS.max))
      : baseZoom;

    return {
      id: pass === 0 ? area.id : `${area.id}~${pass + 1}`,
      areaId: area.id,
      label: pass === 0 ? area.label : `${area.label} · ${pass + 1}`,
      annex: pass > 0,
      pass,
      index,
      focal,
      zoom,
      frame: frameFor(focal, zoom),
    };
  });
}

/**
 * The per-room capacity of an environment at this viewport: the tightest of its
 * authored rooms, so no room in the chapter can be overcrowded by the count the
 * plan chose.
 */
export function capacityFor(environment, viewport) {
  const areas = areasFor(environment);
  const capacities = areas.map((area) =>
    zoneCapacity(
      environment,
      frameFor(area.focal || environment.focal, area.zoom || environment.zoom),
      viewport
    ).capacity
  );
  return Math.max(1, Math.min(...capacities));
}

/**
 * Where this room's activities stand.
 *
 * The theme's own spine is preferred, but only when the pins it produces are
 * actually clear of one another. A spine that loops back on itself can put two
 * markers side by side even though the route is long, so each candidate route is
 * sampled first and measured, and a route that crowds its markers gives way to
 * the designed circuit. That measurement — not a fixed activity count — is what
 * makes spacing a property of the geometry.
 */
/** The safe region a room was authored with, if it has one. */
function regionFor(environment, areaId) {
  return (environment?.safeRegions || []).find((region) => region.id === areaId) || null;
}

/**
 * A circuit drawn inside a room's own safe region, in frame coordinates.
 *
 * This is the fallback that matters on real artwork: the generic circuit hugs the
 * frame, which on a delivered plate runs straight through planting beds and
 * water. A ring inside the room's authored region is walkable by construction.
 */
function ringInRegion(region, frame, samples = 64) {
  if (!region) return [];
  const cx = frame.left + (region.x + region.w / 2) * frame.zoom;
  const cy = frame.top + (region.y + region.h / 2) * frame.zoom;
  const rx = (region.w / 2) * frame.zoom * 0.8;
  const ry = (region.h / 2) * frame.zoom * 0.8;
  return Array.from({ length: samples }, (_, index) => {
    const angle = (index / samples) * Math.PI * 2;
    return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
  });
}

function placeActivities(spine, frame, count, gap, region) {
  const clipped = longestRun(spine, frame);
  const needed = Math.max(0, count - 1) * gap;
  // Both of these lie on walkable geometry: the route was authored on the floor,
  // and the circuit is drawn inside the room's own region. Nothing else is offered
  // while a region exists, because the generic circuit hugs the frame and on a
  // delivered plate the frame's edge runs through planting and water.
  const inRegion = ringInRegion(region, frame).filter((point) => inFrame(point));
  const candidates = [];
  if (clipped.length >= 2 && routeLength(clipped) >= needed) candidates.push(clipped);
  if (inRegion.length >= Math.max(8, count * 3)) candidates.push(inRegion);

  for (const candidate of candidates) {
    const sampled = sampleAlong(candidate, count);
    if (minSeparation(sampled) >= gap - 0.5) return sampled;
  }

  if (!candidates.length) {
    return clampToRegion(sampleAlong(ringFor(needed, gap), count), region, frame);
  }

  // Neither met the spacing target. Safety beats spacing: a marker a little close
  // to its neighbour is usable, a marker in the water is not — so take whichever
  // walkable option is least crowded rather than leaving the floor.
  return candidates
    .map((candidate) => sampleAlong(candidate, count))
    .map((sampled) => ({ sampled, separation: minSeparation(sampled) }))
    .sort((a, b) => b.separation - a.separation)[0].sampled;
}

/** Keep every marker inside the room's own walkable region, in frame coordinates. */
function clampToRegion(points, region, frame) {
  if (!region) return points;
  const minX = frame.left + region.x * frame.zoom;
  const maxX = frame.left + (region.x + region.w) * frame.zoom;
  const minY = frame.top + region.y * frame.zoom;
  const maxY = frame.top + (region.y + region.h) * frame.zoom;
  return points.map((point) => ({
    x: round(clamp(point.x, minX, maxX)),
    y: round(clamp(point.y, minY, maxY)),
  }));
}

/**
 * The plan for one chapter.
 *
 * Returns the environment, its room instances (each with its camera frame, route
 * and pins), the flat list of pins, and the numbers the view reports: capacity,
 * how many activities went where, how many rooms are annexes, and the closest two
 * markers actually ended up.
 */
export function planSpatialChapter({ environment, activities = [], viewport }) {
  if (!environment?.image) return null;

  const gap = hitGapFor(viewport);
  const capacity = capacityFor(environment, viewport);
  const areas = areasFor(environment).length;
  const total = activities.length;

  // Zero activities still gets one room (it is a place, just an empty one).
  // Otherwise: spread across the authored rooms first, then annex — never denser
  // than one room's capacity, and never capped.
  const zoneCount =
    total === 0 ? 1 : Math.max(Math.min(total, areas), Math.ceil(total / capacity));
  const perZone = total === 0 ? 0 : Math.ceil(total / zoneCount);

  // Even split, remainder first: every room gets one activity before any room gets
  // two, so a short chapter is never padded out with an empty room and a long one
  // never overflows the last.
  const base = total === 0 ? 0 : Math.floor(total / zoneCount);
  const extra = total === 0 ? 0 : total % zoneCount;
  let cursor = 0;

  const zones = zoneInstances(environment, zoneCount).map((instance, index) => {
    const take = base + (index < extra ? 1 : 0);
    const slice = activities.slice(cursor, cursor + take);
    cursor += take;
    const positions = slice.length
      ? placeActivities(
          environment.spine,
          instance.frame,
          slice.length,
          gap,
          regionFor(environment, instance.areaId)
        )
      : [];

    const pins = slice.map((activity, pinIndex) => ({
      id: `pin-${activity.key}`,
      missionKey: activity.key,
      // `label` is the room the activity sits in, `pinLabel` the activity
      // itself, so the panel, the list and the tooltip each say the right thing
      // without re-deriving it.
      label: instance.label,
      pinLabel: activity.title,
      x: positions[pinIndex]?.x ?? 50,
      y: positions[pinIndex]?.y ?? 50,
      stepKeys: [activity.key],
    }));

    return {
      id: instance.id,
      areaId: instance.areaId,
      annex: instance.annex,
      label: instance.label,
      index,
      focal: instance.focal,
      zoom: instance.zoom,
      frame: instance.frame,
      pins,
      activities: slice,
      // A Living Path is only ever drawn between real destinations.
      route: pins.length >= 2 ? { d: toPathD(positions, 1000, 1000) } : null,
      separation: minSeparation(positions),
      gap,
    };
  });

  const annexes = zones.filter((zone) => zone.annex).length;

  return {
    ok: true,
    environment,
    mode: zones.length > 1 ? "zoned" : "single",
    capacity,
    perZone,
    gap,
    total,
    areas,
    annexes,
    zones,
    hotspots: zones.flatMap((zone) => zone.pins),
    note:
      zones.length > 1
        ? `${total} activities are spread across ${zones.length} areas of ${environment.label}.` +
          (annexes
            ? ` Rooms beyond the first ${areas} are revisited views of the same architecture.`
            : "")
        : null,
  };
}

/** Which zone holds an activity, for the Wayfinder and for opening a chapter. */
export function zoneForActivity(plan, missionKey) {
  if (!plan || !missionKey) return null;
  return plan.zones.find((zone) => zone.pins.some((pin) => pin.missionKey === missionKey)) || null;
}
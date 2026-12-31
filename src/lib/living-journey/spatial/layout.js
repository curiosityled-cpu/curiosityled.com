/**
 * Adaptive spatial layout.
 *
 * Turns "this chapter has N activities" into "here is where each one stands",
 * for any N. Capacity is derived, never hard-coded as a chapter-size threshold:
 *
 *   capacity  = the anchors this environment offers × what each anchor holds
 *   zones     = ceil(activities / capacity), capped by the environment's own
 *               connected areas
 *   per zone  = ceil(activities / zones)  — so every activity is placed even
 *               when a chapter needs more room than the environment offers
 *
 * Markers are then spaced along the zone's route with a minimum gap measured in
 * the frame's real proportions, raised for small viewports where a fixed marker
 * covers more of the plate. When the theme's own spine through a frame is too
 * short to hold the chapter, a longer designed route is generated instead — that
 * is what removes the old twelve-pin ceiling without inventing places.
 *
 * Order, identity, eligibility and progress are untouched: activities are placed
 * in the order they arrive and keep their own keys, so the same activity has the
 * same identity whether it is the fourth pin of one environment or the first of a
 * zone in another.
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

/** The rendered size a marker needs, in px, including its focus ring. */
const MARKER_PX = 30;
/** A single environment never carries more than this many pins at once. */
const MAX_PINS_PER_ZONE = 24;

/**
 * The gap markers need at this viewport, in % of the frame's height.
 * A narrow screen renders the same plate in far fewer pixels, so a fixed 30px
 * marker needs a bigger share of the frame to stay clear of its neighbours.
 */
export function markerGapFor(viewport) {
  const width = clamp(viewport?.width || 1200, 320, 1400);
  const frameHeight = width / ASPECT;
  return Math.max(MIN_MARKER_GAP, round((MARKER_PX / frameHeight) * 100));
}

/**
 * Where this area's activities stand.
 *
 * The theme's own spine is preferred, but only when the pins it produces are
 * actually clear of one another. A spine that loops back on itself can put two
 * markers side by side even though the route is long, so each candidate route is
 * sampled first and measured, and a route that crowds its markers gives way to
 * the designed one, stretched until every pin has room. That measurement — not a
 * fixed activity count — is what makes capacity a property of the geometry.
 */
function placeActivities(spine, frame, count, gap) {
  const clipped = (spine || []).map((point) => toFrame(point, frame)).filter((point) => inFrame(point));
  const needed = Math.max(0, count - 1) * gap;
  const candidates = [];
  if (clipped.length >= 2 && routeLength(clipped) >= needed) candidates.push(clipped);
  candidates.push(ringFor(needed, gap));
  // Last resort: the same designed circuit, using the whole safe area.
  candidates.push(ringFor(needed, gap, { min: 4, max: 96 }));

  for (const candidate of candidates) {
    const sampled = sampleAlong(candidate, count);
    if (minSeparation(sampled) >= gap - 0.5) return sampled;
  }
  return sampleAlong(candidates[candidates.length - 1], count);
}

/** The environment's own capacity, from its anchors and the pin ceiling. */
export function capacityFor(environment) {
  const anchors = environment?.anchors || [];
  const declared = anchors.reduce((total, item) => total + (item.capacity || 1), 0);
  return Math.max(1, Math.min(declared || anchors.length || 1, MAX_PINS_PER_ZONE));
}

/**
 * The plan for one chapter.
 *
 * Returns the environment, its zones (each with its camera frame, route and
 * pins), the flat list of pins, and the numbers the view reports: capacity, how
 * many activities went where, and the closest two markers actually ended up.
 */
export function planSpatialChapter({ environment, activities = [], viewport }) {
  if (!environment?.image) return null;

  const gap = markerGapFor(viewport);
  const capacity = capacityFor(environment);
  const zoneDefs = environment.zones?.length ? environment.zones : [{ id: "main", label: environment.label, focal: environment.focal, zoom: environment.zoom }];
  const total = activities.length;

  // Zero activities still gets one environment (it is a place, just an empty one);
  // anything above capacity expands into the environment's connected zones.
  const zoneCount = total === 0 ? 1 : clamp(Math.ceil(total / capacity), 1, zoneDefs.length);
  const perZone = total === 0 ? 0 : Math.ceil(total / zoneCount);

  const zones = zoneDefs.slice(0, zoneCount).map((zoneDef, index) => {
    const slice = activities.slice(index * perZone, index * perZone + perZone);
    const frame = frameFor(zoneDef.focal || environment.focal, zoneDef.zoom || environment.zoom);
    const positions = slice.length ? placeActivities(environment.spine, frame, slice.length, gap) : [];

    const pins = slice.map((activity, pinIndex) => ({
      id: `pin-${activity.key}`,
      missionKey: activity.key,
      // `label` is the place the activity sits in (the zone), `pinLabel` the
      // activity itself, so the panel, the list and the tooltip each say the
      // right thing without re-deriving it.
      label: zoneDef.label,
      pinLabel: activity.title,
      x: positions[pinIndex]?.x ?? 50,
      y: positions[pinIndex]?.y ?? 50,
      stepKeys: [activity.key],
    }));

    return {
      id: zoneDef.id,
      label: zoneDef.label,
      index,
      focal: zoneDef.focal || environment.focal,
      frame,
      pins,
      activities: slice,
      // A Living Path is only ever drawn between real destinations.
      route: pins.length >= 2 ? { d: toPathD(positions, 1000, 1000) } : null,
      separation: minSeparation(positions),
      gap,
    };
  });

  return {
    ok: true,
    environment,
    mode: zones.length > 1 ? "zoned" : "single",
    capacity,
    perZone,
    gap,
    total,
    zones,
    hotspots: zones.flatMap((zone) => zone.pins),
    note:
      zones.length > 1
        ? `${total} activities are spread across ${zones.length} connected areas of ${environment.label}.`
        : null,
  };
}

/** Which zone holds an activity, for the Wayfinder and for opening a chapter. */
export function zoneForActivity(plan, missionKey) {
  if (!plan || !missionKey) return null;
  return plan.zones.find((zone) => zone.pins.some((pin) => pin.missionKey === missionKey)) || null;
}
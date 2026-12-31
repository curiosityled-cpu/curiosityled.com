/**
 * Living Path geometry.
 *
 * A theme authors one spine: an ordered set of normalized points that follows the
 * world's own roads, ribbons, corridors or trails. A route between two
 * destinations is the slice of that spine between them, so a pathway bends with
 * the terrain instead of cutting across it — and any pair of dynamically placed
 * chapters can be joined without a hand-written line per pair.
 *
 * This module only describes shape and tone. It reads the same authoritative
 * rows the destinations do, so a pathway can never imply a gate that the
 * journey's own records do not have.
 */
import { destinationCopy } from "@/lib/living-journey/destinationCopy";

/** A spine whose ends sit this close is a circuit: routes may go either way. */
const LOOP_TOLERANCE = 9;

/** A theme's authored spine, or a gentle path through its regions in order. */
export function spineFor(template) {
  const authored = template?.path?.spine;
  if (Array.isArray(authored) && authored.length >= 2) {
    return authored.map(([x, y]) => ({ x, y }));
  }
  const regions = template?.regions || [];
  return regions.map((region) => ({ x: region.x, y: region.y }));
}

function isLoop(spine) {
  if (spine.length < 4) return false;
  const first = spine[0];
  const last = spine[spine.length - 1];
  return Math.hypot(first.x - last.x, first.y - last.y) <= LOOP_TOLERANCE;
}

/** Distance in image space, so a wide plate does not bias toward its centre. */
function nearestIndex(spine, slot, template) {
  const ratio = (template?.width || 16) / (template?.height || 9);
  let best = 0;
  let bestDistance = Infinity;
  spine.forEach((point, index) => {
    const dx = (point.x - slot.x) * ratio;
    const dy = point.y - slot.y;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/** Forward slice, wrapping around a circuit's end. */
function arc(spine, from, to) {
  if (from <= to) return spine.slice(from, to + 1);
  return [...spine.slice(from), ...spine.slice(0, to + 1)];
}

/**
 * The route between two regions: the spine between their nearest points, with
 * both ends snapped onto the destinations themselves so a path always arrives.
 */
export function routeBetween(template, spine, from, to) {
  const i = nearestIndex(spine, from, template);
  const j = nearestIndex(spine, to, template);

  if (i === j) {
    return [
      { x: from.x, y: from.y },
      { x: to.x, y: to.y },
    ];
  }

  let points;
  if (isLoop(spine)) {
    const forward = arc(spine, i, j);
    const backward = arc(spine, j, i).reverse();
    points = forward.length <= backward.length ? forward : backward;
  } else {
    points = i < j ? spine.slice(i, j + 1) : spine.slice(j, i + 1).reverse();
  }

  const route = points.map((point) => ({ ...point }));
  route[0] = { x: from.x, y: from.y };
  route[route.length - 1] = { x: to.x, y: to.y };
  return route;
}

/** Catmull-Rom through the points, emitted as a cubic Bézier `d` in user units. */
export function toPathD(points, width, height) {
  const p = points.map((point) => ({
    x: (point.x / 100) * width,
    y: (point.y / 100) * height,
  }));
  if (p.length < 2) return "";
  const round = (value) => Math.round(value * 10) / 10;

  if (p.length === 2) {
    return `M${round(p[0].x)},${round(p[0].y)} L${round(p[1].x)},${round(p[1].y)}`;
  }

  let d = `M${round(p[0].x)},${round(p[0].y)}`;
  for (let index = 0; index < p.length - 1; index += 1) {
    const previous = p[index - 1] || p[index];
    const start = p[index];
    const end = p[index + 1];
    const next = p[index + 2] || end;
    const tension = 1 / 6;
    const c1x = start.x + (end.x - previous.x) * tension;
    const c1y = start.y + (end.y - previous.y) * tension;
    const c2x = end.x - (next.x - start.x) * tension;
    const c2y = end.y - (next.y - start.y) * tension;
    d += ` C${round(c1x)},${round(c1y)} ${round(c2x)},${round(c2y)} ${round(end.x)},${round(end.y)}`;
  }
  return d;
}

/**
 * Pathway state, from the two destinations it joins. Completed work reads as a
 * settled route, the route into the recommendation is emphasised, and anything
 * beyond an open chapter stays muted.
 */
function segmentTone(fromCopy, toCopy) {
  if (fromCopy.tone === "current" || toCopy.tone === "current") return "current";
  if (fromCopy.tone === "locked" || toCopy.tone === "locked") return "future";
  if (fromCopy.tone === "completed" && toCopy.tone === "completed") return "completed";
  return "available";
}

/**
 * The complete route through every destination placed on this page of the world,
 * as one continuous run of points. Joining the legs (rather than concatenating
 * their path strings) means a travelling highlight flows across the whole route
 * without restarting at each destination.
 */
export function fullRoute(template, slots) {
  if (!template || !slots || slots.length < 2) return [];
  const spine = spineFor(template);
  if (spine.length < 2) return [];

  const points = [];
  for (let index = 0; index < slots.length - 1; index += 1) {
    const leg = routeBetween(template, spine, slots[index].slot, slots[index + 1].slot);
    leg.forEach((point, position) => {
      // The first leg keeps its opening point; every later leg starts where the
      // previous one ended, so that point is already in the run.
      if (index === 0 || position > 0) points.push(point);
    });
  }
  return points;
}

/** One drawable segment per consecutive pair of placed chapters. */
export function pathSegments(template, slots, state, recommendedKey, selectedKey) {
  if (!template || !slots || slots.length < 2) return [];
  const spine = spineFor(template);
  if (spine.length < 2) return [];

  const copies = slots.map(({ row }) =>
    destinationCopy(row, row.chapter.key === recommendedKey, state)
  );

  const segments = [];
  for (let index = 0; index < slots.length - 1; index += 1) {
    const from = slots[index];
    const to = slots[index + 1];
    const d = toPathD(
      routeBetween(template, spine, from.slot, to.slot),
      template.width,
      template.height
    );
    if (!d) continue;
    segments.push({
      key: `${from.row.chapter.key}~${to.row.chapter.key}`,
      d,
      tone: segmentTone(copies[index], copies[index + 1]),
      selected:
        from.row.chapter.key === selectedKey || to.row.chapter.key === selectedKey,
    });
  }
  return segments;
}
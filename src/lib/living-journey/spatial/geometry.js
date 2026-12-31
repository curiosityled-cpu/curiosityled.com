/**
 * Shared spatial geometry.
 *
 * The one implementation of the arithmetic every Living Atlas view needs: how a
 * point on the artwork becomes a point in a framed view, how long a route is, and
 * how activities are spaced along it. Chapter views and the spatial engine both
 * import from here, so a pin lands in the same place whichever view drew it.
 *
 * All distances are measured in the artwork's real proportions (`ASPECT`), so a
 * gap that reads as even on a wide plate also reads as even in a tall crop.
 *
 * Pure functions, no React, no theme knowledge.
 */

/** The artwork's own ratio (1672 × 941), used to keep distances true. */
export const ASPECT = 1672 / 941;

/**
 * The least distance two markers may sit apart, in % of the frame's height.
 * Below this they cover one another, and a marker a learner cannot reach is not
 * a destination. Views raise it when the rendered frame is small.
 */
export const MIN_MARKER_GAP = 7;

/** A spine whose ends sit this close is a circuit rather than a line. */
export const LOOP_TOLERANCE = 9;

/** Keep pins and routes clear of the frame's own vignette. */
export const SAFE = { min: 6, max: 94 };

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const round = (value) => Math.round(value * 100) / 100;

/**
 * A point in artwork percentages, expressed in the framed view's percentages.
 *
 * Accepts both shapes a spine can be authored in — `[x, y]` (how every theme's
 * `path.spine` is written) and `{ x, y }` — because a route that silently
 * resolves to NaN is a route that never gets used: the room quietly falls back to
 * a generic circuit and the pathway stops following the architecture.
 */
export const toFrame = (point, frame) => {
  const x = Array.isArray(point) ? point[0] : point?.x;
  const y = Array.isArray(point) ? point[1] : point?.y;
  return { x: frame.left + x * frame.zoom, y: frame.top + y * frame.zoom };
};

export const inFrame = (point, safe = SAFE) =>
  point.x >= safe.min && point.x <= safe.max && point.y >= safe.min && point.y <= safe.max;

/** A polyline's length in the frame's real proportions. */
export function routeLength(points) {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += Math.hypot(
      (points[index].x - points[index - 1].x) * ASPECT,
      points[index].y - points[index - 1].y
    );
  }
  return total;
}

/** The closest two points come, in the frame's real proportions. */
export function minSeparation(points) {
  if (!points || points.length < 2) return Infinity;
  let closest = Infinity;
  for (let a = 0; a < points.length; a += 1) {
    for (let b = a + 1; b < points.length; b += 1) {
      const distance = Math.hypot(
        (points[a].x - points[b].x) * ASPECT,
        points[a].y - points[b].y
      );
      if (distance < closest) closest = distance;
    }
  }
  return round(closest);
}

/** Even spacing along the route, measured in the frame's real proportions. */
export function sampleAlong(points, count) {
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

  // A circuit's last point is its first — several themes author a closed loop.
  // Placing one pin at each end would put two activities on the same spot, so a
  // closed route is divided around the ring instead.
  const first = points[0];
  const last = points[points.length - 1];
  const closed =
    points.length > 3 &&
    Math.hypot((first.x - last.x) * ASPECT, first.y - last.y) <= LOOP_TOLERANCE;

  const placed = [];
  for (let index = 0; index < count; index += 1) {
    // An open route includes both ends, so the pathway never runs on past a
    // destination towards nothing; a closed one wraps, so no two pins share the seam.
    let target = (closed ? index / count : index / (count - 1)) * total;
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
 * A path long enough to hold `needed` markers with room between them.
 *
 * Rows are added until the polyline is long enough, so capacity comes from the
 * geometry rather than from a fixed number of activities: a chapter of forty
 * gets a five-row walk where a chapter of six gets two. It is a designed
 * fallback route, not a theme's own spine, and views use it only when the theme's
 * spine through that frame is too short to space the chapter out.
 */
/**
 * A designed route around an area, for when the theme's own spine cannot hold a
 * chapter's activities.
 *
 * It is a circuit, not a zig-zag, and that is deliberate: evenly spacing markers
 * along a circuit keeps them evenly spaced *in the room*, while a switchback path
 * doubles back on itself and puts two markers either side of a hairpin almost on
 * top of each other. A long chapter steps inward and keeps walking, so the route
 * is never too short to hold its markers.
 */
export function ringFor(needed, gap = MIN_MARKER_GAP, safe = SAFE) {
  const inset = 6;
  const edge = (left, top, right, bottom) => [
    { x: left, y: top },
    { x: round((left + right) / 2), y: top },
    { x: right, y: top },
    { x: right, y: round((top + bottom) / 2) },
    { x: right, y: bottom },
    { x: round((left + right) / 2), y: bottom },
    { x: left, y: bottom },
    { x: left, y: round((top + bottom) / 2) },
    { x: left, y: top },
  ];

  const left = safe.min + inset;
  const top = safe.min + inset;
  const right = safe.max - inset;
  const bottom = safe.max - inset;
  const outer = edge(left, top, right, bottom);
  if (routeLength(outer) >= Math.max(needed, gap)) return outer;

  // Too long for one lap: step inward and carry on round a second lane.
  const lane = 16;
  const inner = edge(left + lane, top + lane, right - lane, bottom - lane);
  return [...outer.slice(0, -1), ...inner];
}
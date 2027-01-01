/**
 * Dynamic settlement placement.
 *
 * Every activity becomes a place on the planet's own surface — an outpost, an
 * observatory, a spaceport — sitting on land that this world actually has. Places
 * are derived from the chapter's activities in order, so an activity keeps its
 * identifier and its neighbourhood between renders.
 *
 * Two guarantees the harness asserts:
 *   • every activity gets a place (the search relaxes its spacing rather than
 *     dropping a destination);
 *   • every place sits on land, away from the shoreline.
 *
 * When a chapter holds more destinations than one region can space apart, the
 * surface opens further districts. Grouping is presentation only: the chapter and
 * activity hierarchy is never changed by it.
 */

import { clamp } from "../spatial/geometry";
import { isLand, landRatio } from "./planetIdentity";

/** The grain the surface is divided into before land is measured. */
const GRID = { cols: 44, rows: 25 };

/** The least distance two destinations may sit apart, in % of the surface. */
const MIN_GAP = { wide: 7.4, mid: 8.6, narrow: 10.5 };

/**
 * Reusable settlement types.
 *
 * Six provisional treatments, each a distinct silhouette so a research outpost
 * never reads as a spaceport. They are built from shared primitives — pad, mass,
 * mast, ring — so final artwork drops into the same slots without placement,
 * scale or interaction changing.
 */
export const SETTLEMENT_TYPES = {
  research_outpost: { label: "Research outpost", noun: "Outpost", footprint: 1, cluster: false },
  planetary_settlement: { label: "Planetary settlement", noun: "Settlement", footprint: 1.3, cluster: true },
  observatory: { label: "Observatory", noun: "Observatory", footprint: 0.9, cluster: false },
  science_facility: { label: "Science facility", noun: "Facility", footprint: 1.15, cluster: true },
  spaceport: { label: "Spaceport", noun: "Spaceport", footprint: 1.4, cluster: true },
  exploration_base: { label: "Exploration base", noun: "Base", footprint: 1, cluster: false },
};

/** Which kind of activity becomes which structure. */
const TYPE_BY_KIND = {
  course: "science_facility",
  experience: "spaceport",
  module: "research_outpost",
  signal: "observatory",
  resource: "exploration_base",
};

export function settlementBudget(viewport = { width: 1200 }) {
  const width = viewport.width || 1200;
  return width >= 1024 ? 8 : width >= 640 ? 6 : 4;
}

const gapFor = (viewport = { width: 1200 }) => {
  const width = viewport.width || 1200;
  return width >= 1024 ? MIN_GAP.wide : width >= 640 ? MIN_GAP.mid : MIN_GAP.narrow;
};

/**
 * Visible structure size at one geographic zoom.
 *
 * Distant scales stay compact; as the camera closes on a district the same six
 * reusable buildings grow until they are recognizable architecture. The visible
 * size is deliberately separate from the interactive target, which the renderer
 * never takes below 44 px.
 */
export const STRUCTURE_SIZE = { min: 52, max: 116, box: 1120 };

export function structureSizeForZoom(zoom = 1) {
  const z = clamp(zoom, 1, 3);
  return Math.round(
    STRUCTURE_SIZE.min + (STRUCTURE_SIZE.max - STRUCTURE_SIZE.min) * Math.pow((z - 1) / 2, 0.9)
  );
}

/**
 * The ground two buildings need between them, in the units placement measures in.
 *
 * A structure's on-screen width, expressed as a share of the surface and converted
 * through the surface's 16:9 aspect, plus breathing room. Collision is therefore
 * recalculated for the architecture actually being drawn: a zoomed-in district
 * plans its ground for large buildings, not for the small markers a distant scale
 * would have used.
 */
export function structureGapForZoom(zoom = 1) {
  const z = clamp(zoom, 1, 3);
  const shareOfSurface = (structureSizeForZoom(z) / (STRUCTURE_SIZE.box * z)) * 100;
  return shareOfSurface * 1.777 * 1.2;
}

/** The land cells of a world at one shoreline margin, in reading order. */
function cellsAt(identity, margin) {
  const cells = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const u = (col + 0.5) / GRID.cols;
      const v = (row + 0.5) / GRID.rows;
      // A margin keeps a settlement off the shoreline and out of the shallows.
      if (!isLand(identity, u, v, margin)) continue;
      cells.push({
        col,
        row,
        u,
        v,
        x: Math.round(u * 1000) / 10,
        y: Math.round(v * 1000) / 10,
      });
    }
  }
  return cells;
}

/**
 * Every land cell on the world, in reading order.
 *
 * An ocean world has little dry ground, and a strict shoreline margin can leave
 * almost none. The margin gives way before an activity is left without a place.
 */
function landCells(identity, wanted = 0) {
  const strict = cellsAt(identity, 0.02);
  if (strict.length >= wanted) return strict;
  const nearer = cellsAt(identity, 0.006);
  if (nearer.length >= wanted) return nearer;
  return cellsAt(identity, 0);
}

/** Connected land, as regions — the planet's natural districts. */
function regionsOf(cells) {
  const key = (c) => `${c.col}:${c.row}`;
  const byKey = new Map(cells.map((c) => [key(c), c]));
  const seen = new Set();
  const regions = [];

  cells.forEach((cell) => {
    if (seen.has(key(cell))) return;
    const stack = [cell];
    const group = [];
    seen.add(key(cell));
    while (stack.length) {
      const current = stack.pop();
      group.push(current);
      const neighbours = [
        [current.col + 1, current.row],
        [current.col - 1, current.row],
        [current.col, current.row + 1],
        [current.col, current.row - 1],
      ];
      neighbours.forEach(([col, row]) => {
        const found = byKey.get(`${col}:${row}`);
        if (found && !seen.has(`${col}:${row}`)) {
          seen.add(`${col}:${row}`);
          stack.push(found);
        }
      });
    }
    regions.push(group);
  });

  return regions
    .sort((a, b) => b.length - a.length || a[0].x - b[0].x || a[0].y - b[0].y)
    .map((group) => {
      const minX = Math.min(...group.map((c) => c.x));
      const maxX = Math.max(...group.map((c) => c.x));
      const minY = Math.min(...group.map((c) => c.y));
      const maxY = Math.max(...group.map((c) => c.y));
      return {
        cells: group,
        area: group.length,
        bounds: { minX, maxX, minY, maxY },
        x: Math.round(((minX + maxX) / 2) * 10) / 10,
        y: Math.round(((minY + maxY) / 2) * 10) / 10,
      };
    });
}

/** Split a region into quadrants so a very large chapter keeps opening ground. */
function splitRegion(region) {
  const midX = (region.bounds.minX + region.bounds.maxX) / 2;
  const midY = (region.bounds.minY + region.bounds.maxY) / 2;
  const parts = [[], [], [], []];
  region.cells.forEach((cell) => {
    const index = (cell.x >= midX ? 1 : 0) + (cell.y >= midY ? 2 : 0);
    parts[index].push(cell);
  });
  return parts
    .filter((cells) => cells.length > 0)
    .map((cells) => {
      const minX = Math.min(...cells.map((c) => c.x));
      const maxX = Math.max(...cells.map((c) => c.x));
      const minY = Math.min(...cells.map((c) => c.y));
      const maxY = Math.max(...cells.map((c) => c.y));
      return {
        cells,
        area: cells.length,
        bounds: { minX, maxX, minY, maxY },
        x: Math.round(((minX + maxX) / 2) * 10) / 10,
        y: Math.round(((minY + maxY) / 2) * 10) / 10,
      };
    });
}

/**
 * Places spread across one region, never overlapping.
 *
 * Reading order would line every settlement up along the region's first row, so
 * placement starts at the region's centre and repeatedly takes the cell furthest
 * from everything already taken. That spreads places over the ground it actually
 * has, which is what makes a district read as a settled region.
 */
function placeInRegion(region, wanted, gap) {
  if (wanted <= 0 || region.cells.length === 0) return [];

  // A long chapter's regions hold hundreds of cells; a subsample keeps the search
  // cheap without changing which ground is chosen.
  const step = Math.max(1, Math.ceil(region.cells.length / 150));
  const pool = region.cells.filter((_, index) => index % step === 0);
  if (pool.length === 0) return [];

  const distance = (a, b) => Math.hypot((a.x - b.x) * 1.777, a.y - b.y);
  const byCentre = [...pool].sort(
    (a, b) => distance(a, { x: region.x, y: region.y }) - distance(b, { x: region.x, y: region.y })
  );

  const taken = [byCentre[0]];
  const rest = byCentre.slice(1);

  while (taken.length < wanted && rest.length) {
    let bestIndex = 0;
    let bestScore = -1;
    for (let i = 0; i < rest.length; i += 1) {
      let nearest = Infinity;
      for (let j = 0; j < taken.length; j += 1) {
        const d = distance(rest[i], taken[j]);
        if (d < nearest) nearest = d;
      }
      if (nearest > bestScore) {
        bestScore = nearest;
        bestIndex = i;
      }
    }
    if (bestScore < gap) break;
    taken.push(rest[bestIndex]);
    rest.splice(bestIndex, 1);
  }

  return taken;
}

/** How closely the camera can frame one region — its own ground sets the zoom. */
function zoomForRegion(region) {
  const width = Math.max(0.06, (region.bounds.maxX - region.bounds.minX) / 100);
  const height = Math.max(0.06, (region.bounds.maxY - region.bounds.minY) / 100);
  return clamp(0.56 / Math.max(width, height), 1.25, 3);
}

/** The box the placed structures occupy, in % of the surface. */
function boundsOf(places) {
  let minX = 100;
  let maxX = 0;
  let minY = 100;
  let maxY = 0;
  places.forEach((place) => {
    if (place.x < minX) minX = place.x;
    if (place.x > maxX) maxX = place.x;
    if (place.y < minY) minY = place.y;
    if (place.y > maxY) maxY = place.y;
  });
  return { minX, maxX, minY, maxY };
}

/** Breathing room left around the outermost structure, as a share of the surface. */
const FRAME_PAD = 0.07;

/**
 * The most ground one district should span, as a share of the surface.
 *
 * Placement spreads places as far apart as the ground allows, which is right for
 * avoiding overlap and wrong at the limit: on a world with one huge continent and
 * four activities, "as far apart as possible" puts four outposts in four corners
 * of the planet. That is not a district, and framing it honestly would mean
 * showing the whole world at 1:1 with four tiny buildings on it.
 *
 * A district is therefore a *region*: the places are taken from a window no wider
 * than this, which reads as a settled area, lets the camera close in far enough
 * for the architecture and the landforms to resolve, and still leaves every
 * building well apart.
 */
const MAX_DISTRICT_EXTENT = 0.52;

/** The cells of a region that fall inside a window centred on it. */
function withinWindow(region, extent) {
  const half = (extent / 2) * 100;
  const cells = region.cells.filter(
    (cell) => Math.abs(cell.x - region.x) <= half && Math.abs(cell.y - region.y) <= half
  );
  // Too little ground to seat the district: the region is already compact, or the
  // land is a scatter of small islands, so its own extent is the honest answer.
  return cells.length < 8 ? region.cells : cells;
}

/**
 * The closest camera that still holds a box of ground.
 *
 * A camera zoomed to `z` shows exactly `1/z` of the surface, so a box fits when
 * `1/z` is at least its larger side. This is the rule that keeps every structure
 * of a district on screen: framing on the *region's* extent let a camera close in
 * on a district whose buildings sat at its edges, and a structure outside the
 * frame is not a placement bug — it is an unreachable destination.
 */
function zoomForBounds(bounds) {
  const width = Math.max(0.06, (bounds.maxX - bounds.minX) / 100) + FRAME_PAD * 2;
  const height = Math.max(0.06, (bounds.maxY - bounds.minY) / 100) + FRAME_PAD * 2;
  return clamp(1 / Math.max(width, height), 1, 3);
}

/** Build districts and destinations for a set of regions at one spacing. */
function buildDistricts(identity, regions, list, perDistrict, gap, sizeScale = 1) {
  const districts = [];
  const destinations = [];
  const usedLabels = new Set();
  let cursor = 0;
  let nameIndex = 0;

  for (let d = 0; d < regions.length && cursor < list.length; d += 1) {
    const region = regions[d];
    const slice = list.slice(cursor, cursor + perDistrict);

    // The district is *planned* at the zoom its own ground affords, so the size of
    // the buildings it will draw is known before anything is placed in it.
    const plannedZoom = zoomForRegion(region);

    // Large architecture needs more ground than small markers did. The district is
    // planned at whichever spacing is generous, so zooming in never crowds the
    // buildings together.
    const districtGap = Math.max(gap, structureGapForZoom(plannedZoom) * sizeScale);
    let places = placeInRegion(region, slice.length, districtGap);
    if (places.length === 0) continue;

    // A district is a region, not a whole planet: if the places came out spread
    // across more ground than one district should span, take them again from a
    // window centred on the same region. The count is never allowed to drop — a
    // tighter district that loses an activity is worse than a wide one.
    const spread = boundsOf(places);
    if (Math.max(spread.maxX - spread.minX, spread.maxY - spread.minY) / 100 > MAX_DISTRICT_EXTENT) {
      const windowed = { ...region, cells: withinWindow(region, MAX_DISTRICT_EXTENT) };
      const tightened = placeInRegion(windowed, slice.length, districtGap);
      if (tightened.length === places.length) places = tightened;
    }

    /**
     * Frame on the structures, not on the land they happen to sit in.
     *
     * A region can be far wider than the handful of places taken from it — a whole
     * continent can hold four outposts in its corners — and a camera framed on the
     * region's centre would then crop those outposts away. Framing on the places
     * themselves puts the district's centre between its buildings and pulls back
     * just far enough to hold them all.
     *
     * The zoom never exceeds the planning zoom, so the ground reserved for each
     * building is always at least as large as the building drawn in it: pulling
     * back can only ever shrink the architecture, never crowd it.
     */
    const frame = boundsOf(places);
    const zoom = Math.min(plannedZoom, zoomForBounds(frame));

    const district = {
      id: `atlas-district:${identity.chapterKey}:${d}`,
      label: `${identity.settlementNames[d % identity.settlementNames.length]}${
        d >= identity.settlementNames.length ? ` ${Math.floor(d / identity.settlementNames.length) + 1}` : ""
      }`,
      index: d,
      x: Math.round(((frame.minX + frame.maxX) / 2) * 10) / 10,
      y: Math.round(((frame.minY + frame.maxY) / 2) * 10) / 10,
      zoom: Math.round(zoom * 100) / 100,
      /** The architecture this district draws, and the ground it was planned for. */
      structureSize: Math.round(structureSizeForZoom(zoom) * sizeScale),
      gap: Math.round(districtGap * 1000) / 1000,
      bounds: region.bounds,
      area: region.area,
      count: 0,
    };

    places.forEach((place, i) => {
      const mission = slice[i];
      if (!mission) return;

      // A district only reads as one place when its doors are the same building,
      // so a cluster with room to spare varies its structures — always from the
      // same six reusable types, never a bespoke one.
      const baseType = TYPE_BY_KIND[mission.kind] || "planetary_settlement";
      const type = i % 3 === 2 ? "planetary_settlement" : baseType;
      const typeLabel = SETTLEMENT_TYPES[type]?.label || "Settlement";
      const noun = SETTLEMENT_TYPES[type]?.noun || "Settlement";

      const name = identity.namePool[nameIndex % identity.namePool.length];
      // Two places on one world never share a name: the designator only appears
      // once every name and feature combination has been spent.
      let label = `${name} ${noun}`;
      let suffix = 2;
      while (usedLabels.has(label)) {
        label = `${name} ${noun} ${suffix}`;
        suffix += 1;
      }
      usedLabels.add(label);
      destinations.push({
        id: `atlas-destination:${identity.chapterKey}:${mission.key}`,
        missionKey: mission.key,
        districtId: district.id,
        label,
        kind: mission.kind,
        type,
        typeLabel,
        required: mission.required !== false,
        x: place.x,
        y: place.y,
      });
      district.count += 1;
      nameIndex += 1;
    });

    // Four or more structures in one region is a city, not a lone landing.
    district.kind = district.count >= 4 ? "city" : "outpost";

    cursor += places.length;
    districts.push(district);
  }

  return { districts, destinations };
}

/**
 * Plan a chapter's surface.
 *
 * Returns the districts the chapter opens, the destinations inside them, and the
 * hotspot list the chapter page already knows how to render — so an activity is
 * the same place whether the view is a world or a list.
 */
export function planSurface(identity, missions = [], options = {}) {
  const viewport = options.viewport || { width: 1200 };
  const perDistrict = settlementBudget(viewport);
  const list = missions.filter(Boolean);

  if (list.length === 0) {
    return {
      districts: [],
      destinations: [],
      hotspots: [],
      structures: {},
      landRatio: landRatio(identity),
      capacity: { perDistrict, districts: 0, placed: 0, requested: 0, complete: true },
    };
  }

  const fitWith = (regions, gap, sizeScale = 1) =>
    regions.reduce((sum, region) => {
      const spacing = Math.max(gap, structureGapForZoom(zoomForRegion(region)) * sizeScale);
      return sum + placeInRegion(region, perDistrict, spacing).length;
    }, 0);

  /**
   * Capacity is measured, not assumed. A district holds as many places as its own
   * ground can space apart, so regions keep dividing until the planet can actually
   * seat every activity — a hundred activities open districts rather than being
   * crowded onto one shore or silently dropped.
   */
  const natural = regionsOf(landCells(identity, Math.max(60, list.length * 4)));

  /**
   * How far the split search may go.
   *
   * A chapter of two hundred and fifty activities needs something like forty
   * districts, and a fixed allowance of a dozen splits stopped the search long
   * before the planet ran out of ground — the last three activities were simply
   * dropped. The allowance now follows what the chapter actually needs, bounded
   * below by the dozen that has always been enough for ordinary chapters and above
   * by sixteen, past which further splitting only shreds the world into fragments
   * that each hold one building.
   */
  const districtsNeeded = Math.max(1, Math.ceil(list.length / Math.max(1, perDistrict)));
  const splitBudget = Math.max(12, Math.min(16, districtsNeeded));

  const splitToFit = (start, gap, sizeScale) => {
    let out = start;
    let best = fitWith(start, gap, sizeScale);
    let guard = 0;
    while (best < list.length && guard < splitBudget) {
      guard += 1;
      const parts = splitRegion(out[0]);
      if (parts.length <= 1) break;
      const next = [...parts, ...out.slice(1)].sort((a, b) => b.area - a.area || a.x - b.x || a.y - b.y);
      const fit = fitWith(next, gap, sizeScale);
      // Splitting only helps while it raises capacity; past that it just shreds
      // the world into single cells, which reads worse and seats no one.
      if (fit <= best) break;
      out = next;
      best = fit;
    }
    return out;
  };

  const search = (sizeScale) => {
    let gap = gapFor(viewport);
    let regions = natural;
    let built = buildDistricts(identity, regions, list, perDistrict, gap, sizeScale);

    // A world whose land is broken into small islands cannot honour the generous
    // spacing a continent affords. Rather than drop destinations, the search
    // tightens its spacing — and re-decides how much to split at that spacing —
    // until every activity has ground of its own.
    // Spacing tightens until every activity is seated, or until it reaches a
    // quarter of the architecture's own gap — below that two buildings would
    // overlap and the world would read as noise rather than as a place.
    const floor = gapFor(viewport) * 0.25;
    let relax = 0;
    while (built.destinations.length < list.length && gap > floor && relax < 8) {
      relax += 1;
      gap *= 0.8;
      const candidate = splitToFit(natural, gap, sizeScale);
      regions =
        fitWith(candidate, gap, sizeScale) >= fitWith(natural, gap, sizeScale)
          ? candidate
          : natural;
      built = buildDistricts(identity, regions, list, perDistrict, gap, sizeScale);
    }
    return built;
  };

  // The architecture's own ground is a hard floor — two buildings never overlap —
  // so a world with very little dry land draws its buildings smaller rather than
  // crowding them together or losing an activity.
  let built = search(1);
  for (const scale of [0.82, 0.66]) {
    if (built.destinations.length === list.length) break;
    built = search(scale);
  }

  const { districts, destinations } = built;

  const hotspots = destinations.map((destination) => ({
    id: destination.id,
    label: destination.label,
    x: destination.x,
    y: destination.y,
    stepKeys: [destination.missionKey],
    missionKey: destination.missionKey,
    districtId: destination.districtId,
  }));

  return {
    districts,
    destinations,
    hotspots,
    landRatio: Math.round(landRatio(identity) * 1000) / 1000,
    /** Which reusable structure types this world actually spent. */
    structures: destinations.reduce((out, destination) => {
      out[destination.type] = (out[destination.type] || 0) + 1;
      return out;
    }, {}),
    capacity: {
      perDistrict,
      districts: districts.length,
      placed: destinations.length,
      requested: list.length,
      complete: destinations.length === list.length,
      /** The tightest ground any district was actually planned at. */
      spacing: districts.length
        ? Math.round(Math.min(...districts.map((district) => district.gap)) * 100) / 100
        : 0,
    },
  };
}
/**
 * Dynamic star system generation.
 *
 * The system is derived from the journey's own chapters — never from a fixed
 * count, and never from a hand-authored list of planets.
 *
 * Scaling rule: a planet keeps a comfortable hit area at every journey size, so
 * the *system* grows instead — and it grows in two ways:
 *
 *   orbits  up to four rings, planets spaced by ARC LENGTH along each ring, so a
 *           wide ellipse never crowds its own ends the way even angles would;
 *   packed  beyond that, the system opens into a packed field of rows inside the
 *           same envelope, because 100 circles cannot be placed on four rings
 *           without overlapping however the rings are tuned.
 *
 * Both are capacity-aware and both are measured: the harness asserts the true
 * pixel gap between every pair, so crowding is resolved by the layout rather than
 * handed to the learner as a zoom problem.
 *
 * Business logic is untouched: a planet carries the chapter's key and its status
 * as it was given, and nothing here decides eligibility.
 */

import { identityFor } from "./planetIdentity";
import { hashString } from "./noise";
import { minSeparation, round } from "../spatial/geometry";
import { gridFor, pitchFor } from "./capacity";

/** Orbital geometry. Radii are fractions of the stage's half-width. */
export const ATLAS_SYSTEM = {
  innerRadius: 0.34,
  outerRadius: 0.95,
  singleRadius: 0.78,
  radialStep: 0.14,
  /** The stage's effective half-width in px, used to measure arc. */
  arcPx: 210,
  /** Vertical perspective. 1 keeps the system using the full frame height. */
  squashY: 1,
  /** The stage's half-width in percent, which every x/y is built from. */
  stageRadius: 44,
  /** Stage proportions in px, for measuring true distances. */
  stage: { width: 590, height: 332 },
  /** The most rings the eye can still read as rings. */
  maxOrbits: 4,
};

const SECTOR_LABELS = [
  "Inner system", "Middle system", "Outer system",
  "Far system", "Deep field", "Outer reach",
  "Frontier", "Threshold",
];

/** Planet diameter: smaller as the journey grows, never below a usable target. */
export const planetSizeFor = (count) =>
  count > 50 ? 26 : count > 24 ? 32 : count > 10 ? 36 : 44;

/**
 * Perimeter of an ellipse (Ramanujan's approximation), in the stage's own px.
 *
 * Orbits are laid out in percent so they scale with their container — which is
 * exactly why their *capacity* cannot be a fixed number. A ring that spaces
 * eight worlds comfortably on a desktop spaces the same eight into overlapping
 * targets on a phone, because the whole ellipse shrank with the stage. Capacity
 * is therefore measured on the ellipse the learner actually gets.
 */
function ellipseArc(a, b) {
  const h = ((a - b) * (a - b)) / ((a + b) * (a + b));
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

/** The orbit's ellipse at this radius, in the stage's own px. */
const orbitEllipse = (rNorm, stage) => {
  const a = (ATLAS_SYSTEM.stageRadius / 100) * stage.width * rNorm;
  const b = (ATLAS_SYSTEM.stageRadius / 100) * stage.height * ATLAS_SYSTEM.squashY * rNorm;
  return { a, b };
};

/** How many planets an orbit at this radius can space comfortably. */
export function bandCapacity(rNorm, spacing, stage = ATLAS_SYSTEM.stage) {
  const { a, b } = orbitEllipse(rNorm, stage);
  return Math.max(1, Math.floor(ellipseArc(a, b) / spacing));
}

const toPx = (x, y, stage = ATLAS_SYSTEM.stage) => ({
  x: (x / 100) * stage.width,
  y: (y / 100) * stage.height,
});

/**
 * Angles that divide an ellipse by ARC LENGTH rather than by angle.
 *
 * Even angles crowd an ellipse at the ends of its long axis, where the curve
 * moves mostly sideways — which is exactly what made large systems collide. Equal
 * arc puts every neighbour the same distance apart, whatever the shape.
 */
function arcAngles(count, rNorm, stage = ATLAS_SYSTEM.stage) {
  const a = ATLAS_SYSTEM.stageRadius * rNorm;
  const b = a * ATLAS_SYSTEM.squashY;
  const STEPS = 240;
  const cumulative = [0];

  for (let i = 1; i <= STEPS; i += 1) {
    const t0 = ((i - 1) / STEPS) * Math.PI * 2;
    const t1 = (i / STEPS) * Math.PI * 2;
    const p0 = toPx(50 + a * Math.cos(t0), 50 + b * Math.sin(t0), stage);
    const p1 = toPx(50 + a * Math.cos(t1), 50 + b * Math.sin(t1), stage);
    cumulative.push(cumulative[i - 1] + Math.hypot(p1.x - p0.x, p1.y - p0.y));
  }

  const total = cumulative[STEPS] || 1;
  return Array.from({ length: count }, (_, slot) => {
    const target = (slot / count) * total;
    let i = 1;
    while (i <= STEPS && cumulative[i] < target) i += 1;
    const span = cumulative[i] - cumulative[i - 1] || 1;
    const f = (target - cumulative[i - 1]) / span;
    return (((i - 1 + f) / STEPS) * 360) % 360;
  });
}

/**
 * Decide the orbits for a given chapter count, then rescale so the outermost
 * orbit lands at the frame's edge.
 */
export function planBands(count, size = planetSizeFor(count), stage = ATLAS_SYSTEM.stage) {
  if (count <= 0) return [];

  // Spaced by the interactive target, never by the artwork: two worlds closer
  // than this are one ambiguous tap rather than two destinations.
  const spacing = pitchFor(size);
  const draft = [];
  let remaining = count;
  let radius = ATLAS_SYSTEM.innerRadius;

  while (remaining > 0) {
    const capacity = bandCapacity(radius, spacing, stage);
    const take = Math.min(remaining, capacity);
    draft.push({ radius, capacity, count: take });
    remaining -= take;
    radius += ATLAS_SYSTEM.radialStep;
  }

  const first = draft[0].radius;
  const last = draft[draft.length - 1].radius;
  const span = last - first;

  return draft.map((band, index) => {
    const rNorm =
      span > 0
        ? ATLAS_SYSTEM.innerRadius +
          (ATLAS_SYSTEM.outerRadius - ATLAS_SYSTEM.innerRadius) * ((band.radius - first) / span)
        : ATLAS_SYSTEM.singleRadius;
    return {
      index,
      rNorm,
      radius: round(rNorm * ATLAS_SYSTEM.stageRadius),
      capacity: band.capacity,
      count: band.count,
      label: SECTOR_LABELS[Math.min(index, SECTOR_LABELS.length - 1)],
    };
  });
}

/**
 * A packed field of rows inside the same envelope.
 *
 * Used only when orbits cannot hold the journey without overlapping. Every
 * neighbour is one cell away in *both* axes, so the minimum distance is the cell
 * pitch by construction — the one arrangement that scales to any chapter count.
 */
export function packField(count, size, stage = ATLAS_SYSTEM.stage) {
  const grid = gridFor(stage, size);
  const pitchX = (grid.pitch / stage.width) * 100;
  const pitchY = (grid.pitch / stage.height) * 100;
  const cols = Math.max(1, Math.min(count, grid.cols));
  const rows = Math.ceil(count / cols);

  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    return {
      x: round(50 + (col - (cols - 1) / 2) * pitchX),
      y: round(50 + (row - (rows - 1) / 2) * pitchY),
      row,
      col,
    };
  });
}

/**
 * Build the system.
 *
 * `rows` are the journey's derived rows, in journey order. A chapter's world is
 * stable across reloads, and a change of structure only re-spaces the band it
 * lands in.
 */
export function buildStarSystem(rows = [], options = {}) {
  const count = rows.length;
  const size = planetSizeFor(count);
  // The stage the learner actually has. Orbits and the packed field are both
  // measured against it, so a phone gets fewer worlds per system — never
  // smaller targets.
  const stage = options.stage || ATLAS_SYSTEM.stage;
  const orbits = planBands(count, size, stage);

  // A ring is only readable while its neighbours are clear of each other. Past
  // four rings, or when the radial gap closes, the system packs instead.
  const radialGapPx = orbits.length > 1
    ? (orbits[1].rNorm - orbits[0].rNorm) * ATLAS_SYSTEM.stageRadius *
      (stage.height / 100)
    : Infinity;
  const packed = orbits.length > ATLAS_SYSTEM.maxOrbits || radialGapPx < size;

  const planets = [];
  const bands = [];
  let index = 0;

  if (packed) {
    const field = packField(count, size, stage);
    const rowCount = field.length ? Math.max(...field.map((p) => p.row)) + 1 : 0;
    const rowOf = new Map();
    field.forEach((p) => {
      if (!rowOf.has(p.row)) rowOf.set(p.row, []);
      rowOf.get(p.row).push(p);
    });
    for (let row = 0; row < rowCount; row += 1) {
      const members = rowOf.get(row) || [];
      bands.push({
        index: row,
        rNorm: 0,
        radius: 0,
        capacity: members.length,
        count: members.length,
        label: SECTOR_LABELS[Math.min(row, SECTOR_LABELS.length - 1)],
      });
    }

    rows.forEach((row, i) => {
      const point = field[i];
      const chapterKey = row.chapter.key;
      planets.push({
        id: `atlas-planet:${chapterKey}`,
        chapterKey,
        label: row.chapter.label,
        range: row.chapter.range || "",
        status: row.status,
        optional: row.chapter.optional === true,
        locked: row.locked === true,
        empty: row.empty === true,
        missionCount: (row.chapter.missions || []).length,
        progress: row.progress,
        seed: hashString(chapterKey),
        identity: identityFor(chapterKey, options.identity),
        band: point.row,
        slot: point.col,
        angle: 0,
        orbitRadius: 0,
        x: point.x,
        y: point.y,
        row,
      });
    });
  } else {
    orbits.forEach((band) => {
      const take = rows.slice(index, index + band.count);
      const angles = arcAngles(take.length, band.rNorm, stage);
      const a = ATLAS_SYSTEM.stageRadius * band.rNorm;
      const b = a * ATLAS_SYSTEM.squashY;

      take.forEach((row, slot) => {
        // Each orbit is nudged round by half a slot, so two rings never line
        // their planets up into a spoke.
        const angle = (angles[slot] + band.index * 7) % 360;
        const rad = (angle * Math.PI) / 180;
        const chapterKey = row.chapter.key;
        planets.push({
          id: `atlas-planet:${chapterKey}`,
          chapterKey,
          label: row.chapter.label,
          range: row.chapter.range || "",
          status: row.status,
          optional: row.chapter.optional === true,
          locked: row.locked === true,
          empty: row.empty === true,
          missionCount: (row.chapter.missions || []).length,
          progress: row.progress,
          seed: hashString(chapterKey),
          identity: identityFor(chapterKey, options.identity),
          band: band.index,
          slot,
          angle: round(angle),
          orbitRadius: band.radius,
          x: round(50 + a * Math.cos(rad)),
          y: round(50 + b * Math.sin(rad)),
          row,
        });
      });

      bands.push(band);
      index += take.length;
    });
  }

  // Routes: the journey's own order where the data declares one, otherwise the
  // order the chapters are presented in. An optional chapter is drawn as a spur,
  // never as part of the main line.
  const routes = [];
  const byKey = new Map(planets.map((p) => [p.chapterKey, p]));
  const declared = planets.some((p) => Array.isArray(p.row?.chapter?.dependsOn) && p.row.chapter.dependsOn.length);

  if (declared) {
    planets.forEach((planet) => {
      (planet.row.chapter.dependsOn || []).forEach((parentKey) => {
        const parent = byKey.get(parentKey);
        if (!parent) return;
        routes.push({
          from: parent.id,
          to: planet.id,
          kind: planet.optional ? "optional" : "sequence",
        });
      });
    });
  } else {
    for (let i = 1; i < planets.length; i += 1) {
      const from = planets[i - 1];
      const to = planets[i];
      routes.push({
        from: from.id,
        to: to.id,
        kind: to.optional ? "optional" : from.band === to.band ? "sequence" : "transfer",
      });
    }
  }

  // Two chapters open at the same time are a genuine branch: they are drawn as a
  // shared gate rather than as a line, so the system never implies one comes first.
  const open = planets.filter((p) => !p.locked && !p.empty && p.status !== "completed");
  if (open.length > 1 && !declared) {
    for (let i = 1; i < open.length; i += 1) {
      routes.push({ from: open[i - 1].id, to: open[i].id, kind: "concurrent" });
    }
  }

  const sectors = bands.map((band) => ({
    id: `atlas-sector:${band.index}`,
    label: band.label,
    band: band.index,
    radius: band.radius,
    rNorm: band.rNorm,
    count: band.count,
    anchor: { x: round(50 - band.radius), y: 50 },
  }));

  const maxRadius = bands.length ? bands[bands.length - 1].radius : ATLAS_SYSTEM.stageRadius;

  return {
    id: "atlas-system",
    mode: packed ? "packed" : "orbits",
    planets,
    bands,
    sectors,
    routes,
    bounds: { maxRadius },
    planetSize: size,
    capacity: {
      perBand: bands.map((b) => b.capacity),
      total: bands.reduce((sum, b) => sum + b.capacity, 0),
      chapters: count,
    },
    /** Least distance between any two planets, in stage proportions. */
    separation: minSeparation(planets.map((p) => ({ x: p.x, y: p.y }))),
  };
}

/**
 * Least distance between any two planets, in real pixels of the stage they were
 * laid out in. A packed field is positioned in percent of the *measured* stage,
 * so measuring it against the reference stage would understate the gap.
 */
export function separationPx(system, stage = ATLAS_SYSTEM.stage) {
  const points = (system?.planets || []).map((p) => ({
    x: (p.x / 100) * stage.width,
    y: (p.y / 100) * stage.height,
  }));
  let least = Infinity;
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const d = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
      if (d < least) least = d;
    }
  }
  return least === Infinity ? null : least;
}

/** The system's own scale: kept for callers that still ask how large it is. */
export function systemScale(system) {
  const radius = system?.bounds?.maxRadius || ATLAS_SYSTEM.stageRadius;
  return Math.min(1, 44 / Math.max(24, radius));
}
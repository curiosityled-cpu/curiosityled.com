/**
 * Dynamic star system generation.
 *
 * The system is derived from the journey's own chapters — never from a fixed
 * count, and never from a hand-authored list of planets. Chapters fill orbital
 * bands; a band holds as many destinations as its circumference can space apart,
 * so a journey of six reads as one wide orbit and a journey of fifty opens
 * further bands instead of shrinking every planet into an unreachable dot.
 *
 * Business logic is untouched: a planet carries the chapter's key and its status
 * as it was given, and nothing here decides eligibility.
 */

import { identityFor } from "./planetIdentity";
import { hashString } from "./noise";
import { minSeparation, round } from "../spatial/geometry";

/** Orbital geometry, in percent of the stage's width. */
export const ATLAS_SYSTEM = {
  /** Least arc between two neighbouring planets on one orbit. */
  minArc: 12,
  baseRadius: 20,
  bandStep: 11,
  /** Beyond this the stage scales out; it is not a chapter ceiling. */
  maxRadius: 132,
  /** Orbital perspective: the system is seen slightly from above. */
  squashY: 0.66,
};

const SECTOR_LABELS = [
  "Inner system", "Middle system", "Outer system",
  "Far system", "Deep field", "Outer reach",
];

/** How many planets fit on one orbit at a comfortable arc. */
export function bandCapacity(radius) {
  return Math.max(1, Math.floor((Math.PI * 2 * radius) / ATLAS_SYSTEM.minArc));
}

const polar = (radius, angleDeg) => {
  const a = (angleDeg * Math.PI) / 180;
  return {
    x: round(50 + radius * Math.cos(a)),
    y: round(50 + radius * Math.sin(a) * ATLAS_SYSTEM.squashY),
  };
};

/**
 * Build the system.
 *
 * `rows` are the journey's derived rows, in journey order. Each planet's orbit
 * and angle come from its position and its band, so a chapter's world is stable
 * across reloads and a change of structure only re-spaces the band it lands in.
 */
export function buildStarSystem(rows = [], options = {}) {
  const planets = [];
  const bands = [];

  let index = 0;
  let bandIndex = 0;

  while (index < rows.length) {
    const radius = ATLAS_SYSTEM.baseRadius + bandIndex * ATLAS_SYSTEM.bandStep;
    const capacity = bandCapacity(Math.min(radius, ATLAS_SYSTEM.maxRadius));
    const take = rows.slice(index, index + capacity);
    const phase = (bandIndex * 47) % 360;

    take.forEach((row, slot) => {
      const angle = phase + (slot / take.length) * 360;
      const point = polar(radius, angle);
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
        band: bandIndex,
        slot,
        angle: round(angle),
        orbitRadius: radius,
        x: point.x,
        y: point.y,
        row,
      });
    });

    bands.push({
      index: bandIndex,
      radius,
      capacity,
      count: take.length,
      label: SECTOR_LABELS[Math.min(bandIndex, SECTOR_LABELS.length - 1)],
    });

    index += take.length;
    bandIndex += 1;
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
    count: band.count,
  }));

  const maxRadius = bands.length ? bands[bands.length - 1].radius : ATLAS_SYSTEM.baseRadius;

  return {
    id: "atlas-system",
    planets,
    bands,
    sectors,
    routes,
    bounds: { maxRadius },
    capacity: {
      perBand: bands.map((b) => b.capacity),
      total: bands.reduce((sum, b) => sum + b.capacity, 0),
      chapters: rows.length,
    },
    /** The least distance between any two planets, in stage proportions. */
    separation: minSeparation(planets.map((p) => ({ x: p.x, y: p.y }))),
  };
}

/** The system's own scale: a large journey is drawn smaller, never crowded. */
export function systemScale(system) {
  const radius = system?.bounds?.maxRadius || ATLAS_SYSTEM.baseRadius;
  return Math.min(1, 44 / Math.max(24, radius));
}
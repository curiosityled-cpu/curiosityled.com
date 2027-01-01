/**
 * The Atlas world: one Star System, or a set of them.
 *
 * A journey that fits the stage is presented exactly as before — one system,
 * no extra level. Only when the measured stage cannot hold every chapter at an
 * accessible target size does the journey open into geographic sectors.
 *
 * A sector is a **presentation grouping**. It is not a workflow entity, it has
 * no progress of its own, and it never gates anything: the same chapters, the
 * same keys, the same statuses and the same recommendation, arranged into more
 * than one system so that every destination stays reachable and hittable.
 *
 * The overview is itself laid out as a system of sectors, so the learner meets
 * one idea at every scale rather than a bespoke screen for each level.
 */

import { buildStarSystem, planetSizeFor } from "./starSystem";
import { capacityFor, sectorCountFor } from "./capacity";

const SECTOR_NAMES = [
  "Inner reach", "Middle reach", "Outer reach", "Far reach",
  "Deep field", "Frontier", "Threshold", "Beyond",
];

/** A sector's status is the status of the chapters it holds — never its own. */
function statusOf(chunk, recommendedKey) {
  const keys = chunk.map((row) => row.chapter.key);
  if (recommendedKey && keys.includes(recommendedKey)) return "current";
  if (chunk.every((row) => row.status === "completed")) return "completed";
  if (chunk.every((row) => row.locked === true)) return "locked";
  if (chunk.every((row) => (row.chapter.missions || []).length === 0)) return "empty";
  return "available";
}

/** Progress of a sector: the mean of its chapters, so it reads as a whole. */
function progressOf(chunk) {
  const values = chunk
    .map((row) => (typeof row.progress === "number" ? row.progress : null))
    .filter((v) => v !== null);
  if (!values.length) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Build the world for a journey.
 *
 * @param {Array} rows      the journey's derived rows, in journey order
 * @param {object} options  { stage, recommendedKey, journeyKey, identity }
 * @returns {{mode: "single"|"sectored", capacity, stage, system, sectors,
 *            overview, links, recommendedSectorId}}
 */
export function buildAtlasWorld(rows = [], options = {}) {
  const stage = options.stage;
  const size = planetSizeFor(rows.length);
  // An unmeasured stage never introduces a navigation level: the single system
  // is shown until the container has actually been measured, so a phone never
  // flashes through a sector screen on its way to one.
  const measured = !!(stage && stage.width > 0 && stage.height > 0);
  const capacity = measured ? capacityFor(stage, size) : Infinity;
  const recommendedKey = options.recommendedKey || null;

  // Fits: the presentation the learner already knows, unchanged.
  if (!measured || rows.length <= capacity) {
    return {
      mode: "single",
      capacity,
      stage,
      planetSize: size,
      system: buildStarSystem(rows, options),
      sectors: [],
      overview: null,
      links: [],
      recommendedSectorId: null,
    };
  }

  // Does not fit: split the ordered journey into contiguous sectors, so the
  // sequence a learner follows is never reshuffled by the layout.
  const chunks = [];
  for (let i = 0; i < rows.length; i += capacity) chunks.push(rows.slice(i, i + capacity));

  const sectors = chunks.map((chunk, index) => {
    const firstKey = chunk[0].chapter.key;
    return {
      id: `atlas-sector-group:${firstKey}`,
      index,
      label: SECTOR_NAMES[Math.min(index, SECTOR_NAMES.length - 1)],
      ordinal: index + 1,
      chapterKeys: chunk.map((row) => row.chapter.key),
      firstKey,
      lastKey: chunk[chunk.length - 1].chapter.key,
      count: chunk.length,
      status: statusOf(chunk, recommendedKey),
      progress: progressOf(chunk),
      system: buildStarSystem(chunk, options),
    };
  });

  // The overview: each sector a destination, placed by the same generator the
  // system uses. No bespoke layout, and no second camera model.
  const overviewRows = sectors.map((sector) => ({
    chapter: {
      key: sector.id,
      label: `${sector.ordinal}. ${sector.label}`,
      range: `${sector.count} ${sector.count === 1 ? "chapter" : "chapters"}`,
      missions: [],
    },
    status: sector.status,
    locked: sector.status === "locked",
    empty: sector.status === "empty",
    progress: sector.progress,
  }));
  const overview = buildStarSystem(overviewRows, options);

  // Place each sector marker where the overview put it.
  sectors.forEach((sector, index) => {
    const marker = overview.planets[index];
    sector.x = marker?.x ?? 50;
    sector.y = marker?.y ?? 50;
    sector.markerId = marker?.id || null;
  });

  // The journey's order continues across a boundary. Drawn as a transfer, the
  // same edge the system already uses between orbits, so the line never implies
  // a new kind of relationship — only a longer step.
  const links = [];
  for (let i = 1; i < sectors.length; i += 1) {
    const from = sectors[i - 1].system.planets[sectors[i - 1].system.planets.length - 1];
    const to = sectors[i].system.planets[0];
    if (from && to) links.push({ from: from.id, to: to.id, kind: "transfer" });
  }

  const recommendedSector =
    sectors.find((sector) => sector.chapterKeys.includes(recommendedKey)) || null;

  return {
    mode: "sectored",
    capacity,
    stage,
    planetSize: size,
    system: null,
    sectors,
    overview,
    links,
    recommendedSectorId: recommendedSector?.id || null,
    sectorCount: sectorCountFor(rows.length, stage, size),
  };
}

/** The sector holding a chapter, or null when the journey is a single system. */
export function sectorForChapter(world, chapterKey) {
  if (!world || world.mode !== "sectored") return null;
  return world.sectors.find((sector) => sector.chapterKeys.includes(chapterKey)) || null;
}
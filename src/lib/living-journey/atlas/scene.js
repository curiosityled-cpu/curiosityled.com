/**
 * The shared geographic scene model.
 *
 * One node shape describes a destination at every scale: the system, a planet, a
 * district on that planet, and an activity's place inside it. Each node knows its
 * stable id, the journey record it belongs to, its parent, its position relative
 * to that parent, its environment type, its seed, where the camera should look,
 * how it is entered and left, and its children.
 *
 * Business logic is deliberately absent: a node carries references to a chapter
 * and an activity, never a status of its own. Eligibility, completion and the
 * recommendation stay in `progress.js`, which is the only source of truth — so a
 * future renderer (2.5D today, 3D later) can be swapped without touching a gate.
 *
 * The model is theme-agnostic. Galactic Odyssey is the first theme to build nodes
 * from it; nothing in this file assumes a planetary presentation.
 */

import { identityFor } from "./planetIdentity";
import { planSurface } from "./settlements";
import { buildStarSystem } from "./starSystem";

export const ATLAS_THEME_ID = "galactic-odyssey";

/** Environment types a node can be, independent of the theme drawing it. */
export const ENVIRONMENT_TYPES = {
  system: "system",
  planet: "planet",
  district: "district",
  settlement: "settlement",
};

/**
 * The one node shape.
 *
 * `position` is always relative to the parent, in percent of the parent's own
 * bounds — so a settlement sits in a district, a district sits on a planet, and a
 * planet sits in the system, and the same numbers mean the same thing at any zoom.
 */
export function createNode(spec = {}) {
  return {
    id: spec.id,
    kind: spec.kind || ENVIRONMENT_TYPES.settlement,
    parentId: spec.parentId || null,
    refs: {
      journeyKey: spec.journeyKey || null,
      chapterKey: spec.chapterKey || null,
      activityKey: spec.activityKey || null,
    },
    position: { x: spec.x ?? 50, y: spec.y ?? 50 },
    radius: spec.radius ?? null,
    seed: spec.seed ?? null,
    environmentType: spec.environmentType || spec.kind || ENVIRONMENT_TYPES.settlement,
    identity: spec.identity || null,
    camera: {
      target: spec.camera?.target || { x: spec.x ?? 50, y: spec.y ?? 50 },
      entry: spec.camera?.entry || null,
      exit: spec.camera?.exit || null,
      zoom: spec.camera?.zoom ?? 1,
    },
    bounds: spec.bounds || null,
    children: spec.children || [],
    lod: spec.lod || { system: true, surface: false, settlement: false },
    label: spec.label || "",
  };
}

/**
 * A chapter's planet, its surface and the places on it.
 *
 * Returns null for a row with no chapter, so a caller can fall through to another
 * view rather than render an empty world.
 */
export function atlasChapterFor(row, options = {}) {
  if (!row?.chapter) return null;

  const identity = identityFor(row.chapter.key, options.identity);
  const surface = planSurface(identity, row.chapter.missions || [], {
    viewport: options.viewport,
  });

  const planetNode = createNode({
    id: `atlas-planet:${row.chapter.key}`,
    kind: ENVIRONMENT_TYPES.planet,
    chapterKey: row.chapter.key,
    journeyKey: options.journeyKey,
    x: 50,
    y: 50,
    seed: identity.seed,
    identity,
    label: row.chapter.label,
    camera: { target: { x: 50, y: 50 }, zoom: 1 },
    children: surface.districts.map((district) => district.id),
    lod: { system: true, surface: true, settlement: surface.destinations.length > 0 },
  });

  const districtNodes = surface.districts.map((district) =>
    createNode({
      id: district.id,
      kind: ENVIRONMENT_TYPES.district,
      parentId: planetNode.id,
      chapterKey: row.chapter.key,
      x: district.x,
      y: district.y,
      label: district.label,
      bounds: district.bounds,
      camera: { target: { x: district.x, y: district.y }, zoom: district.zoom },
      children: surface.destinations
        .filter((destination) => destination.districtId === district.id)
        .map((destination) => destination.id),
      lod: { system: false, surface: true, settlement: true },
    })
  );

  const destinationNodes = surface.destinations.map((destination) =>
    createNode({
      id: destination.id,
      kind: ENVIRONMENT_TYPES.settlement,
      parentId: destination.districtId,
      chapterKey: row.chapter.key,
      activityKey: destination.missionKey,
      x: destination.x,
      y: destination.y,
      label: destination.label,
      lod: { system: false, surface: false, settlement: true },
    })
  );

  return {
    theme: ATLAS_THEME_ID,
    chapterKey: row.chapter.key,
    identity,
    surface,
    districts: surface.districts,
    destinations: surface.destinations,
    // The chapter page already renders hotspots; a settlement is one.
    hotspots: surface.hotspots,
    nodes: [planetNode, ...districtNodes, ...destinationNodes],
    planetNode,
    districtNodes,
    destinationNodes,
  };
}

/** The journey as a system: every chapter a planet, in the journey's own order. */
export function systemScene(rows = [], options = {}) {
  const system = buildStarSystem(rows, options);
  const nodes = system.planets.map((planet) =>
    createNode({
      id: planet.id,
      kind: ENVIRONMENT_TYPES.planet,
      chapterKey: planet.chapterKey,
      journeyKey: options.journeyKey,
      x: planet.x,
      y: planet.y,
      radius: planet.orbitRadius,
      seed: planet.seed,
      identity: planet.identity,
      label: planet.label,
      camera: { target: { x: planet.x, y: planet.y }, zoom: 1 },
      lod: { system: true, surface: false, settlement: false },
    })
  );
  return { system, nodes };
}
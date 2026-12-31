/**
 * Environment manifest — the asset and camera layer of the spatial engine.
 *
 * An environment is a place a chapter can be entered into: one image plate, the
 * camera framings of it, the anchors activities may occupy, and the route they
 * follow. It says nothing about eligibility, progress or ordering — those stay in
 * `progress.js`, exactly as before.
 *
 * Two levels exist for every theme:
 *   parent       the journey world (one per theme, already authored in
 *                `worldTemplates.js`)
 *   chapter      a chapter environment archetype (this module)
 *
 * Continuum is the pilot. Its three archetypes — Arrival Pavilion, Development
 * Commons, Reflection Sanctuary — are *visual* environments, not learning
 * categories: any chapter can be placed in any of them, and nothing about a
 * chapter's title or content selects one.
 *
 * PROVISIONAL ARTWORK. The three archetypes currently use the approved Continuum
 * overview plate, framed by the camera into three different views. That is enough
 * to prove the engine, the transitions, the zone expansion and the Wayfinder, and
 * it is deliberately not the final design: each archetype is meant to have its own
 * rendered interior. `provisional: true` marks every environment that is waiting
 * on final artwork, so nothing here can be mistaken for a finished plate.
 */

import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";

const CONTINUUM = worldTemplateFor("continuum");

const regionById = (id) => (CONTINUUM.regions || []).find((region) => region.id === id) || null;

/** An anchor is a place in the plate an activity may occupy. */
const anchor = (id, capacity = 2) => {
  const region = regionById(id);
  if (!region) return null;
  return {
    id: region.id,
    label: region.label,
    x: region.x,
    y: region.y,
    capacity,
  };
};

const anchorsFor = (ids) => ids.map((id) => anchor(id)).filter(Boolean);

/** The theme's own pathway, reused as the route spine inside every environment. */
const SPINE = CONTINUUM.path?.spine || [];

const base = {
  themeId: "continuum",
  parent: "continuum",
  image: CONTINUUM.image,
  width: CONTINUUM.width,
  height: CONTINUUM.height,
  aspect: CONTINUUM.aspect,
  spine: SPINE,
  route: { core: CONTINUUM.path?.core, glow: CONTINUUM.path?.glow },
  safeRegion: { min: 6, max: 94 },
  lighting: "warm-ivory",
  materials: ["limestone", "glass", "brushed brass", "oiled oak"],
  effects: ["soft daylight", "reflected water", "slow cloud shadow"],
  loading: "lazy",
  fallbackEnvironment: "continuum",
  // Every coordinate in a manifest is a percentage of the plate, measured from
  // the top-left corner: x grows to the right, y grows downwards, so (0,0) is the
  // plate's top-left and (100,100) its bottom-right. The camera reads the same
  // numbers, which is what keeps a marker on the architecture it names.
  coordinateSpace: {
    origin: "top-left",
    xAxis: "left-to-right",
    yAxis: "top-to-bottom",
    units: "percent of plate width/height",
    clip: "x 0-100, y 0-100; markers are kept inside safeRegion",
  },
  zoomLimits: { min: 1.6, max: 3.2 },
  safeRegion: { min: 6, max: 94 },
  // A separate, independently authored Chapter World plate. Null means the
  // chapter is drawn as a framed view of the overview plate — the provisional
  // state every archetype is in until its own interior artwork is delivered.
  chapterImage: null,
  chapterImageSrcSet: null,
  chapterProvisional: false,
  provisional: true,
};

/**
 * A stand-in second plate, used only to prove the two-image transition while the
 * real interiors do not exist yet. It is an approved plate from another theme, so
 * it is deliberately wrong for Continuum: the lab labels it as a stand-in, and
 * nothing turns it on unless the Design Lab asks for it.
 */
export const PROVISIONAL_CHAPTER_PLATE =
  "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f894a61bc9bd0cd806665465d022d55c_A1-01-alpine-expedition.png";

/** Swap in the stand-in chapter plate, for validating the two-asset transition. */
export function withChapterPlate(environment, mode) {
  if (!environment || mode !== "standin") return environment;
  return {
    ...environment,
    chapterImage: PROVISIONAL_CHAPTER_PLATE,
    chapterProvisional: true,
  };
}

/**
 * The three Continuum archetypes.
 *
 * `zones` are the connected areas a large chapter expands into. Each is a camera
 * framing of the same architecture plus the place it centres on, so travelling
 * between them reads as walking through connected rooms rather than jumping
 * between unrelated images.
 */
export const CONTINUUM_ARCHETYPES = {
  "arrival-pavilion": {
    ...base,
    id: "continuum-arrival-pavilion",
    archetype: "arrival-pavilion",
    label: "Arrival Pavilion",
    caption: "The threshold, the welcome court and the long gallery.",
    features: [
      "A raised threshold platform at 12%,78% with a clear apron below it, wide enough for the entry marker and for the arrival camera to sit close on it.",
      "A welcome court centred at 39%,44%, with an uninterrupted sightline back to the threshold and forward to the gallery.",
      "A long gallery running 44-84% across the lower third, its floor clear so a route can be drawn along it.",
      "Ceiling height above the court that survives a 2.5x crop without the roof entering the frame.",
      "A lit vertical surface at 15%,55% so the opening room reads even at maximum zoom.",
    ],
    safeRegions: [
      { id: "threshold", x: 6, y: 34, w: 26, h: 44 },
      { id: "welcome-court", x: 26, y: 30, w: 28, h: 40 },
      { id: "long-gallery", x: 44, y: 52, w: 34, h: 34 },
    ],
    focal: { x: 24, y: 40 },
    zoom: 2.2,
    entryAnchor: { id: "approach", label: "The approach", x: 12, y: 78 },
    exitAnchor: { id: "steps", label: "Back to the atlas", x: 17, y: 88 },
    anchors: anchorsFor(["pavilion", "steps", "water", "terraces", "summit", "amphitheatre"]),
    zones: [
      { id: "threshold", label: "The threshold", focal: { x: 15, y: 55 }, zoom: 2.5 },
      { id: "welcome-court", label: "The welcome court", focal: { x: 39, y: 44 }, zoom: 2.3 },
      { id: "long-gallery", label: "The long gallery", focal: { x: 50, y: 72 }, zoom: 2.2 },
    ],
    connectors: [
      { from: "threshold", to: "welcome-court" },
      { from: "welcome-court", to: "long-gallery" },
    ],
  },

  "development-commons": {
    ...base,
    id: "continuum-development-commons",
    archetype: "development-commons",
    label: "Development Commons",
    caption: "Workshop floor, practice terraces, studio row and the review gallery.",
    features: [
      "A wide workshop floor centred at 50%,72%, flat and uncluttered, so a full circuit of markers can stand on it.",
      "Practice terraces stepping up to the right at 68%,46%, each step deep enough to hold a marker without a rail cutting through it.",
      "A studio row along 30-48%,36-60% with repeated bays: the repetition is what makes a revisited room read as a second visit.",
      "A review gallery at 84%,56% with a long clear wall for the room's label.",
      "Consistent daylight from the upper left across all four rooms, so a camera move between them does not shift the light.",
    ],
    safeRegions: [
      { id: "workshop-floor", x: 34, y: 52, w: 32, h: 32 },
      { id: "practice-terrace", x: 56, y: 30, w: 26, h: 34 },
      { id: "studio-row", x: 26, y: 30, w: 26, h: 34 },
      { id: "review-gallery", x: 70, y: 40, w: 24, h: 34 },
    ],
    focal: { x: 55, y: 55 },
    zoom: 2.1,
    entryAnchor: { id: "approach", label: "The approach", x: 50, y: 88 },
    exitAnchor: { id: "steps", label: "Back to the atlas", x: 17, y: 88 },
    anchors: anchorsFor([
      "terraces",
      "plateau",
      "water",
      "amphitheatre",
      "pavilion",
      "garden",
      "overlook",
      "summit",
      "steps",
    ]),
    zones: [
      { id: "workshop-floor", label: "The workshop floor", focal: { x: 50, y: 72 }, zoom: 2.2 },
      { id: "practice-terrace", label: "The practice terrace", focal: { x: 68, y: 46 }, zoom: 2.35 },
      { id: "studio-row", label: "The studio row", focal: { x: 39, y: 44 }, zoom: 2.3 },
      { id: "review-gallery", label: "The review gallery", focal: { x: 84, y: 56 }, zoom: 2.3 },
    ],
    connectors: [
      { from: "workshop-floor", to: "practice-terrace" },
      { from: "practice-terrace", to: "studio-row" },
      { from: "studio-row", to: "review-gallery" },
    ],
  },

  "reflection-sanctuary": {
    ...base,
    id: "continuum-reflection-sanctuary",
    archetype: "reflection-sanctuary",
    label: "Reflection Sanctuary",
    caption: "The quiet room, the water court and the moss summit.",
    features: [
      "A small enclosed quiet room at 14%,44% with one soft light source and a plain floor, so its few markers read at 2.5x.",
      "A water court at 39%,44% whose surface stays calm and reflective: the reflection is the room's only moving element.",
      "A moss summit rising to 29%,21% with a stepped approach wide enough for a route to be drawn up it.",
      "No text, signage or furniture lettering anywhere in the plate, so nothing competes with the room labels.",
      "A single continuous floor plane between the three rooms, so the camera never crosses a wall to travel between them.",
    ],
    safeRegions: [
      { id: "quiet-room", x: 6, y: 30, w: 24, h: 40 },
      { id: "water-court", x: 26, y: 30, w: 26, h: 34 },
      { id: "moss-summit", x: 18, y: 8, w: 24, h: 30 },
    ],
    focal: { x: 30, y: 38 },
    zoom: 2.35,
    entryAnchor: { id: "approach", label: "The approach", x: 12, y: 78 },
    exitAnchor: { id: "steps", label: "Back to the atlas", x: 17, y: 88 },
    anchors: anchorsFor(["pavilion", "water", "garden", "overlook", "summit"]),
    zones: [
      { id: "quiet-room", label: "The quiet room", focal: { x: 14, y: 44 }, zoom: 2.5 },
      { id: "water-court", label: "The water court", focal: { x: 39, y: 44 }, zoom: 2.45 },
      { id: "moss-summit", label: "The moss summit", focal: { x: 29, y: 21 }, zoom: 2.5 },
    ],
    connectors: [
      { from: "quiet-room", to: "water-court" },
      { from: "water-court", to: "moss-summit" },
    ],
  },
};

export const ARCHETYPE_IDS = Object.keys(CONTINUUM_ARCHETYPES);

/**
 * Deterministic assignment.
 *
 * The same chapter always lands in the same environment — the key is hashed, so
 * the assignment survives reloads, links and reordering — and an explicit choice
 * wins over the hash. The override is the hook a future administrator screen
 * writes to (`presentation.chapterPresentation(key).environmentArchetype`); no
 * screen writes it yet, and nothing here changes a chapter's eligibility.
 */
export function archetypeForChapter(chapterKey, override) {
  if (override && CONTINUUM_ARCHETYPES[override]) return override;
  let hash = 0;
  const text = String(chapterKey || "");
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 1000003;
  }
  return ARCHETYPE_IDS[hash % ARCHETYPE_IDS.length];
}

/** The chapter environment for a chapter in a theme, or null when there is none. */
export function environmentFor(chapterKey, themeId, override) {
  const id = themeId || "continuum";
  // Only Continuum is migrated in this stage; every other theme keeps its
  // existing implementation and gets no spatial environment at all.
  if (id !== "continuum" && id !== "neutral") return null;
  return CONTINUUM_ARCHETYPES[archetypeForChapter(chapterKey, override)] || null;
}

/** The journey-world environment a chapter environment hangs beneath. */
export function parentEnvironmentFor(themeId) {
  const id = themeId || "continuum";
  if (id !== "continuum" && id !== "neutral") return null;
  return {
    id: "continuum",
    label: CONTINUUM.label,
    image: CONTINUUM.image,
    width: CONTINUUM.width,
    height: CONTINUUM.height,
    aspect: CONTINUUM.aspect,
    regions: CONTINUUM.regions || [],
  };
}

const preloaded = new Set();

/**
 * Warm one plate in the browser cache. Used for the destination a learner is most
 * likely to open next — the next zone, or the next chapter — so travel does not
 * wait on the network. Never blocks navigation, never throws.
 */
export function preloadEnvironment(environment) {
  if (!environment?.image || typeof window === "undefined") return;
  // Both plates: the framed overview crop and, once one exists, the separately
  // authored Chapter World image, so the crossfade on arrival has nothing to wait
  // for.
  [environment.image, environment.chapterImage].filter(Boolean).forEach((src) => {
    if (preloaded.has(src)) return;
    preloaded.add(src);
    try {
      const image = new window.Image();
      image.decoding = "async";
      image.src = src;
    } catch {
      // A warm cache is an optimisation; failing to warm it changes nothing.
    }
  });
}
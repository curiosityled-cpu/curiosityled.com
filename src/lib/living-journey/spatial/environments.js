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
  provisional: true,
};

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
  if (preloaded.has(environment.image)) return;
  preloaded.add(environment.image);
  try {
    const image = new window.Image();
    image.decoding = "async";
    image.src = environment.image;
  } catch {
    // A warm cache is an optimisation; failing to warm it changes nothing.
  }
}
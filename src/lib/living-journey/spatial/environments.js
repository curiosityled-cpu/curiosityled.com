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
 * DELIVERED ARTWORK. Each archetype now has its own independently authored
 * 3200 × 1800 plate, hosted alongside the approved Continuum overview, which is
 * unchanged and still the journey world above them. Every coordinate below was
 * re-measured against the delivered image rather than inherited from the
 * blueprint: the route stays on the cream floor, the anchors stand on walkable
 * surfaces, and no point sits on water, a rock, a planting bed or a wall.
 */

import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";

const CONTINUUM = worldTemplateFor("continuum");

/** The three delivered Chapter World plates, hosted with the app's assets. */
export const CHAPTER_PLATES = {
  "arrival-pavilion":
    "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/8ff200c5388d3bf6c3225105e6877d7e_continuum-arrival-pavilion.png",
  "development-commons":
    "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/332cb2c69c8d26e69fdc7bb2b5ff1e16_continuum-development-commons.png",
  "reflection-sanctuary":
    "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/8fe1da120be4cf228b80929462823ffa_continuum-reflection-sanctuary.png",
};

/**
 * An anchor is a place in the plate an activity may occupy. `region` names the
 * safe region it stands in, so the blueprint can report the slots it really has.
 */
const anchor = (id, label, x, y, region, capacity = 2) => ({
  id,
  label,
  x,
  y,
  region,
  capacity,
});

const base = {
  themeId: "continuum",
  parent: "continuum",
  // The parent overview: unchanged, and still what the journey world draws.
  image: CONTINUUM.image,
  width: CONTINUUM.width,
  height: CONTINUUM.height,
  aspect: CONTINUUM.aspect,
  route: { core: CONTINUUM.path?.core, glow: CONTINUUM.path?.glow },
  lighting: "warm-ivory",
  materials: ["limestone", "glass", "brushed brass", "oiled oak", "moss"],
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
  // The plates were generated at 3200 × 1800 and upscaled from a smaller native
  // render, so the ceiling stays where the delivered sharpness holds: at 2.9x a
  // 1200px frame still samples the master above 1:1 on a standard display, and
  // only a 2x-density screen sees a gentle upscale.
  zoomLimits: { min: 1.6, max: 2.9 },
  safeRegion: { min: 6, max: 94 },
  chapterImageSrcSet: null,
  // The delivered interiors are 3200 × 1800. The overview above them keeps its
  // own dimensions; these describe the plate a chapter is actually drawn on.
  chapterWidth: 3200,
  chapterHeight: 1800,
  chapterProvisional: false,
  provisional: false,
};

/**
 * A stand-in second plate, kept only so the Design Lab can still demonstrate the
 * two-image transition with a plate that is deliberately not this environment.
 * Nothing turns it on unless the lab asks for it.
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
 * between unrelated images. `spine` is the single walkable route through all of
 * them: activities are placed along it, so no pin can land in water or on a wall.
 */
export const CONTINUUM_ARCHETYPES = {
  "arrival-pavilion": {
    ...base,
    id: "continuum-arrival-pavilion",
    archetype: "arrival-pavilion",
    label: "Arrival Pavilion",
    caption: "The threshold, the welcome court and the long gallery.",
    chapterImage: CHAPTER_PLATES["arrival-pavilion"],
    chapterBytes: 2839333,
    features: [
      "A limestone arch shell on the left — the threshold — with its own lit floor, a curved bench and a potted tree, entered from the court at 24%,48%.",
      "The welcome court: the wide cream floor across the centre and lower half, bounded by a brass inlay seam that runs from 25%,95% up to 91%,45%.",
      "The long gallery: the curved wall on the right with two cushioned bench nooks, at 87%,35% and 91%,52%, reached along the clear corridor at 78-90%.",
      "A sunken pool at 53-77%, 21-52% with rocks and a tree ring, deliberately left unoccupied — the route passes to the right of it.",
      "A round timber amphitheatre at 57%,11% above the pool, with a cream inner floor wide enough to stand a marker on.",
    ],
    safeRegions: [
      { id: "threshold", x: 10, y: 24, w: 25, h: 33 },
      { id: "welcome-court", x: 32, y: 54, w: 44, h: 32 },
      { id: "long-gallery", x: 79, y: 24, w: 19, h: 36 },
    ],
    focal: { x: 52, y: 58 },
    zoom: 2.15,
    entryAnchor: { id: "approach", label: "The approach", x: 48, y: 90 },
    exitAnchor: { id: "steps", label: "Back to the atlas", x: 40, y: 90 },
    anchors: [
      anchor("pavilion", "Under the arch", 19, 44, "threshold"),
      anchor("steps", "The alcove bench", 21, 53, "threshold"),
      anchor("court", "The open court", 50, 66, "welcome-court"),
      anchor("inlay", "The brass seam", 38, 58, "welcome-court"),
      anchor("water", "The pool apron", 61, 57, "welcome-court"),
      anchor("bench", "The upper nook", 87, 35, "long-gallery"),
      anchor("overlook", "The lower nook", 90, 52, "long-gallery"),
    ],
    zones: [
      { id: "threshold", label: "The threshold", focal: { x: 21, y: 42 }, zoom: 2.6 },
      { id: "welcome-court", label: "The welcome court", focal: { x: 52, y: 60 }, zoom: 2.15 },
      { id: "long-gallery", label: "The long gallery", focal: { x: 87, y: 40 }, zoom: 2.5 },
    ],
    connectors: [
      { from: "threshold", to: "welcome-court" },
      { from: "welcome-court", to: "long-gallery" },
    ],
    spine: [
      [48, 90], [46, 82], [44, 74], [42, 66], [39, 60], [34, 56], [28, 52], [23, 48],
      [19, 45], [17, 41], [20, 37], [24, 44], [29, 50], [34, 55], [40, 60], [46, 64],
      [53, 63], [60, 60], [67, 57], [76, 55], [82, 46], [84, 43], [86, 39], [88, 35],
      [90, 41], [89, 48], [86, 54], [82, 59], [76, 63], [69, 68], [62, 72], [55, 76],
      // The gallery approach runs off the pool's rim rather than along it.
      [48, 81], [44, 86], [40, 90],
    ],
  },

  "development-commons": {
    ...base,
    id: "continuum-development-commons",
    archetype: "development-commons",
    label: "Development Commons",
    caption: "Workshop floor, practice terraces, studio row and the review gallery.",
    chapterImage: CHAPTER_PLATES["development-commons"],
    chapterBytes: 2964455,
    features: [
      "The studio row: three limestone arch bays along the left at 6-40%, 24-56%, each with its own floor and bench, opening onto the same apron.",
      "The workshop floor: the large central cream plaza, 32-78% by 44-84%, with the brass seam curving through it from 25%,82% to 88%,38%.",
      "The practice terrace: the curved timber steps at 68-88%, 26-46%, rising from the plaza to the review deck — deep enough to hold markers on the treads.",
      "The review gallery: the round timber deck at 88%,12% on its limestone drum, reached up the terrace on the clear line at 80-86%.",
      "Two pools are left clear of every marker: one above the studio row at 23-41%, 16-25%, one below the deck at 83-94%, 18-29%.",
    ],
    safeRegions: [
      { id: "studio-row", x: 6, y: 28, w: 34, h: 28 },
      { id: "workshop-floor", x: 32, y: 44, w: 46, h: 40 },
      { id: "practice-terrace", x: 68, y: 26, w: 20, h: 20 },
      { id: "review-gallery", x: 80, y: 2, w: 19, h: 17 },
    ],
    focal: { x: 52, y: 58 },
    zoom: 2.1,
    entryAnchor: { id: "approach", label: "The approach", x: 55, y: 84 },
    exitAnchor: { id: "steps", label: "Back to the atlas", x: 20, y: 64 },
    anchors: [
      anchor("alcove-one", "First bay", 16, 40, "studio-row"),
      anchor("alcove-two", "Second bay", 27, 37, "studio-row"),
      anchor("alcove-three", "Third bay", 37, 33, "studio-row"),
      anchor("floor", "The open floor", 52, 66, "workshop-floor"),
      anchor("seam", "The brass seam", 44, 60, "workshop-floor"),
      anchor("steps", "The terrace treads", 74, 40, "practice-terrace"),
      anchor("risers", "The upper risers", 80, 33, "practice-terrace"),
      anchor("deck", "The review deck", 88, 12, "review-gallery"),
      anchor("balcony", "The gallery rail", 91, 17, "review-gallery"),
    ],
    zones: [
      { id: "studio-row", label: "The studio row", focal: { x: 24, y: 40 }, zoom: 2.45 },
      { id: "workshop-floor", label: "The workshop floor", focal: { x: 50, y: 62 }, zoom: 2.15 },
      { id: "practice-terrace", label: "The practice terrace", focal: { x: 77, y: 36 }, zoom: 2.4 },
      { id: "review-gallery", label: "The review gallery", focal: { x: 86, y: 16 }, zoom: 2.35 },
    ],
    connectors: [
      { from: "studio-row", to: "workshop-floor" },
      { from: "workshop-floor", to: "practice-terrace" },
      { from: "practice-terrace", to: "review-gallery" },
    ],
    spine: [
      [55, 84], [53, 77], [50, 71], [46, 65], [41, 60], [35, 56], [29, 52], [24, 48],
      [20, 44], [17, 40], [18, 47], [22, 53], [28, 58], [35, 62], [43, 65], [50, 64],
      [56, 60], [62, 55], [68, 49], [73, 43], [77, 37], [79, 31], [80, 25], [82, 19],
      [86, 12], [83, 17], [80, 23], [77, 29], [74, 35], [69, 42], [63, 49], [57, 55],
      [51, 61], [45, 66], [38, 69], [31, 71], [26, 68], [20, 64],
    ],
  },

  "reflection-sanctuary": {
    ...base,
    id: "continuum-reflection-sanctuary",
    archetype: "reflection-sanctuary",
    label: "Reflection Sanctuary",
    caption: "The quiet room, the water court and the moss summit.",
    chapterImage: CHAPTER_PLATES["reflection-sanctuary"],
    chapterBytes: 3204951,
    features: [
      "The quiet room: the deep limestone arch on the left at 6-31%, 24-58%, with a curved timber bench along its back wall and a plain floor.",
      "The water court: the natural pool at 24-63%, 31-57% with its rock edge, held by a wide cream apron below it at 26-68%, 56-82%.",
      "The moss summit: the stepped mossy rise at the top left, 14-36% by 4-24%, with stone treads a route can be drawn up.",
      "A raking gravel garden at 84%,66% and a round timber platform at 88%,12% sit outside the three rooms and carry no markers.",
      "One continuous floor plane joins the three rooms, so the camera never crosses a wall to travel between them.",
    ],
    safeRegions: [
      { id: "quiet-room", x: 6, y: 24, w: 18, h: 34 },
      { id: "water-court", x: 26, y: 56, w: 42, h: 26 },
      { id: "water-edge", x: 36, y: 22, w: 30, h: 12 },
      { id: "moss-summit", x: 14, y: 4, w: 22, h: 20 },
    ],
    focal: { x: 40, y: 48 },
    zoom: 2.2,
    entryAnchor: { id: "approach", label: "The approach", x: 40, y: 82 },
    exitAnchor: { id: "steps", label: "Back to the atlas", x: 34, y: 74 },
    anchors: [
      anchor("alcove", "Inside the arch", 18, 46, "quiet-room"),
      anchor("bench", "The quiet bench", 15, 54, "quiet-room"),
      anchor("shore", "The pool shore", 40, 60, "water-court"),
      anchor("still", "The still water", 50, 64, "water-court"),
      anchor("terrace", "The upper terrace", 48, 27, "water-edge"),
      anchor("steps", "The stone treads", 28, 16, "moss-summit"),
      anchor("summit", "The moss crown", 23, 10, "moss-summit"),
    ],
    zones: [
      { id: "quiet-room", label: "The quiet room", focal: { x: 19, y: 44 }, zoom: 2.6 },
      { id: "water-court", label: "The water court", focal: { x: 42, y: 48 }, zoom: 2.25 },
      { id: "moss-summit", label: "The moss summit", focal: { x: 25, y: 14 }, zoom: 2.5 },
    ],
    connectors: [
      { from: "quiet-room", to: "water-court" },
      { from: "water-court", to: "moss-summit" },
    ],
    spine: [
      [40, 82], [40, 76], [40, 70], [40, 66], [34, 62], [28, 60], [22, 56], [21, 50],
      [18, 45], [16, 41], [19, 47], [22, 53], [23, 56], [28, 60], [33, 62], [40, 63],
      [46, 62], [52, 61], [58, 60], [63, 58], [66, 49], [67, 40], [65, 33], [59, 29], [52, 26],
      [45, 24], [39, 22], [34, 19], [29, 15], [25, 11], [28, 16], [33, 21], [39, 26],
      [44, 29], [50, 29], [57, 29], [64, 34], [65, 42], [64, 50], [60, 59], [54, 61],
      [47, 64], [41, 67], [38, 70], [34, 74],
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
  // Both plates: the framed overview crop and the chapter's own interior, so the
  // dissolve on arrival has nothing to wait for.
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
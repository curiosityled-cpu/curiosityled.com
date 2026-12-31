/**
 * Living World overview templates.
 *
 * One reusable world image per theme, plus the authored regions a chapter can
 * stand in. This is presentation data only: a template says what a place looks
 * like and where it sits in the artwork — never whether a chapter is open,
 * finished or recommended. Those stay in `progress.js`.
 *
 * Region geometry is normalized against the artwork's own bounds:
 *   x / y    the region's centre, as a percentage of image width / height
 *   rx / ry  its half-width / half-height, in the same percentages
 * so an anchor lands on the same building at every rendered size.
 *
 * `labelAlign` places the chapter's compact label chip beside the region, chosen
 * per region to keep chips inside the plate and clear of their neighbours.
 *
 * `path` is the Living Path: an ordered spine of normalized points that follows
 * the world's own roads, ribbons, corridors or trails, plus the two tones the
 * pathway is drawn in. Any two dynamically placed chapters are joined by the
 * slice of that spine between them, so no route is ever hard-coded per pair.
 *
 * Artwork: seven original 1672 × 941 PNGs, hosted on the app's public asset
 * storage. Nothing here is generated, cropped or collaged.
 */

export const NEUTRAL_THEME = "neutral";

/**
 * Continuum is the signature world and the default: the environment a journey
 * opens in when no specialised theme has been chosen. `neutral` is kept as a
 * legacy id for links that still carry it, and resolves to the same template.
 */
export const DEFAULT_THEME_ID = "continuum";

export const WORLD_TEMPLATES = {
  continuum: {
    id: "continuum",
    label: "Continuum",
    family: "signature",
    caption: "Brass, glass and carved pathways: the Curiosity Led signature world.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/9849a5f596a67cfe55b63e06ed1f4823_A1-07-continuum.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#efe6d8] via-[#e3d5c0] to-[#c8b394]",
    scrim: "from-black/18 via-transparent to-black/26",
    path: {
      core: "#f2dcab",
      glow: "#c9a253",
      spine: [
        [16, 79], [14, 62], [13.7, 44.3], [19, 32], [24, 25], [29.3, 20.8],
        [36, 19], [44, 18], [50, 17], [55.5, 19.1], [64, 18], [74, 19],
        [80, 20], [85.9, 22.6], [89, 32], [87, 42], [84, 55.6], [78, 56],
        [72, 52], [68.4, 46], [63, 52], [57, 60], [53, 67], [50.3, 72.9],
        [46, 66], [42, 57], [38.6, 44.3],
      ],
    },
    regions: [
      { id: "steps", label: "The stone steps", x: 17.1, y: 74.7, rx: 8, ry: 8, labelAlign: "right" },
      { id: "pavilion", label: "The shell pavilion", x: 13.7, y: 44.3, rx: 7, ry: 9, labelAlign: "right" },
      { id: "summit", label: "The moss summit", x: 29.3, y: 20.8, rx: 8, ry: 10, labelAlign: "right" },
      { id: "amphitheatre", label: "The wooden amphitheatre", x: 55.5, y: 19.1, rx: 7, ry: 8, labelAlign: "bottom" },
      { id: "overlook", label: "The round overlook", x: 85.9, y: 22.6, rx: 8, ry: 9, labelAlign: "left" },
      { id: "garden", label: "The gravel garden", x: 84, y: 55.6, rx: 9, ry: 11, labelAlign: "left" },
      { id: "plateau", label: "The slate plateau", x: 68.4, y: 46, rx: 9, ry: 10, labelAlign: "top" },
      { id: "terraces", label: "The brass terraces", x: 50.3, y: 72.9, rx: 11, ry: 10, labelAlign: "bottom" },
      { id: "water", label: "The glass water", x: 38.6, y: 44.3, rx: 10, ry: 11, labelAlign: "bottom" },
    ],
  },

  "alpine-expedition": {
    id: "alpine-expedition",
    label: "Alpine Expedition",
    family: "nature",
    caption: "Summit, ruins, gazebo, lake and the trail that connects them.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f894a61bc9bd0cd806665465d022d55c_A1-01-alpine-expedition.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#dfe7d6] via-[#cfd9c4] to-[#b9c6ad]",
    scrim: "from-black/25 via-transparent to-black/30",
    path: {
      core: "#f4e7c8",
      glow: "#a8935f",
      spine: [
        [20, 26], [22, 20], [31, 15], [38, 12], [45, 13], [54, 17],
        [60, 22], [67, 28], [76, 29], [82, 30], [87, 33], [84, 45],
        [80, 55], [76, 62], [74, 66], [68, 70], [60, 73], [52, 73],
        [44, 64], [36, 55], [30, 49], [26, 44], [20, 38], [16, 30], [20, 26],
      ],
    },
    regions: [
      { id: "ruins", label: "The old keep", x: 22, y: 20, rx: 8, ry: 9, labelAlign: "left" },
      { id: "summit", label: "The summit", x: 45, y: 13, rx: 7, ry: 9, labelAlign: "bottom" },
      { id: "gazebo", label: "The gazebo", x: 26, y: 44, rx: 8, ry: 9, labelAlign: "right" },
      { id: "lake", label: "The lake", x: 67, y: 28, rx: 9, ry: 10, labelAlign: "bottom" },
      { id: "lookout", label: "The lookout deck", x: 87, y: 33, rx: 7, ry: 9, labelAlign: "top" },
      { id: "shelter", label: "The trail shelter", x: 74, y: 66, rx: 8, ry: 10, labelAlign: "bottom" },
      { id: "meadow", label: "The meadow", x: 52, y: 73, rx: 9, ry: 10, labelAlign: "left" },
    ],
  },

  "coastal-journey": {
    id: "coastal-journey",
    label: "Coastal Journey",
    family: "nature",
    caption: "Boardwalk, shelter, beach, cove and the headland lookout.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/46a806f7715289444a3216ea2f8e0cbf_A1-02-coastal-journey.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#e8dcc8] via-[#d8c8ae] to-[#bda98b]",
    scrim: "from-black/22 via-transparent to-black/28",
    path: {
      core: "#fbf0da",
      glow: "#c8a878",
      spine: [
        [18, 58], [19, 52], [21, 44], [24, 37], [27, 31], [34, 26],
        [44, 21], [56, 17], [66, 15], [72, 16], [76, 24], [70, 32],
        [63, 38], [56, 43], [62, 45], [68, 46], [74, 47], [78, 50],
        [81, 53], [83, 56], [80, 62], [74, 66],
      ],
    },
    regions: [
      { id: "tower", label: "The lookout tower", x: 72, y: 16, rx: 6, ry: 9, labelAlign: "bottom" },
      { id: "pavilion", label: "The coastal shelter", x: 27, y: 31, rx: 8, ry: 9, labelAlign: "bottom" },
      { id: "boardwalk", label: "The boardwalk", x: 19, y: 52, rx: 8, ry: 9, labelAlign: "right" },
      { id: "beach", label: "The cove beach", x: 56, y: 43, rx: 9, ry: 9, labelAlign: "bottom" },
      { id: "water", label: "The bay", x: 74, y: 47, rx: 8, ry: 9, labelAlign: "right" },
      { id: "headland", label: "The headland", x: 83, y: 56, rx: 7, ry: 8, labelAlign: "bottom" },
    ],
  },

  "galactic-odyssey": {
    id: "galactic-odyssey",
    label: "Galactic Odyssey",
    family: "exploration",
    caption: "A galaxy on a desk: observatories, satellites and open regions.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/3af70c9beae906d3b141481c5d96fd23_A1-03-galactic-odyssey.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#1b1530] via-[#241a3d] to-[#0d0a18]",
    scrim: "from-black/35 via-transparent to-black/40",
    path: {
      core: "#b3ccff",
      glow: "#4b6bff",
      spine: [
        [24, 26], [28, 36], [32, 50], [35, 58], [38, 65], [42, 58],
        [46, 50], [50, 42], [56, 48], [61, 53], [66, 58], [74, 58],
        [81, 58], [88, 58], [89, 48], [88, 38], [87, 30], [82, 25],
        [78, 23], [73, 21], [62, 22], [50, 24], [38, 25],
      ],
    },
    regions: [
      { id: "north-array", label: "The north array", x: 24, y: 26, rx: 6, ry: 8, labelAlign: "right" },
      { id: "dome-north", label: "The north observatory", x: 73, y: 21, rx: 6, ry: 8, labelAlign: "left" },
      { id: "ringed-planet", label: "The ringed planet", x: 87, y: 30, rx: 6, ry: 8, labelAlign: "left" },
      { id: "core", label: "The galactic core", x: 50, y: 42, rx: 8, ry: 8, labelAlign: "bottom" },
      { id: "blue-planet", label: "The blue planet", x: 66, y: 58, rx: 5, ry: 7, labelAlign: "right" },
      { id: "antenna", label: "The deep-field array", x: 88, y: 58, rx: 5, ry: 7, labelAlign: "bottom" },
      { id: "dome-west", label: "The west observatory", x: 38, y: 65, rx: 6, ry: 8, labelAlign: "right" },
    ],
  },

  "digital-nexus": {
    id: "digital-nexus",
    label: "Digital Nexus",
    family: "technology",
    caption: "A machine opened out: cooling, processor, memory, storage.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/503fd01fbd047d79b6e725af388b64d6_A1-04-digital-nexus.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#2a2118] via-[#3a2f22] to-[#191410]",
    scrim: "from-black/30 via-transparent to-black/35",
    path: {
      core: "#9cf2ff",
      glow: "#2b8fd6",
      spine: [
        [16, 42], [21, 34], [26, 17], [38, 20], [50, 24], [58, 27],
        [68, 30], [76, 27], [82, 26], [88, 25], [86, 38], [83, 56],
        [74, 58], [60, 58], [45, 58], [30, 50], [16, 42],
      ],
    },
    regions: [
      { id: "fans", label: "The cooling array", x: 26, y: 17, rx: 7, ry: 8, labelAlign: "bottom" },
      { id: "processor", label: "The processor", x: 50, y: 24, rx: 7, ry: 8, labelAlign: "top" },
      { id: "graphics", label: "The graphics card", x: 16, y: 42, rx: 7, ry: 9, labelAlign: "right" },
      { id: "memory", label: "The memory banks", x: 68, y: 30, rx: 7, ry: 8, labelAlign: "top" },
      { id: "power", label: "The power supply", x: 88, y: 25, rx: 6, ry: 7, labelAlign: "left" },
      { id: "storage", label: "The storage drives", x: 83, y: 56, rx: 6, ry: 8, labelAlign: "left" },
      { id: "chipset", label: "The chipset", x: 45, y: 58, rx: 6, ry: 7, labelAlign: "bottom" },
    ],
  },

  "care-ecosystem": {
    id: "care-ecosystem",
    label: "Care Ecosystem",
    family: "healthcare",
    caption: "A hospital opened out: reception, station, wards, imaging and theatre.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f9256683aca3d7fd3ce889a767aa233d_A1-05-care-ecosystem.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#efe9df] via-[#ded6c8] to-[#c3b8a6]",
    scrim: "from-black/20 via-transparent to-black/28",
    path: {
      core: "#cdeee4",
      glow: "#5aa79a",
      spine: [
        [26, 71], [22, 58], [20, 42], [23, 26], [32, 32], [40, 39],
        [49, 46], [58, 38], [68, 28], [78, 19], [84, 30], [86, 42],
        [85, 52], [80, 62], [74, 65], [66, 67], [54, 70], [40, 72], [26, 71],
      ],
    },
    regions: [
      { id: "ward", label: "The care rooms", x: 23, y: 26, rx: 9, ry: 10, labelAlign: "right" },
      { id: "theatre", label: "The treatment suite", x: 78, y: 19, rx: 7, ry: 8, labelAlign: "left" },
      { id: "imaging", label: "The diagnostics suite", x: 86, y: 42, rx: 7, ry: 8, labelAlign: "left" },
      { id: "station", label: "The nurses' station", x: 49, y: 46, rx: 7, ry: 8, labelAlign: "top" },
      { id: "reception", label: "The reception", x: 26, y: 71, rx: 9, ry: 10, labelAlign: "right" },
      { id: "diagnostics", label: "The laboratory", x: 80, y: 62, rx: 7, ry: 8, labelAlign: "left" },
      { id: "consult", label: "The consultation room", x: 66, y: 67, rx: 7, ry: 8, labelAlign: "bottom" },
    ],
  },

  "supply-chain-expedition": {
    id: "supply-chain-expedition",
    label: "Supply Chain Expedition",
    family: "logistics",
    caption: "Warehouse, docks, sortation, yard and the gatehouse road.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/be5da61ea1570508649acc40de10a123_A1-06-supply-chain-expedition.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#e6e3dc] via-[#d2cec6] to-[#b4b0a7]",
    scrim: "from-black/22 via-transparent to-black/30",
    path: {
      core: "#f2dfb2",
      glow: "#a68a4f",
      spine: [
        [22, 62], [20, 50], [20, 37], [30, 40], [37, 41], [44, 42],
        [52, 32], [58, 25], [63, 19], [70, 24], [78, 30], [82, 44],
        [82, 62], [68, 62], [60, 61], [52, 60], [38, 60], [22, 62],
      ],
    },
    regions: [
      { id: "warehouse", label: "The warehouse", x: 20, y: 37, rx: 9, ry: 10, labelAlign: "right" },
      { id: "docks", label: "The loading docks", x: 22, y: 62, rx: 8, ry: 9, labelAlign: "right" },
      { id: "sortation", label: "The sortation line", x: 44, y: 42, rx: 7, ry: 8, labelAlign: "top" },
      { id: "depot", label: "The depot", x: 63, y: 19, rx: 7, ry: 8, labelAlign: "bottom" },
      { id: "yard", label: "The container yard", x: 78, y: 30, rx: 8, ry: 9, labelAlign: "top" },
      { id: "office", label: "The operations office", x: 52, y: 60, rx: 7, ry: 8, labelAlign: "bottom" },
      { id: "gatehouse", label: "The gatehouse", x: 82, y: 62, rx: 6, ry: 7, labelAlign: "left" },
    ],
  },
};

/** Selector options: the signature world first, then the specialised themes. */
export const THEME_OPTIONS = Object.values(WORLD_TEMPLATES).map((t) => ({
  id: t.id,
  label: t.label,
  family: t.family,
}));

/**
 * The template for a theme id. Continuum is the default, so an unknown, missing
 * or legacy `neutral` id resolves to it rather than to no world at all.
 */
export function worldTemplateFor(themeId) {
  if (!themeId || themeId === NEUTRAL_THEME) return WORLD_TEMPLATES.continuum;
  return WORLD_TEMPLATES[themeId] || WORLD_TEMPLATES.continuum;
}
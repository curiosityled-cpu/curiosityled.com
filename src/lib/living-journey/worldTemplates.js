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
 * Artwork: six original 1672 × 941 PNGs, hosted on the app's public asset
 * storage. Nothing here is generated, cropped or collaged.
 */

export const NEUTRAL_THEME = "neutral";

/** The theme the Design Lab presets for the synthetic nurse-manager journey. */
export const DEFAULT_THEME_ID = "care-ecosystem";

export const WORLD_TEMPLATES = {
  "alpine-expedition": {
    id: "alpine-expedition",
    label: "Alpine Expedition",
    family: "cross-industry",
    caption: "Summit, ruins, gazebo, lake and the trail that connects them.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f894a61bc9bd0cd806665465d022d55c_A1-01-alpine-expedition.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#dfe7d6] via-[#cfd9c4] to-[#b9c6ad]",
    scrim: "from-black/25 via-transparent to-black/30",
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
    family: "cross-industry",
    caption: "Boardwalk, shelter, beach, cove and the headland lookout.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/46a806f7715289444a3216ea2f8e0cbf_A1-02-coastal-journey.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#e8dcc8] via-[#d8c8ae] to-[#bda98b]",
    scrim: "from-black/22 via-transparent to-black/28",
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
    family: "discovery",
    caption: "A galaxy on a desk: observatories, satellites and open regions.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/3af70c9beae906d3b141481c5d96fd23_A1-03-galactic-odyssey.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#1b1530] via-[#241a3d] to-[#0d0a18]",
    scrim: "from-black/35 via-transparent to-black/40",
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
    family: "operations",
    caption: "Warehouse, docks, sortation, yard and the gatehouse road.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/be5da61ea1570508649acc40de10a123_A1-06-supply-chain-expedition.png",
    width: 1672,
    height: 941,
    aspect: "1672 / 941",
    plateTone: "from-[#e6e3dc] via-[#d2cec6] to-[#b4b0a7]",
    scrim: "from-black/22 via-transparent to-black/30",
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

/** Selector options. Neutral is a real choice, not a missing asset. */
export const THEME_OPTIONS = [
  ...Object.values(WORLD_TEMPLATES).map((t) => ({ id: t.id, label: t.label })),
  { id: NEUTRAL_THEME, label: "Neutral — list only" },
];

/** The template for a theme id, or null when there is no artwork to show. */
export function worldTemplateFor(themeId) {
  if (!themeId || themeId === NEUTRAL_THEME) return null;
  return WORLD_TEMPLATES[themeId] || null;
}
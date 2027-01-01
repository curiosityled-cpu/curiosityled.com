/**
 * Galactic Odyssey — hosted settlement artwork.
 *
 * One architectural sprite per settlement type, hosted publicly (stored publicly
 * — anyone with the link can open them). Status is never baked into the artwork:
 * open, completed, locked, recommended and selected are all drawn by the engine
 * over the same building, so six sprites cover every progression state.
 *
 * Each entry records the two measurements the renderer needs to sit a structure
 * on the ground rather than float it:
 *   • `ground`    — where the structure's base line falls in the sprite, as a
 *                   fraction of its height (all sprites are 256 × 256 with the
 *                   same three-quarter framing);
 *   • `footprint` — how much of the sprite's width the building's base covers, so
 *                   the contact shadow and the status pad match the architecture.
 */

export const SETTLEMENT_ART = {
  research_outpost: {
    label: "Research outpost",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/4f2cba641cb9eae199f365f2738d3b0c_odyssey-research-outpost.webp",
    ground: 0.83,
    footprint: 0.82,
  },
  planetary_settlement: {
    label: "Planetary settlement",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/2b6903b4ffb68fd9f1651a08a2db0cab_odyssey-planetary-settlement.webp",
    ground: 0.81,
    footprint: 0.9,
  },
  observatory: {
    label: "Observatory",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/a8484e0efae2200f4f0b2f8e8bfd83f1_odyssey-observatory.webp",
    ground: 0.82,
    footprint: 0.84,
  },
  science_facility: {
    label: "Science facility",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/240b15ddd497b154f749403bbd457ce2_odyssey-science-facility.webp",
    ground: 0.8,
    footprint: 0.88,
  },
  spaceport: {
    label: "Spaceport",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/15ed2aa10bc7cdf15a5345dfa97032e3_odyssey-spaceport.webp",
    ground: 0.86,
    footprint: 0.92,
  },
  exploration_base: {
    label: "Exploration base",
    url: "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/f3c33bb9d8e95f7e9862f3146d42a776_odyssey-exploration-base.webp",
    ground: 0.84,
    footprint: 0.86,
  },
};

export const SETTLEMENT_ART_URLS = Object.values(SETTLEMENT_ART).map((art) => art.url);

export const artFor = (type) => SETTLEMENT_ART[type] || SETTLEMENT_ART.planetary_settlement;

/**
 * Contact-shadow tint, so a structure sits in its own terrain.
 *
 * A single neutral grey reads as a sticker on ice and on sand alike; a tint taken
 * from the biome's own ground reads as the building's shadow falling on it.
 */
export function shadowToneFor(biome) {
  const key = String(biome?.key || biome?.label || "").toLowerCase();
  if (key.includes("desert") || key.includes("sand")) return "rgba(58,34,8,0.58)";
  if (key.includes("glacial") || key.includes("ice") || key.includes("snow")) return "rgba(24,54,80,0.5)";
  if (key.includes("volcanic") || key.includes("basalt") || key.includes("lava")) return "rgba(26,6,3,0.62)";
  if (key.includes("ocean") || key.includes("water")) return "rgba(4,24,36,0.52)";
  if (key.includes("rock") || key.includes("barren")) return "rgba(20,18,16,0.56)";
  return "rgba(8,24,14,0.52)";
}

let preloaded = false;

/**
 * Terrain-aware contrast, so a structure never dissolves into its ground.
 *
 * A pale building on ice and the same building on basalt need opposite
 * separation: a dark rim holds it against snow, a light rim against rock. The
 * sprite itself is never altered — only the hairline drawn around it.
 */
export function rimToneFor(biome) {
  const key = String(biome?.key || biome?.label || "").toLowerCase();
  if (key.includes("glacial") || key.includes("ice") || key.includes("snow")) return "rgba(12,32,52,0.42)";
  if (key.includes("desert") || key.includes("sand")) return "rgba(46,28,8,0.34)";
  if (key.includes("terrestrial") || key.includes("olive")) return "rgba(10,26,16,0.34)";
  return "rgba(226,240,255,0.34)";
}

/**
 * A locked building still has to be *findable*.
 *
 * These sprites are pale architecture. On sand or ice the walls dissolve into the
 * ground and only a rim would survive, so the building is darkened into a readable
 * silhouette; on basalt the opposite is true and it is lifted instead. This is the
 * same terrain-aware idea as `rimToneFor`, applied to the whole structure rather
 * than its hairline, because "locked" is the one state allowed to alter the sprite
 * at all — the state itself has to be legible before it can be read as a state.
 */
export function lockedFilterFor(biome) {
  const key = String(biome?.key || biome?.label || "").toLowerCase();
  const lightGround = /glacial|ice|snow|desert|sand|terrestrial|olive/.test(key);
  return lightGround
    ? "grayscale(0.55) brightness(0.52) contrast(1.12) drop-shadow(0 0 1.4px rgba(255,255,255,0.5))"
    : "grayscale(0.45) brightness(1.4) contrast(1.02) drop-shadow(0 0 1.4px rgba(0,0,0,0.6))";
}

/** Warm the six sprites once, so a district never paints before its buildings. */
export function preloadSettlementArt() {
  if (preloaded || typeof window === "undefined") return;
  preloaded = true;
  SETTLEMENT_ART_URLS.forEach((url) => {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
  });
}
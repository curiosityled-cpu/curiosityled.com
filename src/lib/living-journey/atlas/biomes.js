/**
 * Reusable biome profiles — the shared visual vocabulary of the Living Atlas.
 *
 * A biome is a recipe, not an asset. Six of them, combined with a chapter's own
 * deterministic seed, produce unlimited distinct worlds. That is the whole
 * reason an administrator can add a chapter and get a planet without
 * commissioning a single image: the geography is generated, and the *look* of
 * that geography is composed from these reusable profiles.
 *
 * Each profile configures the same nine levers the renderer understands, so a
 * future authored texture set drops into the same slots:
 *
 *   materials    surface colours, shore → summit
 *   water        sea level, specular sheen, foam
 *   ice          cap colour and how far it reaches
 *   atmosphere   tint, rim strength, haze
 *   clouds       coverage, opacity, scale
 *   lighting     key direction, ambient floor, key power
 *   roughness    0 = mirror, 1 = chalk; drives water and ice sheen
 *   detail       relief weight, fine grain, grain frequency
 *
 * Nothing here knows about chapters, progress or eligibility.
 */

export const BIOMES = {
  terrestrial: {
    id: "terrestrial",
    label: "Terrestrial",
    note: "Temperate continents, broad seas, layered cloud.",
    water: { level: 0.47, specular: 0.34, foam: 0.55 },
    materials: {
      deep: "#0a2440",
      shelf: "#17587f",
      shore: "#3d8fa0",
      plain: "#4c7a3d",
      upland: "#6d8c46",
      highland: "#8b7a55",
      peak: "#cdc6b8",
    },
    ice: { color: "#eaf3fa", extent: 0.36 },
    atmosphere: { tint: "#7fb6ff", strength: 0.62, haze: 0.34 },
    clouds: { coverage: 0.44, opacity: 0.5, scale: 1 },
    lighting: { azimuth: -0.46, elevation: 0.42, ambient: 0.1, key: 0.86 },
    roughness: 0.42,
    detail: { relief: 0.24, grain: 0.05, grainScale: 1, continents: 1.7, formation: 0.72 },
  },

  oceanic: {
    id: "oceanic",
    label: "Oceanic",
    note: "Deep water with scattered island chains.",
    water: { level: 0.58, specular: 0.46, foam: 0.7 },
    materials: {
      deep: "#05162e",
      shelf: "#12557d",
      shore: "#2f8b9c",
      plain: "#3f7a52",
      upland: "#5d8a58",
      highland: "#8a8b64",
      peak: "#d6d2c4",
    },
    ice: { color: "#eaf4fb", extent: 0.32 },
    atmosphere: { tint: "#6fc3ff", strength: 0.72, haze: 0.4 },
    clouds: { coverage: 0.56, opacity: 0.54, scale: 1.15 },
    lighting: { azimuth: -0.44, elevation: 0.46, ambient: 0.11, key: 0.88 },
    roughness: 0.3,
    grade: { contrast: 1.14 },
    detail: { relief: 0.2, grain: 0.04, grainScale: 1.1, continents: 1.55, formation: 0.88 },
  },

  desert: {
    id: "desert",
    label: "Desert",
    note: "Dry basins, dune seas and mineral plateaus.",
    water: { level: 0.3, specular: 0.24, foam: 0.4 },
    materials: {
      deep: "#2a1a12",
      shelf: "#6b4327",
      shore: "#9a6b3c",
      plain: "#b07f4a",
      upland: "#c39a63",
      highland: "#8d6a45",
      peak: "#e2d3b6",
    },
    ice: { color: "#f0ece2", extent: 0.46 },
    atmosphere: { tint: "#f0b078", strength: 0.44, haze: 0.42 },
    clouds: { coverage: 0.12, opacity: 0.34, scale: 0.85 },
    lighting: { azimuth: -0.52, elevation: 0.5, ambient: 0.12, key: 0.92 },
    roughness: 0.72,
    // Mesa country and deep canyons give this world the steepest slopes of the six;
    // at full strength the shading competed with the settlements for the eye.
    shade: 0.6,
    detail: { relief: 0.18, grain: 0.09, grainScale: 1.5, continents: 1.9, formation: 0.82 },
  },

  glacial: {
    id: "glacial",
    label: "Glacial",
    note: "Ice sheets, frozen seas, a bright thin sky.",
    water: { level: 0.5, specular: 0.52, foam: 0.6 },
    materials: {
      deep: "#0d2a3a",
      shelf: "#2c6c86",
      shore: "#79b3c4",
      plain: "#c3d8e2",
      upland: "#d9e8ef",
      highland: "#eef6fa",
      peak: "#ffffff",
    },
    ice: { color: "#f6fbff", extent: 0.22 },
    atmosphere: { tint: "#bfe6ff", strength: 0.58, haze: 0.52 },
    clouds: { coverage: 0.5, opacity: 0.44, scale: 1.25 },
    lighting: { azimuth: -0.4, elevation: 0.36, ambient: 0.16, key: 0.78 },
    roughness: 0.22,
    // Ice and open water sit within a few percent of each other in value; a
    // contrast grade is what separates them at orbital distance.
    grade: { contrast: 1.2 },
    detail: { relief: 0.26, grain: 0.05, grainScale: 1.2, continents: 1.8, formation: 0.68 },
  },

  volcanic: {
    id: "volcanic",
    label: "Volcanic",
    note: "Basalt plains, lava scars, ash in the air.",
    water: { level: 0.42, specular: 0.3, foam: 0.45 },
    materials: {
      deep: "#2a0f0c",
      shelf: "#6b2313",
      shore: "#9c3d1e",
      plain: "#4a3a36",
      upland: "#6b5148",
      highland: "#8d6f60",
      peak: "#d8c2b0",
    },
    ice: { color: "#f0e6e0", extent: 0.46 },
    atmosphere: { tint: "#ff9a6a", strength: 0.5, haze: 0.38 },
    clouds: { coverage: 0.3, opacity: 0.56, scale: 0.9 },
    lighting: { azimuth: -0.5, elevation: 0.34, ambient: 0.09, key: 0.8 },
    roughness: 0.68,
    detail: { relief: 0.32, grain: 0.07, grainScale: 1.65, continents: 1.6, formation: 0.86 },
  },

  rocky: {
    id: "rocky",
    label: "Rocky",
    note: "Airless ridges, crater fields, hard light.",
    water: { level: 0.24, specular: 0.18, foam: 0.3 },
    materials: {
      deep: "#161a1f",
      shelf: "#2c333a",
      shore: "#454f57",
      plain: "#6b6f72",
      upland: "#83817c",
      highland: "#a09a90",
      peak: "#cfc9bd",
    },
    ice: { color: "#e8e9e6", extent: 0.44 },
    atmosphere: { tint: "#9fb2c4", strength: 0.28, haze: 0.2 },
    clouds: { coverage: 0.06, opacity: 0.3, scale: 0.7 },
    lighting: { azimuth: -0.58, elevation: 0.3, ambient: 0.06, key: 0.95 },
    roughness: 0.82,
    // Crater rims under hard light blew out to near-white against near-black floors.
    shade: 0.58,
    detail: { relief: 0.3, grain: 0.1, grainScale: 1.85, continents: 2, formation: 0.92 },
  },
};

export const BIOME_IDS = Object.keys(BIOMES);

export const biomeFor = (id) => BIOMES[id] || BIOMES.terrestrial;

/** The biome a chapter lands in, derived from its seed and an optional hint. */
export function pickBiome(seedIndex, hint) {
  if (hint && BIOMES[hint]) return BIOMES[hint];
  return BIOMES[BIOME_IDS[seedIndex % BIOME_IDS.length]];
}

/** The shared-vocabulary summary the asset brief and the blueprints both read. */
export const BIOME_INVENTORY = BIOME_IDS.map((id) => {
  const b = BIOMES[id];
  return {
    id,
    label: b.label,
    note: b.note,
    materials: Object.keys(b.materials).length,
    clouds: b.clouds.coverage,
    roughness: b.roughness,
  };
});
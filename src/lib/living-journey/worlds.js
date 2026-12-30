/**
 * Living World environments for the Design Lab.
 *
 * A world is a reusable illustrated place a chapter stands in. Several chapters
 * share one world and differ only in where their hotspots sit, so the world stays
 * a presentation asset and never carries journey logic.
 *
 * These are the three original images, published to the app's own public asset
 * storage at their original size (1672 × 941, 16:9). Nothing was regenerated or
 * substituted. `WorldArt` reads the loaded image's own ratio, so the frame always
 * matches the artwork exactly and a hotspot's percentage stays on the place it
 * names.
 */
export const WORLDS = {
  nursing_unit: {
    id: "nursing_unit",
    label: "Nursing unit",
    caption:
      "The floor itself: the reception, the offices and the lounge where a shift actually starts.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/67c3ac3661abe0f3a0dae63041b7073d_nurse-unit-world.png",
    aspect: "1672 / 941",
    width: 1672,
    height: 941,
    sceneTone: "from-[#1a1526] via-[#241f33] to-[#0d0a13]",
    accent: "#b88fd5",
  },
  nursing_operations: {
    id: "nursing_operations",
    label: "Nursing operations",
    caption:
      "Where the unit meets the hospital: staffing, flow, quality and the rooms those conversations happen in.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/dad63e5b030288599901f33b4bb79f88_nurse-operations-world.png",
    aspect: "1672 / 941",
    width: 1672,
    height: 941,
    sceneTone: "from-[#171523] via-[#221d2e] to-[#0b0910]",
    accent: "#c9a7d6",
  },
  /**
   * Scenario imagery only. This image frames the Decision Theater; it is not a
   * navigable role world and has no hotspots of its own.
   */
  leadership_conversation: {
    id: "leadership_conversation",
    label: "Leadership conversation",
    caption: "The room where the harder conversations actually happen.",
    image:
      "https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/a23eb7f431159e44f5ed9559409e5e97_leadership-conversation.png",
    aspect: "1672 / 941",
    width: 1672,
    height: 941,
    sceneTone: "from-[#1a1526] via-[#231a30] to-[#0d0a13]",
    accent: "#e0b78a",
  },
};

export const worldFor = (id) => (id ? WORLDS[id] || null : null);
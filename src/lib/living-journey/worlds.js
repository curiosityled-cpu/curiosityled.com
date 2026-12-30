/**
 * Living World environments for the Design Lab.
 *
 * A world is a reusable illustrated place a chapter stands in. Several chapters
 * may share one world and differ only in where their hotspots sit, so the world
 * stays a presentation asset and never carries journey logic.
 *
 * `image` is the single swap point for the supplied asset kit: replace the URL
 * and the frame follows the new artwork's own aspect ratio (WorldArt reads it on
 * load), so hotspot percentages stay on the places they name.
 *
 * `aspect` is only the placeholder ratio used before an image loads, or when it
 * is missing entirely.
 */
export const WORLDS = {
  nursing_unit: {
    id: "nursing_unit",
    label: "Nursing unit",
    caption:
      "The floor itself: patient rooms, the station, and the handover that starts every shift.",
    image:
      "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/27e229bbd1f121d64c8092582f3657a3_generated_image.png",
    aspect: "16 / 9",
    sceneTone: "from-[#123039] via-[#0e2730] to-[#08161c]",
    accent: "#7fd4c1",
  },
  nursing_operations: {
    id: "nursing_operations",
    label: "Nursing operations",
    caption:
      "Where the unit meets the hospital: staffing, flow, quality and the numbers behind the week.",
    image:
      "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/caa5b677cfcf2cb775fbbe25021d1ca4_generated_image.png",
    aspect: "16 / 9",
    sceneTone: "from-[#111e2f] via-[#152739] to-[#0a1320]",
    accent: "#8fb8e8",
  },
  leadership_conversation: {
    id: "leadership_conversation",
    label: "Leadership conversation",
    caption: "The room where the harder conversations actually happen.",
    image:
      "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/c82ae42b434ad507e58455f38bc765d7_generated_image.png",
    aspect: "16 / 9",
    sceneTone: "from-[#1a1526] via-[#231a30] to-[#0d0a13]",
    accent: "#e0b78a",
  },
};

export const worldFor = (id) => (id ? WORLDS[id] || null : null);
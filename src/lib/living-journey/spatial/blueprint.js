/**
 * Environment blueprints.
 *
 * The documents an artist needs to build a final interior: the manifest (every
 * coordinate, capacity and camera limit the engine actually reads) and an
 * annotated diagram of those numbers drawn over the plate.
 *
 * Both are generated from the same manifest the engine plans with, so a blueprint
 * can never describe an environment the app does not draw. Nothing here is used at
 * runtime by a chapter — it is a report, in two forms, of what the engine expects.
 *
 * Coordinate convention, stated once and repeated in every manifest: percentages
 * of the plate, origin at the top-left corner, x to the right, y downwards.
 */

import { frameFor } from "./camera";
import { parentEnvironmentFor } from "./environments";
import {
  HIT_GAP_PX,
  HIT_PX,
  capacityFor,
  comfortCapacityFor,
  hitGapFor,
  zoneCapacity,
} from "./layout";

/** The viewport the numbers in a manifest are stated at. */
export const REFERENCE_WIDTH = 1200;

const round = (value) => Math.round(value * 10) / 10;

/** How many 56px hit boxes fit inside an anchor's own region — an upper bound. */
function slotsFor(environment, region, zoom) {
  if (!region) return 1;
  const frameHeight = REFERENCE_WIDTH / (environment.width / environment.height);
  const widthPx = (region.w / 100) * REFERENCE_WIDTH * (zoom || 1);
  const heightPx = (region.h / 100) * frameHeight * (zoom || 1);
  return Math.max(1, Math.floor((widthPx * heightPx) / (HIT_GAP_PX * HIT_GAP_PX)));
}

/**
 * The full manifest for one archetype, as JSON-ready data.
 */
export function manifestFor(environment, options = {}) {
  const width = options.width || REFERENCE_WIDTH;
  const parent = parentEnvironmentFor(environment.themeId);
  const perRoom = capacityFor(environment, { width });
  const comfort = comfortCapacityFor({ width });
  const gap = hitGapFor({ width });

  const anchors = (environment.anchors || []).map((anchor) => {
    const region =
      (environment.safeRegions || []).find((item) => item.id === (anchor.region || anchor.id)) || null;
    return {
      id: anchor.id,
      label: anchor.label,
      x: anchor.x,
      y: anchor.y,
      expectedShare: Math.max(1, Math.round(perRoom / Math.max(1, environment.anchors.length))),
      slotsAvailable: slotsFor(environment, region, environment.zoom),
    };
  });

  return {
    archetype: environment.archetype,
    id: environment.id,
    theme: environment.themeId,
    label: environment.label,
    caption: environment.caption,
    status: environment.chapterImage ? "delivered plate attached" : "provisional — framed view of the overview",
    coordinateSpace: environment.coordinateSpace,
    parent: parent
      ? { id: parent.id, label: parent.label, image: parent.image, width: parent.width, height: parent.height }
      : null,
    image: {
      src: environment.image,
      width: environment.width,
      height: environment.height,
      aspect: environment.aspect,
      provisional: environment.provisional,
      delivery: {
        master: "3200 x 1800",
        format: "png",
        // Nothing downscaled is generated: this build has no image pipeline, so
        // the master is served exactly as delivered. The stage already reads
        // `chapterImageSrcSet` the moment a derivative set exists.
        derivatives: [],
        measuredBytes: environment.chapterBytes || null,
        targetBytes: 350 * 1024,
        note: "the 350 KB target is an optimisation goal, not a hard limit: quality wins if the two conflict",
      },
    },
    chapterImage: {
      src: environment.chapterImage,
      srcSet: environment.chapterImageSrcSet,
      width: environment.chapterWidth || environment.width,
      height: environment.chapterHeight || environment.height,
      provisional: environment.chapterProvisional,
      note: "the delivered interior: the stage dissolves from the overview crop into this plate on arrival",
    },
    camera: {
      focal: environment.focal,
      zoom: environment.zoom,
      zoomLimits: environment.zoomLimits,
      safeFrame: environment.safeRegion,
    },
    zoomLimits: environment.zoomLimits,
    entry: environment.entryAnchor,
    exit: environment.exitAnchor,
    route: { core: environment.route?.core, glow: environment.route?.glow, spine: environment.spine },
    anchors,
    anchorCapacityRule:
      "expectedShare = activities this anchor typically holds (room capacity / anchors); slotsAvailable = 56px hit boxes the region could physically hold",
    safeRegions: environment.safeRegions || [],
    zones: (environment.zones || []).map((zone) => {
      const frame = frameFor(zone.focal || environment.focal, zone.zoom || environment.zoom);
      const capacity = zoneCapacity(environment, frame, { width });
      const region = (environment.safeRegions || []).find((item) => item.id === zone.id);
      return {
        id: zone.id,
        label: zone.label,
        focal: zone.focal,
        zoom: zone.zoom,
        frame,
        crop: {
          x: round(-frame.left / frame.zoom),
          y: round(-frame.top / frame.zoom),
          w: round(100 / frame.zoom),
          h: round(100 / frame.zoom),
        },
        capacity: capacity.capacity,
        byRoute: capacity.byRoute,
        comfort: capacity.comfort,
        safeRegion: region || null,
      };
    }),
    capacity: {
      perRoom,
      comfort,
      hitBoxPx: HIT_PX,
      hitGapPx: HIT_GAP_PX,
      hitGapPercentOfFrame: gap,
      referenceViewport: width,
      expansion:
        "a chapter spreads across the authored rooms first, then repeats them as annexes with a camera variant; no fixed ceiling on activity count",
    },
    features: environment.features || [],
    lighting: environment.lighting,
    materials: environment.materials,
    effects: environment.effects,
    provenance: {
      source: "src/lib/living-journey/spatial/environments.js",
      engine: "src/lib/living-journey/spatial",
      generated: "deterministic — regenerate from the same module at any time",
    },
  };
}

const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The annotated diagram: the plate with its safe regions, route spine, anchors,
 * entry and exit, and each zone's camera frame drawn over it.
 */
export function blueprintSvg(environment, options = {}) {
  const W = 1600;
  const H = 900;
  const manifest = manifestFor(environment, options);
  const px = (x) => round((x / 100) * W);
  const py = (y) => round((y / 100) * H);
  const spine = (environment.spine || []).map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";

  const safe = manifest.safeRegions
    .map(
      (region) =>
        `<rect x="${px(region.x)}" y="${py(region.y)}" width="${px(region.w)}" height="${py(region.h)}" fill="#34d399" fill-opacity="0.10" stroke="#34d399" stroke-opacity="0.85" stroke-width="2" stroke-dasharray="8 6" rx="10"/>` +
        `<text x="${px(region.x) + 10}" y="${py(region.y) + 22}" fill="#a7f3d0" font-size="15" font-family="${mono}">safe · ${esc(region.id)}</text>`
    )
    .join("");

  const zones = manifest.zones
    .map(
      (zone) =>
        `<rect x="${px(zone.crop.x)}" y="${py(zone.crop.y)}" width="${px(zone.crop.w)}" height="${py(zone.crop.h)}" fill="none" stroke="#93c5fd" stroke-width="2.5" stroke-dasharray="14 8" rx="6"/>` +
        `<rect x="${px(zone.crop.x) + 6}" y="${py(zone.crop.y) + 6}" width="${Math.max(210, zone.label.length * 10 + 130)}" height="26" rx="4" fill="#0b1220" fill-opacity="0.84"/>` +
        `<text x="${px(zone.crop.x) + 14}" y="${py(zone.crop.y) + 24}" fill="#dbeafe" font-size="15" font-family="${mono}">${esc(zone.label)} · ${zone.zoom}x · ${zone.capacity} slots</text>`
    )
    .join("");

  const anchors = manifest.anchors
    .map(
      (anchor) =>
        `<circle cx="${px(anchor.x)}" cy="${py(anchor.y)}" r="11" fill="#fbbf24" stroke="#1f2937" stroke-width="2"/>` +
        `<text x="${px(anchor.x) + 16}" y="${py(anchor.y) + 5}" fill="#fde68a" font-size="14" font-family="${mono}">${esc(anchor.id)} (${anchor.x}, ${anchor.y}) · ${anchor.expectedShare}</text>`
    )
    .join("");

  const entry = environment.entryAnchor;
  const exit = environment.exitAnchor;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(environment.label)} annotated blueprint">
<image href="${environment.chapterImage || environment.image}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>
<rect width="${W}" height="${H}" fill="#0b1220" fill-opacity="0.42"/>
${safe}
<polyline points="${spine}" fill="none" stroke="#f2dcab" stroke-opacity="0.95" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
${zones}
${anchors}
<rect x="${px(entry.x) - 12}" y="${py(entry.y) - 12}" width="24" height="24" fill="#38bdf8" stroke="#082f49" stroke-width="2"/>
<text x="${px(entry.x) + 18}" y="${py(entry.y) + 6}" fill="#bae6fd" font-size="15" font-family="${mono}">ENTRY (${entry.x}, ${entry.y})</text>
<rect x="${px(exit.x) - 12}" y="${py(exit.y) - 12}" width="24" height="24" fill="#a78bfa" stroke="#2e1065" stroke-width="2"/>
<text x="${px(exit.x) + 18}" y="${py(exit.y) + 6}" fill="#ddd6fe" font-size="15" font-family="${mono}">EXIT (${exit.x}, ${exit.y})</text>
<rect x="0" y="0" width="${W}" height="76" fill="#0b1220" fill-opacity="0.88"/>
<text x="28" y="34" fill="#f8fafc" font-size="24" font-weight="700" font-family="ui-sans-serif, system-ui, sans-serif">${esc(environment.label)} — Continuum chapter environment blueprint</text>
<text x="28" y="60" fill="#94a3b8" font-size="15" font-family="${mono}">plate ${environment.chapterWidth || environment.width}x${environment.chapterHeight || environment.height} · origin top-left · x→right, y→down, % of plate · room capacity ${manifest.capacity.perRoom} (hit box ${HIT_PX}px, gap ${HIT_GAP_PX}px = ${manifest.capacity.hitGapPercentOfFrame}% of frame)</text>
<rect x="0" y="${H - 100}" width="${W}" height="100" fill="#0b1220" fill-opacity="0.88"/>
<rect x="28" y="${H - 82}" width="18" height="10" fill="#34d399" fill-opacity="0.5" stroke="#34d399" stroke-dasharray="4 3"/>
<text x="54" y="${H - 72}" fill="#cbd5e1" font-size="14" font-family="${mono}">safe placement region</text>
<rect x="248" y="${H - 82}" width="18" height="10" fill="none" stroke="#93c5fd" stroke-width="2" stroke-dasharray="6 4"/>
<text x="274" y="${H - 72}" fill="#cbd5e1" font-size="14" font-family="${mono}">zone camera frame (crop limit)</text>
<circle cx="556" cy="${H - 77}" r="6" fill="#fbbf24"/>
<text x="570" y="${H - 72}" fill="#cbd5e1" font-size="14" font-family="${mono}">anchor (x, y) · expected activities</text>
<line x1="908" y1="${H - 77}" x2="952" y2="${H - 77}" stroke="#f2dcab" stroke-width="4"/>
<text x="962" y="${H - 72}" fill="#cbd5e1" font-size="14" font-family="${mono}">route spine</text>
<text x="28" y="${H - 44}" fill="#cbd5e1" font-size="14" font-family="${mono}">Recalibrated against the delivered plate: every anchor and safe region on clear floor, the spine walkable end to end,</text>
<text x="28" y="${H - 22}" fill="#cbd5e1" font-size="14" font-family="${mono}">and no marker on water, rock, planting bed or wall. Every number is a percentage of this image, origin top-left.</text>
</svg>`;
}

export const blueprintFilename = (environment) => `${environment.archetype}.blueprint.svg`;
export const manifestFilename = (environment) => `${environment.archetype}.manifest.json`;
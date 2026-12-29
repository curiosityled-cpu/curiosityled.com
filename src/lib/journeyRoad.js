/**
 * The geometry of a journey road. A journey is laid out as one winding route:
 * each milestone is a landmark band, and every step is a stop placed on the
 * curve. Nothing here is drawn — it only decides where things sit, so the
 * component can render the same road at any width.
 */
import { groupStepsBySection } from "@/lib/journeyProgress";

export const SECTION_ROW_HEIGHT = 104;
export const STEP_ROW_HEIGHT = 140;

/** The horizontal positions a stop can take, as a share of the road's width. */
const LANES = [22, 46, 70, 88, 62, 36];

/** The drawing is 1000 units wide and one unit tall per pixel, so a stroke keeps
 *  its weight and a stop's x stays a percentage of the real width. */
export const ROAD_WIDTH = 1000;

export function buildRoad(steps = [], sections) {
  const groups = groupStepsBySection(steps, sections);
  const rows = [];
  const points = [];
  let y = 0;

  groups.forEach((group, groupIndex) => {
    // Every milestone starts at the left of the road, so a chapter reads as a
    // fresh stretch rather than a continuation of the one before it.
    let laneIndex = 0;

    if (group.section) {
      rows.push({
        type: "section",
        key: group.section.key || `section-${groupIndex}`,
        section: group.section,
        steps: group.steps,
        top: y,
        height: SECTION_ROW_HEIGHT,
      });
      y += SECTION_ROW_HEIGHT;
    }

    group.steps.forEach((step) => {
      const lane = LANES[laneIndex % LANES.length];
      const centerY = y + STEP_ROW_HEIGHT / 2;
      rows.push({
        type: "step",
        key: step.key,
        step,
        lane,
        top: y,
        height: STEP_ROW_HEIGHT,
        centerY,
      });
      points.push({ x: lane * (ROAD_WIDTH / 100), y: centerY });
      y += STEP_ROW_HEIGHT;
      laneIndex += 1;
    });
  });

  return { rows, points, height: y };
}

/**
 * A smooth curve through the stops, up to and including `endIndex`. The bend is
 * a share of the vertical gap, so the road stays smooth across a landmark band.
 */
export function roadPath(points = [], endIndex = points.length - 1) {
  if (!points.length) return "";
  const last = Math.min(endIndex, points.length - 1);
  if (last < 0) return "";

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i <= last; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const bend = (b.y - a.y) * 0.45;
    d += ` C ${a.x} ${a.y + bend}, ${b.x} ${b.y - bend}, ${b.x} ${b.y}`;
  }
  return d;
}
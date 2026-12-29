/**
 * A journey read as a sequence of levels. Each milestone section becomes one
 * place the learner enters on its own, so the path never shows every step at
 * once. Nothing here stores progress: the map and a level page are two views of
 * the same milestone data.
 */
import { groupStepsBySection, stepIsDone } from "@/lib/journeyProgress";

/** The expedition artwork behind the map and every level band. */
export const EXPEDITION_BACKDROP =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/a0ad8d306ae6213c73810bc5cbd48715_generated_image.png";

/** One level's height on the map, and the horizontal positions a level can take. */
export const LEVEL_ROW_HEIGHT = 100;
export const LEVEL_LANES = [20, 44, 68, 88, 62, 36];

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const levelNumeral = (index) => ROMAN[index] || String(index + 1);

/**
 * Six places the expedition passes through, cycled by level, so consecutive
 * levels read as different ground rather than one long grey corridor.
 */
const TINTS = [
  { place: "Dawn ridge", from: "#e8f1f4", to: "#cfe0d8", accent: "#3B7890" },
  { place: "Amber vale", from: "#f8f0df", to: "#e6d3b2", accent: "#9a6b24" },
  { place: "Jade basin", from: "#e8f4ec", to: "#cbe3d3", accent: "#2f7d55" },
  { place: "Dusk moor", from: "#edf0f8", to: "#d3d7ea", accent: "#4d5596" },
  { place: "Rose bluff", from: "#f9eef0", to: "#e7d1d6", accent: "#a34d5f" },
  { place: "Slate pass", from: "#edf1f4", to: "#d0d9e0", accent: "#4a6274" },
];

export function buildLevels({ steps = [], sections, progressMap = {}, lockedKeys, nextKey } = {}) {
  return groupStepsBySection(steps, sections).map((group, index) => {
    const list = group.steps;
    const total = list.length;
    const done = list.filter((step) => stepIsDone(step, progressMap)).length;
    const tint = TINTS[index % TINTS.length];

    return {
      key: group.section?.key || `level-${index}`,
      index,
      numeral: levelNumeral(index),
      label: group.section?.label || "Your steps",
      range: group.section?.range || null,
      summary: group.section?.summary || null,
      place: tint.place,
      tint,
      steps: list,
      total,
      done,
      percent: total ? Math.round((done / total) * 100) : 0,
      // A level is locked exactly when every step inside it is still held back.
      locked: total > 0 && list.every((step) => lockedKeys?.has(step.key)),
      finished: total > 0 && done === total,
      current: !!nextKey && list.some((step) => step.key === nextKey),
    };
  });
}

export const levelOfStep = (levels = [], stepKey) =>
  levels.find((level) => level.steps.some((step) => step.key === stepKey)) || null;
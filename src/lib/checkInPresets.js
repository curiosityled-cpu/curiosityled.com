/**
 * Check-in presets — configurable measure sets for the daily check-in engine.
 * Each preset uses the same 5 storage keys (energy/confidence/focus/load/growth)
 * so the DailyCheckIn schema and trend/pattern consumers stay unchanged.
 * Only the labels, emojis, descriptions, and question phrasing differ.
 */

export const SCALE_LABELS = {
  1: "Low",
  2: "Below avg",
  3: "Okay",
  4: "Good",
  5: "Strong",
};

export const CHECK_IN_PRESETS = {
  balance: {
    id: "balance",
    name: "Balance",
    description: "Steadiness across energy, clarity, momentum, pressure, and follow-through.",
    measures: [
      { key: "energy",     label: "Energy",     emoji: "⚡", desc: "Steadiness" },
      { key: "confidence", label: "Confidence", emoji: "🎯", desc: "Clarity" },
      { key: "focus",      label: "Focus",      emoji: "🔍", desc: "Momentum" },
      { key: "load",       label: "Load",       emoji: "🪨", desc: "Pressure" },
      { key: "growth",     label: "Growth",     emoji: "🌱", desc: "Follow-through" },
    ],
    question_style: "likert_statement",
  },
  wellbeing: {
    id: "wellbeing",
    name: "Wellbeing",
    description: "A calm, human-centered check-in rooted in rest, clarity, connection, and meaning.",
    measures: [
      { key: "energy",     label: "Energy",     emoji: "⚡", desc: "Rested & steady" },
      { key: "confidence", label: "Clarity",    emoji: "💡", desc: "Clear-headed" },
      { key: "focus",      label: "Connection", emoji: "🤝", desc: "Supported" },
      { key: "load",       label: "Workload",   emoji: "🪨", desc: "Manageable" },
      { key: "growth",     label: "Meaning",    emoji: "🌱", desc: "Purposeful" },
    ],
    question_style: "likert_statement",
  },
  performance: {
    id: "performance",
    name: "Performance",
    description: "An operational check-in focused on decisiveness, target focus, and follow-through.",
    measures: [
      { key: "energy",     label: "Energy",         emoji: "⚡", desc: "Fuel for the day" },
      { key: "confidence", label: "Decisiveness",  emoji: "🎯", desc: "Clear calls" },
      { key: "focus",      label: "Focus",          emoji: "🔍", desc: "On target" },
      { key: "load",       label: "Capacity",       emoji: "🪨", desc: "Sustainable load" },
      { key: "growth",     label: "Follow-through", emoji: "🌱", desc: "Commitments honored" },
    ],
    question_style: "likert_statement",
  },
};

export const DEFAULT_PRESET_ID = "balance";

export function getPreset(presetId) {
  return CHECK_IN_PRESETS[presetId] || CHECK_IN_PRESETS[DEFAULT_PRESET_ID];
}

export function getPresetMeasures(presetId) {
  return getPreset(presetId).measures;
}

export const PRESET_LIST = Object.values(CHECK_IN_PRESETS);

export const MEASURE_KEYS = ["energy", "confidence", "focus", "load", "growth"];

/**
 * Which standard measures the organization has switched on.
 * An absent list means every measure of the preset. Organizations that used the
 * older "custom questions only" flag are read as having no measures until they
 * save a selection, so their check-ins do not silently change.
 */
export function getEnabledMeasureKeys(checkInConfig) {
  const list = checkInConfig?.enabled_measures;
  // An explicit selection is respected exactly as saved, including an empty one:
  // the organisation may have replaced the standard measures with its own custom
  // questions. Only an organisation that never saved a selection gets them all.
  if (Array.isArray(list)) return list;
  // A user's own daily check-in always keeps the standard measures; the legacy
  // "custom questions only" flag applies to frontline (IC) check-ins only.
  return MEASURE_KEYS;
}

/**
 * The measures a check-in actually shows.
 *
 * With every standard measure switched off, the custom questions carry the
 * check-in — but only for people whose role has questions. Where there are none,
 * the standard measures come back, so turning measures off never leaves someone
 * with an empty check-in.
 *
 * `customQuestions` is null while the applicable questions are still loading: the
 * decision waits rather than guessing.
 */
export function withStandardMeasuresFallback(measures, standardMeasures, customQuestions) {
  const enabled = measures || [];
  if (enabled.length > 0) return enabled;
  if (!Array.isArray(customQuestions)) return enabled;
  if (customQuestions.length > 0) return enabled;
  return standardMeasures?.length ? standardMeasures : enabled;
}

/** Whether the organization includes its custom questions in a check-in. */
export function customQuestionsEnabled(checkInConfig) {
  return checkInConfig?.use_custom_questions !== false;
}
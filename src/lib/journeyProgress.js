/**
 * Shared journey helpers for the learner surfaces (Journey Home + journey detail).
 * Dependency-free so both can use them without importing each other.
 */

/** A journey's ordered content, whichever shape it was authored in. */
export const journeyContent = (journey) =>
  journey?.content_structure?.length ? journey.content_structure : journey?.learning_items || [];

export const contentItemId = (entry) => entry?.learning_resource_id || entry?.resource_id;

export const progressByContentId = (contentProgress = []) =>
  Object.fromEntries((contentProgress || []).map((row) => [row.learning_resource_id, row.status]));

/**
 * The step kinds the learner works through and ticks off themselves. Experiences
 * and signals sit beside them: they are part of the journey, but they are not
 * counted against the journey's completion rule.
 */
export const COUNTED_STEP_KINDS = ["resource", "course", "module"];

/**
 * The key a step's completion is stored under. A learning resource keeps its own
 * resource id, because every journey recorded progress that way before courses and
 * conversations existed. Every other kind uses its step key, so a course, a
 * conversation and an experience each hold their own completion without colliding
 * with a resource id.
 */
export const stepProgressKey = (step) => (step?.kind === "resource" ? step.id : step?.key);

export const stepIsDone = (step, progressMap = {}) => {
  const key = stepProgressKey(step);
  return !!key && progressMap[key] === "completed";
};

/**
 * The author's sequence. An explicit `order` value is the sequence the builder saved
 * when steps were arranged by hand, so it wins over the position in the array; a list
 * with no order values is already in the order it was authored.
 */
const inAuthoredOrder = (list = []) => {
  const everyEntryOrdered = list.every(
    (entry) => Number.isFinite(Number(entry?.order)) && Number(entry.order) > 0
  );
  if (!list.length || !everyEntryOrdered) return list;
  return [...list].sort((a, b) => Number(a.order) - Number(b.order));
};

/**
 * The enrollment patch for one step, including the journey's recomputed
 * completion — counted over the steps the learner actually works through.
 */
export const journeyStepPatch = (journey, enrollment, step, nowComplete) => {
  const key = stepProgressKey(step);
  const content_progress = (enrollment?.content_progress || []).filter(
    (row) => row.learning_resource_id !== key
  );
  content_progress.push({
    learning_resource_id: key,
    status: nowComplete ? "completed" : "not_started",
    ...(nowComplete ? { completed_date: new Date().toISOString() } : {}),
  });

  const counted = journeySteps(journey).filter(
    (entry) => COUNTED_STEP_KINDS.includes(entry.kind) && !entry.optional
  );
  const done = new Set(
    content_progress.filter((row) => row.status === "completed").map((row) => row.learning_resource_id)
  );
  const doneCount = counted.filter((entry) => done.has(stepProgressKey(entry))).length;
  const completion_percentage = counted.length
    ? Math.round((doneCount / counted.length) * 100)
    : 0;

  return {
    content_progress,
    completion_percentage,
    status:
      counted.length && doneCount === counted.length ? "completed" : "in_progress",
  };
};

/**
 * One ordered trail, in the sequence the journey was authored in.
 *
 * A journey is a blend: on-the-job experiences, learning resources (including
 * external ones), Curiosity Led courses, guided conversations and signals. The
 * trail follows the author's arrangement across every kind, so a video, a
 * conversation and a workshop can alternate.
 */
export const journeySteps = (journey) => {
  const resourceSteps = inAuthoredOrder(journeyContent(journey)).map((entry, index) => ({
    key: `resource:${contentItemId(entry) || index}`,
    kind: "resource",
    id: contentItemId(entry),
    title: entry.title || "Learning step",
    subtitle: entry.type || null,
    optional: !!entry.is_optional,
    sequential: entry.unlock_condition === "sequential",
    entry,
  }));

  const courseSteps = (journey?.course_items || []).map((entry, index) => ({
    key: `course:${entry.course_id || index}`,
    kind: "course",
    id: entry.course_id,
    title: entry.title || "Course",
    subtitle: entry.provider || "Curiosity Led course",
    optional: false,
    sequential: false,
    entry,
  }));

  const moduleSteps = (journey?.module_items || []).map((entry, index) => ({
    key: `module:${entry.module_id || index}`,
    kind: "module",
    id: entry.module_id,
    title: entry.title || "Guided conversation",
    subtitle: "Guided conversation",
    optional: false,
    sequential: false,
    entry,
  }));

  const signalSteps = (journey?.signal_items || []).map((entry, index) => ({
    key: `signal:${entry.signal_id || index}`,
    kind: "signal",
    id: entry.signal_id,
    title: entry.title || "Signal",
    subtitle: entry.signal_type || null,
    optional: false,
    sequential: false,
    entry,
  }));

  const experienceSteps = inAuthoredOrder(journey?.experiences || []).map((entry, index) => ({
    key: `experience:${index}`,
    kind: "experience",
    title: entry.title || "Experience",
    subtitle: entry.type || null,
    optional: false,
    sequential: false,
    entry,
  }));

  const defaultOrder = [
    ...experienceSteps,
    ...resourceSteps,
    ...courseSteps,
    ...moduleSteps,
    ...signalSteps,
  ];

  // An explicit `step_order` is the sequence the author arranged across every kind of
  // step. Without one the trail falls back to the order the builder lists the kinds in.
  const arranged = journey?.step_order;
  if (!Array.isArray(arranged) || !arranged.length) return defaultOrder;

  const rank = new Map(arranged.map((key, index) => [key, index]));
  const position = (step) => (rank.has(step.key) ? rank.get(step.key) : Number.MAX_SAFE_INTEGER);
  return [...defaultOrder].sort((a, b) => position(a) - position(b));
};

/**
 * The same ordered trail, grouped under its milestone sections. A step the
 * sections do not name still appears, after them, so nothing authored is hidden.
 */
export const groupStepsBySection = (steps = [], sections) => {
  if (!Array.isArray(sections) || !sections.length) return [{ section: null, steps }];

  const byKey = new Map(steps.map((step) => [step.key, step]));
  const claimed = new Set();
  const groups = [];

  sections.forEach((section, index) => {
    const list = (section.step_keys || []).map((key) => byKey.get(key)).filter(Boolean);
    list.forEach((step) => claimed.add(step.key));
    if (list.length) {
      groups.push({ section: { ...section, key: section.key || `section-${index}` }, steps: list });
    }
  });

  const rest = steps.filter((step) => !claimed.has(step.key));
  if (rest.length) groups.push({ section: null, steps: rest });
  return groups;
};
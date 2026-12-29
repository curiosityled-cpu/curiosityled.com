/**
 * Chapter state for the preview, derived from the fixture only.
 *
 * The rules here mirror the live engine on purpose — a step counts when it is a
 * course, a resource or a conversation, and only the required ones count — so
 * the prototype cannot promise a shape the real journey would not produce.
 * Nothing in this file reads or writes a record.
 */

export const COUNTED_KINDS = ["course", "resource", "module"];

const isCounted = (step) => COUNTED_KINDS.includes(step.kind) && !step.optional;

export const chapterSteps = (chapter) => chapter?.steps || [];

export const chapterIsDone = (chapter) =>
  chapterSteps(chapter).length > 0 &&
  chapterSteps(chapter).every((step) => step.status === "done");

export const chapterProgress = (chapter) => {
  const counted = chapterSteps(chapter).filter(isCounted);
  const done = counted.filter((step) => step.status === "done").length;
  return {
    done,
    total: counted.length,
    percent: counted.length ? Math.round((done / counted.length) * 100) : 0,
  };
};

/** Chapters in order, each with the state the learner would see. */
export const chaptersWithState = (journey) => {
  const chapters = journey?.chapters || [];
  const firstUnfinished = chapters.findIndex((chapter) => !chapterIsDone(chapter));
  return chapters.map((chapter, index) => {
    if (chapterIsDone(chapter)) return { ...chapter, state: "done" };
    if (index === firstUnfinished) return { ...chapter, state: "current" };
    return { ...chapter, state: "future" };
  });
};

/** The one step the learner would be sent to right now, across the whole journey. */
export const nextAction = (journey) => {
  for (const chapter of chaptersWithState(journey)) {
    const step = chapterSteps(chapter).find((entry) => entry.status === "open");
    if (step) return { chapter, step };
  }
  return null;
};

export const journeyProgress = (journey) => {
  const steps = (journey?.chapters || []).flatMap(chapterSteps);
  const counted = steps.filter(isCounted);
  const done = counted.filter((step) => step.status === "done").length;
  return {
    done,
    total: counted.length,
    percent: counted.length ? Math.round((done / counted.length) * 100) : 0,
  };
};

export const findChapter = (journey, sectionKey) =>
  chaptersWithState(journey).find((chapter) => chapter.key === sectionKey) || null;

/** A preview chapter can be looked at, but never worked on. */
export const chapterIsPreviewOnly = (chapter) => chapter?.state === "future";
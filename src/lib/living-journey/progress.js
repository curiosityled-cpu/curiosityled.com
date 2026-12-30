/**
 * Derivation for the Living Journey Design Lab.
 *
 * Everything the prototype shows about progress is calculated from the fixture's
 * own records plus the mock state in this tab. No count, percentage or
 * recommendation is stored or hard-coded, so the numbers on screen can never
 * drift from the data behind them.
 *
 * Presentation and progress stay separate:
 *   - the fixture holds what a journey *is* (sections, steps, gates)
 *   - this module holds what a learner *has done* (mock completion)
 */

export const missionId = (chapterKey, missionKey) => `${chapterKey}/${missionKey}`;

/** A fixture starts from its seeded completions; resetting returns to exactly this. */
export function initialMockState(fixture) {
  const done = {};
  (fixture?.seeded || []).forEach((key) => {
    done[key] = true;
  });
  return { done, notes: {} };
}

/**
 * A journey with no sections is still a journey. It becomes one virtual chapter
 * so every surface downstream has the same shape to render — the fallback is a
 * display grouping, never a new persisted section.
 */
export function normalizeChapters(fixture) {
  if (!fixture) return [];
  if ((fixture.chapters || []).length > 0) return fixture.chapters;
  if ((fixture.unsectionedMissions || []).length > 0) {
    return [
      {
        key: `${fixture.id}-all`,
        label: "Journey steps",
        range: "No milestone sections",
        objective: fixture.journey?.objective || "",
        worldId: null,
        virtual: true,
        locked: false,
        hotspots: [],
        missions: fixture.unsectionedMissions,
      },
    ];
  }
  return [];
}

const isDone = (chapter, mission, state) => !!state?.done?.[missionId(chapter.key, mission.key)];

export function chapterProgress(chapter, state) {
  const missions = chapter.missions || [];
  const required = missions.filter((m) => m.required !== false);
  const doneAll = missions.filter((m) => isDone(chapter, m, state));
  const doneRequired = required.filter((m) => isDone(chapter, m, state));
  const percent = required.length
    ? Math.round((doneRequired.length / required.length) * 100)
    : missions.length
      ? Math.round((doneAll.length / missions.length) * 100)
      : 0;

  return {
    total: missions.length,
    completed: doneAll.length,
    requiredTotal: required.length,
    requiredCompleted: doneRequired.length,
    percent,
    // A chapter closes when its required work is done. An optional activity left
    // undone is a choice, not an incomplete chapter. A section with nothing in it
    // is empty, never complete.
    complete:
      missions.length > 0 &&
      (required.length ? doneRequired.length === required.length : doneAll.length === missions.length),
  };
}

/**
 * The whole journey, derived once. Every surface reads from this result, so the
 * overview, the chapter page and the navigator can never disagree.
 */
export function deriveJourney(fixture, state) {
  const chapters = normalizeChapters(fixture);

  const rows = chapters.map((chapter) => {
    const progress = chapterProgress(chapter, state);
    const empty = progress.total === 0;
    // A chapter's gate is a source fact carried by the fixture, not something
    // inferred from where the chapter sits in the list.
    const locked = chapter.locked === true;
    return { chapter, progress, locked, empty, blockers: [] };
  });

  // The resume recommendation is the one the source names. It only moves when the
  // mock state actually closes it — selecting a chapter never changes it.
  const suppliedKey = fixture?.recommendedSectionKey || null;
  const suppliedRow = rows.find((r) => r.chapter.key === suppliedKey) || null;
  const suppliedStillOpen =
    !!suppliedRow && !suppliedRow.locked && !suppliedRow.empty && !suppliedRow.progress.complete;

  const recommendedKey = suppliedStillOpen
    ? suppliedKey
    : (rows.find((r) => !r.locked && !r.empty && !r.progress.complete) || {}).chapter?.key || null;

  rows.forEach((row) => {
    row.status = row.locked
      ? "locked"
      : row.empty
        ? "empty"
        : row.progress.complete
          ? "completed"
          : row.chapter.key === recommendedKey
            ? "current"
            : "available";

    if (row.locked) {
      row.gateReason = row.chapter.gateReason || "This chapter is not open yet.";
    }
  });

  const requiredTotal = rows.reduce((n, r) => n + r.progress.requiredTotal, 0);
  const requiredCompleted = rows.reduce((n, r) => n + r.progress.requiredCompleted, 0);

  return {
    chapters,
    rows,
    recommendedKey,
    nextStepKey: fixture?.nextStepKey || null,
    rowFor: (key) => rows.find((r) => r.chapter.key === key) || null,
    progress: {
      percent: requiredTotal ? Math.round((requiredCompleted / requiredTotal) * 100) : 0,
      requiredTotal,
      requiredCompleted,
      chaptersComplete: rows.filter((r) => r.progress.complete).length,
      chaptersTotal: rows.length,
      complete: rows.length > 0 && rows.every((r) => r.progress.complete),
    },
  };
}

export function missionState(row, mission, state) {
  if (!row) return "locked";
  if (state?.done?.[missionId(row.chapter.key, mission.key)]) return "completed";
  if (row.locked) return "locked";
  if (mission.locked === true) return "locked";
  return "available";
}

/** The mission to put in front of someone in this chapter. */
export function nextMission(row, state) {
  const missions = row?.chapter.missions || [];
  return (
    missions.find((m) => missionState(row, m, state) === "available" && m.required !== false) ||
    missions.find((m) => missionState(row, m, state) === "available") ||
    null
  );
}

export function nextChapterRow(derived, chapterKey) {
  const index = derived.rows.findIndex((r) => r.chapter.key === chapterKey);
  return index >= 0 ? derived.rows[index + 1] || null : null;
}

export function previousChapterRow(derived, chapterKey) {
  const index = derived.rows.findIndex((r) => r.chapter.key === chapterKey);
  return index > 0 ? derived.rows[index - 1] : null;
}

/** Read-only preview is allowed for any chapter; only content it explicitly marks is shown. */
export function previewMissions(row) {
  return (row?.chapter.missions || []).filter((m) => m.preview !== false);
}
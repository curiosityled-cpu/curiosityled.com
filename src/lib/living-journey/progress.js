/**
 * Derivation for the Living Journey Design Lab.
 *
 * The prototype keeps its own mock state (a set of completed mission keys) and
 * derives everything shown on screen from it. No live progress record is read
 * or written, and the derivation is pure, so a fixture can be reset at any time.
 *
 * Presentation and progress stay separate:
 *   - the fixture holds what a journey *is* (sections, worlds, hotspots, copy)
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
 * A journey with no sections is still a journey. It becomes one implicit chapter
 * so every surface downstream has the same shape to render.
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
        summary:
          "This journey has no milestone sections, so its steps stand in one continuous list.",
        worldId: null,
        requires: [],
        implicit: true,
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
    // undone is a choice, not an incomplete chapter.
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
  const byKey = new Map(chapters.map((c) => [c.key, c]));

  const rows = chapters.map((chapter) => {
    const progress = chapterProgress(chapter, state);
    const blockers = (chapter.requires || [])
      .map((key) => byKey.get(key))
      .filter((dep) => dep && !chapterProgress(dep, state).complete);
    const locked = chapter.locked === true || blockers.length > 0;
    const empty = progress.total === 0;
    return { chapter, progress, locked, empty, blockers };
  });

  // The recommendation is the first chapter that can be worked on and is not
  // finished. It is derived, never chosen: selecting a chapter cannot move it.
  const recommendedKey =
    (rows.find((r) => !r.locked && !r.empty && !r.progress.complete) || {}).chapter?.key || null;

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
      row.gateReason = row.blockers.length
        ? `Opens once ${row.blockers.map((b) => `“${b.label}”`).join(" and ")} ${row.blockers.length > 1 ? "are" : "is"} complete.`
        : row.chapter.gateReason || "This chapter is not open yet.";
    }
  });

  const requiredTotal = rows.reduce((n, r) => n + r.progress.requiredTotal, 0);
  const requiredCompleted = rows.reduce((n, r) => n + r.progress.requiredCompleted, 0);

  return {
    chapters,
    rows,
    recommendedKey,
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
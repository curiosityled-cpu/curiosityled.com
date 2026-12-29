import React, { useMemo, useState } from "react";
import DesignLabBar from "@/components/living-journey/DesignLabBar";
import JourneyOverview from "@/components/living-journey/JourneyOverview";
import ChapterPage from "@/components/living-journey/ChapterPage";
import ChapterRecap from "@/components/living-journey/ChapterRecap";
import DecisionTheater from "@/components/living-journey/DecisionTheater";
import { FIXTURES, fixtureById } from "@/lib/living-journey/fixtures";
import {
  deriveJourney,
  initialMockState,
  missionId,
  missionState,
  nextChapterRow,
  nextMission,
} from "@/lib/living-journey/progress";

/**
 * Living Journey Design Lab — P1.
 *
 * An isolated, Platform Admin-only prototype of the Living Journey experience.
 * Everything it shows comes from local synthetic fixtures; it never reads a
 * Journey or JourneyEnrollment, never writes progress, and never calls an agent,
 * a player, an award or a backend command.
 *
 * Presentation is kept apart from progress on purpose: the fixture describes what
 * a journey *is*, `mock` records what the learner *has done*, and `deriveJourney`
 * turns the two into everything on screen. That is the contract a later live
 * adapter would fill instead of the fixture.
 */

const compactViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

export default function LivingJourneyPreview() {
  const [fixtureId, setFixtureId] = useState(FIXTURES[0].id);
  const fixture = useMemo(() => fixtureById(fixtureId), [fixtureId]);

  const [mock, setMock] = useState(() => initialMockState(fixtureById(FIXTURES[0].id)));
  const [view, setView] = useState("overview");
  const [chapterKey, setChapterKey] = useState(null);
  const [missionKey, setMissionKey] = useState(null);
  const [selectedMissionKey, setSelectedMissionKey] = useState(null);
  const [mode, setMode] = useState(() => (compactViewport() ? "list" : "world"));
  const [briefed, setBriefed] = useState([]);

  const derived = useMemo(() => deriveJourney(fixture, mock), [fixture, mock]);
  const row = chapterKey ? derived.rowFor(chapterKey) : null;
  const mission = row && missionKey ? (row.chapter.missions || []).find((m) => m.key === missionKey) : null;

  const loadFixture = (id) => {
    const next = fixtureById(id);
    setFixtureId(next.id);
    setMock(initialMockState(next));
    setView("overview");
    setChapterKey(null);
    setMissionKey(null);
    setSelectedMissionKey(null);
    setBriefed([]);
  };

  const openChapter = (key) => {
    setChapterKey(key);
    setMissionKey(null);
    setSelectedMissionKey(null);
    setView("chapter");
  };

  const returnToCurrent = () => {
    if (derived.recommendedKey) openChapter(derived.recommendedKey);
    else setView("overview");
  };

  const openMission = (key) => {
    setMissionKey(key);
    setView("theater");
  };

  const finishMission = () => {
    if (!row || !mission) return;
    const nextMock = {
      ...mock,
      done: { ...mock.done, [missionId(row.chapter.key, mission.key)]: true },
    };
    setMock(nextMock);

    const nextDerived = deriveJourney(fixture, nextMock);
    const nextRow = nextDerived.rowFor(row.chapter.key);
    setMissionKey(null);

    if (nextRow?.progress.complete) {
      setView("recap");
      return;
    }
    setSelectedMissionKey(nextMission(nextRow, nextMock)?.key || null);
    setView("chapter");
  };

  const dismissBriefing = () => {
    if (row) setBriefed((prev) => [...prev, row.chapter.key]);
  };

  const showBriefing =
    view === "chapter" && !!row && !row.locked && !!row.chapter.briefing && !briefed.includes(row.chapter.key);

  return (
    <div className="min-h-screen bg-background pb-6">
      <DesignLabBar
        fixtures={FIXTURES}
        fixtureId={fixtureId}
        onFixtureChange={loadFixture}
        onReset={() => loadFixture(fixtureId)}
      />

      {view === "overview" && (
        <JourneyOverview
          fixture={fixture}
          derived={derived}
          state={mock}
          onOpenChapter={openChapter}
          onPreviewChapter={openChapter}
        />
      )}

      {view === "chapter" && row && (
        <ChapterPage
          row={row}
          derived={derived}
          state={mock}
          mode={mode}
          onModeChange={setMode}
          selectedMissionKey={selectedMissionKey}
          onSelectMission={setSelectedMissionKey}
          onOpenMission={openMission}
          onOverview={() => setView("overview")}
          onSelectChapter={openChapter}
          onPrev={() => {
            const index = derived.rows.findIndex((r) => r.chapter.key === row.chapter.key);
            if (index > 0) openChapter(derived.rows[index - 1].chapter.key);
          }}
          onNext={() => {
            const index = derived.rows.findIndex((r) => r.chapter.key === row.chapter.key);
            if (index >= 0 && index < derived.rows.length - 1) openChapter(derived.rows[index + 1].chapter.key);
          }}
          onReturnToCurrent={returnToCurrent}
          showBriefing={showBriefing}
          onDismissBriefing={dismissBriefing}
          onReviewRecap={() => setView("recap")}
        />
      )}

      {view === "recap" && row && (
        <ChapterRecap
          row={row}
          derived={derived}
          nextRow={nextChapterRow(derived, row.chapter.key)}
          onOverview={() => setView("overview")}
          onNextChapter={openChapter}
          onPreviewChapter={openChapter}
        />
      )}

      {view === "theater" && row && mission && (
        <DecisionTheater
          chapter={row.chapter}
          mission={mission}
          status={missionState(row, mission, mock)}
          onBack={() => {
            setMissionKey(null);
            setSelectedMissionKey(mission.key);
            setView("chapter");
          }}
          onComplete={finishMission}
        />
      )}

      {(view === "chapter" && !row) || (view === "recap" && !row) || (view === "theater" && (!row || !mission)) ? (
        <div className="mx-auto max-w-2xl px-6 py-16 text-center">
          <p className="text-sm text-muted-foreground">
            This fixture no longer has the chapter you were viewing. Return to the overview to continue.
          </p>
          <button
            type="button"
            onClick={() => setView("overview")}
            className="mt-4 rounded-lg bg-[#0202ff] px-4 py-2 text-sm font-semibold text-white"
          >
            Back to overview
          </button>
        </div>
      ) : null}
    </div>
  );
}
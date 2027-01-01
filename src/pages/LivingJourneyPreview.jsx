import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Activity, ArrowLeft, Compass } from "lucide-react";
import DesignLabBar from "@/components/living-journey/DesignLabBar";
import AtlasDiagnostics from "@/components/living-journey/atlas/AtlasDiagnostics";
import JourneyOverview from "@/components/living-journey/JourneyOverview";
import ChapterPage from "@/components/living-journey/ChapterPage";
import ChapterRecap from "@/components/living-journey/ChapterRecap";
import DecisionTheater from "@/components/living-journey/DecisionTheater";
import { FIXTURES, fixtureById, primaryFixture } from "@/lib/living-journey/fixtures";
import { loadMockState, saveMockState } from "@/lib/living-journey/sessionMock";
import { DEFAULT_THEME_ID, THEME_OPTIONS } from "@/lib/living-journey/worldTemplates";
import { labPath, missionPath } from "@/lib/living-journey/labRoutes";
import {
  chapterProgress,
  deriveJourney,
  initialMockState,
  missionId,
  missionState,
  nextChapterRow,
} from "@/lib/living-journey/progress";

/**
 * Living Journey Design Lab — P1 / P1B.
 *
 * An isolated, Platform Admin-only prototype of the Living Journey experience.
 * Everything it shows comes from local synthetic fixtures; it never reads a
 * Journey or JourneyEnrollment, never writes progress, and never calls an agent,
 * a player, an award or a backend command.
 *
 * The URL is the source of truth for *where you are*:
 *   /living-journey-preview                     journey overview
 *   /living-journey-preview/:chapterKey         one chapter, directly linkable
 *   /living-journey-preview/:chapterKey/:missionKey   that chapter's Decision Theater
 * `?fixture=` keeps the loaded synthetic journey in the link, so refresh, back,
 * forward and a pasted URL all land in the same place. Navigating never changes
 * progress, eligibility or the recommended resume point — only finishing a
 * mission in the theater does that, and only in this tab.
 */

const BASE = "/living-journey-preview";

const compactViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

export default function LivingJourneyPreview() {
  const navigate = useNavigate();
  const { chapterKey, missionKey } = useParams();
  const [searchParams] = useSearchParams();
  const requestedFixture = searchParams.get("fixture");
  // Presentation only: which Living World the overview is drawn in, and an optional
  // synthetic chapter count for checking the composition. Neither touches progress.
  const themeId = searchParams.get("theme") || DEFAULT_THEME_ID;
  const layoutParam = searchParams.get("labLayout");
  const layoutCount = layoutParam === null ? undefined : Number(layoutParam);
  // A synthetic activity count for the open chapter, so the adaptive spatial
  // layout can be checked at 0, 1, 3 … 60 without touching a fixture.
  const activitiesParam = searchParams.get("labActivities");
  const labActivities = activitiesParam === null ? undefined : Number(activitiesParam);
  // Which plate a chapter is drawn on: its framed view of the overview, or a
  // stand-in second image, so the two-asset transition can be validated.
  const chapterPlate = searchParams.get("labPlate") === "standin" ? "standin" : "crop";

  const fixture = useMemo(
    () => fixtureById(requestedFixture || primaryFixture().id),
    [requestedFixture]
  );

  const [mock, setMock] = useState(() => loadMockState(fixture));
  const [recapKey, setRecapKey] = useState(null);
  // The lab's view mode is URL-addressable like its other design switches, so a
  // narrow viewport can be inspected in the world view it would otherwise default
  // away from. Nothing outside the lab reads this parameter.
  const [mode, setMode] = useState(() =>
    searchParams.get("labView") === "world" ? "world" : compactViewport() ? "list" : "world"
  );
  const [briefed, setBriefed] = useState([]);
  // Which mission the chapter panel is showing. Selection is presentation only —
  // it is never part of the URL and never changes progress.
  const [selectedMissionKey, setSelectedMissionKey] = useState(null);
  // The overview's own selection, kept here so returning from a chapter restores
  // the destination the learner was on instead of resetting to the recommendation.
  const [overviewSelection, setOverviewSelection] = useState(null);

  // A different synthetic journey has its own mock progress.
  useEffect(() => {
    setMock(loadMockState(fixture));
    setRecapKey(null);
    setBriefed([]);
  }, [fixture]);

  useEffect(() => {
    setSelectedMissionKey(null);
  }, [chapterKey]);

  const derived = useMemo(() => deriveJourney(fixture, mock), [fixture, mock]);
  const row = chapterKey ? derived.rowFor(chapterKey) : null;
  const mission =
    row && missionKey
      ? (row.chapter.missions || []).find((m) => m.key === missionKey) || null
      : null;
  const showingRecap = !!row && recapKey === row.chapter.key && !missionKey;
  const missionStatus = row && mission ? missionState(row, mission, mock) : null;
  // A locked activity inside an open chapter is still locked: neither the panel
  // nor a pasted URL can open it.
  const canLaunch = !!row && !!mission && missionStatus !== "locked";
  const index = row ? derived.rows.findIndex((r) => r.chapter.key === row.chapter.key) : -1;

  // Design Lab only: the open chapter at a synthetic activity count. It is a copy
  // of the row for this render — the fixture, the gates and the mock progress are
  // untouched, and the count is carried in the URL so it survives a refresh.
  const chapterRow = useMemo(() => {
    if (!row || labActivities === undefined) return row;
    const chapter = {
      ...row.chapter,
      missions: Array.from({ length: labActivities }, (_, i) => ({
        key: `lab-activity-${i + 1}`,
        title: `Synthetic activity ${i + 1}`,
        kind: "course",
        required: true,
      })),
    };
    // Progress is derived from the chapter's own activities, so the synthetic
    // chapter is counted the same way a real one is.
    return { ...row, chapter, progress: chapterProgress(chapter, mock) };
  }, [row, labActivities, mock]);

  // The URL carries the fixture, the theme and any layout test, so refresh,
  // back/forward and a pasted link all land in the same place. Every link is
  // built by the shared lab route contract, which is what keeps the theme on the
  // URL across the whole cycle instead of each button deciding for itself.
  const navContext = (overrides = {}) => ({
    fixture: overrides.fixture ?? fixture.id,
    theme: overrides.theme ?? themeId,
    layout: overrides.layout === undefined ? layoutCount : overrides.layout,
    activities: overrides.activities === undefined ? labActivities : overrides.activities,
    plate: overrides.plate === undefined ? chapterPlate : overrides.plate,
  });
  const withParams = (path, overrides = {}) => labPath(navContext(overrides), path);
  const overviewUrl = withParams(BASE);
  const chapterUrl = (key) => withParams(`${BASE}/${key}`);

  const openChapter = (key) => navigate(chapterUrl(key));
  const openMission = (key) => row && navigate(missionPath(row.chapter.key, key, navContext()));
  const goOverview = () => {
    setRecapKey(null);
    navigate(overviewUrl);
  };
  const returnToCurrent = () => {
    if (derived.recommendedKey) openChapter(derived.recommendedKey);
    else goOverview();
  };
  const changeFixture = (id) => navigate(withParams(BASE, { fixture: id }));
  const changeTheme = (id) => navigate(withParams(BASE, { theme: id }));
  const changeLayout = (value) => navigate(withParams(BASE, { layout: value === "" ? null : Number(value) }));
  const changeActivities = (value) =>
    navigate(withParams(BASE, { activities: value === "" ? null : Number(value) }));
  const changePlate = (value) =>
    navigate(withParams(BASE, { plate: value === "standin" ? "standin" : "crop" }));
  const resetFixture = () => {
    const fresh = initialMockState(fixture);
    setMock(fresh);
    saveMockState(fixture, fresh);
    setRecapKey(null);
    setBriefed([]);
    navigate(overviewUrl);
  };

  const finishMission = () => {
    if (!row || !mission) return;
    const nextMock = {
      ...mock,
      done: { ...mock.done, [missionId(row.chapter.key, mission.key)]: true },
    };
    setMock(nextMock);
    saveMockState(fixture, nextMock);

    // Returning from an activity puts the learner back in the chapter they came
    // from, in the theme they chose. The recap used to open itself the instant the
    // chapter completed, replacing Galactic Odyssey with the recap sheet — which
    // read as being thrown back into Continuum. It is still available, but only
    // from the chapter's own "Chapter recap" button, never automatically.
    // Replace, so Back leaves the mission instead of reopening a finished one.
    navigate(chapterUrl(row.chapter.key), { replace: true });
  };

  const dismissBriefing = () => {
    if (row) setBriefed((prev) => [...prev, row.chapter.key]);
  };

  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const showBriefing =
    !!row && !row.locked && !!row.chapter.briefing && !briefed.includes(row.chapter.key);

  return (
    <div className="min-h-screen bg-background pb-6">
      <DesignLabBar
        fixtures={FIXTURES}
        fixtureId={fixture.id}
        onFixtureChange={changeFixture}
        onReset={resetFixture}
        themes={THEME_OPTIONS}
        themeId={themeId}
        onThemeChange={changeTheme}
        layoutValue={layoutCount === undefined ? "" : String(layoutCount)}
        onLayoutChange={changeLayout}
        activitiesValue={labActivities === undefined ? "" : String(labActivities)}
        onActivitiesChange={changeActivities}
        plateValue={chapterPlate}
        onPlateChange={changePlate}
      />

      {/* Design Lab only. Nothing in the learner experience mounts this. */}
      <div className="mx-auto flex max-w-[1400px] justify-end px-4 pt-2 sm:px-6">
        <button
          type="button"
          onClick={() => setShowDiagnostics((value) => !value)}
          aria-pressed={showDiagnostics}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border px-2.5 text-[11px] font-semibold text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
        >
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          Performance
        </button>
      </div>

      {showDiagnostics && <AtlasDiagnostics onClose={() => setShowDiagnostics(false)} />}

      {!chapterKey && (
        <JourneyOverview
          fixture={fixture}
          derived={derived}
          state={mock}
          themeId={themeId}
          layoutCount={layoutCount}
          initialMode={mode}
          initialSelectedKey={overviewSelection}
          onSelectionChange={setOverviewSelection}
          onOpenChapter={openChapter}
        />
      )}

      {chapterKey && !row && (
        <div className="mx-auto max-w-2xl px-6 py-16 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Chapter not found
          </p>
          <h1 className="mt-2 text-xl font-extrabold tracking-tight">
            This journey has no chapter called “{chapterKey}”
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The link points at a milestone that is not configured in the loaded synthetic journey.
            Nothing was changed. Pick a chapter from the overview, or continue where the journey
            recommends.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={goOverview}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold"
            >
              <Compass className="h-3.5 w-3.5" /> Journey overview
            </button>
            {derived.recommendedKey && (
              <button
                type="button"
                onClick={returnToCurrent}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 text-xs font-semibold text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Current chapter
              </button>
            )}
          </div>
        </div>
      )}

      {row && showingRecap && (
        <ChapterRecap
          row={row}
          derived={derived}
          nextRow={nextChapterRow(derived, row.chapter.key)}
          onOverview={goOverview}
          onNextChapter={openChapter}
          onPreviewChapter={openChapter}
        />
      )}

      {canLaunch && !showingRecap && (
        <DecisionTheater
          chapter={row.chapter}
          mission={mission}
          status={missionStatus}
          themeId={themeId}
          onBack={() => navigate(chapterUrl(row.chapter.key))}
          onComplete={finishMission}
        />
      )}

      {chapterRow && !showingRecap && !canLaunch && (
        <ChapterPage
          row={chapterRow}
          derived={derived}
          state={mock}
          themeId={themeId}
          chapterPlate={chapterPlate}
          mode={mode}
          onModeChange={setMode}
          selectedMissionKey={missionKey || selectedMissionKey}
          onSelectMission={setSelectedMissionKey}
          onOpenMission={openMission}
          onOverview={goOverview}
          onSelectChapter={openChapter}
          onPrev={() => index > 0 && openChapter(derived.rows[index - 1].chapter.key)}
          onNext={() =>
            index >= 0 && index < derived.rows.length - 1 && openChapter(derived.rows[index + 1].chapter.key)
          }
          onReturnToCurrent={returnToCurrent}
          showBriefing={showBriefing}
          onDismissBriefing={dismissBriefing}
          onReviewRecap={() => setRecapKey(row.chapter.key)}
        />
      )}
    </div>
  );
}
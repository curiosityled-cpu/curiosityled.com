import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Compass, LayoutList, Map, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ProgressRing from "@/components/living-journey/ProgressRing";
import { ProgressBar } from "@/components/living-journey/MissionBadges";
import ChapterNavigator from "@/components/living-journey/ChapterNavigator";
import ChapterBriefing from "@/components/living-journey/ChapterBriefing";
import ThemedChapterWorld from "@/components/living-journey/ThemedChapterWorld";
import MissionList from "@/components/living-journey/MissionList";
import MissionPanel from "@/components/living-journey/MissionPanel";
import { missionState, nextMission } from "@/lib/living-journey/progress";
import { chapterWorldFor, withChapterZones } from "@/lib/living-journey/chapterWorld";
import SpatialChapterWorld from "@/components/living-journey/spatial/SpatialChapterWorld";
import AtlasChapterWorld from "@/components/living-journey/atlas/AtlasChapterWorld";
import { ATLAS_THEME_ID, atlasChapterFor } from "@/lib/living-journey/atlas/scene";
import { currentViewport, spatialChapterFor } from "@/lib/living-journey/spatial/plan";
import { preloadEnvironment } from "@/lib/living-journey/spatial/environments";

/**
 * One reusable chapter page. Every chapter in every fixture is rendered by this
 * template: the narrative, the world, the hotspots and the missions all come from
 * the chapter's own configuration.
 *
 * Layout priority is the environment. The chapter's masthead is deliberately
 * short, the chapter rail is the only chrome above the world, and the world takes
 * roughly two thirds of the desktop content width with the contextual mission
 * panel beside it. On a narrow screen the world still comes first, so the
 * environment is what opens the chapter.
 */
export default function ChapterPage({
  row,
  derived,
  state,
  themeId,
  chapterPlate,
  mode,
  onModeChange,
  selectedMissionKey,
  onSelectMission,
  onOpenMission,
  onOverview,
  onSelectChapter,
  onPrev,
  onNext,
  onReturnToCurrent,
  showBriefing,
  onDismissBriefing,
  onReviewRecap,
}) {
  const { chapter, progress, locked } = row;
  const missions = chapter.missions || [];
  const index = derived.rows.findIndex((r) => r.chapter.key === chapter.key);

  // The Living Atlas theme the learner chose decides this chapter's environment.
  // The chapter's region is resolved through the same placement the overview used,
  // so entering a destination lands in that destination — the legacy worldId no
  // longer picks the artwork. Presentation only: nothing here touches progress.
  // Continuum is drawn by the shared spatial engine. Every other theme gets null
  // here and keeps the chapter view it already had, untouched.
  const spatial = useMemo(
    () => spatialChapterFor(row, themeId, { viewport: currentViewport(), chapterPlate }),
    [row, themeId, chapterPlate]
  );

  // Galactic Odyssey draws the chapter as a planetary surface generated from its
  // own key. The six other themes are untouched and keep their existing view.
  //
  // The Design Lab can pin a chapter to a biome with `labBiome=oceanic`, so any
  // world — including one no fixture chapter lands in — can be inspected and
  // captured. It changes which reusable profile the seed composes with, never the
  // terrain generator or the chapter's activities.
  const labBiome = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("labBiome");
  }, []);

  const atlas = useMemo(
    () =>
      themeId === ATLAS_THEME_ID
        ? atlasChapterFor(row, {
            viewport: currentViewport(),
            identity: labBiome ? { profile: labBiome } : undefined,
          })
        : null,
    [row, themeId, labBiome]
  );

  const chapterWorld = useMemo(
    () => (spatial || atlas ? null : chapterWorldFor(row, derived.rows, themeId)),
    [row, derived.rows, themeId, spatial, atlas]
  );

  // Activity pins are derived from this chapter's own activities, so the geometry
  // is never borrowed from another world's coordinates.
  const themedRow = useMemo(() => {
    if (atlas) return withChapterZones(row, atlas.hotspots);
    if (spatial) return withChapterZones(row, spatial.hotspots);
    return chapterWorld ? withChapterZones(row, chapterWorld.zones) : row;
  }, [row, chapterWorld, spatial, atlas]);

  const hotspots = themedRow.chapter.hotspots || [];
  const hasWorld = !!atlas || !!spatial || !!chapterWorld?.template?.image;

  // Warm the plate the learner is most likely to open next, so travel does not
  // wait on the network. It never blocks navigation.
  useEffect(() => {
    if (!spatial) return;
    const nextRow = derived.rows[index + 1];
    if (nextRow) preloadEnvironment(spatialChapterFor(nextRow, themeId, { chapterPlate })?.environment);
  }, [spatial, derived.rows, index, themeId, chapterPlate]);

  // If the environment's artwork is missing or fails to load, the chapter falls
  // back to its list — the same missions, reachable and readable, nothing lost.
  const [artworkFailed, setArtworkFailed] = useState(false);
  // Which configured place in the world is selected. Selection is presentation
  // only: never part of the URL, and never a change to progress or the
  // recommendation.
  const [zoneId, setZoneId] = useState(null);
  useEffect(() => {
    setArtworkFailed(false);
    setZoneId(null);
  }, [chapter.key]);

  const selectedZone = hotspots.find((zone) => zone.id === zoneId) || null;
  const worldMode = hasWorld && mode === "world";

  const activeMission =
    missions.find((m) => m.key === selectedMissionKey) ||
    nextMission(row, state) ||
    missions[0] ||
    null;
  const activeStatus = activeMission ? missionState(row, activeMission, state) : "locked";

  return (
    <div className="pb-10">
      {/* Persistent chapter rail: where this chapter sits, and the way to any other. */}
      <ChapterNavigator
        derived={derived}
        currentKey={chapter.key}
        recommendedKey={derived.recommendedKey}
        onSelect={onSelectChapter}
        onOverview={onOverview}
        onPrev={onPrev}
        onNext={onNext}
        onReturnToCurrent={onReturnToCurrent}
        readOnly={locked}
      />

      <header className="mx-auto max-w-[1400px] px-4 pt-3 sm:px-6 sm:pt-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Chapter {index + 1} of {derived.rows.length} · {chapter.range}
            </p>
            <h1 className="mt-1.5 text-[26px] font-extrabold leading-[1.1] tracking-tight sm:text-[32px]">
              {chapter.label}
            </h1>
            <p className="mt-2 max-w-[62ch] text-[13.5px] leading-relaxed text-muted-foreground">
              {chapter.objective}
            </p>
          </div>

          <div className="flex w-full items-center gap-4 sm:w-auto sm:gap-5">
            <ProgressRing
              value={derived.progress.percent}
              size={56}
              label="Journey"
              sublabel={`${derived.progress.chaptersComplete}/${derived.progress.chaptersTotal} chapters`}
            />
            <div className="min-w-[7.5rem]">
              <p className="text-[11px] font-semibold text-muted-foreground">Chapter progress</p>
              <p className="text-lg font-extrabold tabular-nums leading-tight">{progress.percent}%</p>
              <ProgressBar
                value={progress.percent}
                className="mt-1"
                tone={progress.complete ? "bg-emerald-500" : "bg-[#0202ff]"}
              />
              <p className="mt-1 text-[10.5px] font-medium text-muted-foreground">
                {progress.requiredCompleted}/{progress.requiredTotal} required
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {/* A chapter with nothing in it has no world to switch to, so it is not
              offered a control that would do nothing. */}
          {hasWorld && missions.length > 0 && (
            <div className="flex items-center rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Chapter view">
              <button
                type="button"
                onClick={() => onModeChange("world")}
                aria-pressed={mode === "world"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                  mode === "world" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Map className="h-3.5 w-3.5" /> World
              </button>
              <button
                type="button"
                onClick={() => onModeChange("list")}
                aria-pressed={mode === "list"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                  mode === "list" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutList className="h-3.5 w-3.5" /> List
              </button>
            </div>
          )}

          {progress.complete && (
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={onReviewRecap}>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Chapter recap
            </Button>
          )}

          {derived.recommendedKey && derived.recommendedKey !== chapter.key && (
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={onReturnToCurrent}>
              <Sparkles className="h-3.5 w-3.5" /> Return to current chapter
            </Button>
          )}

          <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={onOverview}>
            <Compass className="h-3.5 w-3.5" /> Journey overview
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] space-y-4 px-4 py-4 sm:px-6">
        {showBriefing && !locked && (
          <ChapterBriefing chapter={chapter} onDismiss={onDismissBriefing} />
        )}

        {missions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">Empty chapter</p>
            <h2 className="mt-1.5 text-lg font-extrabold tracking-tight">Nothing is configured here yet</h2>
            <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">
              {chapter.emptyNote ||
                "This milestone has no activities in the prototype. It is shown as empty rather than filled with invented work."}
            </p>
            <Button size="sm" variant="outline" className="mt-4 h-8 gap-1.5 text-xs" onClick={onOverview}>
              <Compass className="h-3.5 w-3.5" /> Back to overview
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)] lg:items-start">
            <div className="order-1 min-w-0">
              {artworkFailed && (
                <p className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold leading-snug text-amber-800">
                  This environment's artwork could not load, so the chapter is shown as a list. The
                  missions, progress and navigation are unchanged.
                </p>
              )}

              {worldMode && atlas ? (
                <AtlasChapterWorld
                  key={chapter.key}
                  plan={atlas}
                  row={row}
                  state={state}
                  selectedZoneId={zoneId}
                  onSelectZone={(pin) => setZoneId(pin.id)}
                  onSelectMission={onSelectMission}
                  onOpenMission={onOpenMission}
                  onOverview={onOverview}
                />
              ) : worldMode && spatial ? (
                <SpatialChapterWorld
                  key={chapter.key}
                  plan={spatial}
                  row={row}
                  state={state}
                  selectedZoneId={zoneId}
                  onSelectZone={(pin) => setZoneId(pin.id)}
                  onSelectMission={onSelectMission}
                  onOpenMission={onOpenMission}
                  onOverview={onOverview}
                  onArtworkUnavailable={() => {
                    setArtworkFailed(true);
                    onModeChange("list");
                  }}
                />
              ) : worldMode && chapterWorld ? (
                <ThemedChapterWorld
                  world={chapterWorld}
                  row={themedRow}
                  state={state}
                  selectedZoneId={zoneId}
                  onSelectZone={(zone) => setZoneId(zone.id)}
                  onSelectMission={onSelectMission}
                  onOpenMission={onOpenMission}
                  onArtworkUnavailable={() => {
                    setArtworkFailed(true);
                    onModeChange("list");
                  }}
                />
              ) : (
                <MissionList
                  row={themedRow}
                  state={state}
                  selectedMissionKey={activeMission?.key}
                  onSelectMission={onSelectMission}
                  onOpenMission={onOpenMission}
                  readOnly={locked}
                  zone={selectedZone}
                  onClearZone={() => setZoneId(null)}
                />
              )}

            </div>

            <div className="order-2 lg:sticky lg:top-[8.5rem]">
              <MissionPanel
                row={themedRow}
                mission={activeMission}
                status={activeStatus}
                readOnly={locked}
                onOpenMission={onOpenMission}
                onReturnToCurrent={onReturnToCurrent}
                activeZoneId={zoneId}
              />
            </div>
          </div>
        )}

        {chapter.summary && (
          <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">{chapter.summary}</p>
        )}
      </div>
    </div>
  );
}
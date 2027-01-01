import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Compass, Info } from "lucide-react";
import JourneyMasthead from "@/components/living-journey/JourneyMasthead";
import LivingWorldCanvas from "@/components/living-journey/LivingWorldCanvas";
import DestinationPanel from "@/components/living-journey/DestinationPanel";
import OverviewList from "@/components/living-journey/OverviewList";
import MobileWorldDeck from "@/components/living-journey/MobileWorldDeck";
import StoryPortal from "@/components/living-journey/StoryPortal";
import { CHIP_TONE, destinationCopy } from "@/lib/living-journey/destinationCopy";
import { buildWorld, groupForChapter, slotForChapter, syntheticRows } from "@/lib/living-journey/worldPlacement";
import { routeBetween, spineFor, toPathD } from "@/lib/living-journey/livingPath";
import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";
import AtlasJourneyOverview from "@/components/living-journey/atlas/AtlasJourneyOverview";
import { ATLAS_THEME_ID } from "@/lib/living-journey/atlas/scene";

/**
 * The Living Atlas.
 *
 * One world, every chapter standing in it as a place, and a panel that answers
 * "what is here and what do I do next". Selection and recommendation are separate:
 * exploring never moves the recommendation, and nothing here changes progress.
 *
 * Placement is presentation only. A chapter's availability still comes from its own
 * gate in the fixture, so a place may sit before another and still be closed.
 */
const compactViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

const LEGEND = [
  { tone: "completed", label: "Closed" },
  { tone: "current", label: "Where you are" },
  { tone: "available", label: "Open" },
  { tone: "locked", label: "Not open yet" },
  { tone: "empty", label: "No activities" },
];

const FALLBACK_NOTICE = {
  "no-template": "No theme is selected, so the journey is shown as a list. Choosing a theme in the Design Lab draws it as a world.",
  "no-artwork": "This theme has no artwork available, so the journey is shown as a list.",
  "no-regions": "This theme has no calibrated places yet, so the journey is shown as a list.",
  "no-chapters": "This journey has no chapters configured, so there is nowhere to place a destination.",
};

export default function JourneyOverview({
  fixture,
  derived,
  state,
  themeId,
  layoutCount,
  initialSelectedKey,
  initialMode,
  onSelectionChange,
  onOpenChapter,
}) {
  const reduceMotion = useReducedMotion();
  const template = worldTemplateFor(themeId);

  const isLayoutTest = layoutCount !== undefined && layoutCount !== null;
  const rows = useMemo(
    () => (isLayoutTest ? syntheticRows(derived.rows, layoutCount) : derived.rows),
    [derived.rows, layoutCount, isLayoutTest]
  );

  const world = useMemo(() => buildWorld(rows, template), [rows, template]);
  const firstKey = rows[0]?.chapter.key || null;

  // The learner's last selection is restored when they come back from a chapter,
  // so returning to the world puts them where they left it rather than at the
  // recommendation. Zoom is deterministic from the theme, so it restores too.
  const [selectedKey, setSelectedKey] = useState(() => {
    const wanted = initialSelectedKey || derived.recommendedKey || firstKey;
    return rows.some((row) => row.chapter.key === wanted)
      ? wanted
      : derived.recommendedKey || firstKey;
  });
  // A caller may ask for the world explicitly — the Design Lab does, so the
  // World view can be validated on a phone without depending on a tap.
  const [mode, setMode] = useState(() =>
    initialMode === "world" || initialMode === "list"
      ? initialMode
      : compactViewport()
        ? "list"
        : "world"
  );
  const [artworkFailed, setArtworkFailed] = useState(false);
  const [portal, setPortal] = useState(null);
  // The camera push toward a chosen destination. Only the migrated theme travels;
  // it is guarded so repeated clicks cannot start two transitions.
  const [push, setPush] = useState(null);
  const pushGuard = useRef(false);

  // A different journey or a layout test: keep the same chapter selected when it
  // still exists, otherwise fall back to the recommendation.
  useEffect(() => {
    if (!rows.some((row) => row.chapter.key === selectedKey)) {
      setSelectedKey(derived.recommendedKey && rows.some((r) => r.chapter.key === derived.recommendedKey)
        ? derived.recommendedKey
        : firstKey);
    }
  }, [rows, selectedKey, derived.recommendedKey, firstKey]);

  useEffect(() => {
    setArtworkFailed(false);
  }, [template?.id]);

  const group = world.ok ? groupForChapter(world, selectedKey) : null;
  const entry = world.ok ? slotForChapter(world, selectedKey) : null;
  const selectedRow = entry?.row || rows.find((row) => row.chapter.key === selectedKey) || null;
  const isCurrent = !!selectedRow && selectedRow.chapter.key === derived.recommendedKey;
  const copy = selectedRow ? destinationCopy(selectedRow, isCurrent, state) : null;

  const worldMode = mode === "world" && world.ok && !artworkFailed;

  const selectChapter = (key) => {
    setSelectedKey(key);
    onSelectionChange?.(key);
  };

  const returnToCurrent = () => {
    if (derived.recommendedKey) selectChapter(derived.recommendedKey);
  };

  /**
   * Entering is one explicit action. Navigation is scheduled first, so a failed or
   * unavailable animation can never keep the learner out of the chapter.
   */
  const enterChapter = (key) => {
    if (isLayoutTest) return;
    const target = key || selectedKey;
    if (!target) return;
    const placed = slotForChapter(world, target);
    const go = () => onOpenChapter(target);

    if (reduceMotion || !world.ok || !placed) {
      go();
      return;
    }
    // One transition at a time: a second click cannot start a second travel.
    if (pushGuard.current) return;

    // Continuum travels. The camera moves toward the destination's focal anchor
    // while the portal traces the path, and the chapter opens on the same beat so
    // the environment arrives where the eye already is.
    const spatialTheme = template?.id === "continuum";
    pushGuard.current = true;
    if (spatialTheme) setPush({ x: placed.slot.x, y: placed.slot.y, scale: 1.22 });
    window.setTimeout(() => {
      pushGuard.current = false;
      setPush(null);
    }, 1200);

    window.setTimeout(go, spatialTheme ? 420 : 160);
    try {
      // The portal traces the Living Path from where the learner is to the place
      // they chose, then opens on it.
      const fromEntry = slotForChapter(world, derived.recommendedKey) || placed;
      const routeD =
        fromEntry.slot.id === placed.slot.id
          ? null
          : toPathD(
              routeBetween(template, spineFor(template), fromEntry.slot, placed.slot),
              template.width,
              template.height
            );
      setPortal({
        image: template.image,
        x: placed.slot.x,
        y: placed.slot.y,
        d: routeD,
        w: template.width,
        h: template.height,
      });
      window.setTimeout(() => setPortal(null), 320);
    } catch {
      // The portal is decoration; navigation is already scheduled.
    }
  };

  /**
   * What clicking a destination does, everywhere in the overview: it enters.
   * Selection is not a confirmation step — a click on an accessible place opens
   * that place. A locked chapter is selected instead, so its panel states the
   * gate, and the click never bypasses eligibility.
   */
  const activateChapter = (key) => {
    selectChapter(key);
    const target = rows.find((row) => row.chapter.key === key);
    if (!target || target.status === "locked") return;
    enterChapter(key);
  };

  const enterNote = isLayoutTest
    ? "Layout test: these destinations are synthetic repeats for checking composition. Entering is disabled."
    : null;

  const groupIndex = group ? world.groups.findIndex((g) => g.index === group.index) : 0;
  const prevGroup = world.ok && groupIndex > 0 ? world.groups[groupIndex - 1] : null;
  const nextGroup = world.ok && groupIndex < world.groups.length - 1 ? world.groups[groupIndex + 1] : null;

  /**
   * Feedback for genuine progress changes only: when a chapter's completed count
   * rises between renders, that destination lights once. Nothing here can create
   * progress — the fixtures and `progress.js` remain the only source of truth.
   */
  const completedRef = useRef(null);
  const [flashKey, setFlashKey] = useState(null);

  useEffect(() => {
    const next = {};
    derived.rows.forEach((entry) => {
      next[entry.chapter.key] = entry.progress?.completed ?? 0;
    });
    const previous = completedRef.current;
    completedRef.current = next;
    if (!previous || reduceMotion) return undefined;

    const grown = Object.keys(next).find(
      (key) => previous[key] !== undefined && next[key] > previous[key]
    );
    if (!grown) return undefined;

    setFlashKey(grown);
    const timer = window.setTimeout(() => setFlashKey(null), 1400);
    return () => window.clearTimeout(timer);
  }, [derived.rows, reduceMotion]);

  // Galactic Odyssey is drawn by the Living Atlas engine: the journey is a star
  // system rather than a plate with pins. It is another presentation of the same
  // rows, so progress, eligibility and the recommendation are untouched.
  if (template?.id === ATLAS_THEME_ID) {
    return (
      <AtlasJourneyOverview
        fixture={fixture}
        derived={derived}
        state={state}
        themeId={themeId}
        layoutCount={layoutCount}
        initialSelectedKey={initialSelectedKey}
        onSelectionChange={onSelectionChange}
        onOpenChapter={onOpenChapter}
        mode={mode}
        onModeChange={setMode}
      />
    );
  }

  return (
    <div className="pb-10">
      <JourneyMasthead
        fixture={fixture}
        derived={derived}
        mode={mode}
        onModeChange={setMode}
        canShowWorld={world.ok}
        themeLabel={template?.label || "Neutral"}
      />

      <p className="sr-only" aria-live="polite">
        {selectedRow
          ? `Selected ${selectedRow.chapter.label}. ${copy.chip}. ${copy.detail}.`
          : "No destination selected."}
      </p>

      {isLayoutTest && (
        <div className="mx-auto mt-3 max-w-[1400px] px-4 sm:px-6">
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] font-semibold leading-snug text-amber-800">
            <Info className="mt-px h-3.5 w-3.5 shrink-0" />
            Layout test · {layoutCount} synthetic destinations. Fixtures, progress and eligibility are
            untouched and no chapter can be entered from here.
          </p>
        </div>
      )}

      {!world.ok && (
        <div className="mx-auto mt-3 max-w-[1400px] px-4 sm:px-6">
          <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[11.5px] leading-snug text-muted-foreground">
            <Info className="mt-px h-3.5 w-3.5 shrink-0" />
            {FALLBACK_NOTICE[world.reason] || "This journey is shown as a list."}
          </p>
        </div>
      )}

      {worldMode ? (
        <section className="mx-auto mt-3 max-w-[1400px] px-4 sm:px-6" aria-label="Living World">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="order-1 min-w-0">
              <div className="hidden lg:block">
                <LivingWorldCanvas
                  template={template}
                  group={group}
                  state={state}
                  selectedKey={selectedKey}
                  recommendedKey={derived.recommendedKey}
                  flashKey={flashKey}
                  focus={push}
                  onSelect={activateChapter}
                  onArtworkError={() => setArtworkFailed(true)}
                />
              </div>

              <div className="lg:hidden">
                <MobileWorldDeck
                  template={template}
                  group={group}
                  state={state}
                  selectedKey={selectedKey}
                  recommendedKey={derived.recommendedKey}
                  onSelect={selectChapter}
                  onActivate={activateChapter}
                  onReturnToCurrent={returnToCurrent}
                >
                  <DestinationPanel
                    row={selectedRow}
                    state={state}
                    isCurrent={isCurrent}
                    place={entry?.slot.place || entry?.slot.label}
                    onEnter={enterChapter}
                    onReturnToCurrent={returnToCurrent}
                    enterDisabled={isLayoutTest}
                    enterNote={enterNote}
                  />
                </MobileWorldDeck>
              </div>

              {/* More chapters than the world holds: pages over the same artwork. */}
              {world.groups.length > 1 && (
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => prevGroup && selectChapter(prevGroup.slots[0].row.chapter.key)}
                    disabled={!prevGroup}
                    className="inline-flex h-9 items-center rounded-lg px-2 text-[11.5px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40"
                  >
                    Previous places
                  </button>
                  <p className="text-[11px] font-semibold text-muted-foreground">{group?.label}</p>
                  <button
                    type="button"
                    onClick={() => nextGroup && selectChapter(nextGroup.slots[0].row.chapter.key)}
                    disabled={!nextGroup}
                    className="inline-flex h-9 items-center rounded-lg px-2 text-[11.5px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40"
                  >
                    Next places
                  </button>
                </div>
              )}

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                {LEGEND.map((item) => (
                  <span
                    key={item.tone}
                    className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full border ${CHIP_TONE[item.tone]}`} />
                    {item.label}
                  </span>
                ))}
                <span className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                  <Compass className="h-3 w-3" />
                  Place shows the order of the year, never permission.
                </span>
              </div>
            </div>

            <div className="order-2 hidden lg:sticky lg:top-[7.5rem] lg:block">
              <DestinationPanel
                row={selectedRow}
                state={state}
                isCurrent={isCurrent}
                place={entry?.slot.place || entry?.slot.label}
                onEnter={enterChapter}
                onReturnToCurrent={returnToCurrent}
                enterDisabled={isLayoutTest}
                enterNote={enterNote}
              />
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-3" aria-label="Journey chapters">
          <OverviewList
            rows={rows}
            state={state}
            selectedKey={selectedKey}
            recommendedKey={derived.recommendedKey}
            onSelect={selectChapter}
            onEnter={enterChapter}
            enterDisabled={isLayoutTest}
            enterNote={enterNote}
          />
        </section>
      )}

      <p className="mx-auto mt-6 max-w-[1400px] px-4 text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Prototype note: progress, eligibility and completion in this Design Lab come from local synthetic
        fixtures. Nothing here reads or writes a learner record, and no award, certificate or backend
        command is triggered.
      </p>

      <StoryPortal portal={portal} />
    </div>
  );
}
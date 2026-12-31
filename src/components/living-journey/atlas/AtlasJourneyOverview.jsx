import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Compass, Info, Minus, Plus, RotateCcw } from "lucide-react";
import JourneyMasthead from "@/components/living-journey/JourneyMasthead";
import DestinationPanel from "@/components/living-journey/DestinationPanel";
import OverviewList from "@/components/living-journey/OverviewList";
import PlanetSphere from "./PlanetSphere";
import { systemScene } from "@/lib/living-journey/atlas/scene";
import { syntheticRows } from "@/lib/living-journey/worldPlacement";
import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";

/**
 * Level 1 — the star system.
 *
 * The whole development journey, drawn as a system: every chapter a planet, in
 * the journey's own order, on orbits that open outward as the journey grows. The
 * system is generated from the chapters present, so it is never a fixed number of
 * worlds and never a card grid wearing a space theme.
 *
 * Selection and progression are separate, exactly as in the world overview: the
 * Wayfinder marks the recommendation, and exploring never moves it.
 */

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const LEGEND = [
  { status: "completed", label: "Completed", dot: "bg-emerald-400" },
  { status: "current", label: "Next", dot: "bg-[#0202ff]" },
  { status: "available", label: "Open", dot: "bg-sky-300" },
  { status: "locked", label: "Not open yet", dot: "bg-white/30" },
  { status: "empty", label: "No activities", dot: "bg-amber-300" },
];

/** A stable, sparse star field — decoration only, never a destination. */
function useStarfield(seed = 7) {
  return useMemo(() => {
    let s = seed * 9301 + 49297;
    const next = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    return Array.from({ length: 110 }, () => ({
      x: next() * 100,
      y: next() * 100,
      r: 0.5 + next() * 1.4,
      o: 0.18 + next() * 0.62,
    }));
  }, [seed]);
}

export default function AtlasJourneyOverview({
  fixture,
  derived,
  state,
  themeId,
  layoutCount,
  initialSelectedKey,
  onSelectionChange,
  onOpenChapter,
  mode,
  onModeChange,
}) {
  const reduceMotion = useReducedMotion();
  const template = worldTemplateFor(themeId);
  const isLayoutTest = layoutCount !== undefined && layoutCount !== null;

  const rows = useMemo(
    () => (isLayoutTest ? syntheticRows(derived.rows, layoutCount) : derived.rows),
    [derived.rows, layoutCount, isLayoutTest]
  );

  const { system } = useMemo(() => systemScene(rows, { journeyKey: fixture?.journeyKey }), [rows, fixture]);

  // The system fills the stage by spreading its orbits, never by growing the
  // planets: a marker stays one comfortable hit area at every journey size.
  // Planets keep a fixed hit area, so the system fills the stage by spreading its
  // orbits — and it stops short of the edge, so no planet is ever half cut off.
  const spread = clamp(40 / Math.max(12, system.bounds.maxRadius), 0.32, 2.2);
  const placed = useMemo(
    () =>
      system.planets.map((planet) => ({
        ...planet,
        px: 50 + (planet.x - 50) * spread,
        py: 50 + (planet.y - 50) * spread,
      })),
    [system.planets, spread]
  );

  // A large system keeps every planet a comfortable hit area by drawing them a
  // little smaller — never by shrinking them out of reach.
  const planetSize = placed.length > 24 ? 34 : placed.length > 10 ? 40 : 44;

  const firstKey = rows[0]?.chapter.key || null;
  const [selectedKey, setSelectedKey] = useState(() => {
    const wanted = initialSelectedKey || derived.recommendedKey || firstKey;
    return rows.some((row) => row.chapter.key === wanted) ? wanted : firstKey;
  });
  const [view, setView] = useState({ z: 1, tx: 0, ty: 0 });
  const [travel, setTravel] = useState(null);
  const drag = useRef(null);
  const stageRef = useRef(null);
  const stars = useStarfield(system.planets.length + 3);

  useEffect(() => {
    if (!rows.some((row) => row.chapter.key === selectedKey)) {
      setSelectedKey(derived.recommendedKey || firstKey);
    }
  }, [rows, selectedKey, derived.recommendedKey, firstKey]);

  const selected = placed.find((planet) => planet.chapterKey === selectedKey) || null;
  const selectedRow = selected?.row || rows.find((row) => row.chapter.key === selectedKey) || null;
  const isCurrent = !!selectedRow && selectedRow.chapter.key === derived.recommendedKey;

  const select = (planet) => {
    setSelectedKey(planet.chapterKey);
    onSelectionChange?.(planet.chapterKey);
  };

  /**
   * Entering is one action. A locked chapter is selected instead, so its panel
   * states the gate and the click never bypasses eligibility.
   */
  const enter = (planet) => {
    if (!planet || isLayoutTest) return;
    select(planet);
    if (planet.locked) return;
    if (reduceMotion) {
      onOpenChapter(planet.chapterKey);
      return;
    }
    if (travel) return;
    setTravel(planet.chapterKey);
    setView({
      z: 2.2,
      tx: -(planet.px - 50) * 2.2,
      ty: -(planet.py - 50) * 2.2,
    });
    window.setTimeout(() => {
      setTravel(null);
      onOpenChapter(planet.chapterKey);
    }, 440);
  };

  const activate = (planet) => (planet.locked ? select(planet) : enter(planet));

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, tx: view.tx, ty: view.ty };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    const start = drag.current;
    if (!start || !stageRef.current) return;
    const box = stageRef.current.getBoundingClientRect();
    setView((current) => ({
      ...current,
      tx: start.tx + ((event.clientX - start.x) / box.width) * 100,
      ty: start.ty + ((event.clientY - start.y) / box.height) * 100,
    }));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const zoomBy = (factor) =>
    setView((current) => ({ ...current, z: clamp(current.z * factor, 0.7, 3) }));
  const resetView = () => setView({ z: 1, tx: 0, ty: 0 });

  const worldMode = mode === "world";
  const position = (planet) => ({ x: planet.px * 16, y: planet.py * 9 });
  const routePath = (route) => {
    const from = placed.find((p) => p.id === route.from);
    const to = placed.find((p) => p.id === route.to);
    if (!from || !to) return null;
    const a = position(from);
    const b = position(to);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    // Bow the line away from the centre so two routes never sit on one another.
    const dx = mx - 800;
    const dy = my - 450;
    const len = Math.hypot(dx, dy) || 1;
    const bow = route.kind === "concurrent" ? 26 : 54;
    const cx = mx + (dx / len) * bow;
    const cy = my + (dy / len) * bow;
    return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
  };

  return (
    <div className="pb-10">
      <JourneyMasthead
        fixture={fixture}
        derived={derived}
        mode={mode}
        onModeChange={onModeChange}
        canShowWorld
        themeLabel={template?.label || "Galactic Odyssey"}
      />

      <p className="sr-only" aria-live="polite">
        {selected
          ? `Selected ${selected.label}. ${selected.status}. ${selected.missionCount} activities.`
          : "No planet selected."}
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

      {worldMode ? (
        <section className="mx-auto mt-3 max-w-[1400px] px-4 sm:px-6" aria-label="Star system">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="order-1 min-w-0">
              <div
                ref={stageRef}
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#04060f] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.9)]"
                style={{ aspectRatio: "16 / 9", touchAction: "pan-y" }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              >
                {/* Stellar background: a deterministic field, no animation loop. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(60% 55% at 22% 28%, rgba(58,86,168,0.20), transparent 70%)," +
                      "radial-gradient(50% 50% at 78% 72%, rgba(120,64,150,0.16), transparent 70%)," +
                      "radial-gradient(40% 40% at 50% 50%, rgba(255,238,206,0.06), transparent 70%)",
                  }}
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {stars.map((star, index) => (
                    <span
                      key={index}
                      className="absolute rounded-full bg-white"
                      style={{
                        left: `${star.x}%`,
                        top: `${star.y}%`,
                        width: star.r,
                        height: star.r,
                        opacity: star.o,
                      }}
                    />
                  ))}
                </div>

                <div
                  className="absolute inset-0"
                  style={{
                    transform: `translate(${view.tx}%, ${view.ty}%) scale(${view.z})`,
                    transformOrigin: "center",
                    transition: reduceMotion ? "none" : "transform 440ms cubic-bezier(0.2,0.7,0.2,1)",
                  }}
                >
                  <svg
                    viewBox="0 0 1600 900"
                    preserveAspectRatio="xMidYMid meet"
                    className="absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    {/* Orbits: the journey's structure, not decoration. */}
                    {system.bands.map((band) => (
                      <ellipse
                        key={band.index}
                        cx="800"
                        cy="450"
                        rx={band.radius * spread * 16}
                        ry={band.radius * spread * 16 * (0.66 * 9) / 16}
                        fill="none"
                        stroke="rgba(255,255,255,0.09)"
                        strokeWidth="1"
                      />
                    ))}

                    {system.routes.map((route, index) => {
                      const d = routePath(route);
                      if (!d) return null;
                      const style =
                        route.kind === "optional"
                          ? { stroke: "rgba(255,214,140,0.5)", dash: "4 7", width: 1.2 }
                          : route.kind === "concurrent"
                            ? { stroke: "rgba(143,180,255,0.42)", dash: "2 8", width: 1.2 }
                            : route.kind === "transfer"
                              ? { stroke: "rgba(255,255,255,0.22)", dash: "7 6", width: 1.2 }
                              : { stroke: "rgba(255,255,255,0.3)", dash: null, width: 1.4 };
                      return (
                        <path
                          key={`${route.from}-${route.to}-${index}`}
                          d={d}
                          fill="none"
                          stroke={style.stroke}
                          strokeWidth={style.width}
                          strokeDasharray={style.dash || undefined}
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </svg>

                  {placed.map((planet) => (
                    <div
                      key={planet.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${planet.px}%`, top: `${planet.py}%` }}
                    >
                      <PlanetSphere
                        planet={planet}
                        size={planetSize}
                        positioned={false}
                        selected={planet.chapterKey === selectedKey}
                        recommended={planet.chapterKey === derived.recommendedKey}
                        onSelect={activate}
                        showLabel={
                          placed.length <= 10 ||
                          planet.chapterKey === selectedKey ||
                          planet.chapterKey === derived.recommendedKey
                        }
                      />
                    </div>
                  ))}
                </div>

                {/* Camera controls: always reachable, never in the way. */}
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg border border-white/15 bg-black/55 p-1 backdrop-blur">
                  <button
                    type="button"
                    onClick={() => zoomBy(1 / 1.25)}
                    aria-label="Zoom out"
                    className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomBy(1.25)}
                    aria-label="Zoom in"
                    className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={resetView}
                    aria-label="Reset the view"
                    className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="pointer-events-none absolute left-3 top-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
                    {system.bands.length} {system.bands.length === 1 ? "orbit" : "orbits"} ·{" "}
                    {placed.length} {placed.length === 1 ? "world" : "worlds"}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                {LEGEND.map((item) => (
                  <span
                    key={item.status}
                    className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                    {item.label}
                  </span>
                ))}
                <span className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                  <Compass className="h-3 w-3" aria-hidden="true" />
                  Orbit shows the order of the year, never permission.
                </span>
              </div>

              <div className="mt-2">
                <AtlasBreadcrumbInline
                  systemLabel={template?.label || "Galactic Odyssey"}
                  planetLabel={selected?.label}
                  sectorLabel={
                    selected ? system.bands[selected.band]?.label : undefined
                  }
                />
              </div>
            </div>

            <div className="order-2 lg:sticky lg:top-[7.5rem]">
              <DestinationPanel
                row={selectedRow}
                state={state}
                isCurrent={isCurrent}
                place={selected ? system.bands[selected.band]?.label : null}
                onEnter={() => selected && enter(selected)}
                onReturnToCurrent={() => {
                  const next = placed.find((p) => p.chapterKey === derived.recommendedKey);
                  if (next) select(next);
                }}
                enterDisabled={isLayoutTest}
                enterNote={
                  isLayoutTest
                    ? "Layout test: these destinations are synthetic repeats. Entering is disabled."
                    : null
                }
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
            onSelect={(key) => {
              setSelectedKey(key);
              onSelectionChange?.(key);
            }}
            onEnter={(key) => {
              const planet = placed.find((p) => p.chapterKey === key);
              if (planet) enter(planet);
            }}
            enterDisabled={isLayoutTest}
            enterNote={
              isLayoutTest
                ? "Layout test: these destinations are synthetic repeats. Entering is disabled."
                : null
            }
          />
        </section>
      )}

      <p className="mx-auto mt-6 max-w-[1400px] px-4 text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Prototype note: every planet is generated from its chapter's own stable key. Progress, eligibility
        and completion come from local synthetic fixtures; nothing here reads or writes a learner record.
      </p>
    </div>
  );
}

/** The location line, kept local because the system has no district segment. */
function AtlasBreadcrumbInline({ systemLabel, planetLabel, sectorLabel }) {
  return (
    <nav aria-label="Atlas location" className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
      <span className="px-1 py-0.5">{systemLabel}</span>
      <span className="opacity-40">›</span>
      <span className="px-1 py-0.5">{sectorLabel || "System"}</span>
      {planetLabel && (
        <>
          <span className="opacity-40">›</span>
          <span className="px-1 py-0.5 text-foreground" aria-current="page">
            {planetLabel}
          </span>
        </>
      )}
    </nav>
  );
}
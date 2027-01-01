import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, Compass, Info, Minus, Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { preloadMaterials } from "@/lib/living-journey/atlas/materials";
import JourneyMasthead from "@/components/living-journey/JourneyMasthead";
import DestinationPanel from "@/components/living-journey/DestinationPanel";
import OverviewList from "@/components/living-journey/OverviewList";
import PlanetSphere from "./PlanetSphere";
import { buildAtlasWorld } from "@/lib/living-journey/atlas/atlasWorld";
import SectorOverview from "./SectorOverview";
import { syntheticRows } from "@/lib/living-journey/worldPlacement";
import { worldTemplateFor } from "@/lib/living-journey/worldTemplates";
import { recall, remember } from "@/lib/living-journey/atlas/travel";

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

/**
 * A stable, sparse star field — decoration only, never a destination.
 *
 * Two layers: a dense field of pinpricks and a handful of brighter stars with
 * their own glow. Depth in a star field comes from that difference in scale, not
 * from more dots.
 */
function useStarfield(seed = 7) {
  return useMemo(() => {
    let s = seed * 9301 + 49297;
    const next = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const stars = Array.from({ length: 150 }, () => ({
      x: next() * 100,
      y: next() * 100,
      r: 0.4 + next() * 1.1,
      o: 0.14 + next() * 0.5,
    }));
    const bright = Array.from({ length: 26 }, () => ({
      x: next() * 100,
      y: next() * 100,
      r: 1.2 + next() * 1.6,
      o: 0.5 + next() * 0.45,
      tint: next() > 0.72 ? "rgba(196,214,255," : next() > 0.4 ? "rgba(255,242,222," : "rgba(255,255,255,",
    }));
    return { stars, bright };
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

  const stageRef = useRef(null);
  const [stage, setStage] = useState(null);
  const [activeSectorId, setActiveSectorId] = useState(null);

  // The stage the learner actually has. Capacity is measured from it, so a
  // narrow viewport opens the journey into sectors rather than shrinking the
  // targets a thumb has to hit.
  useEffect(() => {
    const element = stageRef.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box?.width) {
        setStage({ width: Math.round(box.width), height: Math.round(box.height) });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [mode]);

  const world = useMemo(
    () =>
      buildAtlasWorld(rows, {
        stage: stage || undefined,
        recommendedKey: derived.recommendedKey,
        journeyKey: fixture?.journeyKey,
      }),
    [rows, stage, derived.recommendedKey, fixture]
  );

  const activeSector =
    world.mode === "sectored"
      ? world.sectors.find((sector) => sector.id === activeSectorId) || null
      : null;
  const showingSectors = world.mode === "sectored" && !activeSector;

  // Orbits are normalised by the system generator, so the stage is filled by
  // opening rings rather than by scaling the whole scene: a marker stays one
  // comfortable hit area at every journey size, and no planet is ever clipped.
  const system = activeSector ? activeSector.system : world.system;
  const placed = system?.planets || [];
  const planetSize = system?.planetSize || world.planetSize;

  const firstKey = rows[0]?.chapter.key || null;
  const [selectedKey, setSelectedKey] = useState(() => {
    const wanted = initialSelectedKey || derived.recommendedKey || firstKey;
    return rows.some((row) => row.chapter.key === wanted) ? wanted : firstKey;
  });
  // Reverse travel: returning from a planet restores the camera the learner left,
  // and each sector keeps its own, so moving between sectors never loses their
  // place. The memory is session-only, so a fresh visit still opens wide.
  const viewKey = `system:${fixture?.journeyKey || "journey"}:${activeSectorId || "all"}`;
  const [view, setView] = useState(() => recall(viewKey) || { z: 1, tx: 0, ty: 0 });
  useEffect(() => {
    setView(recall(viewKey) || { z: 1, tx: 0, ty: 0 });
  }, [viewKey]);
  useEffect(() => {
    remember(viewKey, view);
  }, [viewKey, view]);
  const [travel, setTravel] = useState(null);
  const drag = useRef(null);
  const { stars, bright } = useStarfield((system?.planets.length || 0) + 3);

  useEffect(() => {
    if (!rows.some((row) => row.chapter.key === selectedKey)) {
      setSelectedKey(derived.recommendedKey || firstKey);
    }
  }, [rows, selectedKey, derived.recommendedKey, firstKey]);

  // The likely next destination is warmed here, so descending into it never
  // waits on a texture.
  useEffect(() => {
    const next = placed.find((planet) => planet.chapterKey === derived.recommendedKey);
    if (next?.identity?.biomeId) preloadMaterials([next.identity.biomeId]);
  }, [placed, derived.recommendedKey]);

  const recommendedPlanet =
    placed.find((planet) => planet.chapterKey === derived.recommendedKey) || null;
  const selected = placed.find((planet) => planet.chapterKey === selectedKey) || null;
  const selectedRow = selected?.row || rows.find((row) => row.chapter.key === selectedKey) || null;
  const isCurrent = !!selectedRow && selectedRow.chapter.key === derived.recommendedKey;

  const select = (planet) => {
    setSelectedKey(planet.chapterKey);
    onSelectionChange?.(planet.chapterKey);
  };

  /**
   * Opening a sector selects where the learner should look inside it — the
   * recommendation if it lives here, otherwise the sector's first chapter. It
   * opens a view; it does not unlock, complete or gate anything.
   */
  const openSector = (sector) => {
    const preferred = sector.chapterKeys.includes(derived.recommendedKey)
      ? derived.recommendedKey
      : sector.chapterKeys[0];
    setActiveSectorId(sector.id);
    setSelectedKey(preferred);
    onSelectionChange?.(preferred);
  };
  const closeSector = () => setActiveSectorId(null);

  /**
   * Entering is one action. A locked chapter is selected instead, so its panel
   * states the gate and the click never bypasses eligibility.
   */
  // A ref, not the `travel` state: two clicks in the same frame both read the
  // state from before the first one was applied, and the second transition
  // stacked on the first. The guard is what makes entry happen exactly once.
  const travelGuard = useRef(false);

  const enter = (planet) => {
    if (!planet || isLayoutTest) return;
    select(planet);
    if (planet.locked) return;
    if (reduceMotion) {
      onOpenChapter(planet.chapterKey);
      return;
    }
    if (travelGuard.current) return;
    travelGuard.current = true;
    setTravel(planet.chapterKey);
    setView({
      z: 2.2,
      tx: -(planet.x - 50) * 2.2,
      ty: -(planet.y - 50) * 2.2,
    });
    window.setTimeout(() => {
      travelGuard.current = false;
      setTravel(null);
      onOpenChapter(planet.chapterKey);
    }, 440);
  };

  const activate = (planet) => (planet.locked ? select(planet) : enter(planet));

  /**
   * Panning the system must not cost the learner their click.
   *
   * Capturing the pointer on pointerdown retargeted the release to the stage, so
   * the click never reached the planet button underneath and choosing a world
   * did nothing at all. A press only becomes a drag once it actually moves, and
   * only then is the pointer captured.
   */
  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      tx: view.tx,
      ty: view.ty,
      pointerId: event.pointerId,
      dragging: false,
    };
  };
  const onPointerMove = (event) => {
    const start = drag.current;
    if (!start || !stageRef.current) return;
    if (!start.dragging) {
      const moved = Math.abs(event.clientX - start.x) + Math.abs(event.clientY - start.y);
      if (moved < 4) return;
      start.dragging = true;
      event.currentTarget.setPointerCapture?.(start.pointerId);
    }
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
  const position = (planet) => ({ x: planet.x * 16, y: planet.y * 9 });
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
                className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#04060f] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.9)] sm:aspect-[16/9]"
                style={{ touchAction: "pan-y" }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              >
                {/* Stellar background: a deterministic field, no animation loop.
                    Depth is built from scale — a galactic band, two nebulae and
                    two star layers — rather than from more dots. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(76% 66% at 50% 50%, rgba(72,98,182,0.17), transparent 72%)," +
                      "radial-gradient(52% 58% at 16% 20%, rgba(94,62,170,0.20), transparent 68%)," +
                      "radial-gradient(58% 54% at 86% 80%, rgba(28,88,152,0.19), transparent 70%)," +
                      "linear-gradient(116deg, transparent 32%, rgba(150,178,255,0.06) 46%, rgba(214,196,255,0.05) 53%, transparent 68%)",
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
                  {bright.map((star, index) => (
                    <span
                      key={`b${index}`}
                      className="absolute rounded-full"
                      style={{
                        left: `${star.x}%`,
                        top: `${star.y}%`,
                        width: star.r,
                        height: star.r,
                        opacity: star.o,
                        background: `${star.tint}0.95)`,
                        boxShadow: `0 0 ${star.r * 4}px ${star.tint}0.55)`,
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
                  {/* The primary star. It is light, not a place: no ring, no
                      glyph, no label and no pointer — nothing a learner could
                      mistake for a destination, and it sits inside the closest
                      orbit where no chapter is ever placed. */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2"
                  >
                    <span
                      className={cn(
                        "absolute rounded-full",
                        !reduceMotion && "lj-star-breathe"
                      )}
                      style={{
                        left: -110,
                        top: -110,
                        width: 220,
                        height: 220,
                        background:
                          "radial-gradient(circle, rgba(255,247,228,0.52) 0%, rgba(255,214,152,0.20) 26%, rgba(126,158,255,0.10) 50%, transparent 72%)",
                        filter: "blur(5px)",
                      }}
                    />
                    <span
                      className="absolute rounded-full"
                      style={{
                        left: -17,
                        top: -17,
                        width: 34,
                        height: 34,
                        background:
                          "radial-gradient(circle, #ffffff 0%, #fff6e0 38%, #ffd79a 68%, rgba(255,196,120,0.35) 100%)",
                        boxShadow:
                          "0 0 18px rgba(255,236,198,0.95), 0 0 42px rgba(255,208,140,0.55)",
                      }}
                    />
                    <span
                      className="absolute"
                      style={{
                        left: -104,
                        top: -0.5,
                        width: 208,
                        height: 1.5,
                        background:
                          "linear-gradient(90deg, transparent, rgba(255,240,214,0.55), transparent)",
                        filter: "blur(0.6px)",
                      }}
                    />
                    <span
                      className="absolute"
                      style={{
                        left: -0.5,
                        top: -62,
                        width: 1.5,
                        height: 124,
                        background:
                          "linear-gradient(180deg, transparent, rgba(255,240,214,0.42), transparent)",
                        filter: "blur(0.6px)",
                      }}
                    />
                  </div>

                  <svg
                    viewBox="0 0 1600 900"
                    preserveAspectRatio="xMidYMid meet"
                    className="absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <filter id="lj-route-glow" x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Orbits: the journey's structure, not decoration. */}
                    {(system?.bands || []).map((band) => (
                      <ellipse
                        key={band.index}
                        cx="800"
                        cy="450"
                        rx={band.radius * 16}
                        ry={band.radius * 9 * 0.66}
                        fill="none"
                        stroke="rgba(255,255,255,0.09)"
                        strokeWidth="1"
                      />
                    ))}

                    {(system?.routes || []).map((route, index) => {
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
                      // The leg the learner is actually on is the one lit leg.
                      const isNextLeg = recommendedPlanet && route.to === recommendedPlanet.id;
                      return (
                        <g key={`${route.from}-${route.to}-${index}`}>
                          {isNextLeg && (
                            <path
                              d={d}
                              fill="none"
                              stroke="rgba(143,180,255,0.55)"
                              strokeWidth={2.6}
                              strokeLinecap="round"
                              filter="url(#lj-route-glow)"
                            />
                          )}
                          <path
                            d={d}
                            fill="none"
                            stroke={style.stroke}
                            strokeWidth={style.width}
                            strokeDasharray={style.dash || undefined}
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {placed.map((planet) => (
                    <div
                      key={planet.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${planet.x}%`, top: `${planet.y}%` }}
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

                {/* Level 0. Only when the journey cannot be one system at
                    accessible sizes: the sectors, and the journey's own order
                    continuing across their boundaries. */}
                {showingSectors && (
                  <SectorOverview
                    sectors={world.sectors}
                    links={world.links}
                    recommendedSectorId={world.recommendedSectorId}
                    capacity={world.capacity}
                    reduceMotion={reduceMotion}
                    onOpenSector={openSector}
                  />
                )}

                {/* Camera controls: always reachable, never in the way. A thumb
                    needs a full touch target on a phone; the mouse can use the
                    compact size. */}
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg border border-white/15 bg-black/55 p-1 backdrop-blur">
                  <button
                    type="button"
                    onClick={() => zoomBy(1 / 1.25)}
                    aria-label="Zoom out"
                    className="flex h-11 w-11 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomBy(1.25)}
                    aria-label="Zoom in"
                    className="flex h-11 w-11 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={resetView}
                    aria-label="Reset the view"
                    className="flex h-11 w-11 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Hidden on a phone: the camera controls own that corner at
                    that width, and the count is already in the breadcrumb. */}
                <div className="pointer-events-none absolute left-3 top-3 hidden sm:block">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
                    {showingSectors
                      ? `${world.sectors.length} sectors · ${rows.length} chapters`
                      : system?.mode === "packed"
                        ? `${placed.length} ${placed.length === 1 ? "world" : "worlds"} · packed field`
                        : `${system?.bands.length || 0} ${
                            system?.bands.length === 1 ? "orbit" : "orbits"
                          } · ${placed.length} ${placed.length === 1 ? "world" : "worlds"}`}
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

              {activeSector && (
                <button
                  type="button"
                  onClick={closeSector}
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold text-muted-foreground transition hover:bg-muted/50 hover:text-foreground sm:min-h-0 sm:py-1"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  All sectors
                </button>
              )}

              <div className="mt-2">
                <AtlasBreadcrumbInline
                  systemLabel={template?.label || "Galactic Odyssey"}
                  planetLabel={selected?.label}
                  sectorLabel={
                    activeSector
                      ? activeSector.label
                      : showingSectors
                        ? "Sectors"
                        : selected
                          ? system?.bands[selected.band]?.label
                          : undefined
                  }
                  onReturn={activeSector ? closeSector : undefined}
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
function AtlasBreadcrumbInline({ systemLabel, planetLabel, sectorLabel, onReturn }) {
  return (
    <nav aria-label="Atlas location" className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
      <span className="px-1 py-0.5">{systemLabel}</span>
      <span className="opacity-40">›</span>
      {onReturn ? (
        <button
          type="button"
          onClick={onReturn}
          className="rounded px-1 py-0.5 underline decoration-dotted underline-offset-2 transition hover:text-foreground"
        >
          {sectorLabel}
        </button>
      ) : (
        <span className="px-1 py-0.5">{sectorLabel || "System"}</span>
      )}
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
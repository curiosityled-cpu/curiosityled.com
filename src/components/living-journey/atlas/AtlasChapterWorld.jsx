import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/living-journey/spatial/geometry";
import AtlasBreadcrumb from "./AtlasBreadcrumb";
import SettlementMark from "./SettlementMark";
import { approachCanvas } from "@/lib/living-journey/atlas/planetRender";
import useSurfaceImage from "@/hooks/useSurfaceImage";
import * as diagnostics from "@/lib/living-journey/atlas/diagnostics";
import { structureSizeForZoom } from "@/lib/living-journey/atlas/settlements";
import { recall, remember } from "@/lib/living-journey/atlas/travel";
import useTravelController from "@/hooks/useTravelController";
import { lockedFilterFor, preloadSettlementArt, rimToneFor, shadowToneFor } from "@/lib/living-journey/atlas/settlementAssets";
import useAtlasMaterials from "@/hooks/useAtlasMaterials";
import { missionState, nextMission } from "@/lib/living-journey/progress";

/**
 * Levels 3–5 — the planetary world, its districts and its structures.
 *
 * The chapter's activities become settlements on the planet the learner chose, on
 * land the planet actually has, each drawn as a reusable structure rather than a
 * pin. Selecting an eligible structure opens it directly: there is no
 * confirmation step between choosing a destination and being in it.
 *
 * Districts exist because a hundred destinations on one screen is not a map. When
 * a chapter outgrows its first region the surface opens another, and the rail is
 * the way between them. Grouping never changes the chapter or activity hierarchy.
 */

export default function AtlasChapterWorld({
  plan,
  row,
  state,
  selectedZoneId,
  onSelectZone,
  onSelectMission,
  onOpenMission,
  onOverview,
}) {
  const reduceMotion = useReducedMotion();
  const sphereRef = useRef(null);
  // The map is drawn once per world and cached; it is the same terrain the
  // distant sphere and the approach body were projected from. The material tick
  // re-draws it the moment the world's albedo finishes decoding — procedurally
  // first, never waiting on a texture.
  const materialTick = useAtlasMaterials([plan.identity.biomeId]);
  // Coarse first, full-resolution when the browser is idle — and complete at once
  // when this world is already in the render cache, which is what repeat entry is.
  const surface = useSurfaceImage(plan.identity, 1280, materialTick);
  const surfaceImage = surface.url;

  // Six sprites, warmed once, so a district never paints before its buildings.
  useEffect(() => {
    preloadSettlementArt();
  }, []);

  const missions = row.chapter.missions || [];
  const states = useMemo(() => {
    const map = new Map();
    missions.forEach((mission) => map.set(mission.key, missionState(row, mission, state)));
    return map;
  }, [missions, row, state]);

  const nextKey = useMemo(() => nextMission(row, state)?.key || null, [row, state]);

  const districts = plan.districts || [];
  const firstDistrict = useMemo(() => {
    const withNext = districts.find((district) =>
      (plan.destinations || []).some(
        (destination) => destination.districtId === district.id && destination.missionKey === nextKey
      )
    );
    return withNext || districts[0] || null;
  }, [districts, plan.destinations, nextKey]);

  // Reverse travel: the region the learner was last in on this planet is where
  // they come back to, not the chapter's first region. Re-entering the planet
  // therefore restores the district instead of re-landing them somewhere else.
  const memoryKey = `district:${plan.chapterKey}`;
  const [districtId, setDistrictId] = useState(() => {
    const saved = recall(memoryKey);
    return districts.some((item) => item.id === saved) ? saved : null;
  });

  useEffect(() => {
    setDistrictId((current) =>
      districts.some((item) => item.id === current) ? current : firstDistrict?.id || null
    );
  }, [firstDistrict?.id, plan.chapterKey, districts]);

  const district = districts.find((item) => item.id === districtId) || firstDistrict;

  // Design Lab only: a no-op unless the lab has enabled diagnostics. Travel
  // between districts and back out to the planet are marked, not timed, so the
  // marker never becomes the cost it is measuring.
  useEffect(() => {
    diagnostics.mark("district.travel", { districtId });
  }, [districtId]);

  useEffect(() => {
    if (district?.id) remember(memoryKey, district.id);
  }, [district?.id, memoryKey]);
  const destinations = (plan.destinations || []).filter(
    (destination) => destination.districtId === district?.id
  );

  // The Design Lab can hold the approach body on screen (`labView=approach`), so
  // the level between orbit and surface can be inspected instead of racing an
  // 820ms descent.
  const holdApproach = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("labView") === "approach";
  }, []);

  /**
   * A planet the learner has already stood on is a place to come back to, not a
   * place to fall into again. Its frame is remembered, so returning from an
   * activity or from the Star System restores the exact camera instead of replaying
   * a 900ms descent the learner has already watched.
   */
  const cameraKey = `camera:${plan.chapterKey}`;
  const restoredCamera = useMemo(() => recall(cameraKey), [cameraKey]);
  const [departing, setDeparting] = useState(false);
  // Departure is a shorter beat than arrival, so the overlay runs at its own tempo.
  const overlayMs = departing ? 380 : 820;

  // Descending: the approach body — a genuinely higher-resolution render of the
  // same world — grows and resolves into the surface beneath it. Reduced motion
  // skips straight to the map, and a restored visit has nothing to descend into.
  const [descending, setDescending] = useState(
    holdApproach || (!reduceMotion && !restoredCamera)
  );
  const [descendStyle, setDescendStyle] = useState(
    holdApproach ? { transform: "scale(1)", opacity: 1 } : { transform: "scale(0.55)", opacity: 1 }
  );

  useEffect(() => {
    if (reduceMotion || restoredCamera) return;
    setDescending(true);
    setDescendStyle({ transform: "scale(0.55)", opacity: 1 });
  }, [plan.chapterKey, reduceMotion, restoredCamera]);

  useEffect(() => {
    if (!descending) return undefined;
    const canvas = sphereRef.current;
    if (canvas && district) {
      // The body is turned so the district being landed in is the face of the
      // planet the learner actually sees. Before this, the approach showed
      // whatever hemisphere the world's own rotation happened to put forward,
      // which had no relationship to where the learner was going — the geography
      // was continuous in the data and unrecognizable on the screen.
      const source = approachCanvas(plan.identity, 460, { u: district.x, v: district.y });
      if (source) {
        canvas.width = source.width;
        canvas.height = source.height;
        canvas.getContext("2d").drawImage(source, 0, 0);
      }
    }
    if (holdApproach) {
      setDescendStyle({ transform: "scale(1)", opacity: 1 });
      return undefined;
    }
    // Departure drives the same overlay backwards and owns its own timing, so it
    // must never be auto-hidden by the arrival timer.
    if (departing) return undefined;
    const raf = window.requestAnimationFrame(() =>
      setDescendStyle({ transform: "scale(3.1)", opacity: 0 })
    );
    const timer = window.setTimeout(() => setDescending(false), 820);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [descending, departing, holdApproach, plan.identity, district?.id]);

  /**
   * The camera frames a district by scaling the map inside its own box, never by
   * moving a layer around: a background is always at least the size of the box, so
   * framing can never leave a gap beside the world.
   *
   * The zoom is capped by the structures actually being drawn. A camera zoomed to
   * `z` shows exactly `1/z` of the surface, so a district whose outermost building
   * sits `d` away from its centre needs `z` no greater than `1 / (2d)`. The plan
   * already frames a district on its own buildings; this restates the guarantee
   * against the positions being rendered, because a destination outside the frame
   * is not a cosmetic defect — it is an activity the learner cannot reach.
   */
  const fitZoom = (() => {
    if (!destinations.length) return 3;
    let minX = 100;
    let maxX = 0;
    let minY = 100;
    let maxY = 0;
    destinations.forEach((destination) => {
      if (destination.x < minX) minX = destination.x;
      if (destination.x > maxX) maxX = destination.x;
      if (destination.y < minY) minY = destination.y;
      if (destination.y > maxY) maxY = destination.y;
    });
    const width = (maxX - minX) / 100 + 0.14;
    const height = (maxY - minY) / 100 + 0.14;
    return Math.min(3, Math.max(1, 1 / Math.max(width, height, 0.001)));
  })();

  // The district's own frame, already capped by the buildings actually drawn.
  const districtZoom = Math.min(Math.max(1, district?.zoom || 1), fitZoom);

  /**
   * One travel controller owns the camera for every scale change on this planet:
   * descent, district travel, settlement approach and reverse travel. It
   * interpolates surface coordinates — longitude, latitude, zoom — rather than
   * swapping pictures, so the geography under the camera is continuous by
   * construction: there is one field, and the camera slides across it.
   */
  const { camera, travelling, travelTo, settle } = useTravelController({ reducedMotion: reduceMotion });
  const zoom = camera.zoom;

  /**
   * The material tick swaps the map for its textured version the moment the biome's
   * albedo finishes decoding. Freezing that swap while the camera is moving keeps a
   * texture arriving late from reading as the world changing underneath the learner
   * mid-flight; it lands the instant travel settles.
   */
  const heldImage = useRef(surfaceImage);
  if (!travelling) heldImage.current = surfaceImage;
  const mapImage = travelling ? heldImage.current : surfaceImage;

  /**
   * First entry descends from the whole world into the landing region; every later
   * change of district is a camera move across the surface. Both run through the
   * same controller, so neither re-initialises terrain or the selected planet.
   */
  const entered = useRef(false);
  useEffect(() => {
    if (!district) return;
    const target = { u: district.x, v: district.y, zoom: districtZoom };
    // Only a settled frame is worth remembering: restoring a mid-flight one would
    // drop the learner somewhere they never chose to be.
    const settleHere = () => remember(cameraKey, target);
    if (!entered.current) {
      entered.current = true;
      if (restoredCamera) {
        settle(restoredCamera);
        return;
      }
      settle({ u: district.x, v: district.y, zoom: 1 });
      travelTo(target, "planet", settleHere);
      return;
    }
    travelTo(target, "district", settleHere);
    // District identity is the trigger; the frame is recomputed for it.
  }, [district?.id, plan.chapterKey, districtZoom]); // eslint-disable-line react-hooks/exhaustive-deps

  // Architecture grows with the camera: compact over a wide district, a
  // recognizable building at the closest supported zoom. Placement reserved
  // ground for exactly this size, and the contact shadow is tinted from the
  // world's own terrain. Pulling the camera back can only shrink the buildings,
  // so the reserved ground is never exceeded.
  const structureSize = district
    ? Math.min(district.structureSize, structureSizeForZoom(zoom))
    : structureSizeForZoom(zoom);
  const shadowTone = shadowToneFor(plan.identity.biome);
  const rimTone = rimToneFor(plan.identity.biome);
  const lockedFilter = lockedFilterFor(plan.identity.biome);

  // A phone draws the same map in a third of the width, so the architecture is
  // measured against the box it is actually drawn in rather than a desktop one.
  // Spacing was planned as a share of the surface, so scaling both keeps the
  // separation the plan guaranteed.
  const mapRef = useRef(null);
  const [boxWidth, setBoxWidth] = useState(1120);
  useEffect(() => {
    const element = mapRef.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (width) setBoxWidth(width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // A building has to stay architecture at every width. Scaling straight off the
  // box let a narrow map box shrink the same structure to ~30 px, where it stops
  // reading as a building at all, so the shrink is bounded and floored.
  const displaySize = Math.max(
    40,
    Math.round(structureSize * Math.min(1, Math.max(0.78, boxWidth / 1120)))
  );

  /**
   * Moving between regions of the same world.
   *
   * District travel is geography, not eligibility: every district the planet opens
   * is a place the learner can stand, whatever the state of the activities inside
   * it. Locked activities are refused at the structure, never at the region, so
   * this setter is deliberately unconditional — it is the only route into a
   * district, and a condition here would strand every district that happens to
   * hold only locked work. The camera travel that follows lives in the effect
   * below, so a district reached from the rail and one restored from memory take
   * exactly the same path.
   */
  const goToDistrict = (id) => setDistrictId(id);

  /** Where the map must sit so the district's centre lands in the middle. */
  const anchor = (centre, z) => {
    // At 1:1 the whole surface is already in frame, so there is nothing to anchor
    // and the formula below would divide by zero.
    if (z <= 1.001) return 50;
    return clamp(((0.5 - (centre / 100) * z) / (1 - z)) * 100, 0, 100);
  };
  const posX = anchor(camera.u, zoom);
  const posY = anchor(camera.v, zoom);

  /** A surface point, mapped into the framed box. */
  const toBox = (value, position) =>
    ((1 - zoom) * (position / 100) + (value / 100) * zoom) * 100;

  // Each structure's position in the framed box, computed once so the route and
  // the structures can never disagree about where a place is.
  const placed = destinations.map((destination) => ({
    ...destination,
    px: toBox(destination.x, posX),
    py: toBox(destination.y, posY),
  }));

  const activate = (destination) => {
    const status = states.get(destination.missionKey) || "locked";
    onSelectMission?.(destination.missionKey);
    if (status === "locked") {
      const hotspot = (plan.hotspots || []).find((item) => item.missionKey === destination.missionKey);
      if (hotspot) onSelectZone?.(hotspot);
      // A locked structure is still a place on this world. Selecting it closes the
      // camera on the building — the same geographic travel an open one gets — and
      // stops there: its prerequisites are shown and nothing is launched. Before
      // this, a locked structure answered a click with no movement at all, which is
      // what made a district whose structures are all locked feel unreachable.
      travelTo(
        { u: destination.x, v: destination.y, zoom: Math.min(3.4, Math.max(zoom, 2.6)) },
        "settlement"
      );
      return;
    }
    // Approaching a destination before opening it, without becoming a screen of
    // its own: the camera closes on the building and the activity opens when it
    // arrives. A second selection mid-approach replaces this one rather than
    // queueing behind it, and a locked destination never reaches this line.
    travelTo(
      { u: destination.x, v: destination.y, zoom: Math.min(3.4, Math.max(zoom, 2.6)) },
      "settlement",
      () => onOpenMission?.(destination.missionKey)
    );
  };

  /**
   * Leaving the planet.
   *
   * The surface recedes and the approach body returns: the same two renders that
   * carried the learner in, played the other way over a shorter beat. The Star
   * System is entered only once the camera has arrived, so the swap is covered
   * rather than cut. Reduced motion leaves immediately.
   */
  const depart = () => {
    if (!onOverview) return;
    if (reduceMotion || departing) {
      onOverview();
      return;
    }
    setDeparting(true);
    setDescending(true);
    setDescendStyle({ transform: "scale(3.1)", opacity: 0 });
    travelTo({ u: camera.u, v: camera.v, zoom: 1 }, "reverse", () => onOverview());
  };

  useEffect(() => {
    if (!departing) return undefined;
    const raf = window.requestAnimationFrame(() =>
      setDescendStyle({ transform: "scale(1)", opacity: 1 })
    );
    return () => window.cancelAnimationFrame(raf);
  }, [departing]);

  /**
   * Returning to a planet puts keyboard focus back on the region control the learner
   * was using, so the next Tab continues from where they left off instead of from the
   * top of the page. A first visit deliberately does not steal focus.
   */
  const activeDistrictRef = useRef(null);
  const focusRestored = useRef(false);
  useEffect(() => {
    if (focusRestored.current || !restoredCamera || !district) return;
    focusRestored.current = true;
    activeDistrictRef.current?.focus({ preventScroll: true });
  }, [restoredCamera, district]);

  // A region with no structures is still part of the planet, so the world keeps
  // rendering instead of being replaced by an empty-state card: no district can
  // dead-end the learner. Only a chapter with no activities at all has nowhere to
  // land, and that is the one case this card describes.
  if (!district || (plan.destinations || []).length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">No destinations</p>
        <h2 className="mt-1.5 text-lg font-extrabold tracking-tight">This world has nowhere to land yet</h2>
        <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">
          The chapter has no activities configured, so its planet is shown without settlements rather than
          filled with invented places.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AtlasBreadcrumb
          onRoot={depart}
          segments={[
            { label: row.chapter.label },
            { label: district.label },
            { label: `${destinations.length} ${destinations.length === 1 ? "structure" : "structures"}` },
          ]}
        />
        <p className="text-[10.5px] font-semibold text-muted-foreground">
          {plan.identity.biome?.label || "World"} · {district.kind === "city" ? "City district" : "Outpost"} ·{" "}
          {destinations.length} of {missions.length} activities
        </p>
      </div>

      <div
        ref={mapRef}
        className="relative overflow-hidden rounded-2xl border border-border bg-[#05070d]"
        style={{ aspectRatio: "16 / 9" }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${mapImage})`,
            backgroundSize: `${zoom * 100}% ${zoom * 100}%`,
            backgroundPosition: `${posX}% ${posY}%`,
            backgroundRepeat: "no-repeat",
            // The travel controller writes this every frame; a CSS transition on
            // top of it would fight the rAF loop and lag the camera behind it.
            transition: "none",
          }}
        />

        <div className="absolute inset-0">
          {/* The route through the district, so progression reads as travel. */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <polyline
              points={placed.map((destination) => `${destination.px},${destination.py}`).join(" ")}
              fill="none"
              stroke="rgba(255,255,255,0.32)"
              strokeWidth={0.35}
              strokeDasharray="1.2 1.2"
              strokeLinecap="round"
            />
          </svg>

          {placed.map((destination) => (
            <SettlementMark
              key={destination.id}
              destination={destination}
              status={states.get(destination.missionKey) || "locked"}
              isNext={destination.missionKey === nextKey}
              selected={selectedZoneId === destination.id}
              size={displaySize}
              shadowTone={shadowTone}
              rimTone={rimTone}
              lockedFilter={lockedFilter}
              onActivate={activate}
            />
          ))}
        </div>

        {descending && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            {/* The body's own atmosphere, spilling past its edge. */}
            <span
              aria-hidden="true"
              className="absolute rounded-full"
              style={{
                width: 600,
                height: 600,
                background: `radial-gradient(circle, ${plan.identity.atmosphere}55 0%, ${plan.identity.atmosphere}22 46%, transparent 70%)`,
                filter: "blur(14px)",
                opacity: descendStyle.opacity,
                transition: `opacity ${overlayMs}ms ease-out`,
              }}
            />
            <canvas
              ref={sphereRef}
              aria-hidden="true"
              style={{
                width: 460,
                height: 460,
                ...descendStyle,
                transition: `transform ${overlayMs}ms cubic-bezier(0.2,0.7,0.2,1), opacity ${overlayMs}ms ease-out`,
              }}
            />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
      </div>

      {/* District rail: the way between regions of the same world. Every district
          the planet opened is listed and enabled — a district holding only locked
          work is a place to explore, not one to skip. */}
      {districts.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {districts.map((item) => {
            const holds = plan.destinations.filter((destination) => destination.districtId === item.id);
            const holdsNext = holds.some((destination) => destination.missionKey === nextKey);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToDistrict(item.id)}
                ref={item.id === district.id ? activeDistrictRef : null}
                aria-pressed={item.id === district.id}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors",
                  item.id === district.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {holdsNext && <span className="h-1.5 w-1.5 rounded-full bg-[#0202ff]" aria-hidden="true" />}
                {item.label}
                <span className="opacity-60">{holds.length}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
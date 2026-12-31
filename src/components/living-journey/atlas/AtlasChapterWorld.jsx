import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { BookOpen, FileText, MessagesSquare, Radar, Rocket, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/living-journey/spatial/geometry";
import AtlasBreadcrumb from "./AtlasBreadcrumb";
import { sphereCanvas, surfaceUrl } from "@/lib/living-journey/atlas/planetRender";
import { missionState, nextMission } from "@/lib/living-journey/progress";

/**
 * Level 2 — the planetary world.
 *
 * The chapter's activities become places on the planet the learner chose, on land
 * the planet actually has. Selecting an eligible place opens it directly: there is
 * no confirmation step between choosing a destination and being in it.
 *
 * Districts exist because a hundred destinations on one screen is not a map. When
 * a chapter outgrows its first region the surface opens another, and the rail is
 * the way between them. Grouping never changes the chapter or activity hierarchy.
 */

const ICON_BY_KIND = {
  course: BookOpen,
  experience: Rocket,
  module: MessagesSquare,
  signal: Radar,
  resource: FileText,
};

const TONE = {
  available: "border-white/70 bg-white/95 text-[#0b1020]",
  completed: "border-emerald-300/80 bg-emerald-400/95 text-[#05231a]",
  locked: "border-white/25 bg-black/55 text-white/55",
};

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
  // distant sphere was projected from.
  const surfaceImage = useMemo(() => surfaceUrl(plan.identity, 1120), [plan.identity]);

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

  const [districtId, setDistrictId] = useState(() => firstDistrict?.id || null);

  useEffect(() => {
    setDistrictId(firstDistrict?.id || null);
  }, [firstDistrict?.id, plan.chapterKey]);

  const district = districts.find((item) => item.id === districtId) || firstDistrict;
  const destinations = (plan.destinations || []).filter(
    (destination) => destination.districtId === district?.id
  );

  // Descending: the chosen planet grows and resolves into its surface. Reduced
  // motion skips straight to the map.
  const [descending, setDescending] = useState(!reduceMotion);
  const [descendStyle, setDescendStyle] = useState({ transform: "scale(0.55)", opacity: 1 });

  useEffect(() => {
    if (!reduceMotion) {
      setDescending(true);
      setDescendStyle({ transform: "scale(0.55)", opacity: 1 });
    }
  }, [plan.chapterKey, reduceMotion]);

  useEffect(() => {
    if (!descending) return undefined;
    const canvas = sphereRef.current;
    if (canvas) {
      const source = sphereCanvas(plan.identity, 420);
      if (source) {
        canvas.width = 420;
        canvas.height = 420;
        canvas.getContext("2d").drawImage(source, 0, 0);
      }
    }
    const raf = window.requestAnimationFrame(() =>
      setDescendStyle({ transform: "scale(3.1)", opacity: 0 })
    );
    const timer = window.setTimeout(() => setDescending(false), 780);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [descending, plan.identity]);

  // The camera frames a district by scaling the map inside its own box, never by
  // moving a layer around: a background is always at least the size of the box, so
  // framing can never leave a gap beside the world.
  const zoom = Math.max(1, district?.zoom || 1);

  /** Where the map must sit so the district's centre lands in the middle. */
  const anchor = (centre) => clamp(((0.5 - (centre / 100) * zoom) / (1 - zoom)) * 100, 0, 100);
  const posX = district ? anchor(district.x) : 50;
  const posY = district ? anchor(district.y) : 50;

  /** A surface point, mapped into the framed box. */
  const toBox = (value, position) =>
    ((1 - zoom) * (position / 100) + (value / 100) * zoom) * 100;

  const activate = (destination) => {
    const status = states.get(destination.missionKey) || "locked";
    onSelectMission?.(destination.missionKey);
    if (status === "locked") {
      const hotspot = (plan.hotspots || []).find((item) => item.missionKey === destination.missionKey);
      if (hotspot) onSelectZone?.(hotspot);
      return;
    }
    onOpenMission?.(destination.missionKey);
  };

  if (!district || destinations.length === 0) {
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
          onRoot={onOverview}
          segments={[{ label: row.chapter.label }, { label: district.label }]}
        />
        <p className="text-[10.5px] font-semibold text-muted-foreground">
          {destinations.length} of {missions.length} activities in this district
        </p>
      </div>

      <div
        className="relative overflow-hidden rounded-2xl border border-border bg-[#05070d]"
        style={{ aspectRatio: "16 / 9" }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${surfaceImage})`,
            backgroundSize: `${zoom * 100}% ${zoom * 100}%`,
            backgroundPosition: `${posX}% ${posY}%`,
            backgroundRepeat: "no-repeat",
            transition: reduceMotion ? "none" : "background-position 520ms cubic-bezier(0.2,0.7,0.2,1), background-size 520ms cubic-bezier(0.2,0.7,0.2,1)",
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
              points={destinations
                .map((destination) => `${toBox(destination.x, posX)},${toBox(destination.y, posY)}`)
                .join(" ")}
              fill="none"
              stroke="rgba(255,255,255,0.32)"
              strokeWidth={0.35}
              strokeDasharray="1.2 1.2"
              strokeLinecap="round"
            />
          </svg>

          {destinations.map((destination) => {
            const status = states.get(destination.missionKey) || "locked";
            const Icon = ICON_BY_KIND[destination.kind] || FileText;
            const isNext = destination.missionKey === nextKey;
            const selected = selectedZoneId === destination.id;
            return (
              <button
                key={destination.id}
                type="button"
                onClick={() => activate(destination)}
                aria-label={`${destination.label}. ${destination.kind}. ${status}${
                  isNext ? ". Next recommended activity." : "."
                }`}
                aria-pressed={selected}
                data-atlas-destination={destination.missionKey}
                className="group absolute outline-none"
                style={{
                  left: `${toBox(destination.x, posX)}%`,
                  top: `${toBox(destination.y, posY)}%`,
                  transform: "translate(-50%, -50%)",
                  transition: reduceMotion
                    ? "none"
                    : "left 520ms cubic-bezier(0.2,0.7,0.2,1), top 520ms cubic-bezier(0.2,0.7,0.2,1)",
                }}
              >
                <span className="relative flex items-center justify-center">
                  {isNext && (
                    <span
                      aria-hidden="true"
                      className="lj-halo absolute h-11 w-11 rounded-full border border-[#8fb4ff]/70"
                    />
                  )}
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full border shadow-lg transition-transform",
                      TONE[status] || TONE.locked,
                      selected ? "scale-110" : "group-hover:scale-105",
                      isNext && "ring-2 ring-[#8fb4ff] ring-offset-1 ring-offset-black/40"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {isNext && (
                    <span className="pointer-events-none absolute left-1/2 top-full mt-1 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white">
                      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" /> Next
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {descending && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <canvas
              ref={sphereRef}
              aria-hidden="true"
              style={{
                width: 420,
                height: 420,
                ...descendStyle,
                transition: "transform 700ms cubic-bezier(0.2,0.7,0.2,1), opacity 700ms ease-out",
              }}
            />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
      </div>

      {/* District rail: the way between regions of the same world. */}
      {districts.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {districts.map((item) => {
            const holds = plan.destinations.filter((destination) => destination.districtId === item.id);
            const holdsNext = holds.some((destination) => destination.missionKey === nextKey);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDistrictId(item.id)}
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
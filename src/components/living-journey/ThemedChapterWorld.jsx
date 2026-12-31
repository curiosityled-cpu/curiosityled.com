import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, ImageOff, Info } from "lucide-react";
import WorldHotspot from "@/components/living-journey/WorldHotspot";
import HotspotTooltip from "@/components/living-journey/HotspotTooltip";
import ChapterPathTrace from "@/components/living-journey/ChapterPathTrace";
import ActivityDeck from "@/components/living-journey/ActivityDeck";
import MotionToggle from "@/components/living-journey/MotionToggle";
import { missionState } from "@/lib/living-journey/progress";
import { layoutZones, tooltipSideFor } from "@/lib/living-journey/chapterWorld";
import { useAmbientActive, useMotionPaused } from "@/lib/living-journey/motion";

/**
 * The chapter's environment, drawn from the Living Atlas theme the learner chose.
 *
 * It is deliberately not the overview again: the plate is scaled and offset so the
 * chapter's own calibrated region fills the frame, the edges fall away into a
 * vignette, and the theme's own pathway runs through the place. The activity
 * markers sit inside that region, so the chapter reads as one place rather than a
 * map of all of them.
 *
 * Visual priority is fixed: the next eligible activity is the loudest thing in the
 * frame, the selected one is second, the pathway is ambient, and everything else
 * is understated. Only the wayfinder and the pathway ever move — markers never do.
 *
 * Every marker is a real button with an accessible name; list mode and the deck
 * remain equivalent paths, and nothing here can open an activity on its own.
 */

const DEFAULT_PLATE = 900;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const STATE_CAPTION = { completed: "Complete", locked: "Not open yet", available: "Open" };

export default function ThemedChapterWorld({
  world,
  row,
  state,
  selectedZoneId,
  selectedMissionKey,
  recommendedMissionKey,
  onSelectZone,
  onSelectMission,
  onArtworkUnavailable,
}) {
  const reduceMotion = useReducedMotion();
  const motionPaused = useMotionPaused();
  const [failed, setFailed] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [plateWidth, setPlateWidth] = useState(DEFAULT_PLATE);
  const frameRef = useRef(null);
  const ambientActive = useAmbientActive(frameRef);

  const { template, region, frame, note } = world;
  const missions = row.chapter.missions || [];
  const aspect = template.width / template.height;

  useEffect(() => {
    setFailed(false);
    setHoveredId(null);
  }, [template.id, region.id]);

  // The marker layout depends on how wide the plate is actually drawn, so a
  // narrow frame fits fewer markers instead of overlapping them.
  useEffect(() => {
    const element = frameRef.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (width) setPlateWidth(width * frame.zoom);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [frame.zoom]);

  const layout = useMemo(
    () => layoutZones({ template, region, missions, plateWidth }),
    [template, region, missions, plateWidth]
  );

  const pins = layout.zones;
  const moving = !reduceMotion && !motionPaused && ambientActive;

  // Plate coordinates are percentages of the artwork; the tooltip and the
  // wayfinder live in the frame's coordinates, so they can be clamped to what is
  // actually visible rather than clipped by the crop.
  const toFrame = (point) => ({
    x: clamp(frame.left + point.x * frame.zoom, 3, 97),
    y: clamp(frame.top + point.y * frame.zoom, 3, 97),
  });

  const recommendedKey = row.locked ? null : recommendedMissionKey || null;
  const recommendedZone = pins.find((zone) => zone.missionKey === recommendedKey) || null;
  const recommendedPoint = recommendedZone ? toFrame(recommendedZone) : null;

  const hoveredZone = pins.find((zone) => zone.id === hoveredId) || null;
  const hoveredPoint = hoveredZone ? toFrame(hoveredZone) : null;
  const hoveredMission = hoveredZone
    ? missions.find((mission) => mission.key === hoveredZone.missionKey)
    : null;
  const hoveredState = hoveredMission ? missionState(row, hoveredMission, state) : null;
  const tooltipSide =
    hoveredZone && hoveredZone.id === recommendedZone?.id
      ? "bottom"
      : tooltipSideFor(hoveredZone, pins);

  // The wayfinder's direction: from the region's centre out to the next eligible
  // activity, measured with the artwork's aspect so the angle is true on screen.
  const wayfinder = useMemo(() => {
    if (!recommendedPoint) return null;
    const centre = toFrame(region);
    const dx = recommendedPoint.x - centre.x;
    const dy = recommendedPoint.y - centre.y;
    const hasDirection = Math.hypot(dx, dy / aspect) > 1.6;
    const angle = hasDirection ? (Math.atan2(dy / aspect, dx) * 180) / Math.PI : 90;
    const chevrons = [0, 1, 2].map((index) => {
      const t = 0.34 + index * 0.2;
      return hasDirection
        ? { x: centre.x + dx * t, y: centre.y + dy * t }
        : { x: recommendedPoint.x, y: recommendedPoint.y - 4.5 - index * 3.2 };
    });
    return { angle, chevrons };
  }, [recommendedPoint?.x, recommendedPoint?.y, region.x, region.y, aspect]);

  const deckItems = missions.map((mission) => ({
    key: mission.key,
    title: mission.title,
    kind: mission.kind,
    state: missionState(row, mission, state),
    selected: selectedMissionKey === mission.key,
    recommended: recommendedKey === mission.key,
  }));

  if (failed) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-6">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">
          <ImageOff className="h-3.5 w-3.5" /> Environment unavailable
        </p>
        <h2 className="mt-1.5 text-lg font-extrabold tracking-tight">This place could not load</h2>
        <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">
          The environment artwork did not arrive, so the chapter is shown as a list. Its activities,
          progress and navigation are unchanged.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-[0_24px_70px_-50px_rgba(15,23,42,0.75)]">
        <div ref={frameRef} className="relative w-full" style={{ aspectRatio: template.aspect }}>
          {/* The plate: scaled and offset so this chapter's region is the frame. */}
          <motion.div
            className="absolute"
            style={{
              width: `${frame.zoom * 100}%`,
              left: `${frame.left}%`,
              top: `${frame.top}%`,
              aspectRatio: template.aspect,
            }}
            initial={reduceMotion ? false : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <img
              src={template.image}
              alt=""
              aria-hidden
              width={template.width}
              height={template.height}
              loading="eager"
              decoding="async"
              draggable={false}
              onError={() => {
                setFailed(true);
                onArtworkUnavailable?.();
              }}
              className="h-full w-full select-none object-cover"
            />

            {/* The theme's own pathway through this place. */}
            <ChapterPathTrace template={template} paused={!moving} />

            {/* Localised light over the destination itself. */}
            <div
              aria-hidden
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${region.x}%`,
                top: `${region.y}%`,
                width: `${region.rx * 2.8}%`,
                height: `${region.ry * 2.8}%`,
                background:
                  "radial-gradient(circle at 50% 50%, rgba(255,240,208,0.30), rgba(255,240,208,0.08) 46%, rgba(255,240,208,0) 74%)",
              }}
            />

            {/* The calibrated region this chapter stands in. */}
            <div
              aria-hidden
              className="pointer-events-none absolute rounded-[50%] ring-1 ring-white/40"
              style={{
                left: `${region.x - region.rx}%`,
                top: `${region.y - region.ry}%`,
                width: `${region.rx * 2}%`,
                height: `${region.ry * 2}%`,
              }}
            />

            {/* The wayfinder: a spotlight, travelling chevrons and a next-step
                label around the one activity that is actually actionable. */}
            {recommendedPoint && wayfinder && (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    left: `${recommendedPoint.x}%`,
                    top: `${recommendedPoint.y}%`,
                    width: "19%",
                    height: `${19 * aspect}%`,
                    background:
                      "radial-gradient(circle at 50% 50%, rgba(190,212,255,0.42), rgba(120,150,255,0.16) 45%, rgba(120,150,255,0) 72%)",
                  }}
                />

                {wayfinder.chevrons.map((point, index) => (
                  <motion.span
                    key={`chevron-${index}`}
                    aria-hidden
                    className="pointer-events-none absolute z-10"
                    style={{
                      left: `${point.x}%`,
                      top: `${point.y}%`,
                      transform: `translate(-50%, -50%) rotate(${wayfinder.angle}deg)`,
                    }}
                    initial={false}
                    animate={moving ? { opacity: [0.12, 0.95, 0.12] } : { opacity: 0.55 }}
                    transition={
                      moving
                        ? { duration: 1.7, repeat: Infinity, delay: index * 0.44, ease: "easeInOut" }
                        : { duration: 0.2 }
                    }
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-[#dbe6ff] drop-shadow-[0_1px_3px_rgba(2,6,23,0.9)]" />
                  </motion.span>
                ))}

                {hoveredZone?.id !== recommendedZone.id && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full bg-[#0202ff] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-white shadow-md"
                    style={{
                      left: `${recommendedPoint.x}%`,
                      top: `${recommendedPoint.y}%`,
                      marginTop: "-30px",
                    }}
                  >
                    Next step
                  </span>
                )}
              </>
            )}

            {pins.map((zone, index) => {
              const mission = missions.find((item) => item.key === zone.missionKey);
              if (!mission) return null;
              return (
                <WorldHotspot
                  key={zone.id}
                  hotspot={zone}
                  mission={mission}
                  index={index}
                  state={missionState(row, mission, state)}
                  selected={selectedZoneId === zone.id}
                  recommended={recommendedKey === mission.key}
                  dimmed={!!selectedZoneId && selectedZoneId !== zone.id}
                  onHoverChange={setHoveredId}
                  onSelect={() => {
                    onSelectZone?.(zone);
                    onSelectMission?.(mission.key);
                  }}
                />
              );
            })}
          </motion.div>

          {/* Frame overlays: the edges of the world fall away, the centre holds. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 105% at 50% 44%, rgba(3,4,16,0) 38%, rgba(3,4,16,0.34) 74%, rgba(3,4,16,0.62) 100%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent"
          />

          <div className="pointer-events-none absolute left-4 top-3.5 max-w-[70%]">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
              {template.label} · {region.label}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-white/85">{row.chapter.label}</p>
          </div>

          {/* The activity's title, in the frame's coordinates so the crop cannot
              clip it and the marker beside it never moves. */}
          {hoveredPoint && hoveredMission && (
            <HotspotTooltip
              x={hoveredPoint.x}
              y={hoveredPoint.y}
              side={tooltipSide}
              title={hoveredMission.title}
              caption={STATE_CAPTION[hoveredState]}
            />
          )}

          <div className="absolute right-3 top-3 z-40">
            <MotionToggle tone="dark" />
          </div>
        </div>
      </div>

      {missions.length === 0 && (
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3 w-3 shrink-0" />
          {note || "This place has no activities to pin. Every activity is in the panel and in List mode."}
        </p>
      )}

      {/* Too many activities for this place to separate: the deck replaces the
          markers rather than crowding them. */}
      {!layout.fits && (
        <div className="space-y-1.5">
          <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
            <Info className="mt-px h-3 w-3 shrink-0" />
            {note}
          </p>
          <ActivityDeck items={deckItems} selectedKey={selectedMissionKey} onSelect={onSelectMission} />
        </div>
      )}
    </div>
  );
}
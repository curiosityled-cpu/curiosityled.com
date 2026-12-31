import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ImageOff, Info } from "lucide-react";
import WorldHotspot from "@/components/living-journey/WorldHotspot";
import MarkerTooltip from "@/components/living-journey/MarkerTooltip";
import WayfinderLabel from "@/components/living-journey/WayfinderLabel";
import MotionToggle from "@/components/living-journey/MotionToggle";
import { useLivingMotion } from "@/hooks/useLivingMotion";
import { missionState, nextMission } from "@/lib/living-journey/progress";
import { stepStyle } from "@/lib/journeyStepStyle";

/**
 * The chapter's environment, drawn from the Living Atlas theme the learner chose.
 *
 * The plate is scaled and offset so the chapter's own calibrated region fills the
 * frame, and its edges fall away into a vignette. Everything interactive — the
 * route, the activity markers, their tooltips — is drawn in a layer *above* that
 * transform, at frame coordinates. That is what keeps a marker a fixed 26px at
 * any zoom, keeps it still while the plate settles in, and keeps its hit area
 * where the learner sees it.
 *
 * Activities sit along the theme's own pathway through this place, never in a
 * ring. The Wayfinder marks the single next eligible activity, derived from the
 * same recommendation logic the panel uses; a locked chapter with nothing
 * eligible shows no beacon at all.
 */
export default function ThemedChapterWorld({
  world,
  row,
  state,
  selectedZoneId,
  onSelectZone,
  onSelectMission,
  onOpenMission,
  onArtworkUnavailable,
}) {
  // Named apart from framer's `motion` so `<motion.div>` keeps its component.
  const livingMotion = useLivingMotion();
  const [failed, setFailed] = useState(false);
  const [hoverKey, setHoverKey] = useState(null);
  const { template, region, frame, focus, zones, route, note } = world;
  const missions = row.chapter.missions || [];

  useEffect(() => {
    setFailed(false);
    setHoverKey(null);
  }, [template.id, region.id]);

  const nextKey = useMemo(() => nextMission(row, state)?.key || null, [row, state]);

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

  const hoveredZone = zones.find((zone) => zone.missionKey === hoverKey) || null;
  const hoveredMission = hoveredZone ? missions.find((m) => m.key === hoveredZone.missionKey) : null;
  const nextZone = nextKey ? zones.find((zone) => zone.missionKey === nextKey) : null;

  const core = template.path?.core || "#f2dcab";
  const glow = template.path?.glow || "#c9a253";

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-[0_24px_70px_-50px_rgba(15,23,42,0.75)]">
        <div className="relative w-full" style={{ aspectRatio: template.aspect }}>
          {/* The plate: scaled and offset so this chapter's region is the frame. */}
          <div className="absolute inset-0 overflow-hidden">
            <motion.div
              className="absolute"
              style={{
                width: `${frame.zoom * 100}%`,
                left: `${frame.left}%`,
                top: `${frame.top}%`,
                aspectRatio: template.aspect,
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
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
            </motion.div>
          </div>

          {/* The edges of the world fall away, the centre holds. */}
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

          {/* Localised light over the destination itself. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${focus.x}%`,
              top: `${focus.y}%`,
              width: `${region.rx * 2 * frame.zoom}%`,
              height: `${region.ry * 2 * frame.zoom}%`,
              background:
                "radial-gradient(circle at 50% 50%, rgba(255,240,208,0.28), rgba(255,240,208,0.07) 46%, rgba(255,240,208,0) 74%)",
            }}
          />

          {/* The chapter's pathway, in frame coordinates. */}
          {route?.d && (
            <svg
              aria-hidden
              focusable="false"
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d={route.d}
                fill="none"
                stroke="#0b1220"
                strokeOpacity={0.42}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={route.d}
                fill="none"
                stroke={glow}
                strokeOpacity={0.26}
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={route.d}
                fill="none"
                stroke={core}
                strokeOpacity={0.92}
                strokeWidth={2.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={route.d}
                fill="none"
                stroke={core}
                strokeOpacity={livingMotion.active ? 0.95 : 0.42}
                strokeWidth={3.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="18 240"
                className={livingMotion.active ? "lj-flow" : undefined}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}

          {/* Activity markers: fixed size, drawn above the plate's transform. */}
          {zones.map((zone) => {
            const mission = missions.find((m) => m.key === zone.missionKey);
            if (!mission) return null;
            const status = missionState(row, mission, state);
            return (
              <WorldHotspot
                key={zone.id}
                hotspot={zone}
                mission={mission}
                state={status}
                selected={selectedZoneId === zone.id}
                dimmed={!!selectedZoneId && selectedZoneId !== zone.id}
                isNext={zone.missionKey === nextKey}
                motionOn={livingMotion.active}
                onHover={setHoverKey}
                onSelect={() => {
                  // One action. The place is selected so the panel can speak about
                  // it, and — unless it is locked — the activity opens straight
                  // away. A locked activity is only selected, so the panel states
                  // its gate and nothing is launched past it.
                  onSelectZone?.(zone);
                  onSelectMission(mission.key);
                  if (status !== "locked") onOpenMission?.(mission.key);
                }}
              />
            );
          })}

          {nextZone && hoverKey !== nextZone.missionKey && (
            <WayfinderLabel x={nextZone.x} y={nextZone.y} text="Next activity" />
          )}

          {hoveredZone && hoveredMission && (
            <MarkerTooltip
              x={hoveredZone.x}
              y={hoveredZone.y}
              title={hoveredMission.title}
              meta={stepStyle(hoveredMission.kind).label}
            />
          )}

          {/* A scrim under the place name: white on bare terrain is not a
              guaranteed contrast, white on its own dark plate always is. */}
          <div className="pointer-events-none absolute left-3 top-3 max-w-[62%] rounded-lg bg-slate-950/65 px-2.5 py-1.5 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/85">
              {template.label} · {region.label}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold text-white">{row.chapter.label}</p>
          </div>

          <div className="absolute right-2.5 top-2.5 z-30">
            <MotionToggle
              active={livingMotion.active}
              reduced={livingMotion.reduced}
              onToggle={livingMotion.toggle}
            />
          </div>
        </div>
      </div>

      {zones.length === 0 && (
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3 w-3 shrink-0" />
          {note || "This place has no activities to pin. Every activity is in the panel and in List mode."}
        </p>
      )}
    </div>
  );
}
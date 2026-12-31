import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Compass, ImageOff, Info, MoveRight } from "lucide-react";
import SpatialStage from "@/components/living-journey/spatial/SpatialStage";
import SpatialBreadcrumb from "@/components/living-journey/spatial/SpatialBreadcrumb";
import ZoneRail from "@/components/living-journey/spatial/ZoneRail";
import WorldHotspot from "@/components/living-journey/WorldHotspot";
import MarkerTooltip from "@/components/living-journey/MarkerTooltip";
import WayfinderLabel from "@/components/living-journey/WayfinderLabel";
import MotionToggle from "@/components/living-journey/MotionToggle";
import { useLivingMotion } from "@/hooks/useLivingMotion";
import { useSpatialCamera } from "@/hooks/useSpatialCamera";
import { entryFrameFor } from "@/lib/living-journey/spatial/camera";
import { missionState, nextMission } from "@/lib/living-journey/progress";
import { zoneForActivity } from "@/lib/living-journey/spatial/layout";
import { preloadEnvironment } from "@/lib/living-journey/spatial/environments";
import { stepStyle } from "@/lib/journeyStepStyle";

/**
 * A chapter's environment, drawn by the shared spatial engine.
 *
 * One plate, one camera, and the chapter's activities standing where the layout
 * put them. A chapter that fits in one area is exactly that — no extra step, no
 * zone rail, every activity one click from the environment. A chapter that needs
 * more room opens into its connected areas, and the camera travels between them
 * without ever replacing the architecture it is looking at.
 *
 * The Wayfinder still comes from `progress.js`: it names the next eligible
 * activity, and when that activity lives in another area it says so and offers the
 * move. Nothing here can unlock, complete or reorder anything.
 */
export default function SpatialChapterWorld({
  plan,
  row,
  state,
  selectedZoneId,
  onSelectZone,
  onSelectMission,
  onOpenMission,
  onOverview,
  onArtworkUnavailable,
}) {
  // Named apart from framer's `motion` so `<motion.div>` keeps its component.
  const livingMotion = useLivingMotion();
  const { environment, zones } = plan;
  const missions = row.chapter.missions || [];

  const nextKey = useMemo(() => nextMission(row, state)?.key || null, [row, state]);
  const nextZone = useMemo(() => zoneForActivity(plan, nextKey), [plan, nextKey]);

  // The camera opens on the area holding the next activity, then stays where the
  // learner puts it. Following progress mid-read would move the world under them;
  // the Wayfinder badge is what points at the next area instead.
  const openingZone = useRef(null);
  if (openingZone.current === null) openingZone.current = nextZone?.id || zones[0]?.id || null;
  const camera = useSpatialCamera(openingZone.current);

  const activeZone = zones.find((zone) => zone.id === camera.zoneId) || zones[0];
  const zoneIndex = zones.findIndex((zone) => zone.id === activeZone?.id);

  // Arriving is a move *through* the place, not a cut: the camera opens close on
  // the environment's entry anchor and eases out to the room the chapter starts
  // in. Reduced motion skips the travel and lands on the room directly.
  const arrival = useRef(null);
  if (arrival.current === null) arrival.current = entryFrameFor(environment, activeZone);
  const [arrived, setArrived] = useState(camera.reduced);
  useEffect(() => {
    if (camera.reduced) {
      setArrived(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setArrived(true), 80);
    return () => window.clearTimeout(timer);
  }, [camera.reduced]);

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [hoverKey, setHoverKey] = useState(null);

  useEffect(() => {
    preloadEnvironment(environment);
  }, [environment]);

  useEffect(() => {
    setHoverKey(null);
  }, [camera.zoneId]);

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

  const hoveredPin = activeZone?.pins.find((pin) => pin.missionKey === hoverKey) || null;
  const hoveredMission = hoveredPin ? missions.find((m) => m.key === hoveredPin.missionKey) : null;
  const nextPin = activeZone?.pins.find((pin) => pin.missionKey === nextKey) || null;
  const elsewhere = nextZone && nextZone.id !== activeZone?.id ? nextZone : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SpatialBreadcrumb
          environmentLabel={environment.label}
          zoneLabel={zones.length > 1 ? activeZone?.label : null}
          position={zones.length > 1 ? `${zoneIndex + 1} / ${zones.length}` : null}
          onOverview={onOverview}
        />

        {/* The controls sit above the plate, never on it: at 360px a chip floating
            over the artwork would cover a marker and steal its target. */}
        <div className="flex items-center gap-1.5">
          <MotionToggle
            active={livingMotion.active}
            reduced={livingMotion.reduced}
            onToggle={livingMotion.toggle}
          />
          {zones.length > 1 && (
            <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => camera.enterZone(zones[zoneIndex - 1]?.id)}
              disabled={zoneIndex <= 0}
              aria-label="Previous area"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => camera.enterZone(zones[zoneIndex + 1]?.id)}
              disabled={zoneIndex >= zones.length - 1}
              aria-label="Next area"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-[0_24px_70px_-50px_rgba(15,23,42,0.75)]">
        <SpatialStage
          environment={environment}
          frame={arrived ? activeZone?.frame : arrival.current}
          route={activeZone?.route}
          core={environment.route?.core || "#f2dcab"}
          glow={environment.route?.glow || "#c9a253"}
          transitionMs={arrived ? camera.durations.zone : camera.durations.enter}
          settleMs={camera.durations.enter}
          motionOn={livingMotion.active}
          loaded={loaded}
          onLoad={() => setLoaded(true)}
          onDegraded={() => setDegraded(true)}
          onError={() => {
            setFailed(true);
            onArtworkUnavailable?.();
          }}
        >
          {/* Activity markers: fixed size, drawn above the plate's transform. */}
          {(activeZone?.pins || []).map((pin) => {
            const mission = missions.find((m) => m.key === pin.missionKey);
            if (!mission) return null;
            const status = missionState(row, mission, state);
            return (
              <WorldHotspot
                key={pin.id}
                hotspot={pin}
                mission={mission}
                state={status}
                selected={selectedZoneId === pin.id}
                dimmed={!!selectedZoneId && selectedZoneId !== pin.id}
                isNext={pin.missionKey === nextKey}
                motionOn={livingMotion.active}
                onHover={setHoverKey}
                onSelect={() => {
                  onSelectZone?.(pin);
                  onSelectMission(mission.key);
                  // One action: an accessible activity opens; a locked one is only
                  // selected, so the panel states its gate and nothing is launched.
                  if (status !== "locked") onOpenMission?.(mission.key);
                }}
              />
            );
          })}

          {nextPin && hoverKey !== nextPin.missionKey && (
            <WayfinderLabel x={nextPin.x} y={nextPin.y} text="Next activity" />
          )}

          {hoveredPin && hoveredMission && (
            <MarkerTooltip
              x={hoveredPin.x}
              y={hoveredPin.y}
              title={hoveredMission.title}
              meta={stepStyle(hoveredMission.kind).label}
            />
          )}

        </SpatialStage>
      </div>

      <ZoneRail
        zones={zones}
        activeId={activeZone?.id}
        nextZoneId={nextZone?.id}
        onSelect={camera.enterZone}
      />

      {elsewhere && (
        <button
          type="button"
          onClick={() => camera.enterZone(elsewhere.id)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-muted/60"
        >
          <MoveRight className="h-3.5 w-3.5" />
          Next activity is in {elsewhere.label}
        </button>
      )}

      {activeZone?.pins.length === 0 && (
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3 w-3 shrink-0" />
          This area has no activities to pin. Every activity is in the panel and in List mode.
        </p>
      )}

      {plan.note && (
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
          <Compass className="mt-px h-3 w-3 shrink-0" />
          {plan.note}
        </p>
      )}

      {(degraded || (environment.chapterProvisional && !environment.chapterImage)) && (
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3 w-3 shrink-0" />
          {degraded
            ? "The chapter's own plate could not load, so this is the provisional view of the overview. Nothing else changed."
            : "Drawn as a framed view of the overview: this environment's own interior artwork has not been delivered yet."}
        </p>
      )}
    </div>
  );
}
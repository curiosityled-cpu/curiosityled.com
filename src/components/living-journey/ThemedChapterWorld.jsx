import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ImageOff, Info } from "lucide-react";
import WorldHotspot from "@/components/living-journey/WorldHotspot";
import { missionState } from "@/lib/living-journey/progress";

/**
 * The chapter's environment, drawn from the Living Atlas theme the learner chose.
 *
 * It is deliberately not the overview again: the plate is scaled and offset so the
 * chapter's own calibrated region fills the frame, the edges fall away into a
 * vignette, and a light pool marks the destination. The activity pins sit inside
 * that region, so the chapter reads as one place rather than a map of all of them.
 *
 * Every pin is a real button with an accessible name; list mode remains the
 * equivalent path, and nothing here can open an activity on its own.
 */
export default function ThemedChapterWorld({
  world,
  row,
  state,
  selectedZoneId,
  onSelectZone,
  onSelectMission,
  onArtworkUnavailable,
}) {
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const { template, region, frame, zones, note } = world;
  const missions = row.chapter.missions || [];

  useEffect(() => {
    setFailed(false);
  }, [template.id, region.id]);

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
        <div className="relative w-full" style={{ aspectRatio: template.aspect }}>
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

            {zones.map((zone, index) => {
              const mission = missions.find((m) => m.key === zone.missionKey);
              if (!mission) return null;
              return (
                <WorldHotspot
                  key={zone.id}
                  hotspot={zone}
                  mission={mission}
                  index={index}
                  state={missionState(row, mission, state)}
                  selected={selectedZoneId === zone.id}
                  dimmed={!!selectedZoneId && selectedZoneId !== zone.id}
                  compact
                  onSelect={() => {
                    onSelectZone?.(zone);
                    onSelectMission(mission.key);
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
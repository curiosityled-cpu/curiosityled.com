import React, { useEffect } from "react";
import { Info } from "lucide-react";
import WorldArt from "@/components/living-journey/WorldArt";
import WorldHotspot from "@/components/living-journey/WorldHotspot";
import { worldFor } from "@/lib/living-journey/worlds";
import { missionState } from "@/lib/living-journey/progress";

/**
 * The chapter's environment. Hotspots are placed from the chapter's own config,
 * so one world can hold several different arrangements.
 */
export default function LivingWorld({ row, state, selectedMissionKey, onSelectMission, onArtworkUnavailable }) {
  const { chapter } = row;
  const world = worldFor(chapter.worldId);
  const missions = chapter.missions || [];
  const hotspots = chapter.hotspots || [];

  // No artwork for this world at all: the chapter falls back to its list rather
  // than showing pins on an empty panel.
  useEffect(() => {
    if (!world?.image) onArtworkUnavailable?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world?.image]);

  return (
    <div className="space-y-2">
      {/* The frame takes the artwork's own ratio, so the environment is shown whole
          and every hotspot percentage lands on the place it names at any width. */}
      <WorldArt world={world} preserveAspect className="w-full" onUnavailable={onArtworkUnavailable}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40" />

        <div className="absolute left-4 top-4 z-20 max-w-[70%]">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
            {world?.label || "Environment"}
          </p>
          <p className="mt-1 hidden text-[11px] leading-snug text-white/75 sm:block">
            {world?.caption}
          </p>
        </div>

        {hotspots.map((hotspot, index) => {
          const mission = missions.find((m) => m.key === hotspot.missionKey);
          return (
            <WorldHotspot
              key={hotspot.id}
              hotspot={hotspot}
              mission={mission}
              index={index}
              state={mission ? missionState(row, mission, state) : "locked"}
              selected={selectedMissionKey === hotspot.missionKey}
              onSelect={onSelectMission}
            />
          );
        })}

        {hotspots.length === 0 && (
          <div className="absolute inset-x-0 bottom-4 z-20 px-4">
            <p className="mx-auto max-w-md rounded-lg bg-black/55 px-3 py-2 text-center text-[11px] text-white/75 backdrop-blur">
              This chapter has no places mapped yet. Its missions are all in the list.
            </p>
          </div>
        )}
      </WorldArt>

      <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted-foreground">
        <Info className="mt-px h-3 w-3 shrink-0" />
        Select a place to see its mission. Every mission is also in List mode.
      </p>
    </div>
  );
}
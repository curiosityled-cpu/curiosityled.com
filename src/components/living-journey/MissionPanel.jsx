import React from "react";
import { ArrowRight, CheckCircle2, Clock, Info, Lock, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { KindBadge, RequiredBadge, StatusBadge } from "@/components/living-journey/MissionBadges";

/**
 * The contextual mission panel: what the selected place in the world actually asks
 * for, and the one action that follows from it.
 */
export default function MissionPanel({
  row,
  mission,
  status,
  readOnly,
  onOpenMission,
  onReturnToCurrent,
  activeZoneId,
}) {
  if (!mission) {
    return (
      <aside className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
        Nothing is selected in this chapter yet.
      </aside>
    );
  }

  const locked = status === "locked";
  const done = status === "completed";
  // Which configured place this activity is mapped to, from the chapter's own zones.
  const zone =
    (row.chapter.hotspots || []).find((spot) => (spot.stepKeys || []).includes(mission.key)) || null;
  // The place selected in the world and the place this activity sits in, said once.
  const zoneIsSelected = !!zone && zone.id === activeZoneId;

  return (
    <aside
      className={cn(
        "space-y-3 rounded-2xl border bg-card p-4 sm:p-5",
        zoneIsSelected ? "border-[#0202ff]/40 ring-1 ring-[#0202ff]/15" : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <KindBadge kind={mission.kind} />
        <RequiredBadge required={mission.required} />
        <StatusBadge status={status} />
      </div>

      <div>
        <h2 className="text-[17px] font-extrabold leading-tight tracking-tight">{mission.title}</h2>
        {mission.summary && (
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{mission.summary}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-muted-foreground">
        {mission.minutes ? (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" /> {mission.minutes} min
          </span>
        ) : null}
        {zone && (
          <span className={cn("inline-flex items-center gap-1", zoneIsSelected && "text-[#0202ff]")}>
            <MapPin className="h-3 w-3" /> {zone.label}
            {zoneIsSelected && <span className="font-bold">· selected</span>}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          {row.progress.completed}/{row.progress.total} in this chapter
        </span>
      </div>

      {locked ? (
        <div className="space-y-2.5 rounded-xl border border-border bg-muted/50 p-3">
          <p className="flex items-start gap-1.5 text-[12px] font-semibold leading-snug">
            <Lock className="mt-px h-3.5 w-3.5 shrink-0" />
            {mission.gate || row.gateReason || "This activity is not open yet."}
          </p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            You can read what it asks for. Nothing here can be launched or marked complete while it is
            locked.
          </p>
          {onReturnToCurrent && (
            <Button size="sm" variant="outline" className="h-8 w-full gap-1.5 text-xs" onClick={onReturnToCurrent}>
              Return to current chapter <ArrowRight className="h-3 w-3" />
            </Button>
          )}
        </div>
      ) : (
        <Button
          className="h-10 w-full gap-1.5 bg-[#0202ff] text-sm font-semibold text-white hover:bg-[#0101dd]"
          onClick={() => onOpenMission(mission.key)}
        >
          {done ? (
            <>
              <CheckCircle2 className="h-4 w-4" /> Review in Decision Theater
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Open Decision Theater <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      )}

      <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
        <Info className="mt-px h-3 w-3 shrink-0" />
        Simulated only. This prototype does not open a real course, signal, experience or progress record.
      </p>

      {readOnly && (
        <p className="rounded-lg border border-dashed border-border px-2.5 py-2 text-[11px] font-medium text-muted-foreground">
          Read-only preview of a locked chapter.
        </p>
      )}
    </aside>
  );
}
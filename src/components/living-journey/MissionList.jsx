import React from "react";
import { ArrowRight, CheckCircle2, Clock, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { KindBadge, RequiredBadge, StatusBadge } from "@/components/living-journey/MissionBadges";
import { missionState } from "@/lib/living-journey/progress";

/**
 * List mode — the equivalent path through a chapter. Everything the world offers
 * is here as text, in order, reachable by keyboard and readable by a screen reader.
 */
export default function MissionList({
  row,
  state,
  selectedMissionKey,
  onSelectMission,
  onOpenMission,
  readOnly,
  zone,
  onClearZone,
}) {
  const allMissions = row.chapter.missions || [];
  // A selected place narrows the list to the activities mapped to it. Nothing is
  // ever removed from the chapter — clearing the place brings the rest straight back.
  const missions = zone
    ? allMissions.filter((m) => (zone.stepKeys || []).includes(m.key))
    : allMissions;

  if (allMissions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
        {row.chapter.emptyNote || "This chapter has no activities configured."}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h3 className="text-sm font-extrabold tracking-tight">
          {zone ? zone.label : "Chapter activities"}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-muted-foreground">
            {row.progress.completed} of {row.progress.total} done
          </span>
          {zone && (
            <button
              type="button"
              onClick={onClearZone}
              className="text-[11px] font-semibold text-[#0202ff] underline-offset-2 hover:underline"
            >
              Show all
            </button>
          )}
        </div>
      </div>

      {zone && (
        <p className="px-1 text-[11px] text-muted-foreground">
          Showing {missions.length} of {allMissions.length} activities mapped to this place.
        </p>
      )}

      <ol className="space-y-2">
        {missions.map((mission, index) => {
          const status = missionState(row, mission, state);
          const selected = selectedMissionKey === mission.key;

          return (
            <li key={mission.key}>
              <div
                className={cn(
                  "rounded-xl border bg-card p-3 transition-colors",
                  selected ? "border-[#0202ff]/40 bg-[#0202ff]/[0.04]" : "border-border",
                  status === "locked" && "opacity-80"
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-[11px] font-bold text-muted-foreground">
                    {status === "completed" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <KindBadge kind={mission.kind} />
                      <RequiredBadge required={mission.required} />
                      <StatusBadge status={status} />
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-bold leading-snug">{mission.title}</p>
                    {mission.summary && (
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted-foreground">
                        {mission.summary}
                      </p>
                    )}
                    {mission.minutes ? (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <Clock className="h-3 w-3" /> {mission.minutes} min
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center gap-1.5 pl-9">
                  <Button
                    size="sm"
                    variant={selected ? "secondary" : "outline"}
                    className="h-8 text-xs"
                    onClick={() => onSelectMission(mission.key)}
                  >
                    Details
                  </Button>
                  {status === "locked" ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                      <Lock className="h-3 w-3" /> {mission.gate || (readOnly ? "Preview only" : "Not open yet")}
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      className="h-8 gap-1 bg-[#0202ff] text-xs text-white hover:bg-[#0101dd]"
                      onClick={() => onOpenMission(mission.key)}
                    >
                      {status === "completed" ? "Review" : "Open"} <ArrowRight className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
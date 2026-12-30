import React from "react";
import { CheckCircle2, Circle, Lock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";
import { missionState } from "@/lib/living-journey/progress";

/**
 * The activities held by the place you selected in the world.
 *
 * Every activity carries its status as a word and a shape, not just a colour, so
 * the strip reads the same to someone who cannot tell emerald from blue. Choosing
 * an activity puts it in the mission panel beside the world — this strip never
 * launches anything itself.
 */
const STATUS = {
  completed: { label: "Done", Icon: CheckCircle2, className: "text-emerald-700" },
  available: { label: "Open", Icon: Circle, className: "text-[#0202ff]" },
  locked: { label: "Locked", Icon: Lock, className: "text-muted-foreground" },
};

export default function ZoneActivityStrip({
  row,
  zone,
  state,
  selectedMissionKey,
  onSelectMission,
  onClearZone,
}) {
  if (!zone) return null;

  const missions = (zone.stepKeys || [])
    .map((key) => (row.chapter.missions || []).find((mission) => mission.key === key))
    .filter(Boolean);

  return (
    <section
      aria-label={`Activities at ${zone.label}`}
      className="rounded-2xl border border-border bg-card p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
          {zone.label}
          <span className="font-semibold normal-case tracking-normal text-muted-foreground">
            · {missions.length} {missions.length === 1 ? "activity" : "activities"}
          </span>
        </p>
        <button
          type="button"
          onClick={onClearZone}
          className="text-[11px] font-bold text-[#0202ff] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
        >
          Show all places
        </button>
      </div>

      <ul className="mt-2 flex flex-wrap gap-1.5">
        {missions.map((mission) => {
          const status = missionState(row, mission, state);
          const statusConfig = STATUS[status] || STATUS.available;
          const StatusIcon = statusConfig.Icon;
          const style = stepStyle(mission.kind);
          const KindIcon = style.icon;
          const active = selectedMissionKey === mission.key;

          return (
            <li key={mission.key}>
              <button
                type="button"
                onClick={() => onSelectMission(mission.key)}
                aria-pressed={active}
                className={cn(
                  "flex min-h-11 items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-[11px] font-semibold transition-colors sm:min-h-9",
                  active
                    ? "border-[#0202ff] bg-[#0202ff]/[0.06] text-foreground"
                    : "border-border text-foreground hover:bg-muted/50",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                )}
              >
                <KindIcon className="h-3 w-3 shrink-0 opacity-60" aria-hidden />
                <span className="max-w-[15rem] truncate">{mission.title}</span>
                {mission.required === false && (
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Optional
                  </span>
                )}
                <span className={cn("inline-flex shrink-0 items-center gap-0.5", statusConfig.className)}>
                  <StatusIcon className="h-3 w-3" aria-hidden />
                  {statusConfig.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
/**
 * How one destination describes itself.
 *
 * Every word here is read from the row `progress.js` derived — its own gate, its
 * own missions, its own counts. Nothing decides availability; this only turns the
 * derived state into the label, tone and single action the world and its panel
 * show, so a chapter reads the same wherever it appears.
 */
import { missionState } from "@/lib/living-journey/progress";

/** Chip tones, matching the app's existing status vocabulary. */
export const CHIP_TONE = {
  completed: "border-emerald-300 bg-emerald-50 text-emerald-700",
  current: "border-[#0202ff]/30 bg-[#0202ff]/10 text-[#0202ff]",
  available: "border-sky-200 bg-sky-50 text-sky-700",
  locked: "border-border bg-muted text-muted-foreground",
  empty: "border-amber-200 bg-amber-50 text-amber-700",
};

export const STATUS_DOT = {
  completed: "bg-emerald-500",
  current: "bg-[#0202ff]",
  available: "bg-sky-400",
  locked: "bg-muted-foreground/40",
  empty: "bg-amber-400",
};

export function destinationCopy(row, isCurrent, state) {
  const progress = row.progress;
  const done = row.status === "completed";
  const locked = row.status === "locked";
  const empty = row.status === "empty";

  // Only optional activities that can actually be started now — an optional one
  // that is still locked is not "open".
  const optionalOpen = done
    ? (row.chapter.missions || []).filter(
        (mission) => mission.required === false && missionState(row, mission, state) === "available"
      ).length
    : 0;

  const tone = done ? "completed" : isCurrent ? "current" : locked ? "locked" : empty ? "empty" : "available";

  const chip = done
    ? "Closed"
    : isCurrent
      ? "Where you are"
      : locked
        ? "Not open yet"
        : empty
          ? "No activities"
          : "Open";

  const detail = locked
    ? "Read-only preview"
    : empty
      ? "Nothing configured"
      : `${progress.requiredCompleted} of ${progress.requiredTotal} required`;

  const action = locked
    ? "Preview chapter"
    : done
      ? "Review chapter"
      : isCurrent
        ? "Continue journey"
        : "Open chapter";

  return { chip, tone, detail, optionalOpen, action, done, locked, empty };
}
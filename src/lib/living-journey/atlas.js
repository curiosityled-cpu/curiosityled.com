/**
 * Shared presentation helpers for the Timefold atlas.
 *
 * These read only what the fixture already carries — a chapter's own gate, its
 * own missions, its own zones — and turn it into the words and tones the atlas
 * shows. Nothing here decides availability: status comes from `progress.js`,
 * which reads each chapter's own gate and never its position.
 */
import { missionState, nextMission } from "@/lib/living-journey/progress";

/** The configured place a destination should be cropped to: where its next work sits. */
export function destinationZone(row, state) {
  const zones = row?.chapter?.hotspots || [];
  if (!zones.length) return null;
  const upcoming = nextMission(row, state);
  return (upcoming && zones.find((z) => (z.stepKeys || []).includes(upcoming.key))) || zones[0] || null;
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * How a destination crops its world.
 *
 * The focal point is the chapter's own zone — a fixture fact, never a guess — so
 * the window opens on the place that chapter's work actually happens. Chapters
 * standing in the same world are zoomed differently and centred on their own
 * zone, so two of them never read as the same picture even when the source
 * artwork is shared. Nothing is generated: this only chooses a frame.
 */
export function destinationFraming(zone, shareIndex = 0, base = 1.3) {
  const x = clamp(zone?.x ?? 50, 10, 90);
  const y = clamp(zone?.y ?? 50, 15, 85);
  const zoom = Number((base + (shareIndex % 3) * 0.16).toFixed(2));
  return {
    objectPosition: `${x}% ${y}%`,
    transformOrigin: `${x}% ${y}%`,
    transform: `scale(${zoom})`,
  };
}

/** How many chapters before this one stand in the same world. */
export function worldShareIndexes(rows = []) {
  const seen = {};
  return rows.reduce((map, row) => {
    const world = row.chapter.worldId || "unsectioned";
    map[row.chapter.key] = seen[world] || 0;
    seen[world] = (seen[world] || 0) + 1;
    return map;
  }, {});
}

/** Chip tones, matching the app's existing StatusBadge vocabulary. */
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

/**
 * How one destination describes itself. `isCurrent` is the source's recommendation,
 * so the same chapter reads the same way wherever it appears.
 */
export function destinationCopy(row, isCurrent, state) {
  const { progress } = row;
  const done = row.status === "completed";
  const locked = row.status === "locked";
  const empty = row.status === "empty";

  // Only optional activities that can actually be started now — an optional one
  // that is still locked is not "open".
  const optionalOpen = done
    ? (row.chapter.missions || []).filter(
        (m) => m.required === false && missionState(row, m, state) === "available"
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
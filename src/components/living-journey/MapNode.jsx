import React from "react";
import { Check, Lock, Map as MapIcon, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import { missionState, nextMission } from "@/lib/living-journey/progress";

/**
 * One stop on the journey map.
 *
 * The stop is a porthole into the chapter's own environment, cropped and zoomed
 * to the place that chapter's work actually sits in — so two chapters that share
 * an artwork still show different ground. The crop is clamped inside the image,
 * so a place near an edge stays visible rather than showing empty space.
 *
 * State never depends on colour alone: closed carries a tick, not-yet-open a
 * padlock, an empty milestone a dash, and every stop states its status in words.
 */
const ZOOM = 300;
const IMAGE_RATIO = 941 / 1672;

function cropStyle(zone) {
  const width = ZOOM;
  const height = ZOOM * IMAGE_RATIO;
  const zx = zone?.x ?? 50;
  const zy = zone?.y ?? 50;

  const left = Math.min(0, Math.max(-(width - 100), 50 - width * (zx / 100)));
  const top = Math.min(0, Math.max(-(height - 100), 50 - height * (zy / 100)));

  return { left: `${left}%`, top: `${top}%`, width: `${width}%` };
}

export default function MapNode({
  row,
  index,
  state,
  isCurrent,
  layout = "rail",
  side = "right",
  style,
  onOpen,
  onPreview,
}) {
  const world = worldFor(row.chapter.worldId);
  const zones = row.chapter.hotspots || [];
  const upcoming = nextMission(row, state);
  const zone =
    (upcoming && zones.find((z) => (z.stepKeys || []).includes(upcoming.key))) || zones[0] || null;

  const locked = row.status === "locked";
  const done = row.status === "completed";
  const empty = row.status === "empty";

  const optionalOpen = done
    ? (row.chapter.missions || []).filter(
        (mission) => mission.required === false && missionState(row, mission, state) === "available"
      ).length
    : 0;

  const statusText = done
    ? `closed · ${row.progress.requiredCompleted} of ${row.progress.requiredTotal} required`
    : isCurrent
      ? `recommended now · ${row.progress.requiredCompleted} of ${row.progress.requiredTotal} required`
      : locked
        ? row.gateReason || "not open yet"
        : empty
          ? "no activities configured"
          : `open · ${row.progress.requiredCompleted} of ${row.progress.requiredTotal} required`;

  const StatusIcon = done ? null : locked ? Lock : empty ? Minus : null;

  return (
    <button
      type="button"
      onClick={() => (locked ? onPreview(row.chapter.key) : onOpen(row.chapter.key))}
      style={style}
      aria-label={`${row.chapter.label}, ${row.chapter.range}, ${statusText}`}
      className={cn(
        "group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]",
        layout === "map"
          ? "absolute inset-x-0"
          : "flex w-full items-center gap-3 rounded-2xl py-2 text-left transition-colors hover:bg-muted/40"
      )}
    >
      <span
        className={cn(
          "relative shrink-0",
          layout === "map"
            ? isCurrent
              ? "absolute top-1/2 h-[104px] w-[104px] -translate-x-1/2 -translate-y-1/2"
              : "absolute top-1/2 h-[88px] w-[88px] -translate-x-1/2 -translate-y-1/2"
            : "h-14 w-14"
        )}
        style={layout === "map" ? { left: `${side === "left" ? 34 : 66}%` } : undefined}
      >
        {isCurrent && (
          <span
            aria-hidden
            className="absolute inset-0 rounded-full bg-[#0202ff]/25 blur-md motion-safe:animate-pulse"
          />
        )}

        <span
          className={cn(
            "absolute inset-0 overflow-hidden rounded-full border-2 bg-slate-900",
            done && "border-emerald-500",
            isCurrent && "border-[#0202ff]",
            locked && "border-dashed border-border",
            empty && "border-dashed border-amber-400",
            !done && !isCurrent && !locked && !empty && "border-border group-hover:border-[#0202ff]"
          )}
        >
          {world?.image ? (
            <img
              src={world.image}
              alt=""
              aria-hidden
              className={cn(
                "absolute h-auto max-w-none",
                locked && "opacity-45 grayscale",
                !locked && !done && !isCurrent && "opacity-90"
              )}
              style={cropStyle(zone)}
            />
          ) : (
            <span
              aria-hidden
              className={cn(
                "absolute inset-0 grid place-items-center bg-gradient-to-br text-white/60",
                world?.sceneTone || "from-[#101828] via-[#1b2233] to-[#080b12]"
              )}
            >
              <MapIcon className="h-4 w-4" />
            </span>
          )}

          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />

          {done && (
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white shadow">
                <Check className="h-3.5 w-3.5" />
              </span>
            </span>
          )}
        </span>

        {StatusIcon && (
          <span
            className={cn(
              "absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border bg-card shadow",
              locked && "border-border text-muted-foreground",
              empty && "border-amber-400 text-amber-600"
            )}
          >
            <StatusIcon className="h-3 w-3" />
          </span>
        )}
      </span>

      <span
        className={cn(
          "min-w-0",
          layout === "map"
            ? "absolute top-1/2 w-[28%] -translate-y-1/2"
            : "flex-1",
          layout === "map" && (side === "left" ? "text-right" : "text-left")
        )}
        style={layout === "map" ? (side === "left" ? { right: "72%" } : { left: "72%" }) : undefined}
      >
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em]",
            isCurrent ? "text-[#0202ff]" : "text-muted-foreground"
          )}
        >
          {String(index + 1).padStart(2, "0")}
          <span className="opacity-40">·</span>
          {row.chapter.range}
        </span>
        <span className="mt-1 block text-[14px] font-extrabold leading-snug tracking-tight">
          {row.chapter.label}
        </span>
        <span
          className={cn(
            "mt-1 block text-[11px] font-semibold leading-snug",
            isCurrent ? "text-[#0202ff]" : "text-muted-foreground"
          )}
        >
          {statusText}
          {optionalOpen > 0 && <span className="font-medium"> · {optionalOpen} optional open</span>}
        </span>
      </span>
    </button>
  );
}
import React from "react";
import { Check, Lock, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { artFor } from "@/lib/living-journey/atlas/settlementAssets";
import { SHADOW_OFFSET } from "@/lib/living-journey/atlas/lighting";

/**
 * A settlement, standing on the ground rather than pinned above it.
 *
 * The artwork is one of six hosted structures — outpost, settlement, observatory,
 * facility, spaceport, exploration base — and every progression state is drawn
 * *over* that same building rather than needing its own sprite:
 *
 *   open       a lit pad ring in the open tone
 *   completed  a green pad ring and a check at the foot of the building
 *   locked     a dimmed, desaturated building and a padlock
 *   next       the Wayfinder halo, expanding from the ground plane
 *   selected   a cool bloom and a slight lift
 *
 * The structure's base line — not its centre — sits on the geographic point, so a
 * building stands where the terrain says it stands. A soft, terrain-tinted contact
 * shadow and the pad ring share that same ground plane, which is what stops the
 * artwork reading as a floating application icon. Nothing opaque is drawn behind
 * the architecture: the sprite's own transparency is preserved.
 *
 * Visible size and hit area are separate. The architecture grows with the zoom;
 * the interactive target is never smaller than 44 px, and grows with the building.
 */

const ACCENT = {
  available: "#9ec2ff",
  current: "#c7d8ff",
  completed: "#5ee2a0",
  locked: "#7d8798",
  empty: "#f0c265",
};

const STATUS_TEXT = {
  completed: "Completed",
  current: "Next recommended",
  available: "Open",
  locked: "Not open yet",
  empty: "No activities",
};

export default function SettlementMark({
  destination,
  status = "available",
  isNext = false,
  selected = false,
  size = 34,
  shadowTone = "rgba(0,0,0,0.52)",
  rimTone = "rgba(226,240,255,0.34)",
  lockedFilter = "grayscale(0.5) brightness(0.75) contrast(1.1) drop-shadow(0 0 1.4px rgba(0,0,0,0.55))",
  onActivate,
}) {
  const tone = ACCENT[status] || ACCENT.available;
  const art = artFor(destination.type);
  const locked = status === "locked";

  // The architecture may be any size; the target it is reachable through is not
  // allowed to shrink below a touch.
  const hit = Math.max(44, Math.round(size));
  const padWidth = Math.round(size * art.footprint);
  const padHeight = Math.max(8, Math.round(size * 0.19));
  const belowBase = Math.round((1 - art.ground) * size);

  const label = `${destination.label}. ${destination.typeLabel || "Settlement"}. ${
    STATUS_TEXT[status] || "Open"
  }${isNext ? ". Next recommended activity." : "."}`;

  return (
    <button
      type="button"
      onClick={() => onActivate?.(destination)}
      aria-label={label}
      aria-pressed={selected}
      data-atlas-destination={destination.missionKey}
      data-atlas-structure={destination.type}
      className="group absolute -translate-x-1/2 -translate-y-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:ring-offset-2 focus-visible:ring-offset-black/50"
      style={{ left: `${destination.px}%`, top: `${destination.py}%`, width: hit, height: hit }}
    >
      {/* Contact shadow — the building's own shadow, thrown to the lower right by
          the same key light the terrain is shaded with. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -translate-x-1/2 translate-y-1/2 rounded-[50%]"
        style={{
          left: `calc(50% + ${Math.round(size * SHADOW_OFFSET.x)}px)`,
          bottom: -padHeight / 2 - Math.round(size * SHADOW_OFFSET.y * 0.12),
          width: Math.round(padWidth * 1.25),
          height: Math.round(padHeight * 1.9),
          background: `radial-gradient(ellipse at center, ${shadowTone} 0%, transparent 72%)`,
        }}
      />

      {/* Status pad: a lit ring on the ground plane, in the state's own tone. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 translate-y-1/2 rounded-[50%]"
        style={{
          bottom: -padHeight / 2,
          width: padWidth,
          height: padHeight,
          border: `${size > 60 ? 2 : 1.5}px solid ${tone}`,
          opacity: locked ? 0.55 : status === "completed" ? 0.9 : 0.8,
          boxShadow: "0 0 0 1px rgba(0,0,0,0.32)",
        }}
      />

      {/* Wayfinder halo — expands from the ground, never across the architecture. */}
      {isNext && (
        <span
          aria-hidden="true"
          className="lj-halo pointer-events-none absolute left-1/2 -translate-x-1/2 translate-y-1/2 rounded-[50%] border border-[#8fb4ff]"
          style={{
            bottom: -padHeight / 2,
            width: Math.round(padWidth * 1.4),
            height: Math.round(padHeight * 2.1),
          }}
        />
      )}

      {/* The structure itself, its base line on the geographic point. */}
      <img
        src={art.url}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        draggable={false}
        decoding="async"
        className={cn(
          "pointer-events-none absolute left-1/2 max-w-none -translate-x-1/2 select-none object-contain transition-transform duration-200",
          selected ? "scale-[1.06]" : "group-hover:scale-[1.03]"
        )}
        style={{
          width: size,
          height: size,
          bottom: -belowBase,
          opacity: locked ? 0.88 : 1,
          filter: locked
            ? lockedFilter
            : selected
              ? `drop-shadow(0 0 7px rgba(143,180,255,0.85)) drop-shadow(0 0 1px ${rimTone})`
              : `drop-shadow(0 2px 3px rgba(0,0,0,0.45)) drop-shadow(0 0 1px ${rimTone})`,
        }}
      />

      {status === "completed" && (
        <span
          className="pointer-events-none absolute left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-emerald-500 text-white shadow ring-1 ring-black/40"
          style={{ bottom: Math.round(size * 0.12) }}
        >
          <Check className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      )}
      {locked && (
        <span
          className="pointer-events-none absolute left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-black/80 text-white/85 ring-1 ring-white/30"
          style={{ bottom: Math.round(size * 0.12) }}
        >
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      )}

      {isNext && (
        <span
          className="pointer-events-none absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-full items-center gap-1 whitespace-nowrap rounded bg-black/80 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white"
          style={{ marginTop: -Math.round(size * 0.18) }}
        >
          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" /> Next
        </span>
      )}

      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-full mt-0.5 w-32 -translate-x-1/2 text-center text-[10px] font-semibold leading-tight transition-opacity",
          "text-white/85",
          selected || isNext ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        )}
        style={{ textShadow: "0 1px 3px rgba(0,0,0,0.9)" }}
      >
        {destination.label}
      </span>
    </button>
  );
}
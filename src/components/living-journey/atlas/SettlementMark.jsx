import React from "react";
import { Check, Lock, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A settlement, drawn as a structure rather than as a pin.
 *
 * Six reusable silhouettes — outpost, settlement, observatory, facility,
 * spaceport, exploration base — built from shared primitives (ground pad, mass,
 * mast, ring). They are provisional treatments for validating placement, scale
 * and interaction: final artwork replaces the glyph, not the system.
 *
 * Two things are deliberately not left to the artwork:
 *   • status, which is a ring plus one glyph, so it stays readable over any
 *     structure a designer later draws;
 *   • the Wayfinder, which is a halo outside the structure, so it never collides
 *     with a silhouette.
 *
 * These are the only structures on the map. Everything else the learner sees on
 * the ground — relief, coastlines, weather — is terrain, painted into the map
 * itself, so a decoration can never be mistaken for a destination.
 */

const PAD = "#05070d";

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

function Ground({ tone }) {
  return (
    <>
      <ellipse cx="16" cy="24.4" rx="9" ry="2.3" fill={PAD} opacity="0.5" />
      <ellipse cx="16" cy="24" rx="8" ry="2" fill={tone} opacity="0.12" />
    </>
  );
}

/** The six reusable structures, in a 32 × 32 box with the ground at y = 24. */
const GLYPHS = {
  research_outpost: (tone) => (
    <>
      <Ground tone={tone} />
      <path d="M10 24a6 6 0 0 1 12 0Z" fill="#e8eef8" stroke="#0a1120" strokeWidth="0.7" />
      <path d="M10 24a6 6 0 0 1 12 0" fill="none" stroke={tone} strokeWidth="0.9" opacity="0.85" />
      <path d="M16 18v-6.5" stroke="#e8eef8" strokeWidth="1.1" />
      <circle cx="16" cy="10.4" r="1.7" fill={tone} stroke="#0a1120" strokeWidth="0.5" />
      <rect x="21.4" y="20" width="4.2" height="4" rx="0.7" fill="#dbe4f2" stroke="#0a1120" strokeWidth="0.5" />
    </>
  ),

  planetary_settlement: (tone) => (
    <>
      <Ground tone={tone} />
      <rect x="7.6" y="18.4" width="5.4" height="5.6" rx="0.6" fill="#dbe4f2" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="13.4" y="14.2" width="6.4" height="9.8" rx="0.6" fill="#eef3fa" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="20.6" y="19.2" width="4.4" height="4.8" rx="0.6" fill="#cfd9e8" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="15" y="16.4" width="1.4" height="1.4" fill={tone} opacity="0.9" />
      <rect x="18" y="16.4" width="1.4" height="1.4" fill={tone} opacity="0.7" />
      <rect x="15" y="19.6" width="1.4" height="1.4" fill={tone} opacity="0.7" />
      <rect x="9" y="20.2" width="1.2" height="1.2" fill={tone} opacity="0.8" />
      <rect x="22" y="20.8" width="1.2" height="1.2" fill={tone} opacity="0.7" />
    </>
  ),

  observatory: (tone) => (
    <>
      <Ground tone={tone} />
      <path d="M7.8 24a8.2 8.2 0 0 1 16.4 0Z" fill="#eef3fa" stroke="#0a1120" strokeWidth="0.7" />
      <path d="M7.8 24a8.2 8.2 0 0 1 16.4 0" fill="none" stroke={tone} strokeWidth="0.9" opacity="0.8" />
      <rect x="15" y="16.2" width="2" height="7.8" fill="#0a1120" opacity="0.55" />
      <rect x="15.4" y="15.2" width="1.2" height="2.2" rx="0.6" fill={tone} />
      <rect x="6.4" y="23" width="19.2" height="1.9" rx="0.8" fill="#cfd9e8" stroke="#0a1120" strokeWidth="0.5" />
    </>
  ),

  science_facility: (tone) => (
    <>
      <Ground tone={tone} />
      <rect x="5.6" y="19" width="20.8" height="5" rx="0.7" fill="#eef3fa" stroke="#0a1120" strokeWidth="0.55" />
      <rect x="8.6" y="12.8" width="3.4" height="6.2" rx="0.5" fill="#dbe4f2" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="19.6" y="15" width="3.2" height="4" rx="0.5" fill="#dbe4f2" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="9.4" y="14.2" width="1.8" height="1" fill={tone} opacity="0.9" />
      <path d="M12.6 20.6h9.4" stroke={tone} strokeWidth="0.8" opacity="0.8" />
      <circle cx="20.2" cy="12.4" r="1.5" fill="none" stroke={tone} strokeWidth="0.9" />
    </>
  ),

  spaceport: (tone) => (
    <>
      <Ground tone={tone} />
      <rect x="3.6" y="21.4" width="24.8" height="2.8" rx="0.8" fill="#cdd8e7" stroke="#0a1120" strokeWidth="0.5" />
      <path d="M5.4 22.8h21" stroke={tone} strokeWidth="0.7" strokeDasharray="2.2 2" opacity="0.95" />
      <rect x="20.2" y="13.4" width="4.2" height="8" rx="0.6" fill="#eef3fa" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="21.2" y="14.6" width="2.2" height="2.2" fill={tone} opacity="0.9" />
      <circle cx="10.6" cy="21.2" r="2.6" fill="none" stroke={tone} strokeWidth="0.9" />
      <circle cx="10.6" cy="21.2" r="0.9" fill={tone} />
    </>
  ),

  exploration_base: (tone) => (
    <>
      <Ground tone={tone} />
      <rect x="6.6" y="19.4" width="5.6" height="4.4" rx="2.2" fill="#dbe4f2" stroke="#0a1120" strokeWidth="0.5" />
      <rect x="13.2" y="16.6" width="5.8" height="7.2" rx="2.6" fill="#eef3fa" stroke="#0a1120" strokeWidth="0.55" />
      <rect x="20.2" y="20" width="4.6" height="3.8" rx="1.8" fill="#cfd9e8" stroke="#0a1120" strokeWidth="0.5" />
      <path d="M16.1 16.4V11" stroke="#e8eef8" strokeWidth="1" />
      <circle cx="16.1" cy="10" r="1.5" fill={tone} stroke="#0a1120" strokeWidth="0.5" />
      <rect x="14.6" y="18.6" width="3" height="1.2" fill={tone} opacity="0.85" />
    </>
  ),
};

export default function SettlementMark({
  destination,
  status = "available",
  isNext = false,
  selected = false,
  size = 34,
  onActivate,
}) {
  const tone = ACCENT[status] || ACCENT.available;
  const glyph = GLYPHS[destination.type] || GLYPHS.planetary_settlement;
  const locked = status === "locked";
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
      className="group absolute -translate-x-1/2 -translate-y-1/2 outline-none"
      style={{ left: `${destination.px}%`, top: `${destination.py}%` }}
    >
      <span className="relative flex items-center justify-center" style={{ width: 44, height: 44 }}>
        {isNext && (
          <span
            aria-hidden="true"
            className="lj-halo absolute h-12 w-12 rounded-full border border-[#8fb4ff]/70"
          />
        )}

        <span
          className={cn(
            // A dark plate under every structure, so a silhouette reads on ice,
            // sand and basalt alike — and never depends on the artwork's own
            // contrast to stay legible.
            "relative flex items-center justify-center rounded-full bg-black/45 ring-1 ring-white/25 transition-transform",
            "focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/60",
            selected ? "scale-110" : "group-hover:scale-105",
            isNext && "ring-2 ring-[#8fb4ff] ring-offset-1 ring-offset-black/40"
          )}
          style={{ width: size, height: size }}
        >
          <svg
            viewBox="0 0 32 32"
            width={size}
            height={size}
            role="presentation"
            aria-hidden="true"
            style={{ opacity: locked ? 0.55 : 1, overflow: "visible" }}
          >
            {glyph(tone)}
          </svg>
        </span>

        {status === "completed" && (
          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow ring-1 ring-black/30">
            <Check className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
        )}
        {locked && (
          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/75 text-white/85 ring-1 ring-white/25">
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
        )}
      </span>

      {isNext && (
        <span className="pointer-events-none absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-full items-center gap-1 whitespace-nowrap rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white">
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
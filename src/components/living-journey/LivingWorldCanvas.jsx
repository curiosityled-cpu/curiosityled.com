import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import WorldDestinationMarker from "@/components/living-journey/WorldDestinationMarker";
import LivingPathLayer from "@/components/living-journey/LivingPathLayer";
import MarkerTooltip from "@/components/living-journey/MarkerTooltip";
import WayfinderLabel from "@/components/living-journey/WayfinderLabel";
import MotionToggle from "@/components/living-journey/MotionToggle";
import { useLivingMotion } from "@/hooks/useLivingMotion";
import { destinationCopy } from "@/lib/living-journey/destinationCopy";

/**
 * The Living World itself.
 *
 * One aspect-locked plate at the artwork's own ratio, with every anchor and route
 * measured in the same coordinate system as the image — never against the outer
 * container's padding or letterboxing. Because the plate's box *is* the artwork's
 * ratio, `object-contain` and `object-cover` are the same rectangle here, so a
 * percentage coordinate always lands on the same building at every size.
 *
 * Destinations render in chapter order, so keyboard and screen-reader order is
 * the journey's order regardless of where a place sits on the plate. One hovered
 * key drives one tooltip; markers themselves never move.
 */
export default function LivingWorldCanvas({
  template,
  group,
  state,
  selectedKey,
  recommendedKey,
  flashKey,
  focus,
  onSelect,
  onArtworkError,
}) {
  const [failed, setFailed] = useState(false);
  const [hoverKey, setHoverKey] = useState(null);
  // Named apart from framer's `motion` so `<motion.div>` keeps its component.
  const livingMotion = useLivingMotion();

  useEffect(() => {
    setFailed(false);
    setHoverKey(null);
  }, [template?.id]);

  if (!template || !group) return null;

  if (failed) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-6">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">
          <ImageOff className="h-3.5 w-3.5" /> Artwork unavailable
        </p>
        <h2 className="mt-1.5 text-lg font-extrabold tracking-tight">This world could not load</h2>
        <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">
          The environment image did not arrive. Every chapter is still listed below with the same
          status, progress and actions — nothing about the journey changed.
        </p>
      </div>
    );
  }

  const hovered = group.slots.find((entry) => entry.row.chapter.key === hoverKey) || null;
  const recommended = group.slots.find((entry) => entry.row.chapter.key === recommendedKey) || null;
  const hoveredCopy = hovered ? destinationCopy(hovered.row, hovered.row.chapter.key === recommendedKey, state) : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-[0_24px_70px_-50px_rgba(15,23,42,0.75)]">
      <motion.div
        key={template.id}
        className="relative w-full"
        style={{
          aspectRatio: template.aspect,
          // The camera pushes toward the destination the learner chose. Markers
          // scale with the plate, so nothing stretches or detaches from its place.
          transformOrigin: focus ? `${focus.x}% ${focus.y}%` : "50% 50%",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, scale: focus ? focus.scale : 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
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
            onArtworkError?.();
          }}
          className="absolute inset-0 h-full w-full select-none object-contain"
        />

        {/* A light scrim so white labels hold contrast over bright terrain. */}
        <div
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 bg-gradient-to-t", template.scrim)}
        />

        <LivingPathLayer
          template={template}
          slots={group.slots}
          state={state}
          selectedKey={selectedKey}
          recommendedKey={recommendedKey}
          motionOn={livingMotion.active}
        />

        {group.slots.map(({ slot, row }) => (
          <WorldDestinationMarker
            key={row.chapter.key}
            slot={slot}
            row={row}
            state={state}
            selected={selectedKey === row.chapter.key}
            isCurrent={recommendedKey === row.chapter.key}
            flash={flashKey === row.chapter.key}
            motionOn={livingMotion.active}
            onHover={setHoverKey}
            onSelect={onSelect}
          />
        ))}

        {/* The Wayfinder: named, ringed, and never in the way of its own tooltip. */}
        {recommended && hoverKey !== recommendedKey && (
          <WayfinderLabel x={recommended.slot.x} y={recommended.slot.y} text="Current destination" />
        )}

        {hovered && (
          <MarkerTooltip
            x={hovered.slot.x}
            y={hovered.slot.y}
            title={hovered.row.chapter.label}
            meta={`${hoveredCopy.chip} · ${hovered.row.chapter.range}`}
          />
        )}

        <div className="absolute right-2.5 top-2.5 z-30">
          <MotionToggle
            active={livingMotion.active}
            reduced={livingMotion.reduced}
            onToggle={livingMotion.toggle}
          />
        </div>
      </motion.div>
    </div>
  );
}
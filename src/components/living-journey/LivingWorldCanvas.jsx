import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import WorldDestinationMarker from "@/components/living-journey/WorldDestinationMarker";
import LivingPathLayer from "@/components/living-journey/LivingPathLayer";
import { useAmbientActive, useMotionPaused } from "@/lib/living-journey/motion";

/**
 * The Living World itself.
 *
 * One aspect-locked plate at the artwork's own ratio, with every anchor and region
 * measured in the same coordinate system as the image — never against the outer
 * container's padding or letterboxing. Destinations are rendered in chapter order,
 * so the keyboard and screen-reader order is the journey's order regardless of
 * where a place happens to sit on the plate.
 *
 * The opening is a short arrival: the environment settles in, the Living Path draws
 * between the chapters that are actually placed, then the destinations rise in a
 * restrained stagger. Reduced motion gets the same final state immediately.
 */
export default function LivingWorldCanvas({
  template,
  group,
  state,
  selectedKey,
  recommendedKey,
  flashKey,
  onSelect,
  onArtworkError,
}) {
  const [failed, setFailed] = useState(false);
  const reduceMotion = useReducedMotion();
  const motionPaused = useMotionPaused();
  const frameRef = useRef(null);
  const ambientActive = useAmbientActive(frameRef);
  // Ambient movement runs only while the learner wants it and the world is on screen.
  const flow = ambientActive && !motionPaused;

  useEffect(() => {
    setFailed(false);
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

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-[0_24px_70px_-50px_rgba(15,23,42,0.75)]">
      <motion.div
        key={template.id}
        ref={frameRef}
        className="relative w-full"
        style={{ aspectRatio: template.aspect }}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.988 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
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
          paused={!flow}
        />

        {group.slots.map(({ slot, row }, index) => (
          <WorldDestinationMarker
            key={row.chapter.key}
            slot={slot}
            row={row}
            state={state}
            index={index}
            selected={selectedKey === row.chapter.key}
            isCurrent={recommendedKey === row.chapter.key}
            dimmed={!!selectedKey}
            flash={flashKey === row.chapter.key}
            onSelect={onSelect}
          />
        ))}
      </motion.div>
    </div>
  );
}
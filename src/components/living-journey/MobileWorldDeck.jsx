import React from "react";
import { ChevronLeft, ChevronRight, CornerDownRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STATUS_DOT, destinationCopy } from "@/lib/living-journey/destinationCopy";
import LivingPathLayer from "@/components/living-journey/LivingPathLayer";

/**
 * The Living World on a narrow screen.
 *
 * A zoomed crop of the selected place keeps the learner inside the world, the
 * contextual panel sits beneath it (passed in as children), and navigation is
 * visible controls — never a gesture, never a hotspot to hit on a phone.
 */
const ZOOM = 3.4;

const clampOffset = (value) => Math.min(0, Math.max(100 - ZOOM * 100, value));

export default function MobileWorldDeck({
  template,
  group,
  state,
  selectedKey,
  recommendedKey,
  onSelect,
  onReturnToCurrent,
  children,
}) {
  if (!template || !group) return null;

  const index = group.slots.findIndex((entry) => entry.row.chapter.key === selectedKey);
  const active = group.slots[Math.max(0, index)];
  const atStart = index <= 0;
  const atEnd = index >= group.slots.length - 1;

  const go = (delta) => {
    const next = group.slots[Math.max(0, Math.min(group.slots.length - 1, index + delta))];
    if (next) onSelect(next.row.chapter.key);
  };

  const slot = active?.slot;
  const row = active?.row;
  const copy = row ? destinationCopy(row, row.chapter.key === recommendedKey, state) : null;

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-border bg-slate-900">
        <div className="relative w-full" style={{ aspectRatio: template.aspect }}>
          {slot && (
            <div
              className="absolute"
              style={{
                width: `${ZOOM * 100}%`,
                left: `${clampOffset(50 - slot.x * ZOOM)}%`,
                top: `${clampOffset(50 - slot.y * ZOOM)}%`,
                aspectRatio: template.aspect,
              }}
            >
              <img
                src={template.image}
                alt=""
                aria-hidden
                width={template.width}
                height={template.height}
                loading="lazy"
                decoding="async"
                className="h-full w-full select-none"
              />
              {/* The same Living Path, registered to the same plate and cropped with it. */}
              <LivingPathLayer
                template={template}
                slots={group.slots}
                state={state}
                selectedKey={selectedKey}
                recommendedKey={recommendedKey}
                motionOn={false}
              />
            </div>
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
            <p className="min-w-0 truncate text-[12px] font-bold text-white drop-shadow">
              {slot?.place || slot?.label}
            </p>
            <p className="shrink-0 text-[10.5px] font-bold tabular-nums text-white/70">
              {Math.max(0, index) + 1}/{group.slots.length}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3">{children}</div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0"
          onClick={() => go(-1)}
          disabled={atStart}
          aria-label={
            atStart
              ? "No previous destination"
              : `Previous destination: ${group.slots[index - 1].row.chapter.label}`
          }
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {group.slots.map((entry, i) => {
            const activeDot = entry.row.chapter.key === selectedKey;
            return (
              <button
                key={entry.row.chapter.key}
                type="button"
                onClick={() => onSelect(entry.row.chapter.key)}
                aria-pressed={activeDot}
                aria-label={`Go to ${entry.row.chapter.label}, ${entry.row.chapter.range}`}
                title={entry.row.chapter.label}
                className={cn(
                  "flex h-11 min-w-11 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors",
                  activeDot
                    ? "border-[#0202ff] bg-[#0202ff] text-white"
                    : "border-border bg-card text-muted-foreground",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                )}
              >
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", activeDot ? "bg-white" : STATUS_DOT[entry.row.status])}
                />
                <span className="tabular-nums">{i + 1}</span>
              </button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0"
          onClick={() => go(1)}
          disabled={atEnd}
          aria-label={
            atEnd ? "No next destination" : `Next destination: ${group.slots[index + 1].row.chapter.label}`
          }
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {recommendedKey && selectedKey !== recommendedKey && (
        <Button
          variant="ghost"
          className="mt-1 h-11 w-full gap-1.5 text-[12px] font-semibold text-[#0202ff] hover:bg-[#0202ff]/10"
          onClick={onReturnToCurrent}
        >
          <CornerDownRight className="h-3.5 w-3.5" /> Return to current
        </Button>
      )}

      {copy?.done && copy.optionalOpen > 0 && (
        <p className="mt-1 px-1 text-[11px] text-muted-foreground">
          {copy.optionalOpen === 1 ? "One optional activity is" : `${copy.optionalOpen} optional activities are`} still
          open.
        </p>
      )}
    </div>
  );
}
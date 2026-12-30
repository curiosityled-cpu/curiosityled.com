import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChevronLeft, ChevronRight, CornerDownRight, Lock, Minus, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import { CHIP_TONE, STATUS_DOT, destinationCopy, destinationZone } from "@/lib/living-journey/atlas";
import { ProgressBar } from "@/components/living-journey/MissionBadges";

/**
 * The atlas on a narrow screen: one destination at a time.
 *
 * It opens on the chapter the source recommends. Swiping is one way to move and
 * never the only way — there are visible previous/next controls, a direct picker,
 * and a persistent way back to the recommendation. Moving between destinations is
 * navigation only: it changes nothing about progress, eligibility or the
 * recommendation itself.
 */
const SWIPE_THRESHOLD = 48;

export default function MobileDestinationDeck({
  rows,
  state,
  recommendedKey,
  onOpenChapter,
  onPreviewChapter,
}) {
  const reduce = useReducedMotion();
  const recommendedIndex = Math.max(
    0,
    rows.findIndex((row) => row.chapter.key === recommendedKey)
  );
  const [index, setIndex] = useState(recommendedIndex);
  const [touchX, setTouchX] = useState(null);

  // A new recommendation (a finished chapter, a different fixture) re-opens the deck there.
  useEffect(() => {
    setIndex(recommendedIndex);
  }, [recommendedIndex]);

  const row = rows[Math.min(index, rows.length - 1)];
  if (!row) return null;

  const isCurrent = row.chapter.key === recommendedKey;
  const world = worldFor(row.chapter.worldId);
  const zone = destinationZone(row, state);
  const copy = destinationCopy(row, isCurrent, state);
  const StatusIcon = copy.done ? Check : copy.locked ? Lock : copy.empty ? Minus : PlayCircle;
  const atStart = index === 0;
  const atEnd = index >= rows.length - 1;

  const go = (delta) =>
    setIndex((current) => Math.max(0, Math.min(rows.length - 1, current + delta)));

  const endSwipe = (event) => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    setTouchX(null);
    if (Math.abs(dx) > SWIPE_THRESHOLD) go(dx < 0 ? 1 : -1);
  };

  const open = () => (copy.locked ? onPreviewChapter(row.chapter.key) : onOpenChapter(row.chapter.key));

  return (
    <div>
      <div
        onTouchStart={(event) => setTouchX(event.touches[0].clientX)}
        onTouchEnd={endSwipe}
        onTouchCancel={() => setTouchX(null)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={row.chapter.key}
            initial={reduce ? false : { opacity: 0, x: 26 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -26 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: "easeOut" }}
            className={cn(
              "overflow-hidden rounded-2xl border bg-card",
              isCurrent ? "border-[#0202ff] shadow-[0_18px_48px_-30px_rgba(2,2,255,0.75)]" : "border-border"
            )}
            aria-label={`${row.chapter.label}, ${copy.chip}`}
          >
            <div className="relative h-[196px] overflow-hidden bg-slate-900">
              {world?.image ? (
                <img
                  src={world.image}
                  alt=""
                  aria-hidden
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover",
                    copy.locked && "saturate-[0.78] brightness-[0.94]"
                  )}
                  style={{ objectPosition: `${zone?.x ?? 50}% ${zone?.y ?? 50}%` }}
                />
              ) : (
                <div
                  aria-hidden
                  className={cn(
                    "absolute inset-0 bg-gradient-to-br",
                    world?.sceneTone || "from-[#101828] via-[#1b2233] to-[#080b12]"
                  )}
                />
              )}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-black/10" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur",
                        CHIP_TONE[copy.tone]
                      )}
                    >
                      <StatusIcon className="h-2.5 w-2.5" />
                      {copy.chip}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
                      {row.chapter.range}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-[20px] font-extrabold leading-[1.1] tracking-tight text-white">
                    {row.chapter.label}
                  </h3>
                </div>
                <span className="shrink-0 pb-1 text-[10.5px] font-bold tabular-nums text-white/55">
                  {index + 1}/{rows.length}
                </span>
              </div>
            </div>

            <div className="p-3.5">
              {row.chapter.objective && (
                <p className="text-[12.5px] leading-relaxed text-muted-foreground">{row.chapter.objective}</p>
              )}

              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  {copy.detail}
                  {copy.optionalOpen > 0 ? ` · ${copy.optionalOpen} optional` : ""}
                </p>
                <p className="text-[11px] font-bold tabular-nums text-muted-foreground">{row.progress.percent}%</p>
              </div>
              {!copy.empty && (
                <ProgressBar
                  value={row.progress.percent}
                  tone={copy.done ? "bg-emerald-500" : "bg-[#0202ff]"}
                  className="mt-1.5"
                />
              )}

              <Button
                className={cn(
                  "mt-3 h-10 w-full gap-1.5 text-[13px] font-semibold",
                  copy.locked
                    ? "bg-card text-foreground"
                    : "bg-[#0202ff] text-white hover:bg-[#0101dd]"
                )}
                variant={copy.locked ? "outline" : "default"}
                onClick={open}
              >
                {copy.locked ? <Lock className="h-3.5 w-3.5" /> : null}
                {copy.action} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={() => go(-1)}
          disabled={atStart}
          aria-label={atStart ? "No previous destination" : `Previous destination: ${rows[index - 1].chapter.label}`}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {rows.map((item, i) => {
            const active = i === index;
            return (
              <button
                key={item.chapter.key}
                type="button"
                onClick={() => setIndex(i)}
                aria-current={active ? "true" : undefined}
                aria-label={`Go to destination ${i + 1}: ${item.chapter.label}, ${item.chapter.range}`}
                title={item.chapter.label}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors",
                  active
                    ? "border-[#0202ff] bg-[#0202ff] text-white"
                    : "border-border bg-card text-muted-foreground",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-white" : STATUS_DOT[item.status])} />
                <span className="tabular-nums">{i + 1}</span>
              </button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={() => go(1)}
          disabled={atEnd}
          aria-label={atEnd ? "No next destination" : `Next destination: ${rows[index + 1].chapter.label}`}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {!isCurrent && recommendedKey && (
        <Button
          variant="ghost"
          className="mt-1.5 h-9 w-full gap-1.5 text-[12px] font-semibold text-[#0202ff] hover:bg-[#0202ff]/10"
          onClick={() => onOpenChapter(recommendedKey)}
        >
          <CornerDownRight className="h-3.5 w-3.5" /> Return to current chapter
        </Button>
      )}
    </div>
  );
}
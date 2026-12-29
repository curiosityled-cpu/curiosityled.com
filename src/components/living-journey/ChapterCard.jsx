import React from "react";
import { ArrowRight, Eye, Lock, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import WorldArt from "@/components/living-journey/WorldArt";
import { ProgressBar, StatusBadge } from "@/components/living-journey/MissionBadges";
import { worldFor } from "@/lib/living-journey/worlds";

/**
 * One chapter, as it appears in the journey overview. It shows what the chapter
 * is, where it happens and whether it is open — never how to force it open.
 */
export default function ChapterCard({ row, onOpen, onPreview }) {
  const { chapter, progress, status, locked, empty } = row;
  const world = worldFor(chapter.worldId);

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow",
        status === "current" ? "border-[#0202ff]/35 shadow-[0_10px_30px_-18px_rgba(2,2,255,0.55)]" : "border-border",
        locked && "opacity-90"
      )}
    >
      <WorldArt world={world} rounded="rounded-none" className="h-28 sm:h-32">
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">
              {chapter.range || "Chapter"}
            </p>
            <h3 className="truncate text-[15px] font-extrabold tracking-tight text-white">
              {chapter.label}
            </h3>
          </div>
          <StatusBadge status={status} className="shrink-0" />
        </div>
        {locked && (
          <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/50 text-white">
            <Lock className="h-3 w-3" />
          </span>
        )}
      </WorldArt>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <p className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">
          {chapter.objective}
        </p>

        <div className="mt-auto space-y-2">
          {empty ? (
            <p className="rounded-lg border border-dashed border-border px-2 py-1.5 text-[11px] text-muted-foreground">
              No activities configured
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                <span>
                  {progress.requiredCompleted} of {progress.requiredTotal} required done
                </span>
                <span className="tabular-nums">{progress.percent}%</span>
              </div>
              <ProgressBar
                value={progress.percent}
                tone={progress.complete ? "bg-emerald-500" : "bg-[#0202ff]"}
              />
            </>
          )}

          <div className="flex items-center gap-1.5 pt-0.5">
            {status === "completed" && (
              <Button size="sm" variant="outline" className="h-8 flex-1 gap-1.5 text-xs" onClick={() => onOpen(chapter.key)}>
                <Eye className="h-3.5 w-3.5" /> Review chapter
              </Button>
            )}
            {status === "current" && (
              <Button
                size="sm"
                className="h-8 flex-1 gap-1.5 bg-[#0202ff] text-xs text-white hover:bg-[#0101dd]"
                onClick={() => onOpen(chapter.key)}
              >
                <PlayCircle className="h-3.5 w-3.5" /> Continue
              </Button>
            )}
            {status === "available" && (
              <Button size="sm" variant="outline" className="h-8 flex-1 gap-1.5 text-xs" onClick={() => onOpen(chapter.key)}>
                Open chapter <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
            {status === "locked" && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 flex-1 gap-1.5 text-xs"
                onClick={() => onPreview(chapter.key)}
              >
                <Eye className="h-3.5 w-3.5" /> Read-only preview
              </Button>
            )}
            {status === "empty" && (
              <Button size="sm" variant="outline" className="h-8 flex-1 gap-1.5 text-xs" onClick={() => onOpen(chapter.key)}>
                Open chapter <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
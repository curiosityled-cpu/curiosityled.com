import React, { useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  MousePointerClick,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Eye,
} from "lucide-react";

/**
 * The guide, docked under the demo bar.
 *
 * It sits in the flow of the page rather than floating over it, so nothing is
 * ever hidden behind it. Two things are always visible: the one sentence of
 * narration and the one control to press. The narration itself can be collapsed
 * or the whole guide put away, and the step it names stays lit on the screen.
 */
export default function DemoGuide({
  text,
  caption,
  stepLabel,
  speaking,
  voiceOn,
  supported,
  onReplay,
  onToggleVoice,
  onAction,
  hint,
}) {
  const [open, setOpen] = useState(true);
  const [hidden, setHidden] = useState(false);

  if (hidden) {
    return (
      <div className="flex items-center gap-2 border-b border-border bg-card/90 px-4 py-1 sm:px-6">
        <button
          type="button"
          onClick={() => setHidden(false)}
          className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Eye className="h-3.5 w-3.5" />
          Show the guide
        </button>
        <span className="truncate text-[11px] text-muted-foreground">
          Next: press <span className="font-semibold text-foreground">{stepLabel}</span>
        </span>
      </div>
    );
  }

  return (
    <div className="border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 px-3 py-2 sm:px-6 sm:py-2.5">
        <span className="relative mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-[9.5px] font-bold text-white">
          CL
          {speaking && (
            <span className="absolute inset-0 animate-ping rounded-full bg-[#0202ff]/30" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          {open && (
            <>
              {caption && (
                <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-muted-foreground">
                  {caption}
                </p>
              )}
              <p className="mt-0.5 text-[12.5px] leading-[1.45] text-foreground">{text}</p>
            </>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="flex items-center gap-1.5 text-[11.5px] leading-tight text-foreground">
              <MousePointerClick className="h-3.5 w-3.5 flex-shrink-0 text-[#0202ff]" />
              <span>
                Next: press{" "}
                <span className="font-bold">{stepLabel}</span>{" "}
                on the screen
              </span>
            </p>

            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1 rounded-md bg-[#0202ff] px-2 py-1 text-[10.5px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
            >
              Do it for me
            </button>

            {hint && (
              <span className="text-[11px] font-semibold text-amber-700">{hint}</span>
            )}
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onReplay}
            title="Play this again"
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleVoice}
            title={voiceOn ? "Turn the voice off" : "Turn the voice on"}
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {voiceOn && supported ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            title={open ? "Collapse the narration" : "Show the narration"}
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setHidden(true)}
            title="Put the guide away"
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
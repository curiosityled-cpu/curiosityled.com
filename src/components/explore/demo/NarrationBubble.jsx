import React from "react";
import { Volume2, VolumeX, RotateCcw, ArrowRight } from "lucide-react";

/**
 * The voice: one sentence of narration, spoken and shown.
 *
 * It sits over the app the way a guide would stand next to you, so the screen
 * itself stays the working product rather than an explanation of it.
 */
export default function NarrationBubble({
  text,
  caption,
  speaking,
  voiceOn,
  supported,
  onReplay,
  onToggleVoice,
  action,
  actionLabel = "Next",
  onAction,
  children,
}) {
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex justify-center sm:inset-x-auto sm:bottom-5 sm:left-6 sm:justify-start">
      <div className="pointer-events-auto w-full max-w-[30rem] rounded-2xl border border-border bg-card p-3.5 shadow-xl shadow-black/10 sm:p-4">
        <div className="flex items-start gap-3">
          <div className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-[13px] font-bold text-white">
            CL
            {speaking && (
              <span className="absolute inset-0 animate-ping rounded-full bg-[#0202ff]/30" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {caption && (
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                {caption}
              </p>
            )}
            <p className="mt-0.5 text-[13.5px] leading-[1.5] text-foreground">{text}</p>
          </div>

          <div className="flex flex-shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onReplay}
              title="Play this again"
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceOn ? "Turn the voice off" : "Turn the voice on"}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {voiceOn && supported ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {!supported && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            This browser cannot speak, so the narration is text only.
          </p>
        )}

        {children}

        {action && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
            >
              {actionLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
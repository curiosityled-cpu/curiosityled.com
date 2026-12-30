import React, { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A Living World's artwork, with an honest fallback.
 *
 * `preserveAspect` makes the frame take the artwork's own aspect ratio (read from
 * the loaded image, so it holds for any asset dropped in later). The frame then
 * matches the image exactly, which means:
 *   - the environment is never cropped to fit a fixed height, and
 *   - a hotspot's x/y percentage is a position on the image itself, not on an
 *     arbitrary container, so pins stay on the place they name at every width.
 *
 * If the environment image is missing or fails to load, the scene still reads as
 * a scene: the world's own tone, its name, and nothing pretending to be artwork.
 */
export default function WorldArt({
  world,
  className,
  imgClassName,
  children,
  rounded = "rounded-2xl",
  preserveAspect = false,
  fallbackAspect = "16 / 9",
  onUnavailable,
}) {
  const [failed, setFailed] = useState(false);
  const [ratio, setRatio] = useState(null);
  const tone = world?.sceneTone || "from-slate-700 via-slate-800 to-slate-900";

  return (
    <div
      className={cn("relative overflow-hidden bg-slate-900", rounded, className)}
      style={preserveAspect ? { aspectRatio: ratio || world?.aspect || fallbackAspect } : undefined}
    >
      <div className={cn("absolute inset-0 bg-gradient-to-br", tone)} aria-hidden />

      {world?.image && !failed && (
        <img
          src={world.image}
          alt={world.label ? `${world.label} environment` : "Journey environment"}
          onError={() => {
            setFailed(true);
            onUnavailable?.();
          }}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            if (naturalWidth && naturalHeight) setRatio(`${naturalWidth} / ${naturalHeight}`);
          }}
          className={cn("absolute inset-0 h-full w-full object-cover", imgClassName)}
        />
      )}

      {(!world?.image || failed) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-white/70">
          <ImageOff className="h-5 w-5" aria-hidden />
          <p className="text-xs font-semibold uppercase tracking-[0.18em]">
            {world?.label || "Scene"}
          </p>
          <p className="max-w-[22rem] text-[11px] leading-relaxed text-white/50">
            {world?.caption || "This environment's artwork is unavailable. The chapter still works in list mode."}
          </p>
        </div>
      )}

      {children}
    </div>
  );
}
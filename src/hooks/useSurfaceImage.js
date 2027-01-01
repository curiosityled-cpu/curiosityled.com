import { useEffect, useState } from "react";
import { hasSurface, surfaceUrl } from "@/lib/living-journey/atlas/planetRender";
import * as diagnostics from "@/lib/living-journey/atlas/diagnostics";

/**
 * A world's surface, delivered coarse first and full-resolution when it is ready.
 *
 * Entering a planet used to draw its 1280-pixel map in one blocking pass before
 * anything could appear. The map is drawn from the same field every time, so a
 * narrower render is not a different picture — it is the same picture at fewer
 * samples, roughly a quarter of the work. That is what the learner sees first, and
 * the full map replaces it as soon as the browser is idle.
 *
 * Three rules keep it honest:
 *
 *   - a world already in the render cache is shown complete, with no coarse frame
 *     and no upgrade, so repeat entry is unchanged;
 *   - the upgrade is cancelled on unmount and whenever the world changes, so a
 *     learner who leaves cannot have a stale frame painted over the next planet;
 *   - nothing is animated. Reduced motion is respected by construction: the swap
 *     is a single image replacement, not a transition.
 *
 * `revision` exists so a caller can force a fresh look at the same world — the
 * chapter world uses it when a biome's albedo finishes decoding, because that
 * changes what the map is made of.
 */
export default function useSurfaceImage(identity, width = 1280, revision = 0) {
  const coarseWidth = Math.round(width * 0.55);

  // Design Lab only: a no-op unless the lab has enabled diagnostics.
  useEffect(() => {
    if (identity && hasSurface(identity, width)) diagnostics.mark("surface.cached", { width });
  }, [identity, width, revision]);

  const read = () => {
    if (!identity) return { url: null, quality: "none" };
    if (hasSurface(identity, width)) return { url: surfaceUrl(identity, width), quality: "full" };
    return { url: surfaceUrl(identity, coarseWidth), quality: "coarse" };
  };

  const [image, setImage] = useState(read);

  useEffect(() => {
    if (!identity) {
      setImage({ url: null, quality: "none" });
      return undefined;
    }

    // Already drawn at full size: show it and do no further work.
    if (hasSurface(identity, width)) {
      setImage({ url: surfaceUrl(identity, width), quality: "full" });
      return undefined;
    }

    diagnostics.start("surface.coarse");
    setImage({ url: surfaceUrl(identity, coarseWidth), quality: "coarse" });
    diagnostics.finish("surface.coarse", { width: coarseWidth });

    let cancelled = false;
    let handle = null;
    let usedIdle = false;

    const upgrade = () => {
      if (cancelled) return;
      diagnostics.start("surface.full");
      setImage({ url: surfaceUrl(identity, width), quality: "full" });
      diagnostics.finish("surface.full", { width });
    };

    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
      usedIdle = true;
      handle = window.requestIdleCallback(upgrade, { timeout: 1500 });
    } else {
      handle = setTimeout(upgrade, 32);
    }

    return () => {
      cancelled = true;
      if (usedIdle && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(handle);
      } else {
        clearTimeout(handle);
      }
    };
  }, [identity, width, revision]);

  return image;
}
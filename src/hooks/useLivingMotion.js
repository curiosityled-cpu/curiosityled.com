import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Motion state for the Living Atlas.
 *
 * One place decides whether pathway illumination and the Wayfinder halo animate:
 * the learner's own pause control, the operating system's reduced-motion
 * preference, and whether the tab is actually being looked at. When any of them
 * says stop, the layers fall back to their static treatment — the path, its
 * progress tones and the Wayfinder ring are all still drawn, so nothing is lost.
 *
 * The animation itself is CSS on the SVG, so pausing costs no rendering loop.
 */
export function useLivingMotion() {
  const reduced = !!useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(
    () => typeof document !== "undefined" && document.visibilityState === "hidden"
  );

  useEffect(() => {
    const sync = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  return {
    /** True only when animation should actually run. */
    active: !reduced && !paused && !hidden,
    paused,
    reduced,
    toggle: () => setPaused((value) => !value),
  };
}
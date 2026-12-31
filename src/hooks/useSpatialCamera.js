import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { durationFor } from "@/lib/living-journey/spatial/camera";

/**
 * Camera and transition state for a spatial environment.
 *
 * One place decides which zone the camera is framing, whether a move is in
 * flight, and how long it takes. Two rules keep it honest:
 *
 *   - one move at a time: a second request inside the same gesture is ignored, so
 *     a double click cannot start two overlapping travels;
 *   - reduced motion resolves every duration to zero, so the camera cuts instead
 *     of travelling and nothing is animated for a learner who asked for stillness.
 *
 * It holds presentation state only — never eligibility, never progress.
 */
export function useSpatialCamera(initialZoneId) {
  const reduced = !!useReducedMotion();
  const [zoneId, setZoneId] = useState(initialZoneId || null);
  const [moving, setMoving] = useState(false);
  const timer = useRef(null);
  const lastAt = useRef(0);

  useEffect(() => {
    setZoneId(initialZoneId || null);
  }, [initialZoneId]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enterZone = useCallback(
    (nextId) => {
      if (!nextId || nextId === zoneId) return;
      const now = Date.now();
      // A repeat from the same gesture is not a second instruction.
      if (now - lastAt.current < 90) return;
      lastAt.current = now;
      setZoneId(nextId);
      setMoving(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMoving(false), durationFor("zone", reduced));
    },
    [zoneId, reduced]
  );

  return {
    zoneId,
    moving,
    enterZone,
    reduced,
    durations: {
      enter: durationFor("enter", reduced),
      zone: durationFor("zone", reduced),
      push: durationFor("push", reduced),
    },
  };
}
import { useCallback, useEffect, useRef, useState } from "react";
import { cameraAt, systemCamera, travelMs } from "@/lib/living-journey/atlas/travel";

/**
 * The camera the whole Atlas travels on.
 *
 * One controller instance owns one surface camera: `{ u, v, zoom }`. Every scale
 * change on a planet — descent, district travel, settlement approach — is a call
 * to `travelTo`, and the loop interpolates between where the camera is and where it
 * was asked to go. Because there is a single camera and a single field beneath it,
 * geography is continuous across a transition by construction.
 *
 * Two behaviours matter for interaction safety:
 *
 *  - **Replacement, never queueing.** A new `travelTo` cancels the one in flight
 *    and starts from wherever the camera actually is. Selecting a second district
 *    mid-flight retargets immediately; it does not wait for the first to finish.
 *  - **Cancellation on unmount.** The animation frame is released when the
 *    component goes away, so navigating away mid-travel cannot leave a loop running
 *    against a dead camera.
 */
export default function useTravelController({ reducedMotion = false } = {}) {
  const [camera, setCamera] = useState(systemCamera);
  const [travelling, setTravelling] = useState(false);

  // Mirrored so `travelTo` can read the live camera without re-creating itself on
  // every frame — a callback that changed identity 60 times a second would tear
  // down every effect that depends on it.
  const cameraRef = useRef(camera);
  const frame = useRef(0);
  // Every travel gets an identity. A frame or completion callback that no longer
  // matches the current one is stale and must do nothing — this is what stops a
  // superseded approach from opening the activity it was travelling toward.
  const runId = useRef(0);

  const apply = useCallback((next) => {
    cameraRef.current = next;
    setCamera(next);
  }, []);

  const cancel = useCallback(() => {
    runId.current += 1;
    if (frame.current) window.cancelAnimationFrame(frame.current);
    frame.current = 0;
    setTravelling(false);
  }, []);

  useEffect(() => cancel, [cancel]);

  /** Jump straight to a frame, with no travel. Used for the initial landing. */
  const settle = useCallback(
    (target) => {
      cancel();
      apply({ u: target.u, v: target.v, zoom: target.zoom });
    },
    [apply, cancel]
  );

  /**
   * Travel to a frame.
   *
   * `kind` selects the duration from the shared timing table; `onArrive` fires once
   * the camera has settled, which is what lets a settlement open *as* the approach
   * completes rather than after a fixed delay.
   */
  const travelTo = useCallback(
    (target, kind = "district", onArrive = null) => {
      cancel();

      const ms = travelMs(kind, reducedMotion);
      const to = { u: target.u, v: target.v, zoom: target.zoom };

      if (!ms) {
        apply(to);
        onArrive?.();
        return;
      }

      const from = { ...cameraRef.current };
      const started = performance.now();
      const id = runId.current;
      setTravelling(true);

      const tick = (now) => {
        // Cancelled or superseded: drop this frame and never fire its callback.
        if (id !== runId.current) return;
        const t = Math.min(1, (now - started) / ms);
        apply(cameraAt(from, to, t));
        if (t < 1) {
          frame.current = window.requestAnimationFrame(tick);
          return;
        }
        frame.current = 0;
        setTravelling(false);
        onArrive?.();
      };

      frame.current = window.requestAnimationFrame(tick);
    },
    [apply, cancel, reducedMotion]
  );

  return { camera, cameraRef, travelling, travelTo, settle, cancel };
}
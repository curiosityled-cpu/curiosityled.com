import { useEffect, useRef, useState } from "react";

/**
 * Ambient motion controls for the Living Atlas.
 *
 * Two independent things decide whether continuous movement runs:
 *
 *   1. The learner. One switch, remembered across the overview and every chapter,
 *      so pausing the pathway does not silently restart when they enter a place.
 *   2. Whether anything is on screen. A pathway that keeps animating off-screen
 *      or in a background tab is wasted work, so the animation pauses instead.
 *
 * Reduced motion is handled where the animation is drawn (`useReducedMotion`),
 * not here: this module only says "the learner asked for quiet" and "the view is
 * visible".
 */

const STORAGE_KEY = "cl.living-journey.motion";

function readStored() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "paused";
  } catch {
    return false;
  }
}

let paused = typeof window === "undefined" ? false : readStored();
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener(paused));
}

export function isMotionPaused() {
  return paused;
}

export function setMotionPaused(next) {
  const value = !!next;
  if (value === paused) return;
  paused = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? "paused" : "running");
  } catch {
    // Storage may be unavailable; the switch still works for this session.
  }
  emit();
}

export function toggleMotionPaused() {
  setMotionPaused(!paused);
}

/** The shared pause switch, in sync across every view that shows a pathway. */
export function useMotionPaused() {
  const [value, setValue] = useState(paused);

  useEffect(() => {
    const listener = (next) => setValue(next);
    listeners.add(listener);
    setValue(paused);
    return () => listeners.delete(listener);
  }, []);

  return value;
}

/**
 * True while the referenced element is on screen and the tab is in front.
 * Defaults to true so a browser without IntersectionObserver still animates
 * rather than silently going static.
 */
export function useAmbientActive(ref) {
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const seen = useRef(false);

  useEffect(() => {
    const element = ref?.current;
    if (!element || typeof IntersectionObserver === "undefined") return undefined;
    seen.current = true;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "160px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const onChange = () => setTabVisible(document.visibilityState !== "hidden");
    onChange();
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return inView && tabVisible;
}
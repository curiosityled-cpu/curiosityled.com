/**
 * Design Lab diagnostics — off everywhere else.
 *
 * Nothing here runs until a Design Lab surface calls `enable()`. In the normal
 * learner experience every `mark()` is a single boolean test and returns, so
 * the instrumentation cannot become a cost of its own.
 *
 * What this measures is the *render* side: how long a world takes to appear,
 * when the coarse frame lands, when the full map lands, and how much the caches
 * hold. It is deliberately not a browser profiler. Cache bytes are an estimate
 * of what this app's own caches retain — not the browser process's memory.
 */

const MAX_ENTRIES = 240;

let enabled = false;
let entries = [];
let observer = null;
let marks = new Map();

const now = () =>
  typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();

/** Turn instrumentation on. Only the Design Lab calls this. */
export function enable() {
  if (enabled) return;
  enabled = true;

  if (typeof PerformanceObserver !== "undefined") {
    try {
      observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.duration >= 50) {
            record("longtask", { duration: Math.round(entry.duration) });
          }
        });
      });
      observer.observe({ entryTypes: ["longtask"] });
    } catch {
      // longtask is not available in every browser; the rest still works.
      observer = null;
    }
  }
}

export function disable() {
  enabled = false;
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

export const isEnabled = () => enabled;

function record(name, detail) {
  if (!enabled) return;
  entries.push({ name, detail, at: Math.round(now()) });
  if (entries.length > MAX_ENTRIES) entries = entries.slice(entries.length - MAX_ENTRIES);
}

/** Start a named span. `finish(name)` closes the most recent one. */
export function start(name) {
  if (!enabled) return;
  marks.set(name, now());
}

/** Close a span and record its duration. A no-op when the span never started. */
export function finish(name, detail = {}) {
  if (!enabled) return;
  const from = marks.get(name);
  if (from === undefined) return;
  marks.delete(name);
  record(name, { ...detail, ms: Math.round(now() - from) });
}

/** Record a one-off fact. */
export const mark = (name, detail = {}) => record(name, detail);

export const read = () => (enabled ? entries.slice() : []);

export function clear() {
  entries = [];
  marks = new Map();
}

/** Summarise the recorded spans by name: count, median and worst. */
export function summary() {
  const byName = new Map();
  entries.forEach((entry) => {
    if (typeof entry.detail?.ms !== "number") return;
    if (!byName.has(entry.name)) byName.set(entry.name, []);
    byName.get(entry.name).push(entry.detail.ms);
  });

  return Array.from(byName.entries())
    .map(([name, values]) => {
      const sorted = values.slice().sort((a, b) => a - b);
      return {
        name,
        count: values.length,
        median: sorted[Math.floor(sorted.length / 2)],
        worst: sorted[sorted.length - 1],
      };
    })
    .sort((a, b) => b.worst - a.worst);
}
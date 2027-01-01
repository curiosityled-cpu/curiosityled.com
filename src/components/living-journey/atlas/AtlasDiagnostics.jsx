import React, { useEffect, useState } from "react";
import { Activity, X } from "lucide-react";
import * as diagnostics from "@/lib/living-journey/atlas/diagnostics";
import { cacheStats } from "@/lib/living-journey/atlas/planetRender";

/**
 * Design Lab performance readout.
 *
 * Rendered only by the Design Lab, and only after the reader asks for it. It
 * reports what this app's own render path did — spans it timed itself and the
 * bytes its caches hold. It is not a browser profiler, and the byte figures are
 * *this app's caches*, not the browser process's memory.
 */

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function AtlasDiagnostics({ onClose }) {
  const [summary, setSummary] = useState([]);
  const [caches, setCaches] = useState(null);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    diagnostics.enable();
    const tick = () => {
      setSummary(diagnostics.summary());
      setCaches(cacheStats());
      setTasks(
        diagnostics
          .read()
          .filter((entry) => entry.name === "longtask")
          .slice(-5)
          .reverse()
      );
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cacheRows = caches
    ? Object.entries(caches).filter(([, value]) => typeof value === "number")
    : [];
  const cacheBytes = caches?.bytes ? Object.entries(caches.bytes) : [];

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[19rem] rounded-xl border border-white/15 bg-[#070b16]/95 p-3 text-white/80 shadow-2xl backdrop-blur">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
          <Activity className="h-3 w-3" aria-hidden="true" />
          Design Lab · performance
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide diagnostics"
          className="flex h-6 w-6 items-center justify-center rounded text-white/50 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-1">
        {summary.length === 0 && (
          <p className="text-[11px] text-white/40">No spans recorded yet.</p>
        )}
        {summary.map((row) => (
          <div key={row.name} className="flex items-baseline justify-between gap-2 text-[11px]">
            <span className="truncate text-white/60">{row.name}</span>
            <span className="shrink-0 font-semibold tabular-nums text-white/90">
              {row.median} ms
              <span className="ml-1 font-normal text-white/35">×{row.count}</span>
            </span>
          </div>
        ))}
      </div>

      {cacheRows.length > 0 && (
        <div className="mt-2 border-t border-white/10 pt-2">
          <p className="mb-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/35">
            App caches (estimated)
          </p>
          {cacheRows.map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="truncate text-white/55">{name}</span>
              <span className="shrink-0 tabular-nums text-white/80">{value}</span>
            </div>
          ))}
          {cacheBytes.map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="truncate text-white/40">{name} bytes</span>
              <span className="shrink-0 tabular-nums text-white/70">{formatBytes(value)}</span>
            </div>
          ))}
        </div>
      )}

      {tasks.length > 0 && (
        <div className="mt-2 border-t border-white/10 pt-2">
          <p className="mb-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/35">
            Long tasks (&gt;50 ms)
          </p>
          {tasks.map((task, index) => (
            <div key={index} className="flex justify-between text-[11px] text-white/70">
              <span>main thread</span>
              <span className="tabular-nums">{task.detail.duration} ms</span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-2 text-[9.5px] leading-snug text-white/30">
        Timed by this app. Cache bytes are this app's own caches, not browser memory.
      </p>
    </div>
  );
}
import React from "react";
import { SCENES } from "@/lib/livingJourney/fixtures";
import { kindMeta, statusMeta } from "@/lib/livingJourney/stepKinds";
import { cn } from "@/lib/utils";

/**
 * The role world for one chapter. The art is atmosphere: every control over it
 * is a real button with a real name, and the numbered legend underneath says
 * the same thing in text for anyone who cannot use the picture.
 */
export default function SceneStage({ sceneKey, hotspots = [], steps = [], selectedKey, onSelect }) {
  const scene = SCENES[sceneKey];
  if (!scene) return null;

  const byKey = Object.fromEntries(steps.map((step, index) => [step.key || `step-${index}`, step]));
  const markers = hotspots
    .map((hotspot, index) => ({ ...hotspot, index: index + 1, step: byKey[hotspot.stepKey] }))
    .filter((marker) => marker.step);

  return (
    <figure className="overflow-hidden rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] shadow-sm">
      <div className="relative aspect-[16/9] w-full">
        <img src={scene.url} alt={scene.alt} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/0" />

        {markers.map((marker) => {
          const active = selectedKey === marker.stepKey;
          const done = marker.step.status === "done";
          return (
            <button
              key={marker.stepKey}
              type="button"
              onClick={() => onSelect(marker.stepKey)}
              aria-pressed={active}
              aria-label={`${marker.index}. ${marker.step.title} — ${statusMeta(marker.step.status).label}`}
              className={cn(
                "group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[13px] font-extrabold shadow-lg transition-transform",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                "motion-safe:hover:scale-110",
                active
                  ? "border-white bg-[#0202ff] text-white ring-4 ring-white/40"
                  : done
                    ? "border-white bg-emerald-500 text-white"
                    : "border-white bg-black/60 text-white backdrop-blur"
              )}
              style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
            >
              {marker.index}
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-[220px] -translate-x-1/2 rounded-lg bg-black/85 px-2 py-1 text-[11px] font-semibold leading-snug text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {marker.step.title}
              </span>
            </button>
          );
        })}
      </div>

      <figcaption className="border-t border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-4 py-3">
        <ol className="flex flex-wrap gap-x-4 gap-y-1.5">
          {markers.map((marker) => (
            <li key={marker.stepKey}>
              <button
                type="button"
                onClick={() => onSelect(marker.stepKey)}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--pf-text)] transition-colors hover:text-[#0202ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
              >
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--pf-soft)] text-[10px] font-extrabold text-[var(--pf-text)]">
                  {marker.index}
                </span>
                {marker.step.title}
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--pf-muted)]">
          {scene.alt}. The picture is atmosphere only — each stop opens the step it names.
        </p>
      </figcaption>
    </figure>
  );
}
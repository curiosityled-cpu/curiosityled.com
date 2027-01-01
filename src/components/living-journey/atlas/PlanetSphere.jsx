import React, { useEffect, useRef, useState } from "react";
import { Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { sphereCanvas } from "@/lib/living-journey/atlas/planetRender";

/**
 * A planet, drawn from its own terrain.
 *
 * The same canvas function draws the distant body and the world the learner lands
 * on, so the planet they choose is the planet they arrive at. Status is carried by
 * a thin ring and one small glyph — never by recolouring the world, which would
 * break that continuity.
 */

const STATUS_RING = {
  completed: "ring-emerald-400/70",
  current: "ring-[#0202ff]",
  available: "ring-sky-300/60",
  locked: "ring-white/25",
  empty: "ring-amber-300/60",
};

const STATUS_TEXT = {
  completed: "Completed",
  current: "Next recommended",
  available: "Open",
  locked: "Not open yet",
  empty: "No activities",
};

export default function PlanetSphere({
  planet,
  size = 46,
  selected = false,
  recommended = false,
  flash = false,
  onSelect,
  showLabel = true,
  positioned = true,
}) {
  const canvasRef = useRef(null);
  const [visible, setVisible] = useState(false);

  // Offscreen worlds are not drawn until they come into view: a hundred-chapter
  // journey paints the planets the learner can actually see, then the rest as
  // they are reached. The observer fires once and disconnects.
  useEffect(() => {
    const node = canvasRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Resolution follows the marker's own size: a small planet is never rendered
    // at a large planet's cost.
    const source = sphereCanvas(planet.identity, Math.round(size * 2.2));
    if (!source) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }, [visible, planet.identity, size]);

  const status = planet.status || "available";
  const ring = STATUS_RING[status] || STATUS_RING.available;
  const air = planet.identity?.atmosphere || "#8fb4ff";
  const description = `${planet.label}. ${STATUS_TEXT[status] || ""}${
    planet.missionCount ? `. ${planet.missionCount} activities.` : ". No activities."
  }${planet.locked ? " Locked: select to read the requirement." : ""}`;

  return (
    <button
      type="button"
      onClick={() => onSelect?.(planet)}
      aria-label={description}
      aria-pressed={selected}
      className={cn(
        "group rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:ring-white",
        positioned && "absolute -translate-x-1/2 -translate-y-1/2"
      )}
      style={{
        width: size + 18,
        height: size + 18,
        ...(positioned ? { left: `${planet.x}%`, top: `${planet.y}%` } : { position: "relative" }),
      }}
      data-atlas-planet={planet.chapterKey}
      data-atlas-biome={planet.identity?.biomeId}
    >
      <span className="relative flex h-full w-full items-center justify-center">
        {recommended && (
          <span
            aria-hidden="true"
            className="lj-halo absolute inset-0 rounded-full border border-[#8fb4ff]/70"
          />
        )}
        {flash && (
          <span aria-hidden="true" className="lj-flash absolute inset-0 rounded-full bg-white/30" />
        )}
        {/* The world's own atmosphere, seen edge-on: a rim of scattered light
            that gives the body depth without touching its terrain. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full"
          style={{
            width: size * 1.46,
            height: size * 1.46,
            background: `radial-gradient(circle, ${air}00 40%, ${air}4d 54%, transparent 74%)`,
            filter: "blur(2px)",
          }}
        />
        <span
          className={cn(
            "relative block rounded-full ring-1 ring-inset transition-transform duration-300",
            ring,
            selected ? "scale-110" : "group-hover:scale-105"
          )}
          style={{ width: size, height: size }}
        >
          <canvas
            ref={canvasRef}
            width={size * 2}
            height={size * 2}
            className="block h-full w-full rounded-full"
            aria-hidden="true"
          />
          {/* Key from the upper left, shadow falling to the lower right — the
              same light every settlement on the surface stands in. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                "radial-gradient(circle at 31% 27%, rgba(255,255,255,0.18), transparent 54%)," +
                "radial-gradient(circle at 72% 80%, rgba(0,0,0,0.24), transparent 62%)",
            }}
          />
        </span>

        {status === "completed" && (
          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
            <Check className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
        )}
        {status === "locked" && (
          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/70 text-white/80 ring-1 ring-white/20">
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
        )}
      </span>

      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-full mt-1.5 w-28 -translate-x-1/2 text-center text-[10.5px] font-semibold leading-tight transition-colors",
          selected || recommended ? "text-white" : "text-white/60 group-hover:text-white/90",
          !showLabel && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        )}
      >
        {planet.label}
      </span>
    </button>
  );
}
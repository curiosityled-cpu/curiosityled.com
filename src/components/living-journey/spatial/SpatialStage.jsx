import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

/**
 * The camera stage.
 *
 * An aspect-locked box holding the environment's plate, positioned by the camera
 * frame. Everything interactive is drawn *above* the plate's transform, at frame
 * coordinates, so a marker keeps its size and its hit area however far in the
 * camera is, and never slides while the plate settles.
 *
 * Two plates can live here at once. The first is the parent overview, framed by
 * the camera — the provisional state, and the guarantee that a chapter is never
 * empty. The second is the separately authored Chapter World image; when one
 * exists it fades in over the first once it has decoded, so arriving in a chapter
 * is a dissolve between two real images rather than a jump between crops. If the
 * second image fails, the first stays and nothing is lost: the chapter simply
 * remains the provisional view it would have been anyway.
 *
 * Moving between rooms animates the frame (width / left / top) rather than
 * swapping images: there is no moment where one plate has gone and the next has
 * not arrived.
 */
export default function SpatialStage({
  environment,
  frame,
  route,
  core,
  glow,
  transitionMs = 520,
  settleMs = 620,
  motionOn = false,
  loaded = true,
  onLoad,
  onError,
  onDegraded,
  children,
}) {
  const chapterSrc = environment.chapterImage;
  const hasSecondPlate = !!chapterSrc && chapterSrc !== environment.image;
  const [secondReady, setSecondReady] = useState(false);
  const [secondFailed, setSecondFailed] = useState(false);

  useEffect(() => {
    setSecondReady(false);
    setSecondFailed(false);
  }, [chapterSrc]);

  const showSecond = hasSecondPlate && !secondFailed;

  return (
    <motion.div
      className="relative w-full overflow-hidden"
      style={{ aspectRatio: environment.aspect }}
      initial={{ opacity: 0, scale: settleMs > 0 ? 1.045 : 1 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: Math.max(0, settleMs) / 1000, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* The plate, framed by the camera. */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute"
          style={{
            width: `${frame.zoom * 100}%`,
            left: `${frame.left}%`,
            top: `${frame.top}%`,
            aspectRatio: environment.aspect,
            transitionProperty: "width, left, top",
            transitionDuration: `${transitionMs}ms`,
            transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Layer one: the parent overview. Always present, so the frame is never blank. */}
          <img
            src={environment.image}
            srcSet={environment.imageSrcSet || undefined}
            sizes={environment.imageSrcSet ? "(min-width: 1024px) 70vw, 100vw" : undefined}
            alt=""
            aria-hidden
            width={environment.width}
            height={environment.height}
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={onLoad}
            onError={onError}
            className="h-full w-full select-none object-cover"
          />

          {/* Layer two: the independently authored Chapter World image. */}
          {showSecond && (
            <img
              src={chapterSrc}
              srcSet={environment.chapterImageSrcSet || undefined}
              sizes={environment.chapterImageSrcSet ? "(min-width: 1024px) 70vw, 100vw" : undefined}
              alt=""
              aria-hidden
              // The chapter's own plate is the hero of this view, not an
              // off-screen extra: it starts loading at once and at high priority,
              // so the dissolve does not wait on a lazy observer.
              loading="eager"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              onLoad={() => {
                setSecondReady(true);
                onLoad?.();
              }}
              onError={() => {
                // Graceful: the provisional view simply stays.
                setSecondFailed(true);
                onDegraded?.();
              }}
              className="absolute inset-0 h-full w-full select-none object-cover"
              style={{
                // Arriving, not cutting: the interior settles a fraction of a
                // percent larger and eases to rest as it dissolves in, so the
                // change of image reads as stepping into the place while the
                // camera is still travelling. Short by design — 420ms keeps the
                // whole arrival inside the 620ms camera settle.
                opacity: secondReady ? 1 : 0,
                transform: secondReady ? "scale(1)" : "scale(1.035)",
                transitionProperty: "opacity, transform",
                transitionDuration: `${Math.max(0, Math.min(settleMs, 420))}ms, ${Math.max(0, settleMs)}ms`,
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          )}
        </div>
      </div>

      {/* Nothing to read yet: a quiet veil rather than a flash of empty box. */}
      {!loaded && (
        <div aria-hidden className="pointer-events-none absolute inset-0 animate-pulse bg-slate-800/50" />
      )}

      {/* The edges of the place fall away, the centre holds. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 105% at 50% 44%, rgba(3,4,16,0) 38%, rgba(3,4,16,0.34) 74%, rgba(3,4,16,0.62) 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent"
      />

      {/* The route through this area, in frame coordinates. */}
      {route?.d && (
        <svg
          aria-hidden
          focusable="false"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d={route.d}
            fill="none"
            stroke="#0b1220"
            strokeOpacity={0.42}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={route.d}
            fill="none"
            stroke={glow}
            strokeOpacity={0.26}
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={route.d}
            fill="none"
            stroke={core}
            strokeOpacity={0.92}
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={route.d}
            fill="none"
            stroke={core}
            strokeOpacity={motionOn ? 0.95 : 0.42}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="18 240"
            className={motionOn ? "lj-flow" : undefined}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {/* A stand-in plate says so, so it can never be mistaken for final artwork. */}
      {showSecond && environment.chapterProvisional && secondReady && (
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-30 rounded bg-amber-400/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-amber-950">
          Provisional stand-in plate
        </span>
      )}

      {children}
    </motion.div>
  );
}
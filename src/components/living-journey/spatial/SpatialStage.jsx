import React from "react";
import { motion } from "framer-motion";

/**
 * The camera stage.
 *
 * An aspect-locked box holding one environment plate, positioned by the camera
 * frame. Everything interactive is drawn *above* the plate's transform, at frame
 * coordinates, so a marker keeps its size and its hit area however far in the
 * camera is, and never slides while the plate settles.
 *
 * Moving between zones animates the frame (width / left / top) rather than
 * swapping images: there is no moment where one plate has gone and the next has
 * not arrived. Entering a chapter adds one short settle, which is the inverse of
 * the push the journey world makes on the way in.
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
  children,
}) {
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
          <img
            src={environment.image}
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

      {children}
    </motion.div>
  );
}
import React from "react";
import { motion } from "framer-motion";

/**
 * The Story Portal: a brief iris into the place the learner chose.
 *
 * It is decoration only. Navigation is scheduled by the caller before this ever
 * paints, so a slow device, a failed animation or a missing image cannot delay or
 * block entering the chapter. Reduced-motion users never see it at all.
 *
 * When the caller supplies the Living Path route to the chosen destination, the
 * portal traces it before opening — the same ribbon the overview showed, so the
 * move into the chapter follows the world it came from.
 */
export default function StoryPortal({ portal }) {
  if (!portal) return null;
  const { image, x, y, d, w, h } = portal;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden bg-slate-950"
      initial={{ opacity: 0.9 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      <motion.img
        src={image}
        alt=""
        className="h-full w-full object-cover"
        initial={{ clipPath: `circle(9% at ${x}% ${y}%)`, scale: 1.18 }}
        animate={{ clipPath: `circle(130% at ${x}% ${y}%)`, scale: 1 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      />

      {d && (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <motion.path
            d={d}
            fill="none"
            stroke="#f2dcab"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.85 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          />
        </svg>
      )}

      <div className="absolute inset-0 bg-[#0202ff]/10" />
    </motion.div>
  );
}
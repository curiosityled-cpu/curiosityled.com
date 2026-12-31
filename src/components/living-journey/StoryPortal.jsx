import React from "react";
import { motion } from "framer-motion";

/**
 * The Story Portal: a brief iris into the place the learner chose.
 *
 * It is decoration only. Navigation is scheduled by the caller before this ever
 * paints, so a slow device, a failed animation or a missing image cannot delay or
 * block entering the chapter. Reduced-motion users never see it at all.
 */
export default function StoryPortal({ portal }) {
  if (!portal) return null;
  const { image, x, y } = portal;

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
      <div className="absolute inset-0 bg-[#0202ff]/10" />
    </motion.div>
  );
}
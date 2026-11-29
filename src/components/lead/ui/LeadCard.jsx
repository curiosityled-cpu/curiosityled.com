import React from "react";
import { cn } from "@/lib/utils";

/**
 * The Lead area's card: white on the warm ground, generous radius, one soft
 * shadow. Everything a manager reads sits in one of these, so the page reads
 * as a small number of things rather than a wall of panels.
 *
 * The surface itself lives in the `ld-card` class (src/index.css) so screens
 * that keep their own wrapper markup can sit on exactly the same surface.
 */
export default function LeadCard({ children, className, padded = true }) {
  return (
    <div className={cn("ld-card", padded && "p-5", className)}>
      {children}
    </div>
  );
}
/**
 * Marker and tooltip geometry, shared by the Journey overview and every chapter
 * environment so a place behaves identically in both.
 *
 * The visible marker is deliberately smaller than the control carrying it: a
 * 26px dot inside a 44px button. Neither dimension, nor the marker's position,
 * ever changes on hover, focus or selection — the tooltip is a separate element
 * anchored beside the marker, so nothing can push it or its neighbours around.
 *
 * Tooltips choose their side from the marker's own position: above or below by
 * vertical room, and anchored inward near the left and right edges. That keeps
 * the box inside the artwork at every rendered size without measuring layout,
 * which is what makes it safe to show on every pointer move.
 */

/** Visible dot diameter, in CSS pixels. */
export const MARKER_DOT = 26;
/** Interactive area around the dot — the 44px minimum target. */
export const MARKER_HIT = 44;

/** Clearance between the marker centre and the tooltip box. */
const GAP = 20;

export function tooltipPlacement(x, y) {
  // A marker hugging a side wall gets its tooltip placed inward instead of above
  // or below, where there is no room left to clamp into.
  if (x <= 13 && y > 20 && y < 80) {
    return {
      side: "right",
      style: {
        left: `calc(${x}% + ${GAP}px)`,
        top: `${y}%`,
        transform: "translate(0%, -50%)",
      },
    };
  }
  if (x >= 87 && y > 20 && y < 80) {
    return {
      side: "left",
      style: {
        left: `calc(${x}% - ${GAP}px)`,
        top: `${y}%`,
        transform: "translate(-100%, -50%)",
      },
    };
  }

  const side = y < 40 ? "below" : "above";
  const anchor = x < 30 ? "0%" : x > 70 ? "-100%" : "-50%";

  return {
    side,
    style: {
      left: `${x}%`,
      top: side === "below" ? `calc(${y}% + ${GAP}px)` : `calc(${y}% - ${GAP}px)`,
      transform: `translate(${anchor}, ${side === "below" ? "0%" : "-100%"})`,
    },
  };
}
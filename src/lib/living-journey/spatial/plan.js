/**
 * The one entry point a chapter view uses to ask for its spatial plan.
 *
 * Returns null for every theme that has not been migrated, which is how the six
 * remaining themes keep their existing implementation: the caller falls straight
 * through to the chapter view it used before.
 */

import { chapterPresentation } from "@/lib/living-journey/presentation";
import { environmentFor, withChapterPlate } from "./environments";
import { planSpatialChapter } from "./layout";

export function spatialChapterFor(row, themeId, options = {}) {
  if (!row?.chapter) return null;
  // A future administrator override wins over the deterministic assignment.
  const override = chapterPresentation(row.chapter.key)?.environmentArchetype || null;
  // `chapterPlate: "standin"` swaps in a second plate so the two-asset transition
  // can be validated before the real interiors exist. Off unless the Design Lab
  // asks for it, so a chapter is otherwise a framed view of the overview plate.
  const environment = withChapterPlate(
    environmentFor(row.chapter.key, themeId, override),
    options.chapterPlate
  );
  if (!environment) return null;
  return planSpatialChapter({
    environment,
    activities: row.chapter.missions || [],
    viewport: options.viewport,
  });
}

/** The viewport the layout is planned against. */
export function currentViewport() {
  if (typeof window === "undefined") return { width: 1200 };
  return { width: window.innerWidth || 1200 };
}
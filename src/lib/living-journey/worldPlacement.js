/**
 * Where each chapter stands in a Living World.
 *
 * This module places the chapters the journey already has onto the regions a
 * template offers. It reads the authoritative rows from `progress.js` and adds
 * no chapters of its own: position is storytelling, never permission, and a
 * chapter's gate still comes from its own fixture record.
 *
 * Rules, in order:
 *   1. A chapter that names a region in `presentation.js` gets it, when that
 *      region exists in the chosen theme and is still free.
 *   2. Otherwise it takes the next free region in the template's stable order.
 *   3. When the journey has more chapters than the template has regions, the
 *      chapters are grouped into pages over the same artwork — never a second
 *      plate, never a truncated list.
 *   4. No template, no artwork or no chapters: `ok: false`, and the overview
 *      shows the equivalent list instead of inventing destinations.
 */
import { chapterPresentation } from "@/lib/living-journey/presentation";

/** One page of a world: the regions in use, each holding one chapter. */
function placePage(rows, regions) {
  const free = [...regions];
  return rows.map((row) => {
    const wanted = chapterPresentation(row.chapter.key)?.destinationSlot;
    let index = wanted ? free.findIndex((region) => region.id === wanted) : -1;
    // An unknown, already-used or malformed slot falls back to the next free
    // region rather than duplicating a focus target.
    if (index < 0) index = 0;
    const [slot] = free.splice(index, 1);
    return { slot, row };
  });
}

const pageLabel = (slice, total, offset) => {
  const first = offset + 1;
  const last = offset + slice.length;
  if (total <= slice.length) return `${total} destinations`;
  const from = slice[0]?.chapter.range || `${first}`;
  const to = slice[slice.length - 1]?.chapter.range || `${last}`;
  return `${from} – ${to} · ${first}–${last} of ${total}`;
};

export function buildWorld(rows, template) {
  if (!template) {
    return { ok: false, reason: "no-template", groups: [], capacity: 0 };
  }
  if (!template.image) {
    return { ok: false, reason: "no-artwork", groups: [], capacity: 0 };
  }
  const regions = template.regions || [];
  if (!regions.length) {
    return { ok: false, reason: "no-regions", groups: [], capacity: 0 };
  }
  if (!rows.length) {
    return { ok: false, reason: "no-chapters", groups: [], capacity: regions.length };
  }

  const groups = [];
  for (let offset = 0; offset < rows.length; offset += regions.length) {
    const slice = rows.slice(offset, offset + regions.length);
    groups.push({
      index: groups.length,
      start: offset,
      end: offset + slice.length - 1,
      label: pageLabel(slice, rows.length, offset),
      slots: placePage(slice, regions),
    });
  }

  return { ok: true, reason: null, template, groups, capacity: regions.length };
}

/** The page a chapter stands on, or the first page. */
export function groupForChapter(world, chapterKey) {
  if (!world?.ok) return null;
  return (
    world.groups.find((group) => group.slots.some((entry) => entry.row.chapter.key === chapterKey)) ||
    world.groups[0] ||
    null
  );
}

export function slotForChapter(world, chapterKey) {
  const group = groupForChapter(world, chapterKey);
  return group?.slots.find((entry) => entry.row.chapter.key === chapterKey) || null;
}

/**
 * Layout-test rows: the same chapters repeated to a chosen count so the
 * composition can be checked at 0, 1, 3, 6, 10 or 20+ destinations. They exist
 * only in the Design Lab's layout test, are never written anywhere, and carry
 * their own keys so they can never be mistaken for fixture records.
 */
export function syntheticRows(rows, count) {
  if (!rows.length || count === 0) return [];
  // A count inside the journey's own size uses the real chapters, so a 1- or
  // 3-destination composition is checked against real statuses, not repeats.
  if (count <= rows.length) return rows.slice(0, count);
  return Array.from({ length: count }, (_, index) => {
    const base = rows[index % rows.length];
    return {
      ...base,
      chapter: {
        ...base.chapter,
        key: `${base.chapter.key}__lab${index}`,
        labSynthetic: true,
      },
    };
  });
}
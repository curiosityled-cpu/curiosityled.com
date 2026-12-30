/**
 * Browser-only mock state for the Living Journey Design Lab.
 *
 * The prototype's progress has to survive a refresh so chapter URLs can be
 * navigated, reloaded and shared without the fixture appearing to lose work.
 * It is kept in sessionStorage — this tab only — and never touches a record,
 * an entity or a backend command.
 */
import { initialMockState } from "@/lib/living-journey/progress";

const storageKey = (fixtureId) => `lj-design-lab:${fixtureId}`;

export function loadMockState(fixture) {
  const seeded = initialMockState(fixture);
  try {
    const raw = window.sessionStorage.getItem(storageKey(fixture.id));
    if (!raw) return seeded;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || typeof parsed.done !== "object") return seeded;
    return { ...seeded, ...parsed };
  } catch {
    return seeded;
  }
}

export function saveMockState(fixture, state) {
  try {
    window.sessionStorage.setItem(storageKey(fixture.id), JSON.stringify(state));
  } catch {
    /* storage unavailable: the prototype still works, it just forgets on reload */
  }
}
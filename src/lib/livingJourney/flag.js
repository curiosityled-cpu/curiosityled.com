/**
 * The living-journey preview is opt-in and off by default. Nothing in the app
 * changes until someone turns it on, so the prototype can be shown without
 * touching a live journey, an enrolment or a permission.
 *
 * Turning it on:  ?lj=1 on any app URL.
 * Turning it off: ?lj=0, or the exit control in the preview bar.
 */
const KEY = "livingJourney:preview";

export function livingJourneyPreviewEnabled() {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const asked = params.get("lj");
    if (asked === "1") {
      window.localStorage.setItem(KEY, "1");
      return true;
    }
    if (asked === "0") {
      window.localStorage.removeItem(KEY);
      return false;
    }
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function enableLivingJourneyPreview() {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    /* private mode — the preview simply stays off */
  }
}

export function disableLivingJourneyPreview() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* private mode — the preview simply stays off */
  }
}
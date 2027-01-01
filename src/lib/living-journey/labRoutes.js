/**
 * The Living Journey Design Lab's navigation contract.
 *
 * Every link the lab builds goes through here, so the journey's presentation
 * context — above all the selected theme — is carried by construction rather
 * than by each button remembering to pass it. A route that loses the theme falls
 * back to the default theme, which is what made Galactic Odyssey silently turn
 * into Continuum between one screen and the next.
 *
 * Transient lab switches are carried too, but only the ones that were actually
 * set: an unset switch is never written into a link, so debug overrides cannot
 * propagate by accident into a URL a learner is given.
 */

export const LAB_BASE = "/living-journey-preview";

/** Query string for one destination. Unset values are omitted, never defaulted. */
export function labQuery({ fixture, theme, layout, activities, plate } = {}) {
  const params = new URLSearchParams();
  if (fixture) params.set("fixture", fixture);
  if (theme) params.set("theme", theme);
  if (layout !== undefined && layout !== null && layout !== "") params.set("labLayout", String(layout));
  if (activities !== undefined && activities !== null && activities !== "") {
    params.set("labActivities", String(activities));
  }
  if (plate === "standin") params.set("labPlate", "standin");
  return params.toString();
}

export function labPath(context, path = LAB_BASE) {
  const query = labQuery(context);
  return query ? `${path}?${query}` : path;
}

export const overviewPath = (context) => labPath(context, LAB_BASE);

export const chapterPath = (chapterKey, context) => labPath(context, `${LAB_BASE}/${chapterKey}`);

export const missionPath = (chapterKey, missionKey, context) =>
  labPath(context, `${LAB_BASE}/${chapterKey}/${missionKey}`);
/**
 * Galactic Odyssey — the travel controller.
 *
 * The Atlas moves through seven named scales, and every one of them is a camera
 * move across *one* coordinate system rather than a swap of pictures. That is the
 * whole point of this module: a surface point is identified by longitude and
 * latitude on the world's own field, and the star system, the approach body, the
 * planetary map and a district are four renderings of that same field at four
 * resolutions. Travel interpolates the camera; it never interpolates between two
 * unrelated images.
 *
 * Three decisions are load-bearing:
 *
 *  1. **Longitude does not wrap on the surface camera.** The planetary map is a
 *     finite image spanning 0–100, so the convincing path between two regions is
 *     the straight one across that map. Routing the camera "the short way round"
 *     the planet would take it off the edge of the image, where there is nothing
 *     to show and the move would read as a cut. `wrapDelta` is kept for the
 *     orbital longitude, where the body genuinely is a sphere and a marker must
 *     take the short way round.
 *
 *  2. **Zoom interpolates geometrically.** Scale is multiplicative: a linear lerp
 *     from 1 to 3.4 races through the interesting range at the start and crawls at
 *     the end. Interpolating the logarithm keeps the apparent rate of approach
 *     even, which is what makes a descent feel like falling rather than zooming.
 *
 *  3. **Reduced motion is zero, not slow.** Every duration collapses to 0, and the
 *     controller applies the destination frame immediately. There is no shortened
 *     animation to sit through.
 *
 * Timing targets (ms) are cinematic but deliberately short: a learner changing
 * their mind must never wait on an animation.
 */

/**
 * Spatial identity version.
 *
 * A chapter's world is generated from its own stable key, so the *seed* is stable
 * forever — but the generator itself is not frozen. This number names the contract
 * between a seed and the geography it produces:
 *
 *   bump it when the height field, biome ramps or formation families change in a
 *   way that moves coastlines, ranges or land.
 *
 * A bump is a **new world for the same seed**: land moves, and because settlement
 * placement follows land, district centres and structure coordinates move with it.
 * Activity identity does not move — placement is keyed on `mission.key`, derived
 * from the chapter key — so progression, eligibility and completion are untouched
 * by a bump. What changes is where a learner's destination sits on the planet.
 *
 * `v3` is the formations + 400×225 field generation introduced in G2C.
 */
export const SPATIAL_VERSION = 3;

/**
 * Global version vs. per-journey pinning — the distinction that has to be settled
 * before any of this reaches production.
 *
 * `SPATIAL_VERSION` is a **global** constant: it names the generator the app is
 * currently running. That is the right tool for the Design Lab, where every world is
 * synthetic and regenerating one costs nothing.
 *
 * It is not sufficient in production. A learner's planet is a place they have
 * learned to navigate, and a global bump would silently redraw every existing world
 * the moment the generator changes — moving settlements out from under them and
 * invalidating whatever spatial memory they hold.
 *
 * Production therefore needs a **per-journey pin**: the version a journey was first
 * materialised at, recorded on the journey and used to generate its world from then
 * on, independent of the global constant. New journeys take the current global
 * version; existing journeys keep theirs until deliberately migrated, and a migration
 * becomes a visible, announced event rather than a side effect of a deploy.
 * Settlement coordinates follow the pin; progression and eligibility are keyed on
 * activity identity, never on position, so they are unaffected either way.
 *
 * G3R does **not** implement pinning. It is a documentation obligation carried
 * forward: adding the field would be a production schema change, which this stage is
 * not authorised to make. `SPATIAL_VERSION` stays at 3 and the geography it produces
 * is unchanged from G3.
 */

/** The seven scales the Atlas can occupy, outermost first. */
export const TRAVEL_STAGES = [
  "star",
  "approach",
  "orbit",
  "descent",
  "surface",
  "district",
  "settlement",
];

/**
 * Durations in ms.
 *
 * `planet` is approach and descent combined, which is why it is the only long one:
 * the eye is following a body it chose across the frame, and cutting that short
 * loses the sense of arrival. Everything after it is a camera move the learner
 * initiated and can cancel.
 */
export const TRAVEL_MS = {
  planet: 900,
  district: 420,
  settlement: 220,
  // Departure is deliberately shorter than arrival. Going in, the eye is following
  // a body it chose and the time buys the sense of arrival; coming out, the learner
  // has already decided to leave and any extra beat is simply waiting.
  reverse: 380,
  reduced: 0,
};

export const travelMs = (kind, reduced) =>
  reduced ? TRAVEL_MS.reduced : TRAVEL_MS[kind] ?? TRAVEL_MS.district;

/**
 * Cubic ease-in-out.
 *
 * A linear camera reads as mechanical and a long-tailed ease reads as sluggish.
 * This accelerates out of the old frame and decelerates into the new one, which is
 * the shape an eye expects from a physical move.
 */
export const easeTravel = (t) => {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** The signed shortest distance from one normalised longitude to another. */
export function wrapDelta(from, to) {
  let d = (to - from) % 1;
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return d;
}

/**
 * Interpolate a surface camera.
 *
 * A camera is `{ u, v, zoom }` with `u` and `v` in 0–100 (percent of the surface)
 * and `zoom` a multiplier where 1 shows the whole world. This is the single
 * authoritative representation: the star system's planet position, the approach
 * body's disc and the district frame are all derived from it, never stored
 * alongside it.
 */
export function cameraAt(from, to, t) {
  const e = easeTravel(t);
  const u = from.u + (to.u - from.u) * e;
  const v = from.v + (to.v - from.v) * e;
  // Geometric: apparent size, not the number, is what the eye tracks.
  const zoom = from.zoom * Math.pow(to.zoom / from.zoom, e);
  return { u, v, zoom };
}

/** The camera that shows a whole world. */
export const systemCamera = () => ({ u: 50, v: 50, zoom: 1 });

/**
 * Session memory for reverse travel.
 *
 * A module-level map rather than component state: the point of reverse travel is
 * that the *unmounted* view still remembers. It is deliberately not persisted to
 * storage — a fresh visit should open at the chapter's own default framing, and a
 * stale camera restored days later would be a worse answer than a predictable one.
 */
const MEMORY = new Map();

export const remember = (key, value) => {
  MEMORY.set(key, value);
};

export const recall = (key) => (MEMORY.has(key) ? MEMORY.get(key) : null);

export const forget = (key) => {
  MEMORY.delete(key);
};

/** Test helper: what the controller is holding, for the blueprints and harness. */
export const travelMemory = () => Object.fromEntries(MEMORY);
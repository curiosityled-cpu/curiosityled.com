/**
 * How the storyline is framed.
 *
 * One framing survives: curated moments. The lifecycle version was dropped, so
 * the walkthrough opens straight into the run rather than asking a visitor to
 * choose a structure first.
 */

export const TRACK = "moments";

export const PROTOTYPES = [
  {
    id: "moments",
    label: "Curated moments",
    short: "Five acts, in order",
    blurb:
      "Five acts, framed as moments rather than a chronology: why it exists, then the strongest screen for each capability, joined end to end so nothing is left hanging.",
  },
];

export function getPrototype(id) {
  return PROTOTYPES.find((prototype) => prototype.id === id) || PROTOTYPES[0];
}
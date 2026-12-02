/**
 * The two ways the same storyline can be walked.
 *
 * Both run the same four acts, in the same order, joined by the same chapter
 * cards. They differ only in how each act is framed: one follows a leader across
 * a year, the other presents the same acts as independent moments.
 */

export const PROTOTYPES = [
  {
    id: "lifecycle",
    label: "Lifecycle journey",
    short: "One leader, one year",
    blurb:
      "Four acts in order — a shift check-in, a manager acting on it, a new hire's first week, and what the board sees. Each act hands off to the next, so the story shows the system holding together rather than four separate tools.",
    bestFor: "Showing that the parts connect.",
    beats: ["Signal", "Act", "Perform", "Develop", "Recognise"],
  },
  {
    id: "moments",
    label: "Curated moments",
    short: "The same acts, as moments",
    blurb:
      "The same four acts, framed as moments rather than a chronology: the strongest screen for each capability, still joined end to end so nothing is left hanging.",
    bestFor: "Showing one capability quickly.",
    beats: null,
  },
];

export function getPrototype(id) {
  return PROTOTYPES.find((prototype) => prototype.id === id) || null;
}
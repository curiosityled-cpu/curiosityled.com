/**
 * The two ways the same product can be walked through.
 *
 * Both keep the same three use cases. They differ only in how the steps are
 * organised: one follows a leader across a year, the other shows six
 * independent moments named by the feature they demonstrate.
 */

export const PROTOTYPES = [
  {
    id: "lifecycle",
    label: "Lifecycle journey",
    short: "One leader, one arc",
    blurb:
      "Five beats in order — Signal, Act, Perform, Develop, Recognise. Each screen hands off to the next, so the story shows the system holding together rather than five separate tools.",
    bestFor: "Showing that the parts connect.",
    beats: ["Signal", "Act", "Perform", "Develop", "Recognise"],
  },
  {
    id: "moments",
    label: "Curated moments",
    short: "Six moments, any order",
    blurb:
      "Independent moments, each labelled with the feature it shows. No chronology: the visitor sees the strongest screen for each capability and can stop wherever the story has landed.",
    bestFor: "Showing one capability quickly.",
    beats: null,
  },
];

export function getPrototype(id) {
  return PROTOTYPES.find((prototype) => prototype.id === id) || null;
}
/**
 * The three ways a visitor can move through the walkthrough.
 *
 * Each mode is one entry here plus one component in src/components/explore/modes.
 * Deleting a mode means deleting those two things — nothing else references it.
 */

export const MODES = [
  {
    id: "click",
    label: "Click through it yourself",
    icon: "pointer",
    short: "You drive the app",
    description:
      "You press the real buttons. Each screen tells you what to do next, and the control to press is lit up.",
  },
  {
    id: "choices",
    label: "Choose what happens next",
    icon: "branch",
    short: "Two or three ways forward",
    description:
      "At each point you pick what you would do. You hear why that choice does or does not get you the outcome.",
  },
  {
    id: "observe",
    label: "Watch it run",
    icon: "play",
    short: "Narrated, hands free",
    description:
      "The screens advance on their own with a voice explaining what is happening. Nothing to press.",
  },
];

export function getMode(id) {
  return MODES.find((m) => m.id === id) || null;
}
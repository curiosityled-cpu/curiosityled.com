# Keeping the /explore walkthrough current

`/explore` is a public, presenter-friendly walkthrough of the working app. A visitor picks **how**
they want to move through it, picks the **outcome** they care about, then walks the real screens
until they reach it. Every step carries one sentence of narration, spoken with the device's own
voice and shown as text.

It never reads app data, never calls a backend function, and never asks a visitor to log in. All
figures are illustrative.

## The three modes

| Mode | File | What the visitor does |
|---|---|---|
| Click through it yourself | `src/components/explore/modes/ClickThroughMode.jsx` | Presses the lit control on each screen |
| Choose what happens next | `src/components/explore/modes/GuidedChoicesMode.jsx` | Picks one of two or three moves per step |
| Watch it run | `src/components/explore/modes/ObserveMode.jsx` | Nothing — screens advance with the voice |

All three read the same step list, so a use case is authored once.

**To keep one mode and remove the others:** delete its two files (the mode component and its entry
in `src/lib/exploreDemo/modes.js`). Nothing else references a mode by name except the `RUNNERS`
map in `src/pages/Explore.jsx`, which then has one entry left.

## Where everything lives

| Piece | File |
|---|---|
| Use cases and their steps (narration, actions, choices) | `src/lib/exploreDemo/outcomes.js` |
| Mode list (label, blurb) | `src/lib/exploreDemo/modes.js` |
| Page state: mode → outcome → run | `src/pages/Explore.jsx` |
| Mode and outcome pickers | `src/components/explore/demo/ModePicker.jsx`, `OutcomePicker.jsx` |
| App shell the walkthrough runs inside | `src/components/explore/demo/DemoShell.jsx` |
| Voice + text narration | `src/hooks/useNarration.js`, `NarrationBubble.jsx` |
| Simulated app screens | `src/components/explore/demo/screens/` |
| End-of-run card | `src/components/explore/demo/DemoOutcome.jsx` |

## Adding or editing a use case

Everything is in `outcomes.js`. Each step is:

```js
{
  screen: "team",                 // today | checkin | team | insights | develop
  variant: "trend",               // optional state within that screen
  narration: "One sentence, spoken and shown.",
  action: { id: "open-person", label: "Open Marcus's week" },   // click-through
  choices: [{ label: "…", reply: "Why that does or does not get you there." }],
}
```

The `action.id` must match a `DemoControl` with that id inside the screen the step names — that is
what lights up in the click-through mode. If a step has no `action`, the click-through mode still
advances from the bubble's "Or do it for me".

## The rules that keep it honest

- **No live AI, no real data.** No entity reads, no auth checks, no function calls.
- **No invented statistics.** If a number cannot be sourced, describe the mechanism instead.
- **The voice is the device's.** `useNarration` prefers the most natural English voice installed
  (Samantha, Aria, Jenny, Google US English) and falls back to any English voice. Browsers without
  speech synthesis keep the walkthrough on text alone; nothing breaks.
- **Screens must look like the product.** If a screen here drifts from the real one, fix the screen
  rather than adding an explanation of it.

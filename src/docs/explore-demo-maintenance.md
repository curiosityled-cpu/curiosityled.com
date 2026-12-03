# Keeping the /explore walkthrough current

`/explore` is a public, presenter-friendly walkthrough of the working app. A visitor picks a
**prototype** (a lifecycle arc, or a set of curated moments), then one of the same **three use
cases**, then clicks their way through the real screens until the outcome is reached. Every step
carries one sentence of narration, spoken with the device's own voice and shown as text.

It never reads app data, never calls a backend function, and never asks a visitor to log in. All
figures are illustrative.

## The two prototypes

| Prototype | What the visitor sees | Steps come from |
|---|---|---|
| Lifecycle journey | Five beats in order: Signal, Act, Perform, Develop, Recognise | `outcome.tracks.lifecycle` |
| Curated moments | Independent moments, each labelled with the feature it shows | `outcome.tracks.moments` |

Both keep the same three use cases. There is one runner (`WalkthroughRun`) — the prototypes only
change the order and the labelling of the steps, so a use case is authored once and arranged twice.

## The three Teams surfaces

A step can be shown three ways, and every prototype uses all three where the story needs them:

1. **The app itself** — `AppFrame` renders the real sidebar (Lead / Perform / Develop), the Lead
   canvas or the Practice canvas, and the real content width.
2. **A Teams scene** — `surface: "teams"` renders `screens/TeamsScreen.jsx`: Teams chrome, channel
   or chat, and an adaptive card. Variants: `checkin-card`, `welcome`, `conversation`, `recognition`.
3. **A Teams callout** — `callout: { from, title, body }` floats a Teams notification over the app
   screen, so a nudge can arrive without leaving the page being discussed.

## Where everything lives

| Piece | File |
|---|---|
| Prototype list | `src/lib/exploreDemo/prototypes.js` |
| Use cases and their two step tracks | `src/lib/exploreDemo/outcomes.js` |
| Page state: prototype → use case → run | `src/pages/Explore.jsx` |
| Act chapter cards, frontline phone | `screens/ActTransition.jsx`, `screens/PhoneFrame.jsx`, `screens/TeamsMobileScreen.jsx`, `screens/IcCheckInScreen.jsx` |
| The runner (click-through only) | `src/components/explore/demo/WalkthroughRun.jsx` |
| The app shell the run happens inside | `src/components/explore/demo/AppFrame.jsx` |
| Demo bar (progress, back, restart, exit) | `src/components/explore/demo/DemoBar.jsx` |
| Voice + text narration | `src/hooks/useNarration.js`, `DemoGuide.jsx` |
| Inline honesty marker | `src/components/explore/demo/DemoFlag.jsx` |
| Simulated app screens | `src/components/explore/demo/screens/` |
| End-of-run card (incl. "Flagged to build") | `src/components/explore/demo/WalkthroughOutcome.jsx` |

## Adding or editing a use case

Everything is in `outcomes.js`. Each step is:

```js
{
  screen: "perform",              // today | checkin | perform | review | develop | practice | recognition | insights
  variant: "person",              // optional state within that screen
  surface: "app",                 // "app" (default) or "teams"
  beat: "Act",                    // lifecycle track only
  feature: "1:1 brief",           // moments track only
  narration: "One sentence, spoken and shown.",
  action: { id: "book", label: "Book a 1:1" },
  callout: { from, title, body }, // optional Teams notification over the app
  flag: { level: "pilot", text: "…" },  // optional inline honesty marker
}
```

The `action.id` must match a `DemoControl` with that id inside the screen the step names — that is
what lights up. If a step has no matching control, the bubble's "Or do it for me" still advances.

Screens are registered in `screens/index.js`, which also says which nav item is active and which
ground the page sits on.

## The rules that keep it honest

- **No live AI, no real data.** No entity reads, no auth checks, no function calls.
- **No invented statistics.** If a number cannot be sourced, describe the mechanism instead.
- **Anything partial is flagged on the screen.** `flag.level` is `pilot` (built, but run by hand or
  incomplete) or `not_built` (no such capability yet). The end-of-run card collects every flag from
  the run into one "Flagged to build" list, so the gaps are a work item rather than a footnote.
- **Screens must look like the product.** The demo screens reuse the real `LeadCard`, `LeadSection`,
  `ZoneCard`, `PerformHero`, `DevHomeHeader`, `MomentumCard`, `ScopeSwitcher` and `ReviewStageTrack`.
  If a screen here drifts from the real one, fix the screen rather than adding an explanation of it.
- **The voice is generated.** `useNarration` calls `GenerateSpeech` once per line and caches the URL
  for the session, so the demo sounds the same on every machine and a replay costs nothing. It only
  generates after the visitor's first interaction (browsers refuse audio before one), then falls back
  to the device's own voice, then to text alone. Never hard-code a generated URL.

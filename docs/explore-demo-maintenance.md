# Keeping the /explore demo current

The public interactive demo is a **guided story**, not a tenant. It never reads app data, never
calls the real assessment, check-in, or coaching systems, and never asks a visitor to log in.
That is deliberate: a public demo tenant would be a security and data-hygiene problem, and a
live-model demo would burn credits on every anonymous visitor.

## Where everything lives

The walkthrough is organised as **six acts, each an outcome** — not a role tour and not a
feature list. The order follows the Go Flat Bridge board narrative:

1. **Who sees what** — the org chart and the visibility matrix.
2. **A day at the frontline** — the morning check-in and the operational questions.
3. **Up the line** — the same check-in read by the manager and the director.
4. **The year, not the moment** — the evidence record and the recency bias it removes.
5. **Recognition that fits the role** — milestones per person and per role.
6. **Flatbridge Academy** — the onboarding journey, knowledge check and Atreus practice.

| Piece | File |
|---|---|
| All demo copy and data | `src/lib/exploreBoardDemo.js` |
| Page + act orchestration | `src/pages/Explore.jsx` |
| App-mirroring shell (presenter bar, sidebar, navigation) | `src/components/explore/board/DemoChrome.jsx` |
| Act masthead, proof line, source chips | `ActHero.jsx`, `ProofNote.jsx`, `SourceChip.jsx`, `DataSourceStrip.jsx` |
| The six acts | `ActHierarchy.jsx`, `ActFrontline.jsx`, `ActUpward.jsx`, `ActEvidence.jsx`, `ActMilestones.jsx`, `ActAcademy.jsx` |

The org chart and the team roster are the **real product components**
(`TeamHierarchyView`, `TeamMemberRow`) fed demo nodes — so the demo cannot drift from the app's
own rendering. If a change touches only wording or numbers, it is a one-file edit to
`exploreBoardDemo.js`. Screens rarely need to change.

## The update loop

1. Ship the product change as normal.
2. Run the **explore_demo_updater** agent (dashboard → Agents). Paste the current
   `exploreBoardDemo.js` and describe what changed. It returns a full updated file plus a list
   of what it changed and what you should eyeball in the browser.
3. Apply the file, bump `DEMO_VERSION` if the agent didn't.
4. Open `/explore` and click through all six acts on tablet width and desktop width.

## What must never change

- **No live AI in the demo.** Atreus is scripted on purpose — it cannot misfire, costs nothing
  per visitor, and stays on-message.
- **No real data access.** No entity reads, no auth checks, no function calls.
- **The honesty markers stay.** The presenter bar's `Board demo` label, the "where this data
  comes from today" strip, and the Live / In pilot / Manual step / Planned chips. Homebase
  attendance must never render as live before the API is implemented and tested.
- **No invented statistics.** If a number can't be sourced, describe the mechanism instead.

## Known limitation

The platform's agents can read entities and call backend functions; they cannot edit app source
files. So "automatically applied" is not possible end to end — the agent drafts the updated
content module and a human applies it. The loop above is the shortest honest version of that.

## Open follow-up

The walkthrough is presenter-led: it has no email capture. A real lead capture would need a small
backend function writing to the `Prospect` entity plus a notification to the owner — worth
building once the demo has traffic.

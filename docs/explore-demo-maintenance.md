# Keeping the /explore demo current

The public demo is a **role-guided story inside a reproduction of the working app**. A visitor
picks a seat (super user, director, manager, sub-manager, frontline) and follows that seat's
story. It never reads app data, never calls a backend function, and never asks anyone to log in.

## Where everything lives

| Piece | File |
|---|---|
| All demo copy, people, numbers and stories | `src/lib/exploreDemoData.js` |
| Page + role/step orchestration | `src/pages/Explore.jsx` |
| Seat picker (the entry screen) | `src/components/explore/RolePicker.jsx` |
| App shell: sidebar, nav, demo bar, story rail | `src/components/explore/DemoShell.jsx` |
| Hero band (mirrors the app's own heroes) | `src/components/explore/DemoHeroBand.jsx` |
| Views | `src/components/explore/views/*.jsx` |

Views: `HierarchyView`, `CheckInView`, `TeamTodayView`, `RollupView`, `EvidenceView`,
`RecognitionView`, `AcademyView`, `PlannedView`.

`STORIES` in the data file decides which view each seat sees, in what order, under which nav
item, and with which narrative line. Reordering a story is a data edit, not a code edit.

## The update loop

1. Ship the product change as normal.
2. Update the matching block in `exploreDemoData.js` (and the view only if the layout of the
   real screen changed).
3. Bump `DEMO_VERSION`.
4. Open `/explore` and walk every seat at mobile width, tablet width and desktop width.

## What must never change

- **No live AI in the demo.** Atreus practice is scripted. It cannot misfire and costs nothing.
- **No real data access.** No entity reads, no auth, no function calls.
- **Fictional data throughout.** Every person, number and event is invented. Keep it that way.
- **Honesty markers stay.** "Planned" on Homebase attendance and external course completion,
  "Illustrative" on milestone thresholds and rewards, and the note that private notes are not
  shared with managers.

## The line that makes the demo credible

The rollup views deliberately show what a director does *not* receive (individual notes, Atreus
conversations, 1:1 content). Do not "improve" the demo by surfacing that detail at a higher
level: it is the governance point the board is being asked to trust.

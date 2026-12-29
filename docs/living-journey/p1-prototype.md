# The Living Journey — P1 Prototype

**Gate:** P1 · **Status:** built, awaiting review · **Writes:** none

## What exists

| Screen | Path | Purpose |
| --- | --- | --- |
| Preview home | `/journey-preview` | Mock Journey Home: next-up card, journey shelf, course and experience shelves |
| Timefold | `/journey-preview/:journeyKey` | One journey as six chapters — closed, in play, not yet open — with the recommended next action held apart from chapter choice |
| Chapter | `/journey-preview/:journeyKey/:sectionKey` | Role-world scene with numbered stops, synchronized list, selected-step detail, Decision Theater, chapter recap |

Flag: opt-in, off by default. `?lj=1` turns it on, `?lj=0` or **Exit preview** turns it off.

## Deliberate constraints

- **Sample data only.** Two fixture journeys (HealthCo nurse manager, Summit Freight operations manager) shaped like the real ones — same section keys, same step kinds, same counting rule (course, resource, conversation; optional excluded).
- **No database access.** The prototype imports no entity client, so it cannot read a journey or write an enrolment.
- **No Atreus, no completion handler, no award.** Nothing is recorded anywhere.
- **Locked means locked.** A not-yet-open chapter shows its shape and its steps, and every step control is disabled.
- **Scene art is atmosphere.** Status comes from the step list; the numbered stops and the legend beneath the art say the same thing in text.
- **List is always available** and is the default on small screens. Scene and list stay synchronized through one selected step.
- **Reduced motion honoured** by construction: no entrance animation, only colour transitions.

## Findings while building

1. `experience:` keys are position-based (P0 G2). The fixture keeps them because it is not persisted; **presentation mappings must still avoid them** until a stable key exists.
2. Step keys had to be authored explicitly in the fixture to match the live `kind:id` shape — confirming that any authoring screen must write keys, not positions.
3. Section keys in the fixture match the live demo journeys exactly (`week1`, `d30`, `d60`, `d90`, `d180`, `d365`), so P2 can address real chapters without a mapping table.

## Acceptance checklist for this gate

- [ ] The journey reads as a place, not a list — chapter first, steps second.
- [ ] A learner can tell closed from in-play from not-yet-open at a glance.
- [ ] The recommended next action is obvious and separate from chapter choice.
- [ ] The scene is usable with a keyboard and with a screen reader; the list is equivalent, not a fallback of last resort.
- [ ] Nothing on any screen implies saved progress.
- [ ] The two journeys without sections are understood to stay in list mode until authoring adds sections.

## Deferred by design

- Live data (P2), missions wiring (P3), Atreus entry points (P4), portfolio and recap from real evidence (P5), section and presentation authoring — including sections for the two unsectioned journeys (P6), pilot QA (P7).

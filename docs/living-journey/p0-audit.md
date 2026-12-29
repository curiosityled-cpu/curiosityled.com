# The Living Journey — P0 Audit (read-only)

**Gate:** P0 · **Date:** 2026-12-29 · **Changes made:** none to code, data, schemas, agents or settings.

---

## 1. Source of truth confirmed

| Concern | Canonical implementation | Location |
| --- | --- | --- |
| Journey definition | `Journey` entity (legacy `LearningJourney` still referenced by one admin function) | `base44/entities/Journey.jsonc` |
| Sections | `Journey.sections[]` — `{ key, label, range, summary, step_keys[] }` | same |
| Step sequence | `Journey.step_order[]` (cross-kind), fallback to per-kind list order | same |
| Step identity | `journeySteps()` — `resource:<id>`, `course:<id>`, `module:<id>`, `signal:<id>`, `experience:<index>` | `src/lib/journeyProgress.js` |
| Section grouping | `groupStepsBySection()` — unclaimed steps appended under `section: null` (nothing hidden) | same |
| Learner progress | `JourneyEnrollment.content_progress[]` keyed by step progress key | `base44/entities/JourneyEnrollment.jsonc` |
| Completion rule | `COUNTED_STEP_KINDS = resource, course, module`; optional steps excluded | `src/lib/journeyProgress.js` |
| Progress write | `journeyStepPatch()` → recomputed `completion_percentage` + `status` | same |
| Sequencing gate | `journey.type === "learning_path"` + per-step `sequential` flag | `src/pages/JourneyDetail.jsx:161` |
| Start gate | `JourneyStartRule` (`on_assignment` / `on_hire_date` + offset) | entity + `JourneyDetail.jsx:139` |
| Missions | Derived only, never stored | `src/lib/journeyMissions.js` |
| Learner home | `useMyLearning` → `Journey`, `JourneyEnrollment`, `CourseProgress`, `LearnerProgress` | `src/hooks/useMyLearning.js` |

**Conclusion:** every surface the immersive experience needs already exists. No new progress, evidence or completion store is required.

## 2. Routes in play

`/my-development` (Journey Home) · `/journey/:journeyId` (journey detail, Path/List toggle, step sheet, side panel) · `/course/:courseId[/:lessonId]` · `/signal/:id` · `/DevelopmentManager` (authoring).

`JourneyDetail` already provides: winding-road Path view (`JourneyRoad`), List view (`JourneyTrail`), resume cue via device-local storage, `JourneyStepSheet` focused activity, and `Ask Atreus` through `openWithContext`.

## 3. Pilot tenant data (Production)

| Tenant | Slug | Journeys | With sections | Step order |
| --- | --- | --- | --- | --- |
| HealthCo (SYNTHETIC DEMO) | `healthco` | 4 | 2 (nurse manager 29 steps, department manager 23) | present |
| Summit Freight Partners (SYNTHETIC DEMO) | `summit-freight-demo` | 3 | 1 (operations manager 24) | present |

Section keys are already the real, stable blueprint keys: `week1`, `d30`, `d60`, `d90`, `d180`, `d365`. Two journeys per tenant carry **no** sections — these must render in list mode.

5 `JourneyEnrollment` records exist.

## 4. Findings and safe gaps

### G1 — No feature-flag mechanism exists anywhere (blocker for P1)
The PRD requires the prototype behind a flag. There is no flag store, no `Client.settings` flag, and no env-driven front-end switch.
**Safe resolution:** gate P1 on a read-only query parameter plus a per-journey presentation record that is absent by default — nothing to migrate, nothing to enable accidentally. No schema change until P6 approval.

### G2 — `experience:<index>` keys are position-based, not stable
Experiences are keyed by array index. Reordering or deleting one re-points every later experience key, which would silently move completion and any presentation mapping.
**Impact:** blocks P6 hotspot-to-step mappings for experiences.
**Safe resolution:** presentation mappings address only `resource:`, `course:`, `module:` and `signal:` keys (all id-based) until an approved stable key exists for experiences. Flagged for gate decision.

### G3 — Journey read RLS is wider than tenant scope
`Journey.read` includes `data.in_content_library: true` for any authenticated user, so library journeys from any tenant are readable.
**Impact:** the P2 live read model must tenant-scope in code and must never treat RLS as the only boundary.
**Safe resolution:** every read in P2 filters by resolved active client from session context, exactly as `getUserJourneys` already does with `resolveActiveClient`.

### G4 — Dual journey entity in one admin path
`getUserJourneys` lists `LearningJourney` while the learner surfaces use `Journey`.
**Impact:** admin journey lists can diverge from what learners see. Not a learner blocker.
**Safe resolution:** no change in P0/P1; P2 reads `Journey` only.

### G5 — No section authoring UI
`JourneyBuilder` saves `sections` but `PathSequenceEditor` only arranges `step_order`; there is no editor for section labels, ranges, summaries or membership.
**Impact:** P6 authoring scope must include a section editor, not just presentation settings.
**Safe resolution:** sections can be edited through the seed content today; the P6 editor is a new build, not a repair.

### G6 — Progress writes are optimistic toggles, not server-side idempotent commands
`toggleStep` writes `JourneyEnrollment` directly from the client.
**Impact:** P3 missions must reuse this exact path; a second write path would fork progress.
**Safe resolution:** missions call the same patch builder; no parallel store.

### G7 — Not-open journeys render a closed screen, not a preview
`JourneyDetail` blocks the whole page when the start rule has not opened the journey.
**Impact:** correct for P2 — a future chapter may be *previewed* but must never appear openable.
**Safe resolution:** preview states are read-only projections of the same gate.

### G8 — Asset kit contains no runtime configuration
The kit's example IDs, section states and JSON are synthetic, as the blueprint states.
**Safe resolution:** original scene art is used as presentation only; no example ID is imported.

## 5. Gate decision requested

No unresolved security or identity gap blocks **P1**, provided:
1. the prototype reads fixtures only — never `Journey`, `JourneyEnrollment`, `LearningResource` or Atreus;
2. no progress, evidence or award is written from any prototype surface;
3. the flag defaults to off and is opt-in per journey;
4. presentation mappings avoid `experience:` keys (G2).

**P6 is blocked** on a decision about stable experience keys (G2).

Awaiting review before P1.

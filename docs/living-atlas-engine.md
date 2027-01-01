# The Living Atlas engine and its theme adapter

Stage C.3B-G4 prepares a shared engine without migrating any theme. Galactic
Odyssey remains the only theme that uses it. This document records what the
engine already owns, what a theme must supply to use it, and how world identity
is versioned — so the next theme is a new adapter, not a fork of the engine.

Nothing here changes production schema, entities, permissions or progression.

---

## 1. What the engine owns (theme-independent)

These modules contain no planetary assumptions in their contract, only in their
current adapter. A second theme can reuse them unchanged.

| Concern | Module | Contract |
| --- | --- | --- |
| Deterministic identity | `atlas/planetIdentity.js` | `identityFor(key, options)` → a stable world identity for a key, memoised. The same key always yields the same seed, palette and feature names. |
| Terrain | `atlas/planetIdentity.js` | `fieldFor(identity)` (cached height field), `normalFieldFor(identity)` (cached relief normals), `landFraction(identity)`. Pure functions of identity; no DOM. |
| Colour | `atlas/planetIdentity.js` | `colorInto(target, identity, …)` writes a colour into a reusable triple; the ramp allocates nothing per pixel. |
| Planet disc | `atlas/planetRender.js` | `renderPlanet` / `approachCanvas` — sphere, approach and lighting passes, all reading the same field so geography is continuous across scales. |
| Surface | `atlas/planetRender.js` | `surfaceCanvas(identity, width)` and `surfaceUrl` — relief-shaded map with coastlines, biome colour and atmospheric treatment. |
| Progressive delivery | `hooks/useSurfaceImage.js` | `useSurfaceImage(identity, width, revision)` → `{ url, coarse }`. Coarse frame first, full map at idle, cancelled on unmount or world change, instant when the world is already cached. |
| Caches | `atlas/planetRender.js` | Bounded least-recently-used caches with byte budgets and `cacheStats()` reporting bytes held. Eviction is by recency, not insertion order. |
| Chapter geography | `atlas/settlements.js` | `planSurface(identity, activities)` → districts, destinations and camera frames. Scales to 250 activities without dropping any. |
| Journey layout | `atlas/starSystem.js` | `buildStarSystem(rows)` → planets, bands, `planetSize`, `separationPx`. Capacity-aware: rings while they fit, a packed field beyond, never overlapping. |
| Camera and travel | `atlas/camera.js`, `atlas/travel.js`, `hooks/useTravelController.js` | One coordinate system across journey → planet → district → activity, with reverse travel and restored selection. |
| Progress | `lib/living-journey/progress.js` | Unlocks, completion and the next eligible activity. Read-only to the engine: navigation never writes progression. |
| Motion | `hooks/useLivingMotion.js` | A single reduced-motion decision, honoured by every animated surface. |
| Capacity | `atlas/capacity.js` | `capacityFor(stage, size)` — how many destinations one system can hold at the minimum accessible target, measured from the stage the learner actually has. |
| Sectors | `atlas/atlasWorld.js` | `buildAtlasWorld(rows, { stage })` — one system when the journey fits, contiguous geographic sectors when it does not. |
| Diagnostics | `atlas/diagnostics.js` | Design Lab-only spans and cache readout. Every call is a no-op unless the lab enables it. |

**Rule the engine enforces everywhere:** *exploration is not progression.*
Entering a district, inspecting a locked settlement and travelling back change
nothing. Only an activity's own completion does.

---

## 2. What a theme must supply (the adapter)

A theme is a module that answers six questions. Galactic Odyssey's answers live
in `atlas/`; a future theme supplies its own and imports the engine unchanged.

```js
/**
 * @typedef {Object} ThemeAdapter
 * @property {string} id                  stable theme id, e.g. "galactic-odyssey"
 * @property {(key, opts) => object} identity   world identity for a chapter key
 * @property {object} palette              named colours the renderer reads
 * @property {(activity) => string} settlementKind  activity type → structure art
 * @property {object} art                  material and structure asset lookups
 * @property {(n) => object} copy          nouns for the theme ("planet", "world",
 *                                         "district", "settlement", "chapter")
 * @property {object} layout              how a chapter is presented: a mapped
 *                                         surface world, a spatial world, or a
 *                                         plain list
 */
```

A theme **may not**:

- write progression, unlocks, eligibility or completion;
- assume pixel geometry from another theme (sizes come from the layout helpers);
- introduce a second camera or coordinate system;
- reach into another theme's caches.

A theme **may** replace any renderer, provided it keeps the identity contract:
the same chapter key must always produce the same world, so a learner who
returns finds the place they left.

### Capacity and sectors in a theme

Capacity is not a theme's decision, but the *name* of a sector is. A theme
supplies its own vocabulary; the engine supplies the partition, the overview, the
boundary links and the Wayfinder's route into a sector.

| Theme | Sector grouping | Destination inside it |
| --- | --- | --- |
| Galactic Odyssey | Star System · stellar sector | planet |
| Coastal Journey | archipelago · coastal region | island |
| Alpine Expedition | mountain range · valley | summit |
| Care Ecosystem | campus · medical facility | site |

A theme adapter may therefore name its levels, and nothing else about them
changes: the same capacity arithmetic decides when a second level appears, the
same overview pattern presents it, and the same rule holds at every level —
**opening a sector is navigation, never progress.**

Two constraints keep sectors from becoming a second product:

- **A sector is not an entity.** It has no record, no id in the database, and no
  status of its own. Its status is the status of the chapters it holds.
- **No level appears that capacity does not require.** A journey that fits one
  system is presented as one system, at every viewport. The second level exists
  because the targets would otherwise overlap, and for no other reason.

### Where the boundary is today

`components/living-journey/JourneyOverview.jsx` is the switch point. It asks the
journey's theme for its presentation and delegates; the Atlas branch renders
`atlas/AtlasJourneyOverview.jsx` and `atlas/AtlasChapterWorld.jsx`. A new theme
adds a sibling branch and touches nothing inside `atlas/`.

The other six themes are untouched by G4 and keep their current
implementations. Migration is a separate, later decision.

---

## 3. World identity versioning

`SPATIAL_VERSION` (in `atlas/travel.js`) is a **global** constant: it names the
generator the whole app is running. That is sufficient today, because Galactic
Odyssey is a Design Lab prototype with no learner-held geography to protect.

It is **not** sufficient for production, and G4 records why rather than papering
over it:

- A global version cannot express "this journey was generated at v3, that one at
  v4". Bumping it to improve new journeys would silently move every existing
  learner's districts, settlements and saved camera positions.
- Settlement identity is derived from activity identifiers and terrain, so a
  changed generator changes where an activity sits even though its ID, its
  eligibility and its progress are unchanged. The learner would be told they had
  been somewhere they had not.

The production requirement is therefore a **per-journey pin**: the generator
version a journey was first generated at is stored on the journey, every render
resolves geography through that pinned version, new journeys take the current
version, and migration is an explicit, auditable act rather than a side effect of
a deploy.

That needs a production schema change, which G4 is not authorised to make.
`SPATIAL_VERSION` stays at 3, and the geography it produces — world identities,
height fields, land masks, coastlines, formations, seeds, settlement positions,
activity identifiers and progression rules — is unchanged by this stage.

---

## 4. Verification

`scripts/living-journey-navigation.test.mjs` is the browser-independent
regression suite (124 assertions, all passing):

1. direct planetary entry fires exactly once;
2. theme and navigation context survive the shared routes;
3. every activity maps to a district and a structure;
4. districts have distinct camera frames, so travel has a destination;
5. 24-activity chapters split into multiple districts with every activity reachable;
6. terrain normals are cached and identical to the per-pixel gradient;
7. **1, 6, 12, 24, 60, 100 and 250 activities** are each represented exactly once,
   under their own identifier, in a district with its own frame;
8. **1, 6, 12, 24, 50, 100 and 200 chapters** are each placed exactly once, never
   overlapping, inside the stage, at a readable size, and deterministically.

`scripts/measure-atlas-surface.mjs` measures the surface render pass and asserts
the optimised ramp produces the identical image to the pre-optimisation one.

**Not covered by automation:** real browser frame time, canvas upload cost, and
memory over a long traversal. Those require an interactive browser session and
are reported as unmeasured rather than assumed.

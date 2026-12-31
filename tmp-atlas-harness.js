/**
 * Galactic Odyssey — geometry and generation harness.
 *
 * Pure-node assertions over the atlas engine. It proves the parts that can be
 * proved without a browser: determinism, separation, land placement, capacity,
 * band expansion, route kinds and scene-node integrity.
 */
import { buildStarSystem, bandCapacity, ATLAS_SYSTEM } from "@/lib/living-journey/atlas/starSystem";
import { identityFor, isLand, landRatio, fieldAt } from "@/lib/living-journey/atlas/planetIdentity";
import { planSurface } from "@/lib/living-journey/atlas/settlements";
import { atlasChapterFor, systemScene } from "@/lib/living-journey/atlas/scene";
import { minSeparation } from "@/lib/living-journey/spatial/geometry";
import { districtFrame, approachFrame } from "@/lib/living-journey/atlas/camera";

let pass = 0;
const failures = [];
const check = (name, condition, detail) => {
  if (condition) pass += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
};

const rowFor = (key, options = {}) => ({
  chapter: {
    key,
    label: options.label || key,
    range: options.range || "",
    missions: Array.from({ length: options.activities || 0 }, (_, i) => ({
      key: `${key}-m${i + 1}`,
      title: `Activity ${i + 1}`,
      kind: ["course", "experience", "module", "signal", "resource"][i % 5],
      required: true,
    })),
    optional: !!options.optional,
    dependsOn: options.dependsOn || null,
  },
  status: options.status || "available",
  locked: !!options.locked,
  empty: (options.activities || 0) === 0,
  progress: { percent: 0, complete: false, requiredTotal: 0, requiredCompleted: 0 },
});

const rows = (count, options = {}) =>
  Array.from({ length: count }, (_, i) =>
    rowFor(`chapter-${i + 1}`, {
      label: `Chapter ${i + 1}`,
      activities: options.activities ?? 4,
      status: i === 0 ? "current" : options.status || "available",
      locked: options.lockedAfter !== undefined ? i > options.lockedAfter : false,
    })
  );

// ── 1. Star system across journey sizes ──────────────────────────────────────
const COUNTS = [1, 3, 6, 10, 24, 50];
const systemReport = [];

COUNTS.forEach((count) => {
  const input = rows(count);
  const a = buildStarSystem(input);
  const b = buildStarSystem(input);

  check(`system ${count}: every chapter becomes a planet`, a.planets.length === count, `${a.planets.length}`);
  check(
    `system ${count}: ids are unique`,
    new Set(a.planets.map((p) => p.id)).size === count
  );
  check(
    `system ${count}: ids are stable`,
    a.planets.every((p, i) => p.id === b.planets[i].id)
  );
  check(
    `system ${count}: placement is deterministic`,
    a.planets.every((p, i) => p.x === b.planets[i].x && p.y === b.planets[i].y && p.angle === b.planets[i].angle)
  );

  const separation = minSeparation(a.planets.map((p) => ({ x: p.x, y: p.y })));
  check(`system ${count}: no two planets overlap`, separation >= 5, `min ${separation}`);
  check(
    `system ${count}: planets stay inside the stage`,
    a.planets.every((p) => p.x > 1 && p.x < 99 && p.y > 1 && p.y < 99)
  );
  check(
    `system ${count}: bands never exceed their own capacity`,
    a.bands.every((band) => band.count <= band.capacity)
  );
  check(
    `system ${count}: a band is only opened when the last one is full`,
    a.bands.slice(0, -1).every((band) => band.count === band.capacity)
  );

  systemReport.push({
    chapters: count,
    bands: a.bands.length,
    perBand: a.bands.map((band) => band.count).join("/"),
    separation,
    routes: a.routes.length,
  });
});

// No fixed ceiling: a very large journey keeps opening bands.
const huge = buildStarSystem(rows(200));
check("system 200: no fixed chapter ceiling", huge.planets.length === 200);
check("system 200: opens further bands instead of crowding", huge.bands.length >= 4, `${huge.bands.length} bands`);

// A journey that grows only re-spaces the band the new chapter lands in.
const six = buildStarSystem(rows(6));
const seven = buildStarSystem(rows(7));
check(
  "growth: existing planets keep their identity",
  six.planets.every((p, i) => p.chapterKey === seven.planets[i].chapterKey)
);
check(
  "growth: the first band absorbs the new chapter",
  seven.bands.length === 1 && seven.bands[0].count === 7
);

// ── 2. Route kinds ───────────────────────────────────────────────────────────
const declaredRows = [
  rowFor("root", { activities: 3 }),
  rowFor("left", { activities: 2, dependsOn: ["root"] }),
  rowFor("right", { activities: 2, dependsOn: ["root"] }),
  rowFor("spur", { activities: 1, dependsOn: ["root"], optional: true }),
];
const declared = buildStarSystem(declaredRows);
check(
  "routes: declared dependencies become links",
  declared.routes.some((r) => r.from === "atlas-planet:root" && r.to === "atlas-planet:left")
);
check(
  "routes: an optional chapter is a spur, not the main line",
  declared.routes.some((r) => r.to === "atlas-planet:spur" && r.kind === "optional")
);
check(
  "routes: parallel siblings are not linked to each other",
  !declared.routes.some(
    (r) => (r.from === "atlas-planet:left" && r.to === "atlas-planet:right") ||
           (r.from === "atlas-planet:right" && r.to === "atlas-planet:left")
  )
);

const concurrent = buildStarSystem([
  rowFor("a", { activities: 2, status: "current" }),
  rowFor("b", { activities: 2, status: "available" }),
  rowFor("c", { activities: 2, status: "available", locked: true }),
]);
check(
  "routes: two chapters open at once are drawn as a shared gate",
  concurrent.routes.some((r) => r.kind === "concurrent")
);

// ── 3. Planetary identity and continuity ─────────────────────────────────────
const identity = identityFor("chapter-1");
const twin = identityFor("chapter-1");
const other = identityFor("chapter-2");

check("identity: the same key gives the same world", identity.seed === twin.seed && identity.profileId === twin.profileId);
check("identity: a different chapter is a different world", identity.seed !== other.seed);
check("identity: the terrain is stable between reads", fieldAt(identity, 0.31, 0.42) === fieldAt(twin, 0.31, 0.42));
check("identity: the surface has land", landRatio(identity) > 0.12, `${landRatio(identity)}`);
check(
  "identity: every profile is reachable",
  new Set(["chapter-1", "chapter-2", "chapter-3", "chapter-4", "chapter-5", "chapter-6"].map((k) => identityFor(k).profileId)).size >= 2
);

// ── 4. Settlements across activity counts ────────────────────────────────────
const ACTIVITY_COUNTS = [0, 1, 6, 12, 24, 60, 100];
const settlementReport = [];

ACTIVITY_COUNTS.forEach((count) => {
  const missions = Array.from({ length: count }, (_, i) => ({
    key: `chapter-1-m${i + 1}`,
    title: `Activity ${i + 1}`,
    kind: ["course", "experience", "module", "signal", "resource"][i % 5],
    required: true,
  }));
  const a = planSurface(identity, missions, { viewport: { width: 1200 } });
  const b = planSurface(identity, missions, { viewport: { width: 1200 } });

  check(`settlements ${count}: every activity becomes a place`, a.destinations.length === count, `${a.destinations.length}`);
  check(
    `settlements ${count}: every place is on land`,
    a.destinations.every((d) => isLand(identity, d.x / 100, d.y / 100, 0.01))
  );
  check(
    `settlements ${count}: ids are stable`,
    a.destinations.every((d, i) => d.id === b.destinations[i].id && d.missionKey === b.destinations[i].missionKey)
  );
  check(
    `settlements ${count}: placement is deterministic`,
    a.destinations.every((d, i) => d.x === b.destinations[i].x && d.y === b.destinations[i].y)
  );
  check(
    `settlements ${count}: labels are unique`,
    new Set(a.destinations.map((d) => d.label)).size === count
  );

  // Only one district is on screen at a time, so the distance that matters is
  // between places in the same district.
  const perDistrict = a.districts.map((district) => {
    const inside = a.destinations.filter((d) => d.districtId === district.id);
    return {
      count: inside.length,
      separation: inside.length > 1 ? minSeparation(inside.map((d) => ({ x: d.x, y: d.y }))) : Infinity,
    };
  });
  const tightest = perDistrict.reduce((min, d) => Math.min(min, d.separation), Infinity);

  check(`settlements ${count}: no two places in a district overlap`, tightest >= 6.5, `min ${tightest}`);
  check(
    `settlements ${count}: every place belongs to a district`,
    a.destinations.every((d) => a.districts.some((x) => x.id === d.districtId))
  );
  check(`settlements ${count}: no district is empty`, perDistrict.every((d) => d.count > 0));
  check(`settlements ${count}: the surface seats every activity`, a.capacity.complete === true);

  settlementReport.push({
    activities: count,
    districts: a.districts.length,
    perDistrict: a.capacity.perDistrict,
    separation: tightest === Infinity ? "—" : tightest,
    land: `${Math.round(a.landRatio * 100)}%`,
  });
});

// A phone-width surface holds fewer places per district, never fewer activities.
const phone = planSurface(identity, Array.from({ length: 24 }, (_, i) => ({ key: `p-${i}`, kind: "course" })), {
  viewport: { width: 360 },
});
check("settlements: a narrow screen opens more districts", phone.districts.length > 3, `${phone.districts.length}`);
check("settlements: a narrow screen still places every activity", phone.destinations.length === 24);

// ── 5. Scene nodes ───────────────────────────────────────────────────────────
const scene = atlasChapterFor(rows(1, { activities: 12 })[0], { viewport: { width: 1200 } });
check("scene: a chapter produces a planet node", scene.nodes.some((n) => n.kind === "planet"));
check(
  "scene: every district names its planet as parent",
  scene.districtNodes.every((n) => n.parentId === scene.planetNode.id)
);
check(
  "scene: every settlement names its district as parent",
  scene.destinationNodes.every((n) => scene.districtNodes.some((d) => d.id === n.parentId))
);
check(
  "scene: hotspots match destinations",
  scene.hotspots.length === scene.destinations.length
);
check(
  "scene: a node carries references, never status",
  scene.destinationNodes.every((n) => n.refs.activityKey && !("status" in n))
);

const systemSceneValue = systemScene(rows(6));
check("scene: the system exposes one node per planet", systemSceneValue.nodes.length === 6);

// ── 6. Camera ────────────────────────────────────────────────────────────────
const frame = districtFrame({ x: 40, y: 60, zoom: 2.4 });
check("camera: a district frame is finite", Number.isFinite(frame.zoom) && Number.isFinite(frame.left));
check("camera: a district frame keeps the map inside the box", frame.left <= 0 && frame.top <= 0);
const approach = approachFrame({ x: 30, y: 40 }, { width: 1200 });
check("camera: the approach grows the planet without leaving the stage", approach.zoom >= 1.4 && approach.zoom <= 2.6);

// ── Report ───────────────────────────────────────────────────────────────────
console.log("STAR SYSTEM");
console.table(systemReport);
console.log("SETTLEMENTS (chapter-1 surface)");
console.table(settlementReport);
console.log(`band capacity at r=${ATLAS_SYSTEM.baseRadius}: ${bandCapacity(ATLAS_SYSTEM.baseRadius)}`);
console.log(`assertions passed: ${pass} failed: ${failures.length}`);
if (failures.length) {
  failures.slice(0, 24).forEach((failure) => console.log(`  FAIL ${failure}`));
  process.exitCode = 1;
}
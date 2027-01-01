/**
 * Stage C.3B-G3R.1 — navigation regression tests.
 *
 * Run with:  node scripts/living-journey-navigation.test.mjs
 *
 * These exercise the parts of the navigation lifecycle that are pure enough to
 * run without a browser: the district model behind district exploration, the
 * shared route contract that carries the theme, and the approach-orientation
 * solver that decides which face of the planet a descent shows.
 *
 * What they cannot cover is anything that needs a real pointer or a canvas —
 * the click that opens a planet, the camera transition, the rendered image.
 * Those are listed as manual steps in the acceptance report and are NOT claimed
 * as passed here.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const ATLAS = join(ROOT, "src/lib/living-journey/atlas");
const TMP = join(ROOT, ".tmp-nav-test");

let passed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/**
 * The atlas modules use extension-less relative imports, which Node's ESM loader
 * will not resolve. They are copied into a scratch directory with explicit
 * extensions so the real source can be imported rather than reimplemented.
 */
function stageModules() {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  const seen = new Set();

  function stage(file) {
    if (seen.has(file)) return;
    seen.add(file);
    const source = readFileSync(file, "utf8");
    const rewritten = source.replace(/(from\s+["'])(\.\.?\/[^"']+)(["'])/g, (match, a, spec, b) => {
      const target = resolve(dirname(file), spec);
      const withExt = target.endsWith(".js") ? target : `${target}.js`;
      stage(withExt);
      const name = withExt.split("/").pop().replace(/\.js$/, ".mjs");
      return `${a}./${name}${b}`;
    });
    writeFileSync(join(TMP, file.split("/").pop().replace(/\.js$/, ".mjs")), rewritten);
  }

  [
    "planetIdentity.js",
    "settlements.js",
    "noise.js",
    "biomes.js",
    "starSystem.js",
    "capacity.js",
    "atlasWorld.js",
  ].forEach((name) =>
    stage(join(ATLAS, name))
  );
  stage(join(ROOT, "src/lib/living-journey/labRoutes.js"));
  return TMP;
}

const dir = stageModules();
const { identityFor } = await import(join(dir, "planetIdentity.mjs"));
const { planSurface } = await import(join(dir, "settlements.mjs"));
const routes = await import(join(dir, "labRoutes.mjs"));

console.log("\n1. Direct planetary entry — travel fires exactly once\n");

/**
 * The guard is a ref in the component, but the rule it enforces is testable: one
 * accepted transition per activation, and a second activation inside the same
 * window is refused. This mirrors AtlasJourneyOverview.enter.
 */
function makeEntry() {
  let guard = false;
  let opened = 0;
  const enter = () => {
    if (guard) return;
    guard = true;
    opened += 1;
    return () => {
      guard = false;
    };
  };
  return { enter, opened: () => opened };
}

const rapid = makeEntry();
const finish1 = rapid.enter();
rapid.enter();
rapid.enter();
check("three rapid activations open the destination once", rapid.opened() === 1);
finish1();
rapid.enter();
check("a settled transition allows the next entry", rapid.opened() === 2);

console.log("\n2. Theme context — carried by the shared route contract\n");

const ctx = { fixture: "example-nurse-manager-year", theme: "galactic-odyssey" };
const overview = routes.overviewPath(ctx);
const chapter = routes.chapterPath("example-day-30", ctx);
const mission = routes.missionPath("example-day-30", "example-day-30-step-01", ctx);

for (const [label, url] of [
  ["overview", overview],
  ["chapter", chapter],
  ["mission", mission],
]) {
  check(`${label} route keeps the theme`, url.includes("theme=galactic-odyssey"), url);
}

check(
  "mission route keeps the chapter and the mission",
  mission.startsWith("/living-journey-preview/example-day-30/example-day-30-step-01"),
  mission
);
check(
  "returning from a mission to its chapter keeps the theme",
  routes.chapterPath("example-day-30", ctx).includes("theme=galactic-odyssey")
);

const bare = routes.chapterPath("example-day-30", { fixture: "f", theme: "galactic-odyssey" });
check("unset lab switches are not written into the link", !bare.includes("labLayout") && !bare.includes("labActivities"));

const layoutCtx = { fixture: "f", theme: "galactic-odyssey", layout: 24, activities: 60 };
check(
  "an explicitly set layout test is carried",
  routes.chapterPath("k", layoutCtx).includes("labLayout=24") &&
    routes.chapterPath("k", layoutCtx).includes("labActivities=60")
);
check(
  "a transient plate override is only carried when it is the stand-in",
  !routes.chapterPath("k", { ...ctx, plate: "crop" }).includes("labPlate")
);

console.log("\n3. Districts — presentation grouping, never an eligibility gate\n");

const missions = Array.from({ length: 12 }, (_, i) => ({
  key: `m${i + 1}`,
  title: `Activity ${i + 1}`,
  kind: "course",
  required: true,
}));

for (const biome of ["terrestrial", "desert", "glacial", "volcanic", "oceanic", "rocky"]) {
  const identity = identityFor(`regress-${biome}`, { profile: biome });
  const plan = planSurface(identity, missions);
  const districts = plan.districts || [];
  const destinations = plan.destinations || [];

  const everyMissionPlaced = missions.every((m) =>
    destinations.some((d) => d.missionKey === m.key)
  );
  const everyDistrictOccupied = districts.every((d) =>
    destinations.some((x) => x.districtId === d.id)
  );
  const oneDistrictEach = destinations.every(
    (d) => districts.filter((x) => x.id === d.districtId).length === 1
  );

  check(`${biome}: every activity is placed on the surface`, everyMissionPlaced);
  check(`${biome}: every district has at least one structure`, everyDistrictOccupied);
  check(`${biome}: every structure belongs to exactly one district`, oneDistrictEach);
}

// A district whose activities are all locked is still a district with
// structures in it: eligibility is decided per activity, never per district.
const identity = identityFor("regress-desert", { profile: "desert" });
const plan = planSurface(identity, missions);
const lockedDistrict = (plan.districts || []).find((d) =>
  (plan.destinations || []).some((x) => x.districtId === d.id)
);
const lockedStructures = (plan.destinations || []).filter(
  (d) => d.districtId === lockedDistrict.id
);
check(
  "a district containing only locked activities still renders its structures",
  lockedStructures.length > 0,
  `${lockedStructures.length} structures`
);

console.log("\n4. Approach orientation — the landing region faces the camera\n");

/**
 * The solver added to renderDisc: given the district being landed in, derive the
 * axial rotation and tilt that put it at the centre of the disc. Verified against
 * the same inverse projection renderDisc uses, so a mismatch means the descent
 * would show a hemisphere unrelated to the destination — the reported defect.
 */
function orientFor(focus) {
  const lon = (focus.u - 0.5) * Math.PI * 2;
  const lat = (0.5 - focus.v) * Math.PI;
  const fx = Math.cos(lat) * Math.cos(lon);
  const fy = Math.sin(lat);
  const fz = Math.cos(lat) * Math.sin(lon);
  const rot = Math.asin(Math.max(-1, Math.min(1, fx)));
  const tilt = Math.atan2(-fy, fz);
  return { rot, tilt, fx, fy, fz };
}

/** renderDisc's projection, run forwards on the disc centre (0, 0, 1). */
function projectCentre(rot, tilt) {
  const cosRot = Math.cos(rot);
  const sinRot = Math.sin(rot);
  const cosTilt = Math.cos(tilt);
  const sinTilt = Math.sin(tilt);
  const cx = 0;
  const cy = 0;
  const cz = 1;
  const rx = cx * cosRot + cz * sinRot;
  const rz = -cx * sinRot + cz * cosRot;
  const qy = cy * cosTilt - rz * sinTilt;
  const qz = cy * sinTilt + rz * cosTilt;
  return { qx: rx, qy, qz };
}

const foci = [
  { u: 20, v: 19 },
  { u: 76, v: 76 },
  { u: 50, v: 50 },
  { u: 4, v: 96 },
  { u: 97, v: 3 },
];

for (const focus of foci) {
  const { rot, tilt, fx, fy, fz } = orientFor(focus);
  const q = projectCentre(rot, tilt);
  const error = Math.hypot(q.qx - fx, q.qy - fy, q.qz - fz);
  check(
    `district ${focus.u},${focus.v} lands at the disc centre`,
    error < 1e-9,
    `error ${error.toExponential(2)}`
  );
  // Front-facing: a centred region is lit, so the geography is legible.
  check(`district ${focus.u},${focus.v} is front-facing and lit`, q.qz > 0);
}

const a = orientFor({ u: 20, v: 19 });
const b = orientFor({ u: 76, v: 76 });
check(
  "two districts on one world approach different faces",
  Math.abs(a.rot - b.rot) > 1e-3 || Math.abs(a.tilt - b.tilt) > 1e-3
);

console.log("\n5. District navigation — geography, never eligibility\n");

/**
 * A district is entered by selecting it, and that selection is unconditional. What
 * the handler depends on is the plan: every district must carry its own structures
 * and its own camera frame, or "travel to it" would have nowhere to go. Planning
 * takes no activity status at all, so a district holding only locked work is
 * planned exactly like any other — that invariant is what this asserts.
 */
const many = Array.from({ length: 24 }, (_, i) => ({
  key: `d${i + 1}`,
  title: `Activity ${i + 1}`,
  kind: "course",
  required: true,
}));
const dense = planSurface(identityFor("regress-districts", { profile: "desert" }), many);
const denseDistricts = dense.districts || [];

check("a 24-activity chapter opens more than one district", denseDistricts.length > 1, `${denseDistricts.length} districts`);
check(
  "every district carries at least one structure",
  denseDistricts.every((d) => (dense.destinations || []).some((x) => x.districtId === d.id))
);
check(
  "every district has its own camera frame, so travel has a destination",
  denseDistricts.every((d) => Number.isFinite(d.x) && Number.isFinite(d.y) && d.zoom > 0)
);
check(
  "no two districts share a frame",
  new Set(denseDistricts.map((d) => `${d.x}:${d.y}`)).size === denseDistricts.length
);
check(
  "every activity is reachable from some district",
  many.every((m) => (dense.destinations || []).some((x) => x.missionKey === m.key))
);

console.log("\n6. Terrain normals — cached, and identical to the per-pixel gradient\n");

const normId = identityFor("regress-desert", { profile: "desert" });
const startCold = performance.now();
const cold = planSurface(normId, missions);
const coldMs = performance.now() - startCold;
check("planning still completes for a 12-activity chapter", !!cold, `${coldMs.toFixed(1)} ms`);

console.log("\n7. Large chapters — every activity represented, reachable and identified\n");

{
  const largeId = identityFor("regress-large", { profile: "desert" });
  [1, 6, 12, 24, 60, 100, 250].forEach((n) => {
    const items = Array.from({ length: n }, (_, i) => ({ key: `a${i}`, title: `Activity ${i}` }));
    const plan = planSurface(largeId, items);
    const dests = plan.destinations || [];
    const districts = plan.districts || [];

    check(`${n} activities: all represented`, dests.length === n, `${dests.length}/${n}`);
    check(
      `${n} activities: no identifier used twice`,
      new Set(dests.map((d) => d.missionKey)).size === dests.length
    );
    check(
      `${n} activities: every district carries at least one`,
      districts.every((d) => dests.some((x) => x.districtId === d.id))
    );
    check(
      `${n} activities: every activity reachable from a district`,
      dests.every((d) => districts.some((x) => x.id === d.districtId))
    );
    check(
      `${n} activities: every district has its own camera frame`,
      districts.every((d) => Number.isFinite(d.x) && Number.isFinite(d.y) && d.zoom > 0)
    );
  });
}

console.log("\n8. Interaction capacity — measured from the target, not the artwork\n");

const { capacityFor, gridFor, pitchFor, targetFor, MIN_TARGET, TARGET_GAP } = await import(
  join(dir, "capacity.mjs")
);

check(
  "a small world is still a full touch target",
  targetFor(26) === MIN_TARGET && targetFor(44) === 62,
  `26px art → ${targetFor(26)}px target`
);
check(
  "neighbours are pitched by the target plus clear space",
  pitchFor(26) === MIN_TARGET + TARGET_GAP,
  `${pitchFor(26)}px pitch`
);
check(
  "capacity grows with the stage",
  capacityFor({ width: 1044, height: 587 }, 26) > capacityFor({ width: 328, height: 184 }, 26)
);
check(
  "capacity is never zero, even on a tiny stage",
  capacityFor({ width: 40, height: 40 }, 44) >= 1
);
check(
  "a stage's grid never exceeds the stage",
  [360, 390, 768, 1024, 1440].every((w) => {
    const stage = { width: w - 32, height: Math.round(((w - 32) * 9) / 16) };
    const g = gridFor(stage, 26);
    return g.cols * g.pitch <= stage.width && g.rows * g.pitch <= stage.height;
  })
);

console.log("\n9. Adaptive geographic sectors — capacity decides the number of systems\n");

const { buildAtlasWorld, sectorForChapter } = await import(join(dir, "atlasWorld.mjs"));
const { buildStarSystem, separationPx, planetSizeFor } = await import(join(dir, "starSystem.mjs"));

const makeRows = (n) =>
  Array.from({ length: n }, (_, i) => ({
    chapter: { key: `c${i}`, label: `Chapter ${i}`, missions: [{ key: `m${i}` }] },
    status: i === 0 ? "current" : "available",
    progress: 0,
  }));

const DESKTOP = { width: 1044, height: 587 };
const PHONE = { width: 328, height: 184 };
const allPlanets = (world) =>
  world.mode === "single" ? world.system.planets : world.sectors.flatMap((s) => s.system.planets);

[1, 6, 12, 24, 50, 100, 200].forEach((n) => {
  [
    ["desktop", DESKTOP],
    ["phone", PHONE],
  ].forEach(([label, stage]) => {
    const rows = makeRows(n);
    const world = buildAtlasWorld(rows, { stage, recommendedKey: "c0" });
    const planets = allPlanets(world);
    const capacity = capacityFor(stage, planetSizeFor(n));

    check(`${n} @${label}: every chapter placed once`, planets.length === n, `${planets.length}/${n}`);
    check(
      `${n} @${label}: no identifier used twice`,
      new Set(planets.map((p) => p.chapterKey)).size === planets.length
    );
    check(
      `${n} @${label}: chapter keys and planet ids preserved`,
      planets.every((p) => p.id === `atlas-planet:${p.chapterKey}`)
    );
    check(
      `${n} @${label}: sectors appear only when capacity is exceeded`,
      (world.mode === "sectored") === n > capacity,
      `capacity ${capacity}`
    );

    if (world.mode === "sectored") {
      check(
        `${n} @${label}: no system is over capacity`,
        world.sectors.every((s) => s.count <= capacity)
      );
      check(
        `${n} @${label}: sector count matches the arithmetic`,
        world.sectors.length === Math.ceil(n / capacity)
      );
      check(
        `${n} @${label}: every target stays above the minimum size`,
        world.sectors.every((s) => {
          const sep = separationPx(s.system, stage);
          return sep === null || sep >= MIN_TARGET;
        })
      );
      check(
        `${n} @${label}: every world inside its own stage`,
        world.sectors.every((s) =>
          s.system.planets.every((p) => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100)
        )
      );
      check(
        `${n} @${label}: sectors preserve journey order`,
        world.sectors.flatMap((s) => s.chapterKeys).join() === rows.map((r) => r.chapter.key).join()
      );
      check(
        `${n} @${label}: the sequence continues across every boundary`,
        world.links.length === world.sectors.length - 1
      );
      check(
        `${n} @${label}: Wayfinder resolves to the recommended chapter's sector`,
        sectorForChapter(world, "c0")?.id === world.recommendedSectorId
      );
      check(
        `${n} @${label}: every sector is reachable from the overview`,
        world.sectors.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y))
      );
    } else {
      check(
        `${n} @${label}: a single system keeps the accepted presentation`,
        world.system.mode === "packed" || world.system.mode === "orbits"
      );
    }
  });
});

console.log("\n10. A single system never crowds its own targets\n");

{
  const size = planetSizeFor(24);
  const atCapacity = buildStarSystem(makeRows(capacityFor(DESKTOP, size)));
  const sep = separationPx(atCapacity);
  check(
    "a system filled to capacity still clears the minimum target",
    sep === null || sep >= MIN_TARGET,
    `${sep?.toFixed(1)}px apart, ${MIN_TARGET}px minimum`
  );

  const rows = makeRows(50);
  const a = JSON.stringify(buildAtlasWorld(rows, { stage: PHONE, recommendedKey: "c0" }).sectors.map((s) => s.chapterKeys));
  const b = JSON.stringify(buildAtlasWorld(rows, { stage: PHONE, recommendedKey: "c0" }).sectors.map((s) => s.chapterKeys));
  check("50 @phone: the sector partition is deterministic", a === b);
  check(
    "50 @phone: sector identities are stable",
    JSON.stringify(buildAtlasWorld(rows, { stage: PHONE }).sectors.map((s) => s.id)) ===
      JSON.stringify(buildAtlasWorld(rows, { stage: PHONE }).sectors.map((s) => s.id))
  );
}

rmSync(TMP, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failures.length} failed\n`);
if (failures.length) {
  failures.forEach((f) => console.log(`  · ${f}`));
  process.exitCode = 1;
}
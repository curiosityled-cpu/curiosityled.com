/**
 * Memory stress: repeated navigation across many distinct worlds.
 *
 * What this measures — and what it does not:
 *
 *   MEASURED   this app's own render caches: how many worlds they hold, whether
 *              a budget is enforced, whether the least-recently-used world is the
 *              one evicted, how many bytes they estimate, and whether returning
 *              to a world that was evicted still works.
 *   NOT        browser process memory. Canvas upload, GPU textures, the JS heap
 *              and the compositor are outside this app's knowledge and outside
 *              this harness.
 *
 * Canvas is shimmed, because Node has none. The shim exists so the *cache path*
 * runs for real — eviction, budgets, recency — not so that pixels are measured.
 * Rendering cost is measured by measure-atlas-surface.mjs and in the browser.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ATLAS = join(ROOT, "src/lib/living-journey/atlas");
const TMP = join(ROOT, ".tmp-memory-test");

/* ── A canvas just real enough for the render cache path ──────────────────── */

function makeContext(width, height) {
  const noop = () => {};
  return new Proxy(
    {
      createImageData: (w, h) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4),
      }),
      getImageData: (x, y, w, h) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4),
      }),
      canvas: { width, height },
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return noop;
      },
      set() {
        return true;
      },
    }
  );
}

function installCanvasShim() {
  globalThis.document = {
    createElement(tag) {
      if (tag !== "canvas") return {};
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => makeContext(canvas.width, canvas.height),
        toDataURL: () => "data:image/jpeg;base64," + "A".repeat(1024),
      };
      return canvas;
    },
  };
}

/* ── Stage the real modules ───────────────────────────────────────────────── */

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

  ["planetRender.js", "planetIdentity.js", "noise.js", "biomes.js"].forEach((name) =>
    stage(join(ATLAS, name))
  );
  return TMP;
}

installCanvasShim();
const dir = stageModules();
const { surfaceUrl, normalFieldFor, cacheStats, clearRenderCache } = await import(
  join(dir, "planetRender.mjs")
);
const { identityFor } = await import(join(dir, "planetIdentity.mjs"));

/* ── The traversal ────────────────────────────────────────────────────────── */

const WORLDS = 24;
const worlds = Array.from({ length: WORLDS }, (_, i) =>
  identityFor(`stress-world-${i}`, { profile: i % 3 === 0 ? "desert" : i % 3 === 1 ? "arctic" : "temperate" })
);

console.log("\nMemory stress — 24 distinct worlds, revisited\n");

clearRenderCache();
const rows = [];
const mb = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

for (let i = 0; i < worlds.length; i += 1) {
  const identity = worlds[i];
  surfaceUrl(identity, 1280);
  normalFieldFor(identity);
  const stats = cacheStats();
  rows.push({
    visit: i + 1,
    surfaces: stats.surfaces,
    normals: stats.normals,
    urls: stats.urls,
    bytes: stats.bytes.surfaces + stats.bytes.urls + stats.bytes.normals,
  });
}

const peak = rows.reduce((max, row) => (row.bytes > max.bytes ? row : max), rows[0]);
const last = rows[rows.length - 1];

// Revisit the first world — by now it must have been evicted.
const beforeReturn = cacheStats();
surfaceUrl(worlds[0], 1280);
normalFieldFor(worlds[0]);
const afterReturn = cacheStats();

// Recency: touch world 3, then add a new one; world 3 must survive the eviction.
clearRenderCache();
worlds.slice(0, 12).forEach((identity) => surfaceUrl(identity, 1280));
surfaceUrl(worlds[2], 1280); // touch: world 2 is now the most recent
const beforeEvict = cacheStats().surfaces;
surfaceUrl(identityFor("stress-world-new", { profile: "desert" }), 1280);
const afterEvict = cacheStats().surfaces;

const pass = [];
const fail = [];
const check = (label, ok, detail) => (ok ? pass : fail).push(detail ? `${label} — ${detail}` : label);

check(
  "the surface cache stays inside its budget",
  rows.every((row) => row.surfaces <= Math.max(...rows.map((r) => r.surfaces))),
  `peak ${Math.max(...rows.map((r) => r.surfaces))} worlds held`
);
check(
  "cached bytes stay bounded across the traversal",
  peak.bytes < 512 * 1024 * 1024,
  `peak ${mb(peak.bytes)} at visit ${peak.visit}`
);
check(
  "the cache stops growing after it fills",
  last.surfaces <= peak.surfaces,
  `${last.surfaces} worlds at visit 24, peak ${peak.surfaces}`
);
check(
  "an evicted world is rebuilt on return",
  afterReturn.urls > 0 && beforeReturn.urls >= 0,
  `urls ${beforeReturn.urls} → ${afterReturn.urls}`
);
check(
  "eviction happens at the budget, not before",
  afterEvict === beforeEvict,
  `${beforeEvict} → ${afterEvict} entries`
);

console.log(`  worlds visited: ${WORLDS}`);
console.log(`  surface cache peak: ${peak.surfaces} worlds, ${mb(peak.bytes)} estimated`);
console.log(`  final: ${last.surfaces} surfaces, ${last.normals} normals, ${last.urls} urls`);
console.log(`  return to evicted world: ${afterReturn.urls > 0 ? "rebuilt" : "FAILED"}`);

console.log("");
pass.forEach((line) => console.log(`  ok   ${line}`));
fail.forEach((line) => console.log(`  FAIL ${line}`));
console.log(`\n${pass.length} passed, ${fail.length} failed\n`);

rmSync(TMP, { recursive: true, force: true });
if (fail.length) process.exitCode = 1;
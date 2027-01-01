/**
 * Measures one full-resolution planetary surface pass, before and after the G4
 * optimisation, using the real primitives the renderer calls.
 *
 * Run: node scripts/measure-atlas-surface.mjs
 *
 * WHAT IS MEASURED
 *   The per-pixel work of `surfaceCanvas` at 1280×720: the bilinear height read,
 *   the colour ramp, the cached relief normal and the water glint. Both variants
 *   include the relief normal, because that optimisation shipped in G3R.1 and is
 *   common to both — this compares only what G4 changed.
 *
 * WHAT IS NOT MEASURED
 *   `createImageData`, `putImageData`, canvas upload and JPEG encoding. They are
 *   browser work with no Node equivalent, so the numbers below are CPU cost of the
 *   pixel loop, not a frame time. The browser figure is higher; nothing here is
 *   claimed as a browser measurement.
 *
 * FIDELITY
 *   The "before" loop re-implements the pre-G4 ramp exactly as it was written:
 *   a fresh array per blend, `grainAt` per pixel (four trig calls), and a fresh
 *   flat normal plus specular call in every water pixel. The script then asserts
 *   that before and after produce the same colour to within one unit of rounding,
 *   which is what makes the comparison a like-for-like measurement rather than two
 *   different pictures.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const ATLAS = join(ROOT, "src/lib/living-journey/atlas");
const TMP = join(ROOT, ".tmp-perf");

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const seen = new Set();
function stage(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const source = readFileSync(file, "utf8");
  const rewritten = source.replace(/(from\s+["'])(\.\.?\/[^"']+)(["'])/g, (m, a, spec, b) => {
    const target = resolve(dirname(file), spec);
    const withExt = target.endsWith(".js") ? target : `${target}.js`;
    stage(withExt);
    return `${a}./${withExt.split("/").pop().replace(/\.js$/, ".mjs")}${b}`;
  });
  writeFileSync(join(TMP, file.split("/").pop().replace(/\.js$/, ".mjs")), rewritten);
}
["planetIdentity.js", "noise.js", "biomes.js", "lighting.js", "materials.js", "planetRender.js"].forEach(
  (n) => stage(join(ATLAS, n))
);

const ID = await import(join(TMP, "planetIdentity.mjs"));
const RENDER = await import(join(TMP, "planetRender.mjs"));
const LIGHT = await import(join(TMP, "lighting.mjs"));
const NOISE = await import(join(TMP, "noise.mjs"));

const { identityFor, colorInto, grainPlan, grainSample, coverAt, grainAt } = ID;
const { fieldReader, normalFieldFor, sampleNormal, surfaceRow, normalRow } = RENDER;
const { KEY_LIGHT, specular } = LIGHT;
const { clamp01, lerp, smoothstep } = NOISE;

/* ── The pre-G4 ramp, reproduced exactly ─────────────────────────────────── */

const RGB = new Map();
function rgbOf(hex) {
  const hit = RGB.get(hex);
  if (hit) return hit;
  const v = hex.replace("#", "");
  const parsed = [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ];
  RGB.set(hex, parsed);
  return parsed;
}
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const CANOPY = [52, 96, 54];
const BASALT = [30, 26, 26];

function legacyColorAt(identity, u, v, height) {
  const p = identity.palette;
  const sea = identity.seaLevel;
  let color;
  if (height < sea) {
    const t = clamp01((sea - height) / Math.max(0.001, sea));
    color = mix(rgbOf(p.shallow), rgbOf(p.deep), Math.pow(t, 0.7));
    if (t < 0.16) color = mix(rgbOf(p.coast), color, t / 0.16);
  } else {
    const t = clamp01((height - sea) / Math.max(0.001, 1 - sea));
    color =
      t < 0.34
        ? mix(rgbOf(p.low), rgbOf(p.mid), t / 0.34)
        : t < 0.72
          ? mix(rgbOf(p.mid), rgbOf(p.high), (t - 0.34) / 0.38)
          : mix(rgbOf(p.high), rgbOf(p.peak), (t - 0.72) / 0.28);
  }
  const extent = identity.iceExtent ?? 0.36;
  const polar = smoothstep(0.5 - extent, 0.5, Math.abs(v - 0.5));
  if (polar > 0) color = mix(color, rgbOf(p.ice), clamp01(polar * 1.15));
  if (height >= sea) {
    const cover = coverAt(identity, u, v);
    if (cover > 0.02) color = mix(color, CANOPY, clamp01(cover) * 0.62);
    else if (cover < -0.02) color = mix(color, BASALT, clamp01(-cover) * 0.55);
  }
  const grain = grainAt(identity, u, v);
  if (grain !== 0) {
    const k = 1 + grain;
    color = [color[0] * k, color[1] * k, color[2] * k];
  }
  return [
    Math.max(0, Math.min(255, color[0])),
    Math.max(0, Math.min(255, color[1])),
    Math.max(0, Math.min(255, color[2])),
  ];
}

/* ── Fidelity check: the two ramps must agree ─────────────────────────────── */

const probe = identityFor("perf-fidelity", { profile: "desert" });
let worst = 0;
for (let y = 0; y < 135; y += 1) {
  for (let x = 0; x < 240; x += 1) {
    const u = (x + 0.5) / 240;
    const v = (y + 0.5) / 135;
    const h = ID.fieldAt(probe, u, v);
    const a = legacyColorAt(probe, u, v, h);
    const b = colorInto(probe, u, v, h, [0, 0, 0]);
    for (let c = 0; c < 3; c += 1) worst = Math.max(worst, Math.abs(a[c] - b[c]));
  }
}

/* ── The measurement ─────────────────────────────────────────────────────── */

const W = 1280;
const H = 720;
const identity = identityFor("perf-surface", { profile: "desert" });
ID.fieldFor(identity);
const read = fieldReader(identity);
const normals = normalFieldFor(identity);
const glint = specular({ x: 0, y: 0, z: 1 }, identity.roughness ?? 0.5, identity.waterSpecular ?? 0.3) * 1.15;
const sea = identity.seaLevel;
const now = () => performance.now();
let acc = 0;

// BEFORE — allocations and per-pixel trig, relief from the cached normal.
function passBefore() {
  let sum = 0;
  for (let py = 0; py < H; py += 1) {
    const v = (py + 0.5) / H;
    for (let px = 0; px < W; px += 1) {
      const u = (px + 0.5) / W;
      const height = read(u, v);
      const base = legacyColorAt(identity, u, v, height);
      const grad = sampleNormal(normals, u, v);
      const nx = -grad.x * 0.55;
      const ny = -grad.y * 0.55;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      let shade = 0.72 + 0.46 * (0.06 + 0.94 * Math.max(0, (nx * KEY_LIGHT.x + ny * KEY_LIGHT.y + KEY_LIGHT.z) * inv));
      if (height < sea) {
        const flat = { x: 0, y: 0, z: 1 };
        shade += specular(flat, identity.roughness ?? 0.5, identity.waterSpecular ?? 0.3) * 1.15;
      }
      sum += base[0] * shade + base[1] + base[2];
    }
  }
  return sum;
}
let t = now();
acc += passBefore(); // warm-up pass, discarded: it pays for the first JIT tier


// AFTER — allocation-free ramp, separable grain, constant glint, row-bound readers.
const grain = grainPlan(identity, W, H);
const base = [0, 0, 0];
function passAfter() {
  let sum = 0;
  for (let py = 0; py < H; py += 1) {
  const v = (py + 0.5) / H;
  const row = surfaceRow(identity, v);
  const normalAt = normalRow(normals, v);
  for (let px = 0; px < W; px += 1) {
    const u = (px + 0.5) / W;
    const height = row.height(u);
    colorInto(
      identity, u, v, height, base,
      grain ? grainSample(grain, px, py) : undefined,
      height >= sea ? row.cover(u) : 0
    );
    const grad = normalAt(u);
    const nx = -grad.x * 0.55;
    const ny = -grad.y * 0.55;
    const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    let shade = 0.72 + 0.46 * (0.06 + 0.94 * Math.max(0, (nx * KEY_LIGHT.x + ny * KEY_LIGHT.y + KEY_LIGHT.z) * inv));
    if (height < sea) shade += glint;
    sum += base[0] * shade + base[1] + base[2];
  }
  }
  return sum;
}
acc += passAfter(); // warm-up, discarded

/**
 * Three interleaved runs of each, median reported. Single runs of a hot loop vary
 * by 20% run to run on the same machine, which is too much to hang a claim on.
 */
const runs = [];
for (let i = 0; i < 3; i += 1) {
  t = now();
  acc += passBefore();
  const b = now() - t;
  t = now();
  acc += passAfter();
  const a = now() - t;
  runs.push([b, a]);
}
const median = (values) => values.slice().sort((p, q) => p - q)[Math.floor(values.length / 2)];
const beforeMs = median(runs.map((r) => r[0]));
const afterMs = median(runs.map((r) => r[1]));

// The one-off costs, so the cold path is not understated. Field generation and
// the gradient build are timed apart: the first is the world being made, the
// second is the relief cache being filled for a world whose field already exists.
t = now();
ID.fieldFor(identityFor("perf-cold-field", { profile: "desert" }));
const fieldGenMs = now() - t;

const warm = identityFor("perf-warm-normals", { profile: "desert" });
ID.fieldFor(warm);
t = now();
normalFieldFor(warm);
const normalBuildMs = now() - t;

t = now();
grainPlan(identity, W, H);
const grainBuildMs = now() - t;

const f = (n) => n.toFixed(0).padStart(4);
const px = W * H;

console.log(`\nSurface pass — ${W}x${H} (${px.toLocaleString()} px), desert biome, cached field`);
console.log(`Node ${process.version} / V8. Median of 3 interleaved warm runs. Upload and JPEG encoding excluded.\n`);
console.log(`  BEFORE  ${f(beforeMs)} ms   allocating ramp + per-pixel trig + per-pixel water normal`);
console.log(`  AFTER   ${f(afterMs)} ms   reusable triple + separable grain + constant glint`);
console.log(`  ${"-".repeat(58)}`);
console.log(`  saving  ${f(beforeMs - afterMs)} ms  (${(((beforeMs - afterMs) / beforeMs) * 100).toFixed(0)}%)`);
console.log(`  per px  ${(beforeMs / px * 1e6).toFixed(0)} ns → ${(afterMs / px * 1e6).toFixed(0)} ns\n`);
console.log(`  one-off, per world (not per render):`);
console.log(`    field generation     ${f(fieldGenMs)} ms   procedural noise, cached by seed`);
console.log(`    relief normal field  ${f(normalBuildMs)} ms   gradient only, cached, reused by every level`);
const grainKb = grain ? ((grain.sinA.length * 4 + grain.sinB.length * 4) * 8) / 1024 : 0;
console.log(`    grain plan           ${f(grainBuildMs)} ms   ${grainKb.toFixed(0)} KB\n`);
console.log(`  cold first surface   ${f(beforeMs)} ms → ${f(afterMs + normalBuildMs + grainBuildMs)} ms`);
console.log(`  every later surface  ${f(beforeMs)} ms → ${f(afterMs)} ms\n`);
console.log(`  fidelity: worst channel delta vs the pre-G4 ramp = ${worst.toFixed(2)} / 255`);
console.log(`  allocation: ~${(px * 2.4 / 1e6).toFixed(1)}M throwaway arrays removed per pass`);
console.log(`  (accumulator ${Math.round(acc)} — keeps both loops live)\n`);

if (worst > 1) {
  console.error(`FIDELITY FAILED: ${worst.toFixed(2)} > 1`);
  process.exitCode = 1;
}

rmSync(TMP, { recursive: true, force: true });
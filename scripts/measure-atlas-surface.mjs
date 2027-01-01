/**
 * Measures the cost of one 1280x720 planetary surface render, before and after
 * the normal-field change, using the same primitives the renderer calls.
 *
 * Environment: Node (V8) on the build machine, single run, warm JIT, cached
 * height field. Canvas upload and JPEG encoding are excluded, as they were in
 * the previous report. These are CPU measurements of the per-pixel work, not a
 * browser frame timing — the browser number is higher and is not claimed here.
 *
 * Run: node scripts/measure-atlas-surface.mjs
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
["planetIdentity.js", "noise.js", "biomes.js"].forEach((n) => stage(join(ATLAS, n)));

const { identityFor, fieldFor, fieldAt, colorAt, FIELD } = await import(join(TMP, "planetIdentity.mjs"));

const W = 1280;
const H = 720;
const PX = W * H;
const now = () => performance.now();

const identity = identityFor("perf-surface", { profile: "desert" });
fieldFor(identity); // warm the cached field, as a real render does

let acc = 0;

// 1. Height read — one bilinear field sample per pixel.
let t = now();
for (let py = 0; py < H; py += 1) {
  const v = (py + 0.5) / H;
  for (let px = 0; px < W; px += 1) acc += fieldAt(identity, (px + 0.5) / W, v);
}
const readMs = now() - t;

// 2. Colour ramp — the coastline-bearing per-pixel ramp.
t = now();
for (let py = 0; py < H; py += 1) {
  const v = (py + 0.5) / H;
  for (let px = 0; px < W; px += 1) {
    const c = colorAt(identity, (px + 0.5) / W, v, 0.55);
    acc += c[0] + c[1] + c[2];
  }
}
const colourMs = now() - t;

// 3a. OLD relief: four extra field reads per pixel, every render.
const sx = 1 / FIELD.width;
const sy = 1 / FIELD.height;
t = now();
for (let py = 0; py < H; py += 1) {
  const v = (py + 0.5) / H;
  for (let px = 0; px < W; px += 1) {
    const u = (px + 0.5) / W;
    acc +=
      (fieldAt(identity, u + sx, v) - fieldAt(identity, u - sx, v)) * 26 +
      (fieldAt(identity, u, v + sy) - fieldAt(identity, u, v - sy)) * 26;
  }
}
const oldReliefMs = now() - t;

// 3b. NEW relief: build the gradient once per world at field resolution…
t = now();
const width = FIELD.width;
const height = FIELD.height;
const gxField = new Float32Array(width * height);
const gyField = new Float32Array(width * height);
for (let y = 0; y < height; y += 1) {
  const v = (y + 0.5) / height;
  for (let x = 0; x < width; x += 1) {
    const u = (x + 0.5) / width;
    const i = y * width + x;
    gxField[i] = (fieldAt(identity, u + sx, v) - fieldAt(identity, u - sx, v)) * 26;
    gyField[i] = (fieldAt(identity, u, v + sy) - fieldAt(identity, u, v - sy)) * 26;
  }
}
const buildMs = now() - t;

// …then bilinearly sample it per pixel instead of re-reading the field.
t = now();
const GRAD = { x: 0, y: 0 };
for (let py = 0; py < H; py += 1) {
  const v = (py + 0.5) / H;
  for (let px = 0; px < W; px += 1) {
    const u = (px + 0.5) / W;
    const x = u * width - 0.5;
    const y = v * height - 0.5;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const ax = x0 < 0 ? 0 : x0 > width - 1 ? width - 1 : x0;
    const bx = x0 + 1 > width - 1 ? width - 1 : x0 + 1 < 0 ? 0 : x0 + 1;
    const ay = y0 < 0 ? 0 : y0 > height - 1 ? height - 1 : y0;
    const by = y0 + 1 > height - 1 ? height - 1 : y0 + 1 < 0 ? 0 : y0 + 1;
    const i00 = ay * width + ax;
    const i10 = ay * width + bx;
    const i01 = by * width + ax;
    const i11 = by * width + bx;
    const tx = gxField[i00] * (1 - fx) + gxField[i10] * fx;
    const bxv = gxField[i01] * (1 - fx) + gxField[i11] * fx;
    const ty = gyField[i00] * (1 - fx) + gyField[i10] * fx;
    const byv = gyField[i01] * (1 - fx) + gyField[i11] * fx;
    GRAD.x = tx * (1 - fy) + bxv * fy;
    GRAD.y = ty * (1 - fy) + byv * fy;
    acc += GRAD.x + GRAD.y;
  }
}
const sampleMs = now() - t;

const oldTotal = readMs + colourMs + oldReliefMs;
const newTotal = readMs + colourMs + buildMs + sampleMs;
const f = (n) => n.toFixed(0).padStart(4);

console.log(`\nSurface render cost — 1280x720 (${PX} px), desert, cached field`);
console.log(`Node ${process.version} / V8, single warm run. Canvas upload and JPEG encoding excluded.\n`);
console.log(`  height read             ${f(readMs)} ms`);
console.log(`  colour ramp             ${f(colourMs)} ms`);
console.log(`  ------------------------------------------------`);
console.log(`  OLD relief gradient     ${f(oldReliefMs)} ms   4 field reads per pixel, every render`);
console.log(`  NEW gradient build      ${f(buildMs)} ms   once per world, at field resolution`);
console.log(`  NEW gradient sampling   ${f(sampleMs)} ms   bilinear, per pixel`);
console.log(`  ------------------------------------------------`);
console.log(`  OLD total               ${f(oldTotal)} ms`);
console.log(`  NEW total (cold)        ${f(newTotal)} ms   includes the one-off build`);
console.log(`  NEW total (warm)        ${f(newTotal - buildMs)} ms   build already cached`);
console.log(`\n  saving: ${(((oldTotal - newTotal) / oldTotal) * 100).toFixed(0)}% cold, ` +
  `${(((oldTotal - (newTotal - buildMs)) / oldTotal) * 100).toFixed(0)}% on every later render`);
console.log(`  (accumulator ${Math.round(acc)} — keeps the loops live)\n`);

rmSync(TMP, { recursive: true, force: true });
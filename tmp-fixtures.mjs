const mod = await import("./src/lib/living-journey/fixtures.js");
const keys = Object.keys(mod);
const fx = mod.FIXTURES || mod.fixtures;
const { identityFor } = await import("./src/lib/living-journey/atlas/planetIdentity.js");
const list = Array.isArray(fx) ? fx : Object.values(fx || {});
for (const f of list) {
  const chapters = f.chapters || f.journey?.chapters || [];
  console.log(`\n${f.key || f.id}: ${chapters.length} chapters`);
  for (const c of chapters) {
    console.log(`  ${c.key.padEnd(26)} ${identityFor(c.key).biomeId}`);
  }
}

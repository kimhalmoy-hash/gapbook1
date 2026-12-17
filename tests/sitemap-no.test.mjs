import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

function lesListe(url) {
  return readFileSync(url, "utf8").trim().split("\n").filter(Boolean);
}

test("norske URL-er fra main finnes fortsatt", () => {
  const main = lesListe(new URL("./fixtures/sitemap-main.txt", import.meta.url));
  assert.ok(main.includes("/sommerleir/oslo/"));
  assert.ok(main.includes("/vinterferie/oslo/"));
  assert.ok(main.includes("/sv/sommerleir/"));
  assert.ok(main.includes("/en/sommerleir/"));
  assert.equal(main.includes("/sv/sommerleir/oslo/"), false);
  assert.equal(main.includes("/en/sommerleir/oslo/"), false);
  assert.equal(main.some((sti) => sti.startsWith("/no/")), false);
  const ut = new URL("../out/sitemap.xml", import.meta.url);
  if (!existsSync(ut)) return;
  const xml = readFileSync(ut, "utf8");
  const naa = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((treff) => new URL(treff[1]).pathname));
  const borte = main.filter((sti) => !naa.has(sti));
  assert.deepEqual(borte, []);
  assert.equal(naa.has("/sommerleir/uke-24/"), false);
  assert.equal(naa.has("/sv/sommerleir/uke-24/"), false);
  assert.equal(naa.has("/en/sommerleir/uke-24/"), false);
  for (const sti of ["/sommerleir/uke-24/", "/sv/sommerleir/uke-24/", "/en/sommerleir/uke-24/", "/sv/sommerleir/oslo/", "/en/sommerleir/oslo/"]) {
    const fil = new URL(`../out${sti}index.html`, import.meta.url);
    assert.equal(existsSync(fil), true, sti);
    assert.match(readFileSync(fil, "utf8"), /noindex,\s*follow/);
  }
  assert.equal(naa.has("/sv/sommerleir/oslo/"), false);
  assert.equal(naa.has("/en/sommerleir/oslo/"), false);
  assert.equal(naa.has("/sv/sommerleir/"), true);
  assert.equal(naa.has("/en/sommerleir/"), true);
  assert.equal(naa.has("/no/oslo/school-holidays/"), false);
  // /ie/dublin/ er sluppet som indekserbar hub etter Idees GO 17.12.2026 kl. 11:48 (PR #73) og skal stå i sitemap.
  assert.equal(naa.has("/ie/dublin/"), true);
  assert.equal(naa.has("/ie/school-holidays/"), true);
  assert.equal(naa.has("/no/vestland/school-holidays/"), true);
});

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import site from "../config/site.json" with { type: "json" };

const ROT = path.resolve(import.meta.dirname, "..");
const APEX = /https:\/\/(?!www\.)weekslot\.com/;

test("nettstedets base-URL er https://www.weekslot.com", () => {
  assert.equal(site.url, "https://www.weekslot.com");
});

test("eksporten inneholder ikke https://weekslot.com uten www", { skip: existsSync(path.join(ROT, "out", "index.html")) ? false : "out/ finnes ikke. Kjør `npm run build` først." }, () => {
  const rot = path.join(ROT, "out");
  const filer = [];
  const gaa = (dir) => {
    for (const navn of readdirSync(dir)) {
      const full = path.join(dir, navn);
      if (statSync(full).isDirectory()) gaa(full);
      else filer.push(full);
    }
  };
  gaa(rot);
  const treff = [];
  for (const f of filer) {
    const t = readFileSync(f, "utf8");
    if (APEX.test(t)) treff.push(path.relative(rot, f));
  }
  assert.deepEqual(treff, []);
  const robots = readFileSync(path.join(rot, "robots.txt"), "utf8");
  assert.equal(/^Host:/m.test(robots), false);
  assert.match(robots, new RegExp(`^Sitemap: ${site.url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/sitemap.xml$`, "m"));
  const locs = [...readFileSync(path.join(rot, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 0);
  assert.equal(locs.every((u) => u.startsWith(`${site.url}/`)), true);
  assert.equal(locs.some((u) => APEX.test(u)), false);
});

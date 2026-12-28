import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { STARLINK_VERVE, visStarlinkVerve } from "../lib/starlink-verve.mjs";

const ROT = new URL("../", import.meta.url).pathname;
const les = (...d) => readFileSync(path.join(ROT, ...d), "utf8");

test("Starlink-verveboksen har eksakt lenke, attributter og tekst", () => {
  assert.equal(STARLINK_VERVE.href, "https://starlink.com/?referral=RC-DF-18249379-63245-9");
  assert.equal(STARLINK_VERVE.target, "_blank");
  assert.equal(STARLINK_VERVE.rel, "sponsored nofollow noopener");
  assert.equal(STARLINK_VERVE.merking, "Annonse · vervelenke");
  assert.equal(STARLINK_VERVE.overskrift, "Få 470 kr i kontanter eller abonnementskreditt hos Starlink");
  assert.equal(
    STARLINK_VERVE.tekst,
    "Raskt og pålitelig internett hjemme og på farten. Bestiller du som ny privatkunde i Norge via denne vervelenken på starlink.com, får både du og vi 470 kr i kontanter eller abonnementskreditt. Vilkår gjelder.",
  );
  assert.equal(STARLINK_VERVE.knapp, "Se Starlink-tilbudet →");
  const k = les("components", "StarlinkVerve.tsx");
  assert.doesNotMatch(k, /<img|<svg|<picture|logo/i, "ingen logo eller merkevaregrafikk");
  assert.doesNotMatch(k + les("lib", "starlink-verve.mjs"), /partner|affiliate/i);
});

test("Starlink-verveboksen vises bare på norske sider", () => {
  assert.equal(visStarlinkVerve({ locale: "nb", slug: [] }, { utenlandsk: null }), true);
  assert.equal(visStarlinkVerve({ locale: "nb", slug: ["sommerleir"] }, { utenlandsk: null }), true);
  assert.equal(visStarlinkVerve({ locale: "nb", slug: ["no", "agder", "school-holidays"], kind: "global", landKode: "NO" }, {}), true);
  assert.equal(visStarlinkVerve({ locale: "sv", slug: ["sv"] }, {}), false);
  assert.equal(visStarlinkVerve({ locale: "en", slug: ["en"] }, {}), false);
  for (const land of ["se", "de", "at", "gb", "ie"]) {
    assert.equal(visStarlinkVerve({ locale: "nb", slug: [land], kind: "global", landKode: land.toUpperCase() }, { utenlandsk: {} }), false, land);
    assert.equal(visStarlinkVerve({ locale: "nb", slug: [land] }, {}), false, land);
  }
  assert.equal(visStarlinkVerve({ locale: "nb", slug: ["x"] }, { utenlandsk: { tilbud: [] } }), false);
  const pv = les("components", "PageView.tsx");
  assert.equal((pv.match(/<StarlinkVerve \/>/g) || []).length, 1);
  assert.ok(pv.indexOf("<StarlinkVerve />") > pv.indexOf("if (side.utenlandsk && side.spraakKode)"), "boksen står ikke i den utenlandske grenen");
});

function htmlFiler(dir, ut = []) {
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) htmlFiler(p, ut);
    else if (n.endsWith(".html")) ut.push(p);
  }
  return ut;
}

test(
  "eksporten: verveboksen finnes på norske sider og aldri på /sv/, /en/ eller utenlandske sider",
  { skip: existsSync(path.join(ROT, "out", "index.html")) ? false : "out/ finnes ikke. Kjør `npm run build` først." },
  () => {
    const out = path.join(ROT, "out");
    let norske = 0;
    let norskeMed = 0;
    const feil = [];
    for (const f of htmlFiler(out)) {
      const rel = path.relative(out, f);
      const html = readFileSync(f, "utf8");
      const har = html.includes("starlink.com") || html.includes("RC-DF-18249379-63245-9");
      const norsk = /<div lang="nb"/.test(html) && !/^(sv|en|se|de|at|gb|ie)\//.test(rel);
      if (norsk) {
        norske++;
        if (har) norskeMed++;
        else feil.push(`mangler: ${rel}`);
        if (har) {
          assert.ok(html.includes('href="https://starlink.com/?referral=RC-DF-18249379-63245-9"'), rel);
          assert.ok(html.includes('rel="sponsored nofollow noopener"'), rel);
          assert.ok(html.includes('target="_blank"'), rel);
          assert.ok(html.includes("Annonse · vervelenke"), rel);
        }
      } else if (har) feil.push(`uventet: ${rel}`);
    }
    assert.deepEqual(feil.slice(0, 10), []);
    assert.ok(norske > 0 && norskeMed === norske);
  },
);

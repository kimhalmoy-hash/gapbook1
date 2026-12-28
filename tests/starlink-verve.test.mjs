import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  STARLINK_VERVE,
  starlinkVerveAntall,
  visStarlinkPlass,
  visStarlinkVerve,
} from "../lib/starlink-verve.mjs";

const ROT = new URL("../", import.meta.url).pathname;
const les = (...d) => readFileSync(path.join(ROT, ...d), "utf8");
const tilbud = (n) => Array.from({ length: n }, (_, i) => ({ id: i }));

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
    assert.equal(starlinkVerveAntall({ locale: "nb", slug: [land], kind: "global", landKode: land.toUpperCase() }, { utenlandsk: {} }), 0, land);
  }
  assert.equal(visStarlinkVerve({ locale: "nb", slug: ["x"] }, { utenlandsk: { tilbud: [] } }), false);
  assert.equal(starlinkVerveAntall({ locale: "sv", slug: ["sv"], kind: "hjem" }, {}), 0);
  assert.equal(starlinkVerveAntall({ locale: "en", slug: ["en"], kind: "sesong" }, { leirer: tilbud(40) }), 0);
  // Boksen står aldri i den utenlandske grenen av PageView.
  const pv = les("components", "PageView.tsx");
  const utenlandskGren = pv.slice(pv.indexOf("if (side.utenlandsk && side.spraakKode)"), pv.indexOf("const prefix = rute.locale"));
  assert.ok(utenlandskGren.length > 0);
  assert.doesNotMatch(utenlandskGren, /StarlinkVerve/);
});

test("antall bokser: 1 på korte sider, 2–3 på lange, aldri over 3", () => {
  const nb = (kind, slug = []) => ({ locale: "nb", slug, kind });
  assert.equal(starlinkVerveAntall(nb("hjem"), {}), 3);
  assert.equal(starlinkVerveAntall(nb("kommuner", ["kommuner"]), {}), 3);
  assert.equal(starlinkVerveAntall(nb("personvern", ["personvern"]), {}), 3);
  assert.equal(starlinkVerveAntall(nb("leir", ["leir", "x"]), { leirer: tilbud(1), flereTilbud: tilbud(2) }), 1);
  assert.equal(starlinkVerveAntall(nb("fremhevet", ["arrangor"]), {}), 1);
  assert.equal(starlinkVerveAntall(nb("sesong", ["sommerleir"]), { leirer: tilbud(12) }), 3);
  assert.equal(starlinkVerveAntall(nb("sesong", ["sommerleir"]), { leirer: tilbud(40) }), 3);
  assert.equal(starlinkVerveAntall(nb("ferieKommune", ["sommerleir", "trondheim"]), { leirer: tilbud(5) }), 2);
  assert.equal(starlinkVerveAntall(nb("ferieKommune", ["sommerleir", "x"]), { leirer: tilbud(1) }), 2);
  assert.equal(starlinkVerveAntall(nb("skoleruta", ["skoleruta", "hole"]), { leirer: [] }), 1);
  assert.equal(starlinkVerveAntall(nb("skolerutaHub", ["skoleruta"]), { leirer: [] }), 1);
  assert.equal(starlinkVerveAntall(nb("type", ["type", "musikk"]), { leirer: tilbud(11) }), 2);
  const no = nb("global", ["no", "agder", "school-holidays"]);
  assert.equal(starlinkVerveAntall({ ...no, landKode: "NO" }, { regionKalender: { kommuner: tilbud(25) } }), 3);
  assert.equal(starlinkVerveAntall({ ...no, landKode: "NO" }, { regionKalender: { kommuner: tilbud(3) } }), 2);

  assert.deepEqual(["topp", "midt", "bunn"].map((p) => visStarlinkPlass(1, p)), [true, false, false]);
  assert.deepEqual(["topp", "midt", "bunn"].map((p) => visStarlinkPlass(2, p)), [true, false, true]);
  assert.deepEqual(["topp", "midt", "bunn"].map((p) => visStarlinkPlass(3, p)), [true, true, true]);
  assert.deepEqual(["topp", "midt", "bunn"].map((p) => visStarlinkPlass(0, p)), [false, false, false]);
});

function htmlFiler(dir, ut = []) {
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) htmlFiler(p, ut);
    else if (n.endsWith(".html")) ut.push(p);
  }
  return ut;
}

const BOKS = /<aside[^>]*data-starlink-verve="no"[^>]*>/g;

test(
  "eksporten: 1–3 bokser på norske sider, første høyt oppe etter H1, ingen på /sv/, /en/, utenlandske sider eller 404",
  { skip: existsSync(path.join(ROT, "out", "index.html")) ? false : "out/ finnes ikke. Kjør `npm run build` først." },
  () => {
    const out = path.join(ROT, "out");
    let norske = 0;
    const fordeling = { 1: 0, 2: 0, 3: 0 };
    const feil = [];
    for (const f of htmlFiler(out)) {
      const rel = path.relative(out, f);
      const html = readFileSync(f, "utf8");
      const bokser = html.match(BOKS) || [];
      const har = html.includes("starlink.com") || html.includes("RC-DF-18249379-63245-9");
      const er404 = rel === "404.html" || rel.startsWith("404/") || rel.startsWith("_not-found/");
      const norsk = !er404 && /<div lang="nb"/.test(html) && !/^(sv|en|se|de|at|gb|ie)\//.test(rel);
      if (!norsk) {
        if (har || bokser.length) feil.push(`uventet: ${rel}`);
        continue;
      }
      norske++;
      if (bokser.length < 1 || bokser.length > 3) feil.push(`${rel}: ${bokser.length} bokser`);
      else fordeling[bokser.length]++;
      const forste = html.indexOf('data-starlink-verve="no"');
      const h1 = html.indexOf("<h1");
      if (h1 < 0 || forste < h1) feil.push(`${rel}: boks før H1`);
      if (!bokser[0]?.includes('data-starlink-plass="topp"')) feil.push(`${rel}: første boks er ikke topp`);
      const main = html.indexOf("</main>");
      if (html.lastIndexOf('data-starlink-verve="no"') > main) feil.push(`${rel}: boks utenfor main`);
      // Ingen boks rett før eller etter en AdSense-plass, og aldri to bokser rett etter hverandre.
      // To bokser skal aldri stå rett etter hverandre: det skal være innhold (tekst) mellom dem.
      const starter = [...html.matchAll(/<aside[^>]*data-starlink-verve="no"/g)].map((m) => m.index);
      for (let i = 1; i < starter.length; i++) {
        const slutt = html.indexOf("</aside>", starter[i - 1]);
        const mellom = html.slice(slutt, starter[i]).replace(/<[^>]+>/g, "").trim();
        if (mellom.length < 20) feil.push(`${rel}: to bokser rett etter hverandre`);
      }
      if (har) {
        assert.equal((html.match(/href="https:\/\/starlink\.com\/\?referral=RC-DF-18249379-63245-9"/g) || []).length, bokser.length, rel);
        assert.ok(html.includes('rel="sponsored nofollow noopener"'), rel);
        assert.ok(html.includes('target="_blank"'), rel);
        assert.ok(html.includes("Annonse · vervelenke"), rel);
      } else feil.push(`mangler: ${rel}`);
    }
    assert.deepEqual(feil.slice(0, 10), []);
    assert.ok(norske > 0);
    assert.ok(fordeling[1] > 0 && fordeling[3] > 0, `fordeling ${JSON.stringify(fordeling)}`);
    const antall = (rel) => (readFileSync(path.join(out, rel), "utf8").match(BOKS) || []).length;
    assert.equal(antall("index.html"), 3);
    assert.equal(antall("sommerleir/index.html"), 3);
    assert.equal(antall("vinterferie/index.html"), 3);
    assert.equal(antall("kommuner/index.html"), 3);
    assert.equal(antall("arrangor/index.html"), 1);
  },
);
